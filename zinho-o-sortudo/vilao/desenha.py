# transforma fotos 360 e texturas em "desenho realista": planos de cor limpos + traço escuro nas arestas
import cv2,sys,os,numpy as np
def desenha(a,sig=(7,28),linha=.55,sat=1.12):
    b=a
    for _ in range(3): b=cv2.bilateralFilter(b,sig[0],sig[1],sig[0])
    L=cv2.cvtColor(b,cv2.COLOR_BGR2LAB).astype(np.float32);l=L[...,0];n=14;q=np.round(l/255*n)/n*255;L[...,0]=l*.45+q*.55
    for k in(1,2): L[...,k]=128+(L[...,k]-128)*sat
    b=cv2.cvtColor(np.clip(L,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
    g=cv2.cvtColor(cv2.bilateralFilter(a,9,40,9),cv2.COLOR_BGR2GRAY).astype(np.float32);e=cv2.GaussianBlur(g,(0,0),1.0)-cv2.GaussianBlur(g,(0,0),2.4)*1.0
    t=np.clip((-e-1.6)/7,0,1)*linha;return np.clip(b*(1-t[...,None]),0,255).astype(np.uint8)
if __name__=='__main__':
    for f in sys.argv[2:]:
        a=cv2.imread(f,cv2.IMREAD_UNCHANGED);o=sys.argv[1]+'/'+os.path.basename(f)
        if a.shape[2]==4: r=a.copy();r[...,:3]=desenha(a[...,:3],linha=.2)
        else: r=desenha(a) if a.shape[1]>2048 else desenha(a,(5,22),.35,1.1)
        cv2.imwrite(o,r,[cv2.IMWRITE_JPEG_QUALITY,93]);print(o)
