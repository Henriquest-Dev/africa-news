# Objetos reais limpos → pecas/o_*.png / v_*.png (a partir de pecas/x_*.png)
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
ab=lambda n:np.asarray(Image.open(f'pecas/x_{n}.png').convert('RGBA')).astype(np.uint8).copy()
def uv(a): h,w=a.shape[:2];v,u=np.mgrid[0:h,0:w];return u/w,v/h
def limpa(a,q=.05,t=90):
    m=a[...,3]>t;l,k=nd.label(m);s=nd.sum(m,l,range(1,k+1));b=np.isin(l,1+np.where(s>q*s.max())[0]);a[...,3]=(a[...,3]*nd.binary_dilation(b,iterations=2)).astype(np.uint8);a[a[...,3]<60,3]=0;return a
def tira(a,m,r=7): a[...,:3]=cv2.inpaint(a[...,:3].copy(),(m*255).astype(np.uint8),r,cv2.INPAINT_TELEA);return a
def guarda(n,a,e=5,esc=1.):
    a=np.pad(a,((10,10),(10,10),(0,0)));m=a[...,3]/255.;d=nd.distance_transform_edt(m<.5);o=np.clip(e-d,0,1)*(1-m);A=m+o;R=(a[...,:3]*m[...,None]*esc+np.array([17,16,20])*o[...,None])/np.maximum(A,1e-3)[...,None]
    im=Image.fromarray(np.clip(np.dstack([R,A*255]),0,255).astype(np.uint8));im=im.crop(im.getbbox());im.save(f'pecas/{n}.png');print(n,im.size)
def borra(a,x0,y0,x1,y1):
    h,w=a.shape[:2];s=np.s_[int(y0*h):int(y1*h),int(x0*w):int(x1*w)];a[s][...,:3]=cv2.GaussianBlur(a[s][...,:3].copy(),(0,0),7);return a
a=ab('o_cadeira2');guarda('o_cadeira',limpa(a))
a=ab('o_cadeira');guarda('o_cadeiraplastico',limpa(a))
a=ab('o_presente');u,v=uv(a);L=a[...,:3].mean(2)
lid=(u>.385)&(u<.56)&(v>.13)&(v<.56);br=nd.binary_dilation((L>90)&lid&(u>.455),iterations=5)|nd.binary_dilation((L>90)&(u>.39)&(u<.5)&(v>.13)&(v<.27),iterations=5)
tira(a,br&~((u<.45)&(v>.27)));L=a[...,:3].mean(2);claro=nd.grey_closing(L,size=(41,41));fita=(claro>150)&(L<claro-38)&(nd.uniform_filter((L>150).astype(np.float32),61)>.33);tira(a,nd.binary_dilation(fita,iterations=3),5);guarda('o_presente',limpa(a))
a=ab('o_radio');guarda('o_radio',limpa(a),4)
a=ab('o_mochila');u,v=uv(a);tira(a,(u>.36)&(u<.64)&(v>.80)&(v<.90),9);guarda('o_mochila',limpa(a),5,.8)
a=ab('o_geladeira');guarda('o_geladeira',limpa(a))
a=ab('o_porta');guarda('o_porta',a[int(.0*a.shape[0]):],6,.72)
a=ab('o_cama2');a=limpa(a,.05,150);guarda('o_cama',a,4)
a=ab('o_remedio');w=a.shape[1];guarda('o_remedio',limpa(a[:,:int(w*.47)].copy()))
a=ab('o_taca');u,v=uv(a);a=a[:,:int(a.shape[1]*.47)].copy();a=limpa(a,.05,170);a[...,:3]=np.clip(a[...,:3]*np.array([1.5,1.15,.5]),0,255).astype(np.uint8);guarda('o_taca',a)
a=ab('o_algema');guarda('o_algema',limpa(a),4)
a=ab('o_tenis');guarda('o_tenis',limpa(a,.05,150))
a=ab('o_cel');h,w=a.shape[:2];guarda('o_cel',limpa(a),5)
a=ab('v_santana');a=limpa(a,.05,120);borra(a,.80,.74,.98,.96);guarda('v_carro',a.copy(),4,.8);b=a.copy();g=b[...,:3].mean(2,keepdims=True);b[...,:3]=np.clip(g*np.array([.50,.50,.56])**1.0,0,255).astype(np.uint8);guarda('v_preto',b,4)
a=ab('v_pm');u,v=uv(a);a[(v<.28)&(a[...,3]<250),3]=0;a[v<.24,3]=0;a[(u>.885)&(v<.99)&(v>.70),3]=0;a=limpa(a,.05,140);borra(a,.685,.72,.82,.86);guarda('v_pm',a,4)
a=ab('v_rota');u,v=uv(a);a[(u<.07)&(v<.62),3]=0;a[(v<.235),3]=0;a=limpa(a,.05,150);guarda('v_rota',a,3)
