import sys,glob
from PIL import Image
d,o=sys.argv[1:3]; n=int(sys.argv[3]) if len(sys.argv)>3 else 6; h=int(sys.argv[4]) if len(sys.argv)>4 else 640
f=sorted(glob.glob(d+'/*.jpg')); ims=[Image.open(x).convert('RGB') for x in f]; ims=[i.resize((h*16//9,h)) for i in ims]
W=Image.new('RGB',(h*16//9*n,h*(-(-len(ims)//n)))); [W.paste(i,(k%n*(h*16//9),k//n*h)) for k,i in enumerate(ims)]; W.save(o)
