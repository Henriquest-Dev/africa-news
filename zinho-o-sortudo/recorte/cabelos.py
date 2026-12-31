# Perucas e chapéus reais → pecas/h_*.png nas coordenadas da cabeça (480×480 unidades, 3 px por unidade, centro = centro da cabeça)
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
Q=3;N=480*Q;yy,xx=np.mgrid[0:N,0:N].astype(np.float32);X=xx/Q-240;Y=yy/Q-240
rng=np.random.default_rng(3);RU=nd.gaussian_filter(rng.normal(size=(N,N)),5);RU/=RU.std()
ab=lambda n:np.asarray(Image.open(f'pecas/x_{n}.png').convert('RGBA')).astype(np.float32)
def limpa(m,q=.02):
    l,k=nd.label(m>.35)
    if k<2:return m
    s=nd.sum(m>.35,l,range(1,k+1));bom=np.isin(l,1+np.where(s>q*s.max())[0]);return m*nd.binary_dilation(bom,iterations=3)
def poe(a,x,y,w,h,rot=0):   # imagem inteira no rectângulo (unidades da cabeça)
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8),'RGBA');T=Image.new('RGBA',(N,N));im=im.resize((max(1,int(w*Q)),max(1,int(h*Q))),Image.LANCZOS)
    if rot: im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    T.paste(im,(int((x+240)*Q),int((y+240)*Q)));return np.asarray(T).astype(np.float32)
def contorno(a,e=4):
    m=a[...,3]/255;d=nd.distance_transform_edt(m<.5);o=np.clip(e*Q-d,0,1)*(1-m);A=m+o;R=a[...,:3]*m[...,None]/np.maximum(A,1e-3)[...,None]+np.array([17,16,20])*(o/np.maximum(A,1e-3))[...,None];return np.dstack([R,A*255])
def guarda(n,a,e=4):
    if e:a=contorno(a,e)
    b=np.argwhere(a[...,3]>40);t=b.min(0)/Q-240;f=b.max(0)/Q-240;Image.fromarray(np.clip(a,0,255).astype(np.uint8),'RGBA').save(f'pecas/h_{n}.png');print(n,'x',round(t[1]),round(f[1]),'y',round(t[0]),round(f[0]))
def tinta(a,cor,g=1.,c=1.): L=a[...,:3]@[.3,.59,.11]/255;L=np.clip((L-.5)*c+.5,0,1)**g;b=a.copy();b[...,:3]=L[...,None]*np.array(cor);return b
def cara(a,cy=30,rx=92,ry=78,cx=0): # abre o rosto com margem irregular de fios
    r=np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2)+RU*.035;b=a.copy();b[...,3]*=np.clip((r-1)*14,0,1);return b
def escolhe(a,m): b=a.copy();b[...,3]=limpa(a[...,3]/255*nd.gaussian_filter(m.astype(np.float32),1.2))*255;return b
def redondo(a,cx,cy,rx,ry,z=.03):   # silhueta arredondada com fios irregulares
    r=np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2)+RU*z+R2*.03;b=a.copy();b[...,3]*=np.clip((1-r)*16,0,1);return b
R2=nd.gaussian_filter(rng.normal(size=(N,N)),26);R2/=R2.std()
def tapa(a): # fecha buracos pequenos na franja
    m=a[...,3]>120;f=nd.binary_closing(m,iterations=5)&~m;l,k=nd.label(f);i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);b=a.copy();b[f,:3]=a[i[0][f],i[1][f],:3];b[f,3]=255;b[...,3]=limpa(b[...,3]/255,.05)*255;return b
# afro do Davi
a=ab('pw_afro');h,w=a.shape[:2];v,u=np.mgrid[0:h,0:w];u=u/w;v=v/h;L=a[...,:3].mean(2);sat=a[...,:3].max(2)-a[...,:3].min(2)
m=(L<118)&(sat<46)&~((v>.40)&(u>.31)&(u<.70))&~((v>.62)&(u>.62)&(sat>22))&(v<.86);af=escolhe(a,m)
af=np.concatenate([af,np.zeros((h,40,4),np.float32)],1);af[:,w-60:w,3]*=np.linspace(1,0,60)**.6
tr=tinta(af,(150,132,138),1.25,1.15);guarda('afro_tras',redondo(poe(tr,-160,-176,330,330),2,-42,150,122),3)
f=tr.copy();f[int(h*.5):,:,3]=0;guarda('afro',redondo(cara(poe(f,-160,-172,330,316),36,98,84),2,-42,150,122),0)
# curto preto (rapazes)
a=ab('pw_curta');h,w=a.shape[:2];c=a[:int(h*.36),int(w*.37):int(w*.97)];L=c[...,:3].mean(2);cu=tinta(escolhe(c,L<92),(170,150,150),1.1,1.25)
H=poe(cu,-124,-134,250,232);guarda('curto',cara(H,34,98,82),3)
b=H.copy();b[...,3]*=np.clip((-8-Y+RU*2)/6,0,1);guarda('raspado',cara(poe(cu,-113,-114,226,200),34,98,80),2)
# grisalha (mãe) e ruiva (Bia)
a=ab('pw_grisalha');h,w=a.shape[:2];v,u=np.mgrid[0:h,0:w];u=u/w;v=v/h;R,G,B=a[...,0],a[...,1],a[...,2];warm=R-B;L=a[...,:3].mean(2)
m=(warm<13)&(L<205)&(v<.69)&~((u>.30)&(v>.47))&~((u>.8)&(v>.34)&(L>120));g=escolhe(a,m)
M=poe(g,-150,-162,310,330);M=tapa(redondo(cara(M,36,99,84),4,-38,146,112));guarda('grisalha',M,3);E_=M[:,::-1].copy();E_=np.maximum(M,0);guarda('grisalha_tras',redondo(poe(tinta(g,(150,150,158),1.1),-158,-168,322,372),4,-20,144,112)*np.array([.8,.8,.8,1]),3)
r=tinta(g,(255,118,56),1.0,1.5);guarda('ruiva',tapa(redondo(cara(poe(r[:,::-1],-162,-168,322,346),36,99,84),-4,-36,146,116)),3);guarda('ruiva_tras',redondo(poe(r,-168,-168,336,420),-2,6,148,140)*np.array([.75,.7,.7,1]),3)
# grisalho do Nivaldo (por baixo do panamá)
a=ab('pw_grisalha2');h,w=a.shape[:2];v,u=np.mgrid[0:h,0:w];u=u/w;v=v/h;L=a[...,:3].mean(2);sat=a[...,0]-a[...,2];g2=escolhe(a,(sat<34)&(v<.43)&(L>38));guarda('nivaldo',cara(poe(g2,-122,-128,244,460),34,97,80),3)
# puxinhos da menina
k=tr.copy();k=k[int(h*0):int(1100*.5),40:560];k[...,3]*=1
V,U=np.mgrid[0:k.shape[0],0:k.shape[1]];rr=np.sqrt(((U/k.shape[1]-.5)/.46)**2+((V/k.shape[0]-.55)/.43)**2);k[...,3]*=np.clip((1.02-rr)*9,0,1);p1=poe(k,-178,-168,128,124);p2=poe(k[:,::-1],50,-168,128,124);z=np.where(p1[...,3:]>p2[...,3:],p1,p2);guarda('puxos',z,3)
# chapéus
a=ab('ch_quepe');h=a.shape[0];v,u=np.mgrid[0:a.shape[0],0:a.shape[1]];L=a[...,:3].mean(2);a[...,3]*=~((v>h*.5)&(L>128)&(v>h*.62)|(v>h*.785));a[...,3]=limpa(a[...,3]/255,.2)*255;a[...,:3]=np.clip(a[...,:3]*np.array([1.5,1.6,1.8])+8,0,255);guarda('quepe',poe(a,-146,-186,292,200),4)
a=ab('ch_gorro');a[...,:3]*=1.25;guarda('gorro',poe(a,-119,-196,238,172),4);b=a.copy();b[...,:3]=np.clip(a[...,:3]*np.array([1.9,1.45,1.1]),0,255);guarda('gorro2',poe(b,-119,-196,238,172),4)
a=ab('ch_bone1');L=a[...,:3].mean(2)/255;b=a.copy();b[...,:3]=np.clip((L/np.percentile(L[a[...,3]>200],60))[...,None]**1.25*np.array([196,34,30])+np.maximum(L-.6,0)[...,None]*120,0,255);guarda('bone',poe(b,-124,-226,304,178,17),4)
a=ab('ch_panama');guarda('panama',poe(a*np.array([1,.99,.95,1]),-172,-214,344,196),4)
# tecido real (ganga) em cinzento para as camisolas lisas
d=np.asarray(Image.open('fotos/orig/jeans.jpg').convert('L')).astype(np.float32);print('ganga',d.shape);H,W=d.shape;q=d[int(H*.45):int(H*.45)+420,int(W*.2):int(W*.2)+500];q=q-nd.gaussian_filter(q,40);q=np.clip(128+q*1.1,0,255);Image.fromarray(q.astype(np.uint8)).save('pecas/tecido.png')
