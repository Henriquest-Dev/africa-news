# limpa o que sobrou nas peças: tampa furada e marca na fita do presente, matrícula do carro
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
a=np.array(Image.open('pecas/o_presente.png'));k=1108/600;y,x=np.mgrid[0:a.shape[0],0:a.shape[1]]
def poli(P):
    m=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32((np.array(P)-5)*k)],255);return cv2.GaussianBlur(m,(0,0),1.2)/255.
def poe(m,cor):
    m=m[...,None];s=a[...,3:]/255.;n=(cor*m+a[...,:3]*(1-m));a[...,:3]=np.clip(n,0,255);a[...,3]=np.maximum(a[...,3],m[...,0]*255)
g=np.array([14,13,13.])+(8*(1-y/a.shape[0]))[...,None]
t=poli([(236,27),(457,27),(512,178),(290,186),(284,140),(243,120)])*(1-np.clip(a[...,3]/255.,0,1));poe(t,g)
r=np.random.default_rng(1);n=cv2.GaussianBlur(r.normal(size=a.shape[:2]),(0,0),14);n/=n.std()
br=np.array([226,226,228.])+(n*5)[...,None]
poe(poli([(280,186),(530,180),(541,217),(284,226)]),br)
poe(poli([(233,447),(287,434),(262,522),(212,527)]),br*.86)
Image.fromarray(a).save('pecas/o_presente.png')
for f in('v_carro','v_preto'):
    c=np.array(Image.open(f'pecas/{f}.png'));q=1104/880;m=np.zeros(c.shape[:2],np.uint8)
    P=(np.array([(1378,263),(1450,242),(1448,276),(1376,300),(1340,318),(1338,290)])-(615,5))*q;cv2.fillPoly(m,[np.int32(P)],255)
    m=nd.binary_dilation(m>0,iterations=3);l=c[...,:3].copy();l=cv2.inpaint(l,m.astype(np.uint8)*255,7,cv2.INPAINT_TELEA);l=cv2.GaussianBlur(l,(0,0),3);c[m,:3]=l[m]
    p=np.zeros(c.shape[:2],np.uint8);R=(np.array([(1381,266),(1446,247),(1444,270),(1380,289)])-(615,5))*q;cv2.fillPoly(p,[np.int32(R)],255);p=(cv2.GaussianBlur(p,(0,0),1)/255.)[...,None]
    c[...,:3]=(c[...,:3]*(1-p)+(np.array([176,178,172.]) if f=='v_carro' else np.array([90,90,96.]))*p).astype(np.uint8);Image.fromarray(c).save(f'pecas/{f}.png')
S=Image.new('RGB',(1500,560),'#4a7a5a');o=Image.open('pecas/o_presente.png');b=Image.open('pecas/v_carro.png');o.thumbnail((600,600));b.thumbnail((880,600));S.paste(o,(5,5),o);S.paste(b,(615,5),b);S.save('/tmp/claude-0/s/369791308272/scratchpad/ob.jpg')
a=np.array(Image.open('pecas/o_presente.png'));m=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32((np.array([(232,24),(459,24),(514,180),(290,188),(284,140),(243,120)])-5)*k)],255)
h=(m>0)&(a[...,3]<250);al=a[...,3:4]/255.;f=a[...,:3]*al+np.array([15,14,14])*(1-al);a[h,:3]=f[h].astype(np.uint8);a[h,3]=255;Image.fromarray(a).save('pecas/o_presente.png')
