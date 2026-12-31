import sys,glob
from PIL import Image,ImageDraw
d,o,a,b=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);W=6
fs=[f for f in sorted(glob.glob(d+'/*.jpg')) if '/G' not in f][a:b];w,h=384,216
S=Image.new('RGB',(W*w,(len(fs)+W-1)//W*(h+16)),'#222');D=ImageDraw.Draw(S)
for k,f in enumerate(fs):
    x,y=k%W*w,k//W*(h+16);S.paste(Image.open(f).resize((w,h)),(x,y));D.text((x+4,y+h+2),f.split('/')[-1][:-4],fill='#fff')
S.save(o,quality=90)
