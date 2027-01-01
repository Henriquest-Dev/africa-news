from PIL import Image,ImageDraw,ImageFont,ImageEnhance
B='../out/vilao/';W,H=1280,720;o=Image.new('RGB',(W,H))
def lado(f,cx,mult,sat,x):
    i=Image.open(B+f).convert('RGB').crop(cx).resize((640,720),Image.LANCZOS);i=ImageEnhance.Color(i).enhance(sat);i=ImageEnhance.Contrast(i).enhance(1.18)
    r=[c.point(lambda v,m=m:min(255,int(v*m))) for c,m in zip(i.split(),mult)];o.paste(Image.merge('RGB',r),(x,0))
lado('capa_72.jpg',(560,160,1360,1060),(1.05,1.15,1.35),1.1,0);lado('capa_270.jpg',(440,0,1400,1080),(1.12,1.0,.85),1.25,640)
g=Image.new('L',(1,H));[g.putpixel((0,y),int(max(0,(y-430)/290)*215)) for y in range(H)];o.paste((8,8,14),(0,0),g.resize((W,H)))
d=ImageDraw.Draw(o);d.rectangle((635,0,645,H),fill='#fff')
def t(s,x,y,z,c): d.text((x,y),s,font=ImageFont.truetype('web/Baloo2-ExtraBold.ttf',z),fill=c,anchor='mm',stroke_width=9,stroke_fill='#0c0c12')
t('9 ANOS',320,622,128,'#ffffff');t('O VILÃO',960,622,138,'#ff3b30');o.save(B+'capa.jpg',quality=92)
