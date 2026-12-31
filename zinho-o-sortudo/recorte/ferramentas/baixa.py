import json,subprocess,re,html,os,time,urllib.parse,sys
from cat import page,UA
J={k:v for f in('lista-commons.json',) for k,v in json.load(open(f)).items()}
O='/home/user/africa-news/zinho-o-sortudo/recorte/fotos/orig'; os.makedirs(O,exist_ok=True)
SEL=dict(salvador=('Elevador Lacerda',40),bone2=('Baseball caps',20),parai=('Paraisópolis (São Paulo)',16),paraii=('Paraisópolis (São Paulo)',17),parasol=('Paraisópolis (São Paulo)',9),lotze=('Paraisópolis (São Paulo)',18),
 beco=('Slums in São Paulo',58),beco2=('Slums in São Paulo',59),sanremo=('Slums in São Paulo',23),jaq=('Slums in São Paulo',55),carro=('Night in São Paulo',14),onibus=('Night in São Paulo',22),
 cela=('Prison cells',34),cela2=('Prison cells',36),galeria=('Prison cell blocks',29),galeria2=('Prison cell blocks',14),
 ponte=('Ponte Octávio Frias de Oliveira',0),ponted=('Ponte Octávio Frias de Oliveira',10),paulista=('Avenida Paulista at night',6),paulista2=('Avenida Paulista at night',18),
 rio=('Rocinha',3),rocinha=('Rocinha',10),palco=('Concert stages',38),palco2=('Concert stages',37),palco3=('Concert stages',41),plateia=('Concert stages',51),plateia2=('Concert stages',52),plateia3=('Concert stages',35),
 corrente=('Gold chains',35),corrente2=('Gold chains',67),corrente3=('Gold chains',42),moletom=('Hoodies',0),jeans=('Denim jackets',0),bomber=('Leather jackets',37),couro=('Leather jackets',31),
 estudio=('Recording studios',52),estudio2=('Recording studios',30),bone=('Baseball caps',0),violao=('Classical guitars',45),micro=('Microphones',1),
 casa=('Living rooms in Brazil',2),casa2=('Living rooms in Brazil',1),camarim=('Dressing rooms',4),cemit=('Cemitério da Consolação',5),cemit2=('Cemitério da Consolação',11),cova=('Cemitério da Consolação',17),
 oculos=('Sunglasses',52),oculos2=('Sunglasses',28),aula=('Classrooms in Brazil',14),anhang=('Viaduto do Chá',13),teatro=('Night in São Paulo',3))
C={}; cp=O+'/../creditos.json'
if os.path.exists(cp): C=json.load(open(cp))
for n,(c,i) in SEL.items():
    if n in C and os.path.exists(f'{O}/{C[n]["arq"]}'): continue
    f=J[c]['F'][i]; ext=f['f'].rsplit('.',1)[1].lower()
    st,b=page('https://commons.wikimedia.org/wiki/'+urllib.parse.quote(f['f']))
    lic=re.search(r'class="licensetpl(?:_|&#95;)short"[^>]*>([^<]+)',b); aut=re.search(r'id="fileinfotpl(?:_|&#95;)aut"[^>]*>.*?</td>\s*<td[^>]*>(.*?)</td>',b,re.S)
    U=[html.unescape(x) for x in dict.fromkeys(re.findall(r'https://thumb\.wikimedia\.org/[^"\s,]+',b))]
    U=[(int(m[1]),x) for x in U if (m:=re.search(r'/(\d+)px-',x)) and 500<=int(m[1])<=1920]
    u=max(U)[1] if U else None
    if u is None and f['w']<1000: u=re.search(r'https://upload[^"\s]+',b); u=u and html.unescape(u[0])
    if not u: print('SEM URL',n,st,flush=True); continue
    r=subprocess.run(['curl','-s','-m','60','-A',UA,'-o',f'{O}/{n}.{ext}','-w','%{http_code}',u],capture_output=True,text=True).stdout
    C[n]=dict(arq=f'{n}.{ext}',ficheiro=urllib.parse.unquote(f['f'][5:]),autor=html.unescape(re.sub(r'<[^>]+>|\s+',' ',aut[1])).strip()[:90] if aut else '?',licenca=lic[1] if lic else '?')
    if r!='200': print('ERRO',n,r,flush=True); C.pop(n)
    else: print(n,max(U)[0] if U else 0,C[n]['licenca'],'|',C[n]['autor'][:40],os.path.getsize(f'{O}/{n}.{ext}')//1000,flush=True)
    json.dump(C,open(cp,'w'),ensure_ascii=False,indent=1); time.sleep(5)
