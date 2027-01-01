from PIL import Image,ImageDraw,ImageFont,ImageEnhance
B='../out/hades/';W,H=1280,720;o=Image.new('RGB',(W,H))
def lado(f,cx,mult,sat,x):
    i=Image.open(B+f).convert('RGB').crop(cx).resize((640,720),Image.LANCZOS);i=ImageEnhance.Color(i).enhance(sat);i=ImageEnhance.Contrast(i).enhance(1.15)
    r=[c.point(lambda v,m=m:min(255,int(v*m))) for c,m in zip(i.split(),mult)];o.paste(Image.merge('RGB',r),(x,0))
lado('capa_99.jpg',(480,0,1440,1080),(1.02,1,.95),1.15,0);lado('capa_192.jpg',(520,60,1400,1050),(1.12,1.15,1.25),1.3,640)
g=Image.new('L',(1,H));[g.putpixel((0,y),int(max(0,(y-430)/290)*200)) for y in range(H)];o.paste((8,8,14),(0,0),g.resize((W,H)))
d=ImageDraw.Draw(o);d.rectangle((635,0,645,H),fill='#fff')
def t(s,x,y,z,c): d.text((x,y),s,font=ImageFont.truetype('../vilao/web/Baloo2-ExtraBold.ttf',z),fill=c,anchor='mm',stroke_width=9,stroke_fill='#0c0c12')
t('O CÉU',320,618,138,'#ffd84a');t('O INFERNO',960,618,118,'#2ff0d0');o.save(B+'capa.jpg',quality=92)
