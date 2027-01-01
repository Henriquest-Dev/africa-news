# música original, efeitos e mistura -> build/hades/mix.wav
import json,re,unicodedata,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
src=open('../recorte/som.py').read();i=src.index("def filt(");j=src.index("mus=np.zeros(N)");SR=48000;rng=np.random.default_rng(23)
J=json.load(open('../build/hades/tempo.json'));DUR=J['total'];N=int(DUR*SR);exec(src[i:j])
mus=np.zeros(N);fx=np.zeros(N);i=src.index("Am,Fa,C,G");j=src.index("# gancho: show");exec(src[i:j].replace("linhas[i]","None"))
nz=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
# LN[parte, linha da biblioteca de planos] -> frase da narração onde essa cena aparece
P=[];LN={};NL={};k=0
for l in open('roteiro.txt'):
    l=l.strip()
    if not l: continue
    if l[0]=='#': P.append(0);continue
    p=len(P)-1;NL[p,P[p]]=J['l'][k]
    for r in l.split('|')[2].split():
        m=re.match(r'(\d+)\.(\d+)',r)
        if int(m[1])==p: LN.setdefault((p,int(m[2])),J['l'][k])
    P[p]+=1;k+=1
ini=lambda p:NL[p,0]['a']-.1;fim=lambda p:NL[p,P[p]-1]['b']+.5
def w(p,i,x=None):
    l=LN[p,i]
    if not x: return l['a']
    for q in l['w']:
        if nz(q[0]).startswith(x): return q[1]
    raise KeyError(f'{p}.{i} {x}')
fl=lambda p,i:LN[p,i]['b']
TEMA=[57,60,64,62,60,57,55,57,52,57]   # tema de Hades: sobe, e volta sempre para baixo
def tema(t,g=.32,s=.9,fn=piano,n=8,o=0): [add(mus,t+k*s,fn(m+o),g) for k,m in enumerate(TEMA[:n])]
T0=[Am,Fa,Dm,E_];TR=[Dm,Am,E_,Am];BOM=[C,G,Am,Fa];G_=[Am,E_]
def ruido(a,b,fx0,fx1,g,bl='band'):
    n=int((b-a)*SR);add(fx,a,filt(rng.normal(size=n),bl,[fx0,fx1] if bl=='band' else fx0)*swell(n,min(1.2,(b-a)/3),min(1.2,(b-a)/3)),g)
def vento(a,b,g=.07): n=int((b-a)*SR);add(fx,a,filt(rng.normal(size=n),'band',[220,650])*(.55+.45*np.sin(2*np.pi*.13*t_(n)+1))*swell(n,1.2,1.2),g)
def rio(a,b,g=.05): ruido(a,b,500,1900,g)
def fogo_(a,b,g=.05):
    ruido(a,b,90,420,g)
    for t in np.arange(a,b,.17): add(fx,t+rng.uniform(0,.15),tique()*rng.uniform(.2,1),.05)
def coracao(a,b,g=.5,bpm=52):
    t=a
    while t<b-.4: add(fx,t,drum(52,.34),g);add(fx,t+.27,drum(46,.3),g*.7);t+=60/bpm
def coro(a,b,ac,d=6,g=.16):   # vozes graves "ah"
    t=a;k=0
    while t<b:
        D_=min(d+1,b-t+.8);n=int(D_*SR);x=np.zeros(n)
        for m in(45,52,57,60) if ac[k%len(ac)] is ac[0] else (43,50,55,59):
            f=440*2**((m-69)/12)
            for de in(.996,1.0,1.005): x+=sum(np.sin(2*np.pi*f*de*h*t_(n)+h+rng.uniform(0,6)+.6*np.sin(2*np.pi*4.6*t_(n)))*np.exp(-((f*h-620)/330)**2)+.25*np.sin(2*np.pi*f*de*h*t_(n))*np.exp(-((f*h-1080)/260)**2) for h in range(1,12))
        add(mus,t,x/14*swell(n,1.6,1.6),g);t+=d;k+=1
def passos(a,b,d=.62,g=.12):
    for t in np.arange(a,b,d): add(fx,t,filt(rng.normal(size=int(.09*SR)),'band',[160,900])*np.exp(-t_(int(.09*SR))*45),g)
def trovao(t,g=.7): n=int(3*SR);add(fx,t,clang()[:int(.15*SR)],.15);add(fx,t,filt(rng.normal(size=n),'low',210)*np.exp(-t_(n)*1.3)*(1+.5*np.sin(2*np.pi*5*t_(n))),g*.5);add(fx,t,boom(),g)
def porta(t,d=2.4,g=.16): n=int(d*SR);add(fx,t,filt(rng.normal(size=n),'band',[60,300])*(.5+.5*np.sign(np.sin(2*np.pi*13*t_(n)))*.6)*swell(n,.3,.7),g);add(fx,t+d-.1,boom(),.5)
def rosna(t,d=1.6,g=.12): n=int(d*SR);f=62+8*np.sin(2*np.pi*.9*t_(n));add(fx,t,filt(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*(.6+.4*np.sin(2*np.pi*27*t_(n))),'low',620)*swell(n,.3,.5),g)
def latido(t,g=.3): n=int(.22*SR);f=np.linspace(230,110,n);add(fx,t,filt(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))+rng.normal(size=n)*.6,'band',[130,1300])*np.exp(-t_(n)*13),g)
CENAS=r'''# 0
coro(0,NL[0,1]['a'],G_,5.4,.2);tema(NL[0,0]['a']+.2,.3);add(fx,NL[0,0]['a'],boom(),.7);cordas(NL[0,1]['a'],NL[0,3]['a'],T0,5,.3,700);coro(NL[0,2]['a'],NL[0,4]['a'],G_,5,.24);tensao(NL[0,3]['a'],NL[0,5]['a'],.6,58);add(fx,NL[0,5]['a'],boom(),.8);cordas(NL[0,5]['a'],fim(0),T0,5,.34,760);tema(NL[0,6]['a'],.3,1)
# 1
tensao(ini(1),w(1,4),.7,50);add(fx,w(1,1,'engolia'),riser(1.4),.13);add(fx,w(1,4),whoosh(.9),.4);add(fx,w(1,4)+.7,boom(),.9);coracao(w(1,5),fl(1,10),.42);ruido(w(1,5),fim(1),150,0,.06,'low');cordas(w(1,7),w(1,8)-.1,BOM,4.5,.2,760);tema(w(1,7),.2,1.1);add(fx,w(1,8),whoosh(.6),.3);cordas(w(1,9),fim(1),[Am,Fa],5,.3,700);tema(w(1,10),.3)
# 2
coracao(ini(2),w(2,1)-.2,.35);tensao(w(2,1),w(2,3)-.2,.5,60);add(fx,w(2,2,'pedra'),boom(),.4);dedil(w(2,3),w(2,4,'voce'),BOM,78,.27);coracao(w(2,4,'voce'),w(2,5),.4);ruido(w(2,5),w(2,7),110,0,.22,'low');tensao(w(2,5),w(2,7),1,80);add(fx,w(2,6,'abriu')-1.5,riser(1.5),.18);add(fx,w(2,6,'abriu'),boom(),1);add(fx,w(2,7)+.5,boom(),.5);cordas(w(2,7),fim(2),BOM,5,.34,1000);tema(w(2,7,'viu'),.32,1);vento(w(2,7),fim(2),.03)
# 3
fogo_(ini(3),fim(3),.045);batida(ini(3),w(3,3),[Am,Dm],92,.6);coro(ini(3),w(3,3),G_,5.2,.24);cordas(ini(3),w(3,3),[Am,Dm],5.2,.24,900);add(fx,w(3,2,'atacavam'),clang(),.4);add(fx,w(3,2,'perdiam'),boom(),.9);tensao(w(3,3),w(3,6),.6,58);cordas(w(3,6),fim(3),T0,4.6,.34,640);tema(w(3,6),.3)
# 4
vento(ini(4),fim(4),.07);coro(ini(4),w(4,3),G_,6,.16);add(fx,w(4,0,'bigorna'),clang(),.55);n=int(3*SR);add(fx,w(4,0,'cair'),np.sin(2*np.pi*np.cumsum(np.linspace(900,120,n))/SR)*swell(n,.2,1.5),.05);add(fx,w(4,0,'chao'),boom(),.9);tensao(w(4,2),w(4,3),.5,46)
for t in(w(4,3)+.6,w(4,3)+2.1): add(fx,t,clang(),.1)
add(fx,w(4,4,'corrente'),clang(),.7);cordas(w(4,4,'ele'),w(4,6),[Am,Fa],5.5,.28,700);tema(w(4,5),.26,1,piano,5)
for k in range(6): add(fx,w(4,6)+.2+k*.62,clang(),.22)
add(fx,w(4,7,'raio'),boom(),.5);add(fx,w(4,7,'tridente'),boom(),.5);add(fx,w(4,8,'capacete'),boom(),.6);add(fx,w(4,8,'invisivel'),whoosh(.9),.3);batida(w(4,9),w(4,10)-.2,[Am,Dm],84,.45,0);trovao(w(4,9,'temido'),.4);cordas(w(4,10),fim(4),[E_],5,.28,600)
# 5
fogo_(ini(5),w(5,2),.035);tensao(ini(5),w(5,3),.75,62);add(fx,w(5,1)+.6,whoosh(.9),.3);passos(w(5,1,'atravessou'),w(5,2),.6,.1);coracao(w(5,2),w(5,4),.5,48);add(fx,w(5,4,'foice'),clang(),.35);batida(w(5,5),w(5,6)-.3,[Am,Dm],88,.5);trovao(w(5,5,'raio'),1);dedil(w(5,6),w(5,7)-.2,[C,G],84,.28);cordas(w(5,7),fim(5),[Am,Fa],5,.3,600);tema(w(5,7),.34,.8,piano,6)
# 6
vento(ini(6),fim(6),.04);cordas(ini(6),w(6,2),BOM,5.4,.3,900);tensao(w(6,2),w(6,6),.55,54)
for p,i,x in((6,3,'pedras'),(6,4,'azul'),(6,5,'branca')): add(fx,w(p,i,x),tique(),.3)
rio(w(6,4),w(6,5),.05);add(fx,w(6,6,'mao'),boom(),1);coro(w(6,6),w(6,8),G_,6,.24);tema(w(6,7),.3,1);tensao(w(6,8),w(6,9),.7,60);cordas(w(6,9),fim(6),T0,4.8,.38,800);add(fx,w(6,10),boom(),.5);passos(w(6,11),fim(6),.7,.14);tema(w(6,9),.33)
# 7
vento(ini(7),w(7,7),.05);passos(w(7,0),w(7,3),.72,.08);cordas(ini(7),w(7,3),TR,6,.24,620);tema(w(7,2,'primeiro'),.26,1.5,piano,6);coracao(w(7,3),w(7,7),.34,50);tensao(w(7,6),w(7,7),.6,48);porta(w(7,7,'empurrou'),2.6);coro(w(7,7,'empurrou')+1,fim(7),G_,5.4,.34);cordas(w(7,8),fim(7),T0,5,.3,700);add(fx,w(7,8,'rosto'),boom(),.7)
# 8
cordas(ini(8),w(8,2),[Am,Fa],5,.26,620);batida(w(8,2),w(8,6),[Am,Dm,Fa,E_],86,.5);dedil(w(8,2),w(8,6),[Am,Dm,Fa,E_],86,.14,piano);rio(w(8,3),w(8,4),.07);add(fx,w(8,3,'moeda'),sum(np.sin(2*np.pi*f*t_(int(.7*SR)))for f in(2950,4180))*np.exp(-t_(int(.7*SR))*7),.05);rosna(w(8,4)+.2,2);latido(w(8,4,'sair')-.3);latido(w(8,4,'sair')+.05);add(fx,w(8,5,'juizes'),boom(),.5);trovao(w(8,6,'zeus'),.4);rio(w(8,6,'poseidon'),w(8,7),.12);coro(w(8,7),fim(8),[Fa,Am],5.5,.26);cordas(w(8,7),fim(8),[Fa,C,Am,E_],5,.34,900);add(fx,w(8,9,'medo'),boom(),.6)
# 9
vento(ini(9),fim(9),.06);tensao(ini(9),w(9,3),.55,46);add(fx,w(9,1,'chave'),clang(),.3);coracao(w(9,3),w(9,4),.5,46);rio(w(9,4,'agora'),w(9,5),.06);fogo_(w(9,5),w(9,6),.08);coro(w(9,4),w(9,6),G_,6,.2);cordas(w(9,7),fim(9),T0,5.6,.34,640);tema(w(9,7),.32,1.05);tema(w(9,9,'trabalho'),.3);add(fx,w(9,10,'preso'),boom(),.7)
# 10
dedil(w(10,1),w(10,3),BOM,80,.3);cordas(w(10,1),w(10,3),BOM,4.6,.2,1100);tensao(w(10,3),w(10,5),.45,57);add(fx,w(10,4),boom(),.5);add(fx,w(10,5,'todo'),crowd(2.2),.1);passos(w(10,6),w(10,7),.6,.1)
for q in(0,.35,.7): add(fx,w(10,7)+.3+q,drum(85,.25),.5)
cordas(w(10,8),fim(10),[Am,Fa,Dm,E_],5.4,.32,560);tema(w(10,8),.33,1.05)
# 11
vento(ini(11),w(11,6),.02);dedil(w(11,0),w(11,4),BOM,72,.3);cordas(w(11,1),w(11,4),BOM,5,.2,1100)
for t in np.arange(w(11,1),w(11,3),1.35): f=rng.uniform(2600,3600);n=int(.13*SR);add(fx,t+rng.uniform(0,.5),np.sin(2*np.pi*np.cumsum(f+500*np.sin(2*np.pi*22*t_(n)))/SR)*swell(n,.02,.06),.03)
tensao(w(11,4),w(11,6),.6,55);ruido(w(11,6),w(11,7),100,0,.3,'low');add(fx,w(11,6)+.2,boom(),1);coro(w(11,6),w(11,7)+.5,G_,4,.34);coracao(w(11,8),fl(11,9),.42,50);cordas(w(11,8),fim(11),[Am,E_],6,.3,520);add(fx,w(11,9,'cronos'),boom(),.9)
# 12
vento(ini(12),w(12,3),.11);cordas(ini(12),w(12,3),[Am,Dm,E_],6,.3,560);tema(w(12,2),.28,1.2);cordas(w(12,4),w(12,7),[Dm,Am],5.5,.24,620);add(fx,w(12,5,'sair'),boom(),.4);porta(w(12,8,'abriu')-.6,2);tensao(w(12,9),w(12,11),.5,52);add(fx,w(12,10,'volta'),boom(),.5)
for k in range(6): add(fx,w(12,12)+k*.16,tique(),.3)
dedil(w(12,12,'seis')+.8,fim(12),BOM,76,.28);cordas(w(12,12),fim(12),BOM,5,.3,1000);coro(w(12,13),fim(12),[Fa,Am],5,.2)
# 13
for k,m in enumerate([69,72,76,74,72,69,67,69,64,67,69,72]*4): add(mus,w(13,3)+.3+k*.62,guitar(m),.36*(w(13,3)+.3+k*.62<w(13,6)-.4))
cordas(w(13,4),w(13,6),[Am,Fa,C,G],5,.26,900);tensao(w(13,7),w(13,8),.75,64);passos(w(13,7),w(13,8)-.3,.62,.1);add(fx,w(13,8),boom(),.9);cordas(w(13,9),fim(13),[Am,Fa,E_],5.4,.33,620);tema(w(13,9),.33,1)
# 14
batida(ini(14),w(14,3)-.2,[Am,Fa],94,.5);tensao(w(14,3),w(14,4),.8,60);dedil(w(14,4),w(14,6)-.2,[Am,E_],88,.24,piano);add(fx,w(14,6),boom(),.7);ruido(w(14,7,'pedra'),w(14,8)-.3,120,500,.13);coro(w(14,6),w(14,8),G_,5,.24);trovao(w(14,8,'raio'),.5);rio(w(14,8,'onda')-.2,w(14,8,'onda')+1,.14);add(fx,w(14,8,'cadeira'),boom(),.6);add(fx,w(14,9,'arrancou'),clang(),.3);add(fx,w(14,9,'arrancou'),boom(),.6);dedil(w(14,10),fim(14),[Am,E_,Am],84,.26);cordas(w(14,10),fim(14),[Am,E_],5,.18,800)
# 15
vento(ini(15),w(15,2),.06);cordas(ini(15),w(15,3),TR,5.6,.3,680);ruido(w(15,1,'racharam'),w(15,1,'racharam')+1.5,90,0,.25,'low');rio(w(15,2),w(15,3),.06);tensao(w(15,3),w(15,4),.5,58);cordas(w(15,4),fim(15),BOM,4.8,.42,1100);coro(w(15,5),fim(15),[Fa,Am],5,.34);batida(w(15,5),fim(15)-.4,[Am,Fa,C,G],78,.42,0);tema(w(15,4),.34,.85,piano,10);add(fx,w(15,6,'todas'),boom(),.9)
# 16
vento(ini(16),w(16,2),.035);passos(w(16,0),w(16,1),.9,.07);cordas(w(16,1),w(16,5),[Am,Fa,C,G],5.6,.3,760);tema(w(16,2),.3,1.1);add(fx,w(16,4,'nao'),boom(),.3);cordas(w(16,5),DUR-.6,BOM,5,.38,1100);dedil(w(16,7),DUR-2,BOM,66,.22,piano);coro(w(16,8),DUR-.6,[Fa,Am],5.4,.24);add(fx,w(16,6,'preta'),boom(),.5)
for k,m in enumerate([57,60,64,67,64,69,67,72]): add(mus,w(16,8)+k*.8,guitar(m),.3)
'''
sem=[]
for L_ in CENAS.split('\n'):
    if not L_.strip() or L_[0]=='#': continue
    for c in ([L_] if L_.startswith('for') else L_.split(';')):
        try: exec(c)
        except Exception as e: sem.append((c[:70],repr(e)[:60]))
print(len(sem),'sons sem frase:');[print(' ',*x) for x in sem]
v,s=sf.read('../build/hades/voz.wav');v=v if v.ndim==1 else v.mean(1);voz=np.zeros(N);voz[:min(N,len(v))]=v[:N]
voz*=.13/np.sqrt(np.mean(voz[np.abs(voz)>.008]**2))
duck=sosfilt(butter(1,2.2,'low',fs=SR,output='sos'),(np.abs(voz)>.02).astype(float)).clip(0,1);d=1-.5*np.minimum(1,duck*1.5)
mus=verb(mus);mus*=.052/np.sqrt(np.mean(mus**2));mus=np.tanh(mus*3)/3;fx=verb(fx,1.6,.2);fx=np.tanh(fx*.7)/1.4
L=voz+mus*d+fx*.8*(1-.3*duck);S=np.roll(mus,int(.011*SR))*d;x=np.stack([L+.16*S,L-.16*S],1);f=int(1.4*SR);x[-f:]*=np.linspace(1,0,f)[:,None]
pk=np.abs(x).max();x=np.tanh(x/max(pk*.62,.5)*1.05)*.82;sf.write('../build/hades/mix.wav',x.astype('f4'),SR);print('ok',round(DUR,1),'pico',round(float(pk),2),'voz/musica',round(20*np.log10(np.sqrt(np.mean(voz**2))/np.sqrt(np.mean((mus*d)**2))),1),'voz/efeitos',round(20*np.log10(np.sqrt(np.mean(voz**2))/np.sqrt(np.mean((fx*.8)**2))),1),'nan',np.isnan(x).any())
