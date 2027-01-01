# foto de perfil: metade menino, metade vilão (python3 perfil.py)
from PIL import Image,ImageDraw,ImageEnhance,ImageFilter
B='../out/vilao/';Z=1024
def cara(f,ox,oy,d,mult):   # centro dos olhos (px) e distância entre eles
    k=262/d;i=Image.open(B+f).convert('RGB');i=i.resize((int(i.width*k),int(i.height*k)),Image.LANCZOS);x,y=int(ox*k-Z/2),int(oy*k-430);i=i.crop((x,y,x+Z,y+Z));i=ImageEnhance.Contrast(i).enhance(1.12)
    return Image.merge('RGB',[c.point(lambda v,m=m:min(255,int(v*m))) for c,m in zip(i.split(),mult)])
a=cara('capa_58.jpg',(710-480)*4,(372-270)*4-8,150,(.62,.84,1.2));b=cara('capa_4.jpg',232*4,(380-270)*4,256,(1.5,.5,.42))
o=b.copy();o.paste(a.crop((0,0,512,Z)),(0,0));d=ImageDraw.Draw(o);d.rectangle((507,0,517,Z),fill='#fff');o.save(B+'perfil.jpg',quality=94)
m=Image.new('L',(Z,Z));ImageDraw.Draw(m).ellipse((0,0,Z,Z),fill=255);p=Image.new('RGB',(1500,Z),'#111');p.paste(o,(0,0),m);p.paste(o.resize((98,98),Image.LANCZOS),(1150,450),m.resize((98,98)));p.save('/tmp/claude-0/s/369791308272/scratchpad/q.jpg')
