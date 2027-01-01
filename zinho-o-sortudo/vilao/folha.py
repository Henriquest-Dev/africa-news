import sys,glob,os
from PIL import Image,ImageDraw
a,b,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];F=[f'../out/vilao/prev/{i:03d}.jpg' for i in range(a,b)];W=4
S=Image.new('RGB',(W*480,-(-len(F)//W)*290));d=ImageDraw.Draw(S)
for k,f in enumerate(F):
    if os.path.exists(f): S.paste(Image.open(f).resize((478,269)),(k%W*480,k//W*290))
    d.text((k%W*480+4,k//W*290+272),f[-7:-4],fill='#ff0')
S.save(o,quality=88)
