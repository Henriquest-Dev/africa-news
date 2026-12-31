# Trata as fotos (noite, sépia, frio…) e recorta as peças de roupa. Saída: fotos/pronto/*.jpg e pecas/*.png
import re,os,sys,json
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy import ndimage as nd
O='fotos/orig/';D='fotos/pronto/';os.makedirs(D,exist_ok=True)
W,H=2208,1242
def ok(n):
    for e in('jpg','png','jpeg'):
        try: im=Image.open(f'{O}{n}.{e}');im.load();return im
        except Exception: pass
# nome lógico: (fontes por ordem de preferência, recorte x0,y0,x1 em fracção)
M=dict(paraii=(['paraii'],(0,.08,1)),parai=(['parai'],(0,.08,1)),parasol=(['parasol'],(0,.02,1)),beco=(['beco'],(0,.44,1)),rua=(['beco2'],(0,.5,1)),casa=(['casa'],(0,.12,1)),
 galeria=(['galeria'],(0,.08,1)),galeria2=(['galeria2'],(0,.08,1)),cela=(['cela'],(0,.12,1)),delega=(['cela2'],(.06,.25,.94)),cemit=(['cemit','cemit2'],(0,.2,.68)),cemit2=(['cemit2'],(.1,.16,.8)),
 ponte=(['ponte'],(0,.1,1)),paulista=(['paulista'],(0,.04,1)),paulista2=(['paulista2','carro'],(0,.05,1)),rio=(['rio'],(.15,.0,1)),salvador=(['salvador'],(0,.1,1)),teatro=(['teatro','paulista'],(0,.05,1)),
 palco=(['palco'],(.06,0,.94)),palco2=(['palco2'],(.06,0,.94)),palco3=(['palco3','plateia2'],(.06,0,.94)),plateia=(['plateia'],(0,.03,1)),allianz=(['plateia2'],(0,.05,1)),aula=(['aula'],(0,.1,1)),estudio=(['estudio'],(0,.08,1)),camarim=(['camarim'],(0,.12,1)))
RUA=dict(rua_dia=(['anhang'],(0,.2,1)))
def base(n,g):
    f,(x0,y0,x1)=RUA['rua_dia'] if (n,g)==('rua','dia') else M[n]
    for q in f:
        im=ok(q)
        if im: break
    else: return None
    im=im.convert('RGB');w,h=im.size;cw=(x1-x0)*w;chh=cw*H/W
    if chh>h: chh=h;cw=h*W/H
    y=min(y0*h,h-chh);x=min(x0*w,w-cw);im=im.crop((int(x),int(y),int(x+cw),int(y+chh))).resize((W,H),Image.LANCZOS)
    if cw<1500: im=im.filter(ImageFilter.UnsharpMask(3,90,2))
    return im
JA_NOITE={'ponte','paulista','paulista2','allianz','plateia','palco','palco2','palco3','teatro'}
def grade(a,n,g):
    a=a.astype(np.float32)/255;L=a.mean(2,keepdims=True);yy=np.linspace(0,1,H)[:,None,None]
    if g=='noite' and n not in JA_NOITE:
        b=(a*.7+L*.3)**1.35*np.array([.30,.40,.66])*(.75+.45*yy)
        if n in('paraii','parai','parasol','rio','salvador'):      # céu escuro e janelas acesas
            sky=np.clip((L-.55)*4,0,1)*np.clip((.55-yy)*5,0,1);b=b*(1-sky*.72)+sky*.72*np.array([.05,.07,.16])
            r=np.random.default_rng(5);lum=nd.uniform_filter(L[:,:,0],9);var=nd.uniform_filter((L[:,:,0]-lum)**2,9);luz=np.zeros((H,W,3),np.float32);k=0
            for _ in range(20000):
                x,y=r.integers(20,W-20),int(H*(.12+.8*r.random()))
                if lum[y,x]<.33 and var[y,x]>.0008 and sky[y,x,0]<.05:
                    w,h=r.integers(5,12),r.integers(7,15);luz[y:y+h,x:x+w]=np.array([1,.72,.32]) if r.random()<.82 else np.array([.75,.9,1]);k+=1
                    if k>230: break
            b=b+luz*.95+nd.gaussian_filter(luz,(16,16,0))*2.4+nd.gaussian_filter(luz,(5,5,0))*.9
        elif n in('casa',): b=b+np.exp(-(((np.linspace(0,1,W)[None,:,None]-.3)/.3)**2+((yy-.3)/.35)**2))*a*np.array([.55,.36,.14])
        else: b=b+np.exp(-(((np.linspace(0,1,W)[None,:,None]-.75)/.28)**2+((yy-.45)/.4)**2))*a*np.array([.62,.34,.10])
        if n=='rio': b=b*1.7+np.clip(L-.62,0,1)*np.array([.9,.85,.7])*1.2
        return b
    if g=='noite': return (a**1.12)*np.array([.92,.94,1.05])*.92
    if g=='sepia': return (L**.95)*np.array([1.05,.80,.52])*.62+a*np.array([.42,.32,.18])
    if g=='sol': return (a**.95)*np.array([1.08,.93,.74])+np.array([.10,.05,0])*(1-yy)
    if g=='frio': return ((a*.35+L*.65)**1.15)*np.array([.52,.66,.80])
    if g=='dia': return a**.95*np.array([1.02,1,.94])*.95
    if g=='quente': return a**1.1*np.array([1,.82,.66])*.85
    return a
def fundo(nome):
    q=nome.rstrip('~');n,_,g=q.partition('@');im=base(n,g)
    if im is None: print('FALTA',nome);return
    b=np.clip(grade(np.asarray(im),n,g),0,1);out=Image.fromarray((b*255).astype(np.uint8))
    if nome.endswith('~'): out=out.filter(ImageFilter.GaussianBlur(17))
    out.save(D+nome+'.jpg',quality=93)
def recorta(im,tol=26,cor=None,fecha=1):
    a=np.asarray(im.convert('RGB')).astype(int);c=np.array(cor) if cor is not None else np.median(np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]),0)
    m=np.abs(a-c).max(2)<tol;l,k=nd.label(m);bord=set(np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])))-{0};bg=np.isin(l,list(bord));fg=~bg
    fg=nd.binary_opening(fg,iterations=1);l,k=nd.label(fg);
    if k>1: s=nd.sum(fg,l,range(1,k+1));fg=l==(1+int(np.argmax(s)))
    al=nd.gaussian_filter(nd.binary_erosion(fg,iterations=fecha).astype(float),1.0);return a,fg,al
def guarda(a,al,nome,box=None):
    y,x=np.where(al>.3);s=(slice(y.min(),y.max()+1),slice(x.min(),x.max()+1));r=np.dstack([a[s],al[s]*255]).astype(np.uint8);im=Image.fromarray(r,'RGBA');im.thumbnail((900,900));im.save(f'pecas/{nome}.png');print(nome,im.size);return im
def pecas():
    im=ok('violao')
    if im: a,f,al=recorta(im,18);guarda(a,al,'violao')
    im=ok('moletom')
    if im: im.convert('RGB').crop((92,40,258,322)).crop((0,0,166,250)).resize((664,1000),Image.LANCZOS).crop((60,40,604,820)).save('pecas/r_moletom.png')
    im=ok('jeans')
    if im: w,h=im.size;im.convert('RGB').crop((int(w*.24),int(h*.10),int(w*.80),int(h*.92))).resize((640,540)).save('pecas/r_jeans.png')
    im=ok('bomber')
    if im:
        w,h=im.size;b=im.convert('RGB').crop((int(w*.375),int(h*.17),int(w*.625),int(h*.90))).resize((640,1100));b.crop((0,60,640,860)).save('pecas/r_bomber.png')
        a=np.asarray(b.crop((0,60,640,860))).astype(float)/255;L=a.mean(2,keepdims=True);t=np.clip((L*1.5+.28),0,1)*np.array([246,242,232]);Image.fromarray(np.clip(t,0,255).astype(np.uint8)).save('pecas/r_terno.png')
    im=ok('couro')
    if im: w,h=im.size;a=np.asarray(im.convert('RGB').crop((int(w*.335),int(h*.16),int(w*.625),int(h*.80))).resize((640,700))).astype(float);Image.fromarray(np.clip((a-30)*np.array([1.25,.62,.66]),0,255).astype(np.uint8)).save('pecas/r_couro.png')
    elif os.path.exists('pecas/r_bomber.png'):
        a=np.asarray(Image.open('pecas/r_bomber.png')).astype(float);L=a.mean(2,keepdims=True)/255;Image.fromarray(np.clip(L**1.15*np.array([330,62,72]),0,255).astype(np.uint8)).save('pecas/r_couro.png')
    im=ok('corrente')
    if im:   # só a metade de baixo, em U; dentro do laço também é fundo
        a=np.asarray(im.convert('RGB')).astype(float);sat=a.max(2)-a.min(2);m=np.clip((sat-34)/36,0,1);m=nd.grey_closing(m,5)*(nd.gaussian_filter((m>.5).astype(float),6)>.12)
        h,w=m.shape;s=slice(int(h*.52),int(h*.985));c=np.clip(a[s]*np.array([1.22,1.12,.85]),0,255);r=Image.fromarray(np.dstack([c,m[s]*255]).astype(np.uint8),'RGBA');b=r.getbbox();r=r.crop(r.split()[3].point(lambda v:255*(v>90)).getbbox());r.save('pecas/corrente.png');print('corrente',r.size)
        r.save('pecas/corrente_grossa.png')
    im=ok('corrente2')
    if im:
        a=np.asarray(im.convert('RGB')).astype(float);sat=a.max(2)-a.min(2);m=np.clip((sat-30)/36,0,1);h=m.shape[0];s=slice(int(h*.55),h);c=np.clip(a[s]*np.array([1.15,1.08,.9]),0,255);r=Image.fromarray(np.dstack([c,m[s]*255]).astype(np.uint8),'RGBA');r=r.crop(r.split()[3].point(lambda v:255*(v>90)).getbbox());r.thumbnail((900,900));r.save('pecas/corrente_grossa.png');print('grossa',r.size)
    # boné: molde próprio com o tecido real do casaco de ganga, tingido de vermelho
    im=ok('jeans')
    if im:
        w,h=im.size;t=np.asarray(im.convert('RGB').crop((int(w*.32),int(h*.48),int(w*.62),int(h*.72))).resize((1048,600),Image.LANCZOS)).astype(float);L=t.mean(2,keepdims=True);L=L/nd.gaussian_filter(L,(60,60,0))
        yy,xx=np.mgrid[0:600,0:1048];l=1.12-.5*((xx-420)/560)**2-.35*np.clip((yy-250)/300,0,1);c=np.clip(L*l[...,None]*np.array([188,40,44]),0,255).astype(np.uint8)
        m=Image.new('L',(1048,600),0);d=ImageDraw.Draw(m);d.chord((26,30,950,920),180,360,fill=255);d.rectangle((26,450,950,478),fill=255)
        ab=Image.new('L',(1048,600),0);d=ImageDraw.Draw(ab);d.ellipse((520,400,1044,552),fill=255)
        A=np.asarray(m)>0;B=np.asarray(ab)>0;q=np.zeros((600,1048,4),np.uint8);q[...,:3]=c;q[B,:3]=(c[B]*.72).astype(np.uint8);q[A|B,3]=255
        def cont(M,n): return M&~nd.binary_erosion(M,iterations=n)
        tr=cont(A|B,17)|(cont(B,13)&A)
        im=Image.fromarray(q,'RGBA');d=ImageDraw.Draw(im)
        for x0,x1 in((360,620),(200,780)): d.arc((x0,40,x1,920),180,360,fill=(110,18,24,255),width=5)
        d.ellipse((456,18,520,54),fill=(150,28,34,255));q=np.asarray(im).copy();q[tr]=(17,16,20,255);Image.fromarray(q,'RGBA').resize((524,300),Image.LANCZOS).save('pecas/bone.png')
    im=ok('micro')
    if im:
        im=im.convert('RGB');q=im.size[0]/290*4;m=Image.new('L',(im.size[0]*4,im.size[1]*4),0);d=ImageDraw.Draw(m);d.ellipse([v*q for v in(28,66,124,158)],fill=255);d.polygon([(a*q,b*q) for a,b in((92,66),(118,68),(250,21),(262,21),(269,40),(264,53),(140,133),(110,154))],fill=255)
        im.putalpha(m.resize(im.size,Image.LANCZOS));im=im.rotate(-113,expand=True,resample=Image.BICUBIC);im=im.crop(im.split()[3].point(lambda v:255*(v>90)).getbbox());im.save('pecas/micro.png');print('micro',im.size)
    im=ok('oculos2')
    if im:
        im=im.convert('RGB').crop((250,170,980,470));m=Image.new('L',(2920,1200),0);ImageDraw.Draw(m).polygon([(a*4,b*4) for a,b in((26,88),(80,60),(330,76),(618,54),(662,88),(655,165),(630,222),(560,264),(440,276),(388,238),(345,160),(325,150),(306,158),(288,212),(240,280),(150,273),(62,238),(30,170))],fill=255)
        a=np.asarray(im).astype(float);a=np.clip((a-14)*1.25,0,255);im=Image.fromarray(a.astype(np.uint8));im.putalpha(m.resize(im.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)));im=im.crop(im.getbbox());im.save('pecas/oculos.png');print('oculos',im.size)
def desenhadas():
    r=np.random.default_rng(3)
    def cimento(w,h,b=(128,122,114)):
        n=sum(nd.zoom(r.normal(size=(h//s+2,w//s+2)),s,order=1)[:h,:w]*q for s,q in((64,9),(16,6),(4,5),(1,5)));return np.clip(np.array(b)+n[...,None],0,255)
    a=np.zeros((520,2160,4));fl=cimento(2160,330);fl*=np.linspace(1.0,.55,330)[:,None,None];a[190:,:,:3]=fl;a[190:,:,3]=255
    im=Image.fromarray(a.astype(np.uint8),'RGBA');d=ImageDraw.Draw(im)
    for j in range(4):   # mureta de tijolo
        for i in range(-1,22):
            x=i*104+(j%2)*52;t=r.integers(-14,14);d.rectangle((x,100+j*24,x+99,100+j*24+20),fill=(146+t,78+t,52+t,255))
    b=np.asarray(im).copy();m=b[96:196,:,3]==0;b[96:196][m]=(120,110,100,255);im=Image.fromarray(b,'RGBA');d=ImageDraw.Draw(im);d.rectangle((0,86,2160,102),fill=(150,143,134,255));d.line((0,86,2160,86),fill=(17,16,20,255),width=7);d.line((0,196,2160,196),fill=(17,16,20,255),width=6)
    im.save('pecas/laje.png')
    im=Image.new('RGBA',(1300,560),(0,0,0,0));m=Image.new('L',(1300,560),0);d=ImageDraw.Draw(m);d.polygon([(20,170),(1280,170),(1240,230),(1080,330),(930,380),(800,500),(690,545),(560,480),(420,400),(230,340),(70,240)],fill=255)
    t=cimento(1300,560,(116,92,72));t[:215]=cimento(1300,215,(140,134,126));t*=np.linspace(1.15,.45,560)[:,None,None];im.paste(Image.fromarray(np.clip(t,0,255).astype(np.uint8)),(0,0),m);e=np.asarray(m)>0;b=e&~nd.binary_erosion(e,iterations=5);q=np.asarray(im).copy();q[b]=(17,16,20,255);Image.fromarray(q,'RGBA').save('pecas/ilha.png')
if __name__=='__main__':
    import subprocess
    nomes=subprocess.run(['node','-e',"const x=require('./cenas.cjs');const b=new Set();x.K.flat(2).forEach(p=>p&&p.bg&&b.add(p.bg));console.log([...b].join(' '))"],capture_output=True,text=True).stdout.split()
    pecas();desenhadas()
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as e: list(e.map(fundo,[n for n in nomes if n not in('preto','branco','vazio')]+['parasol@sepia','paraii@noite']))
