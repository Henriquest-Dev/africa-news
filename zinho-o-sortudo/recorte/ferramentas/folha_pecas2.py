import sys
from PIL import Image,ImageDraw
o,w,cols,*F=sys.argv[1:];w=int(w);cols=int(cols);S=Image.new('RGB',(cols*w,(len(F)+cols-1)//cols*(w+20)),'#3a7a5a');d=ImageDraw.Draw(S)
for k,f in enumerate(F):
    i=Image.open(f'pecas/{f}.png').convert('RGBA');W,H=i.size;i.thumbnail((w-6,w-6));x,y=k%cols*w,k//cols*(w+20);S.paste(i,(x,y),i);d.text((x+4,y+w-2),f'{f} {W}x{H}',fill='#fff')
S.save(o)
