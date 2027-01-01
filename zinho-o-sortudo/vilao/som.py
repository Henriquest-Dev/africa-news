# música original, efeitos e mistura -> build/vilao/mix.wav
import json,re,sys,unicodedata,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
src=open('../recorte/som.py').read();i=src.index("def filt(");j=src.index("mus=np.zeros(N)");SR=48000;rng=np.random.default_rng(11)
J=json.load(open('../build/vilao/tempo.json'));DUR=J['dur']+1.2;N=int(DUR*SR);exec(src[i:j])
mus=np.zeros(N);fx=np.zeros(N);i=src.index("Am,Fa,C,G");j=src.index("# gancho: show");exec(src[i:j].replace("linhas[i]","None"))
nz=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
LN={(l['p'],l['i']):l for l in J['l']};ini=lambda p:LN[p,0]['a']-.1;fim=lambda p:max(l['b'] for k,l in LN.items() if k[0]==p)+.6
def w(p,i,x=None): l=LN[p,i];return next((q[1] for q in l['w'] if x and nz(q[0]).startswith(x)),l['a'])
TEMA=[64,60,62,59,60,57,59,56,57,52]   # tema do vilão: desce sempre
def t2(t,g=.34,s=.85,fn=piano,n=8,o=0): [add(mus,t+k*s,fn(m+o),g) for k,m in enumerate(TEMA[:n])]
T0=[Am,E_,Fa,Dm];TR=[Am,Fa,Dm,E_];BOM=[C,G,Am,Fa]
# 0 abertura: multidão e tema
add(fx,0,crowd(w(0,2)+.4),.03);cordas(0,fim(0),T0,5,.3,700);t2(.6,.3);add(fx,w(0,4,'destruiu'),boom(),.7);add(fx,w(0,5),whoosh(.7),.25);t2(w(0,6),.3,.9,piano,6);add(fx,w(0,7),boom(),.45)
# 1 infância: violão
dedil(ini(1),w(1,7),BOM,66,.27);cordas(w(1,2),w(1,7),BOM,4.6,.13,900);tensao(w(1,7),fim(1),.8,60);add(fx,w(1,7,'sete'),clang(),.7);add(fx,w(1,7,'sete')+.05,boom(),.7)
for k in range(3): add(fx,w(1,1,'pinga')+k*.9,tique(),.07)
# 2 papel
cordas(ini(2),fim(2),TR,5,.3,520);dedil(w(2,2),w(2,5),[Am,Dm],56,.17,piano)
for q in(0,.26,.52): add(fx,w(2,2,'apareceu')+q,drum(95,.22),.6)
add(fx,w(2,5,'assinou'),boom(),.55);add(fx,w(2,8,'limpou'),boom(),.55)
# 3 queda
chuva(ini(3),w(3,2)-.2,.06);cordas(ini(3),fim(3),[Am,Dm,Fa,E_],5.2,.3,560);t2(w(3,4),.3);t2(w(3,6),.28,.95,guitar,8);add(fx,w(3,10,'frio'),boom(),.6)
# 4 corredor: quase silêncio, monitor
cordas(ini(4),w(4,9),[Am,Fa],6.5,.2,420)
t=w(4,1)
while t<w(4,9): add(fx,t,np.sin(2*np.pi*880*t_(int(.09*SR)))*.5,.045);t+=1.15
add(fx,w(4,9),np.sin(2*np.pi*880*t_(int(2.6*SR)))*swell(int(2.6*SR),.02,1.6),.022);t2(w(4,7),.32,.95,piano,8);cordas(w(4,10),fim(4),T0,4.6,.36,620);add(fx,w(4,12,'quente'),boom(),.6)
# 5 espelho: nasce a batida
tensao(ini(5),w(5,2),.5,54);batida(w(5,2),w(5,6),[Am,Dm],84,.42,0);cordas(w(5,2),w(5,6),[Am,Dm],5,.2,700);batida(w(5,6),fim(5),[Am,Fa],92,.55);cordas(w(5,6),fim(5),[Am,Fa],5,.2,900)
for x in('sorriso','pena','humildade'): add(fx,w(5,2,x),tique(),.28)
# 16 mesa dos ricos
batida(ini(16),w(16,6),[Dm,Am,Fa,E_],88,.45);dedil(ini(16),w(16,6),[Dm,Am,Fa,E_],88,.12,piano);tensao(w(16,6),w(16,9),.7,58);add(fx,w(16,7),boom(),.45);add(fx,w(16,9),whoosh(.6),.3)
# 6 bento
dedil(ini(6),w(6,5),BOM,74,.26);cordas(w(6,3),w(6,5),BOM,4,.14,900);tensao(w(6,5),w(6,8),.7,52);add(fx,w(6,8,'registrado'),boom(),.6);cordas(w(6,8),fim(6),TR,4.6,.32,640);t2(w(6,10,'passou'),.3);add(fx,w(6,12,'palma'),boom(),.4)
# 7 ferraz: vingança
batida(ini(7),w(7,3),[Am,Fa],94,.55);cordas(ini(7),w(7,4),[Am,Fa],5,.2,900);t2(w(7,4),.3,.9);batida(w(7,5),w(7,8),[Dm,Am],86,.38,0);cordas(w(7,5),w(7,8),[Dm,Am],5,.22,640);tensao(w(7,8),w(7,12),.95,66);add(fx,w(7,10),boom(),.55);k=w(7,12,'maquina');add(fx,max(0,k-1.6),riser(1.5),.16);add(fx,k,boom(),1.0);add(fx,k,clang(),.45);cordas(w(7,13),fim(7),[E_],5,.3,500)
# 8 clara
dedil(w(8,1),w(8,6),BOM,70,.27);cordas(w(8,2),w(8,7),BOM,4.4,.17,1000);t2(w(8,4),.22,.7,guitar,6,3);tensao(w(8,7),fim(8),.8,54);add(fx,w(8,7),boom(),.45)
# 17 jantar
dedil(ini(17),w(17,3),[C,Am,Fa,G],84,.25);tensao(w(17,4),w(17,5),.8,58);add(fx,w(17,4,'quatrocentas'),boom(),.7);dedil(w(17,5),w(17,6),[C,G],84,.2);cordas(w(17,6),fim(17),[Am,E_],4.5,.28,520)
for q in(0,.5): add(fx,w(17,3,'tocou')+q,sum(np.sin(2*np.pi*f*t_(int(.4*SR))) for f in(1320,1660))*swell(int(.4*SR),.01,.1)*.5,.06)
# 9 medo
batida(ini(9),w(9,7),[Am,Dm,Fa,E_],96,.6);cordas(ini(9),w(9,7),[Am,Dm,Fa,E_],5,.2,900);add(fx,w(9,2,'briga'),crowd(2),.08)
for x in('remedio','seguranca','eleicao'): add(fx,w(9,5,x),drum(60,.6),.7)
cordas(w(9,7),fim(9),[Fa,G,Am,E_],4.8,.28,900);add(fx,w(9,7),crowd(3.4),.045);t2(w(9,10),.3)
# 18 antónio
dedil(ini(18),w(18,2),[C,G,Am],70,.24);tensao(w(18,2),w(18,4),.95,84);add(fx,w(18,3,'quebraram'),clang(),.5);add(fx,w(18,3,'quebraram')+.1,bang(),.3);add(fx,w(18,3),crowd(5),.09);cordas(w(18,4),w(18,8)-.1,TR,4.8,.3,600);t2(w(18,5),.33);add(fx,w(18,8),tique(),.5);add(fx,w(18,8),boom(),.5)
# 10 o menino
n=int((fim(10)-ini(10))*SR);add(fx,ini(10),filt(rng.normal(size=n),'low',300)*swell(n,1,1),.05);tensao(w(10,1),w(10,3),.5,50);t2(w(10,4),.3,1.0);cordas(w(10,6),w(10,10)-.35,[Am,Fa,Dm,E_],5.5,.26,560)
t=w(10,8)
while t<w(10,10)-.4: add(fx,t,tique(),.13);t+=1
add(fx,w(10,10),boom(),.9);cordas(w(10,11),fim(10),T0,4,.4,760);t2(w(10,11),.36,.75)
# 11 renata
batida(ini(11),w(11,5),[Dm,Am],90,.42,0);cordas(ini(11),w(11,5),[Dm,Am],5,.2,700);tensao(w(11,5),w(11,7),.85,64);add(fx,w(11,5,'mentira'),boom(),.55);cordas(w(11,7),fim(11),[Fa,E_],4,.28,800)
n=int(3*SR);cl=sum(np.roll(np.pad(clap(),(0,n-int(.2*SR))),int(rng.uniform(0,2.6)*SR))*rng.uniform(.3,1) for _ in range(150));add(fx,w(11,8),cl*swell(n,.3,1.2),.05)
# 19 túmulo
n=int((fim(19)-ini(19))*SR);add(fx,ini(19),filt(rng.normal(size=n),'band',[250,700])*(.6+.4*np.sin(2*np.pi*.17*t_(n)))*swell(n,1.5,1.5),.06);t2(w(19,1),.3,1.1);cordas(w(19,2),fim(19),[Am,Fa,Dm,E_],6,.24,480);t2(w(19,5),.3,1.0,piano,6);add(fx,w(19,6,'treinando'),boom(),.4)
# 12 téo
dedil(ini(12),w(12,4),[C,Am,Fa,G],72,.22);tensao(w(12,4),w(12,6),.6,52);add(fx,w(12,5,'sorriu'),boom(),.5);t2(w(12,5),.3,.7);k=w(12,6);cordas(k,fim(12),[Am,E_],4,.4,700);add(fx,w(12,6,'igual'),boom(),.95)
# 13
cordas(ini(13),fim(13),[Am,Fa,Dm,E_],5.4,.3,600);t2(w(13,1),.28,.95);t2(w(13,4),.34,1.0,guitar);add(fx,w(13,1,'papel'),boom(),.4);t2(w(13,7),.32,.9,piano,10,0)
# 14
batida(ini(14),w(14,1)-.2,[Am,Fa],96,.55);cordas(ini(14),w(14,1)-.2,[Am,Fa],4,.24,1000);add(fx,w(14,2),boom(),.8);tensao(w(14,3),w(14,4),.6,60);add(fx,w(14,4),crowd(fim(14)-w(14,4)),.035);cordas(w(14,4),fim(14),[Am,Fa,C,G],4.6,.4,1100);batida(w(14,7),fim(14)-.6,[Am,Fa,C,G],80,.45,0);t2(w(14,5),.34,.8);add(fx,w(14,8,'agradece'),boom(),.9)
# 15
add(fx,ini(15),clang(),.5);cordas(w(15,1),w(15,5)-.2,[Fa,C,G,Am],5.4,.22,720);t2(w(15,1),.28,1.0,guitar,8);add(fx,w(15,5)+.1,boom(),.25);t2(w(15,5,'casa')+.5,.34,1.0,piano,4);dedil(w(15,6),DUR-2.5,[Am,Fa,C,G],62,.22,piano);cordas(w(15,7),DUR-1,[Am,Fa,C,G],4.8,.3,1000)
for k,m in enumerate([60,62,64,67,64,69,67,72]): add(mus,w(15,8,'alguem')+k*.8,piano(m),.32)
for k,m in enumerate([64,67,69,72,71,67,64,60]): add(mus,w(15,10)+k*.9,guitar(m),.3)
v,s=sf.read('../build/vilao/narra.wav');v=resample_poly(v,2,1);voz=np.zeros(N);voz[:len(v)]=v[:N]
# voz: presença e calor, sem apertar demais
voz=voz+.22*filt(voz,'band',[2600,6500])-.25*filt(voz,'low',95);e=np.sqrt(sosfilt(butter(1,7,'low',fs=SR,output='sos'),voz**2).clip(0));voz*=1/np.maximum(1,(e/.09))**.42;voz*=.13/np.sqrt(np.mean(voz[np.abs(voz)>.008]**2))
duck=sosfilt(butter(1,2.2,'low',fs=SR,output='sos'),(np.abs(voz)>.02).astype(float)).clip(0,1);d=1-.52*np.minimum(1,duck*1.5)
mus=verb(mus);mus*=.052/np.sqrt(np.mean(mus**2));mus=np.tanh(mus*3)/3;fx=verb(fx,1.4,.18);fx=np.tanh(fx*1.4*.5)/1.4
L=voz+mus*d+fx*.8*(1-.25*duck);S=np.roll(mus,int(.011*SR))*d;x=np.stack([L+.16*S,L-.16*S],1);f=int(1.6*SR);x[-f:]*=np.linspace(1,0,f)[:,None]
pk=np.abs(x).max();x=np.tanh(x/max(pk*.62,.5)*1.05)*.82;sf.write('../build/vilao/mix.wav',x.astype('f4'),SR);print('ok',round(DUR,1),'voz/musica dB',round(20*np.log10(np.sqrt(np.mean(voz**2))/np.sqrt(np.mean((mus*d)**2))),1))
