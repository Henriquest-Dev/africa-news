# Recorta as peças reais (rembg isnet) → pecas/x_*.png.  python3 recorta.py nome ...
import sys,os,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
from rembg import remove,new_session
S=None
def corta(n,mx=1100):
    global S
    f=next((f'fotos/orig/{n}.{e}' for e in('jpg','JPG','jpeg','png') if os.path.exists(f'fotos/orig/{n}.{e}')),None)
    try: im=Image.open(f);im.load()
    except Exception: print('sem foto',n);return
    o=f'pecas/x_{n}.png'
    if os.path.exists(o): return
    if im.mode in('RGBA','P') and im.convert('RGBA').split()[3].getextrema()[0]<50: r=im.convert('RGBA')
    else:
        S=S or new_session('isnet-general-use');im=im.convert('RGB');im.thumbnail((1500,1500));r=remove(im,session=S,post_process_mask=False)
    r=r.crop(r.split()[3].point(lambda v:255*(v>60)).getbbox());r.thumbnail((mx,mx));r.save(o);print(n,r.size,flush=True)
if __name__=='__main__':
    for n in sys.argv[1:]: corta(n)
