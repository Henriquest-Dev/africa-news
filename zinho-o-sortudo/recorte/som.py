# Alinha a narração ao guião, monta os tempos (tempo.json), a banda sonora e a mistura (mix.wav). python3 som.py
import json,os,sys,re,hashlib,difflib,subprocess,unicodedata
import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));B=os.environ.get('BR',R+'/build/recorte');SR=48000;rng=np.random.default_rng(7)
D=json.load(open(R+'/recorte/roteiro.json'));BL=json.load(open(B+'/blocos.json'))
nz=lambda s:re.sub(r'[^\w]','',unicodedata.normalize('NFC',s).lower())
# 1) tempos de cada palavra. transcrever.py (faster-whisper) deixa n_<id>.json com [[início,fim,palavra]]
T=.35;linhas={};ordem=[];clips=[];mau=[]
CAR=json.load(open(R+'/recorte/caramelo.json'));EX={15:(0,1.0),50:(1,1.5),59:(2,.9),97:(3,1.6)}   # história do Caramelo: entra depois destas linhas
def alinha(txts,f,nome):
    x,sr=sf.read(f+'.wav');W=json.load(open(f+'.json'));x=resample_poly(x,SR//1000,sr//1000) if sr!=SR else x
    tk=[w for t in txts for w in t.split()];s1=[nz(w) for w in tk];s2=[nz(w[2]) for w in W];st=[None]*len(tk);en=[None]*len(tk)
    for op,a0,a1,b0,b1 in difflib.SequenceMatcher(None,s1,s2,autojunk=False).get_opcodes():
        if op=='equal':
            for q in range(a1-a0): st[a0+q],en[a0+q]=W[b0+q][0],W[b0+q][1]
        elif a1>a0:
            if a0==0: b0=max(b0,b1-(a1-a0))   # a indicação de tom lida em voz alta fica de fora
            lo=W[b0][0] if b1>b0 else (W[b0-1][1] if b0 else 0);hi=W[b1-1][1] if b1>b0 else (W[b0][0] if b0<len(W) else len(x)/SR);c=np.cumsum([0]+[len(w)+1 for w in s1[a0:a1]]);c=c/c[-1]
            for q in range(a1-a0): st[a0+q],en[a0+q]=lo+(hi-lo)*c[q],lo+(hi-lo)*c[q+1]
            mau.append((nome,' '.join(s1[a0:a1]),'→',' '.join(s2[b0:b1])))
        else: mau.append((nome,'+',' '.join(s2[b0:b1])))
    rms=np.sqrt(np.mean(x[np.abs(x)>.01]**2));return np.tanh(x*.15/rms*1.1)/1.05,tk,st,en
def poe(id,x,tk,st,en,k,m,pos,corte):   # um trecho da voz passa a ser a linha id do filme
    d=T-pos;c=x[int(pos*SR):int(corte*SR)].copy();f=min(int(.008*SR),len(c)//2);c[:f]*=np.linspace(0,1,f);c[-f:]*=np.linspace(1,0,f);clips.append((T,c))
    ws=[[round(st[k+q]+d,3),round(en[k+q]+d,3),tk[k+q]] for q in range(m)];linhas[id]=dict(id=id,a=ws[0][0]-.05,b=ws[-1][1],ws=ws);ordem.append(id)
cx=alinha(CAR,B+'/caramelo','C');ini=np.cumsum([0]+[len(t.split()) for t in CAR])
for b in BL:
    t=' '.join(D[i][0] for i in b);x,tk,st,en=alinha([D[i][0] for i in b],f"{B}/n_{hashlib.md5(t.encode()).hexdigest()[:10]}",b[0])
    e0=max(0,st[0]-.08);e1=min(len(x)/SR,en[-1]+.28);k=0;pos=e0
    for n,i in enumerate(b):
        m=len(D[i][0].split());ult=n==len(b)-1;fala_f=en[k+m-1];corte=e1 if ult else (fala_f+st[k+m])/2 if st[k+m]>fala_f else st[k+m]
        poe(i,x,tk,st,en,k,m,pos,corte);nat=(st[k+m]-fala_f) if not ult else e1-fala_f;T+=corte-pos+max(0,D[i][1]*(1.0 if ult else .8)-nat);pos=corte;k+=m
        if i in EX:
            q,ps=EX[i];X_,tk_,st_,en_=cx;k0,k1=ini[q],ini[q+1];p0=st_[k0]-min(.12,(st_[k0]-en_[k0-1])/2 if k0 else .08);p1=min(en_[k1-1]+.25,(en_[k1-1]+st_[k1])/2 if k1<len(tk_) else 1e9);T+=.25
            poe(f'C{q}',X_,tk_,st_,en_,k0,k1-k0,p0,p1);T+=p1-p0+ps
DUR=T+2.2;N=int(DUR*SR);json.dump(dict(linhas=[linhas[i] for i in ordem],dur=round(DUR,3)),open(B+'/tempo.json','w'),ensure_ascii=False);print('duração',round(DUR,1),'s; diferenças de texto:',len(mau))
for m in mau: print('  ',*m)
voz=np.zeros(N)
for t,c in clips: p=int(t*SR);voz[p:p+len(c)]+=c[:N-p]
def filt(x,k,fc): return sosfilt(butter(2,fc,k,fs=SR,output='sos'),x)
hz=lambda m:440*2**((m-69)/12)
t_ = lambda n: np.arange(n) / SR
def add(buf, t, x, g=1.0):
    p = int(t * SR); q = max(0, -p); p = max(0, p)
    if p < len(buf) and q < len(x): x = x[q:q + len(buf) - p]; buf[p:p + len(x)] += x * g
def swell(n, a, r): t = t_(n); return np.minimum(1, t / a) * np.minimum(1, (n / SR - t) / r)
def strings(m, d, br=700):
    n = int(d * SR); t = t_(n); y = np.zeros(n)
    for k, det in enumerate((-.09, -.03, .04, .1)): f = hz(m + det) * (1 + .0025 * np.sin(2 * np.pi * (4.6 + k * .3) * t + k)); y += 2 * ((np.cumsum(f) / SR + k * .23) % 1) - 1
    return filt(y, 'low', br) * swell(n, min(1.2, d * .35), min(1.4, d * .35)) * .25
def piano(m, d=2.6):
    n = int(d * SR); t = t_(n); y = sum(np.sin(2 * np.pi * hz(m) * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + k * .9)) / k ** 1.5 for k in range(1, 7)); return y * np.minimum(t / .004, 1) * np.minimum((d - t) / .1, 1) * .5
def drum(f=46, d=.9): n = int(d * SR); t = t_(n); return np.sin(2 * np.pi * (f * t + 2.4 * (1 - np.exp(-t / .05)))) * np.exp(-t / .24) + .25 * filt(rng.normal(size=n), 'low', 500) * np.exp(-t / .06)
def bang(far=1): n = int(.9 * SR); t = t_(n); return filt(rng.normal(size=n), 'low', 1500 if far else 5200) * (np.exp(-t / .035) + .22 * np.exp(-t / .28)) * (1.6 if far else 2)
def rain(n): return filt(rng.normal(size=n), 'band', [900, 7500]) * .5 + filt(rng.normal(size=n), 'low', 420) * .5
def crowd(d):
    n = int(d * SR); x = sum(filt(rng.normal(size=n), 'band', [f, f * 1.35]) * (1 + .5 * np.sin(2 * np.pi * rng.uniform(1, 4) * t_(n) + f)) for f in (420, 700, 1100, 1700, 2600)); return x * swell(n, .5, .9)
def clang(): n = int(1.6 * SR); t = t_(n); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in ((130, .5), (290, .5), (611, .35), (1177, .25), (2010, .15))) * .35 + filt(rng.normal(size=n), 'low', 900) * np.exp(-t / .05)
def verb(x, d=2.2, wet=.28):
    n = int(d * SR); ir = filt(rng.normal(size=n), 'low', 4200) * np.exp(-t_(n) / (d / 5)); ir /= np.sqrt((ir ** 2).sum()); L = len(x) + n; k = 1 << (L - 1).bit_length(); return x + wet * np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(ir, k), k)[:len(x)]
def guitar(m,d=2.2):   # corda dedilhada (Karplus-Strong)
    n=int(d*SR);p=int(SR/hz(m));y=np.zeros(n+p);y[:p]=filt(rng.uniform(-1,1,p),'low',3800)
    for s in range(p,n,p): b=y[s-p:s];y[s:s+p]=.4975*(b+np.roll(b,1))[:len(y[s:s+p])]
    return y[:n]*np.minimum(1,(n-np.arange(n))/(.1*SR))*.9
def hat(d=.06): n=int(d*SR);return filt(rng.normal(size=n),'high',7000)*np.exp(-t_(n)/.018)
def clap(): n=int(.2*SR);return filt(rng.normal(size=n),'band',[900,4200])*np.exp(-t_(n)/.05)
def bass(m,d): n=int(d*SR);t=t_(n);return np.tanh(2*np.sin(2*np.pi*hz(m)*t))*np.minimum(t/.01,1)*np.exp(-t/(d*.7))
def whoosh(d=.5): n=int(d*SR);t=t_(n);return filt(rng.normal(size=n),'band',[500,5000])*np.sin(np.pi*t/d)**2
def riser(d): n=int(d*SR);t=t_(n);return (filt(rng.normal(size=n),'band',[600,6000])*.5+np.sin(2*np.pi*(80*t+60*t*t/d))*.4)*(t/d)**2.2
def boom(): n=int(2.2*SR);t=t_(n);return np.sin(2*np.pi*(34*t+4*(1-np.exp(-t/.08))))*np.exp(-t/.55)
def tique(): n=int(.05*SR);return np.sin(2*np.pi*1900*t_(n))*np.exp(-t_(n)/.008)
mus=np.zeros(N);fx=np.zeros(N)
A=lambda i:linhas[i]['a'];F=lambda i:linhas[i]['b']
def pal(i,w): return next((q[0] for q in linhas[i]['ws'] if nz(q[2]).startswith(w)),A(i))
Am,Fa,C,G,Dm,E_=[45,52,57,60],[41,53,57,60],[48,55,60,64],[43,55,59,62],[38,53,57,62],[40,52,56,59];TEMA=[64,67,69,67,64,62,60,62,64,60]
def cordas(t0,t1,ac,pas=4.8,g=.32,br=700,oit=0):
    t=t0;k=0
    while t<t1-.3:
        d=min(pas,t1-t)
        for m in ac[k%len(ac)]: add(mus,t,strings(m+oit,d+1.2,br),g/2)
        t+=pas;k+=1
def dedil(t0,t1,ac,bpm=76,g=.3,fn=guitar):
    s=60/bpm/2;t=t0;k=0
    while t<t1-.4: a=ac[(k//8)%len(ac)];add(mus,t,fn([a[0],a[2],a[3],a[1]+12,a[3],a[2],a[1]+12,a[2]][k%8]),g*(1.15 if k%8==0 else .8));t+=s;k+=1
def tema(t,g=.4,s=.62,fn=piano,n=10):
    for k,m in enumerate(TEMA[:n]): add(mus,t+k*s,fn(m),g)
def batida(t0,t1,ac,bpm=92,g=1.0,cheia=1):
    b=60/bpm;t=t0;k=0
    while t<t1-.1:
        q=k%8
        if q in(0,3,4+1): add(mus,t,drum(50,.5),.5*g)
        if q in(2,6) and cheia: add(mus,t,clap(),.5*g)
        add(mus,t,hat(),.16*g);add(mus,t+b/4,hat(),.09*g)
        if q in(0,3,6): add(mus,t,bass(ac[(k//8)%len(ac)][0]-12,b*.9),.2*g)
        t+=b/2;k+=1
def chuva(t0,t1,g=.05): n=int((t1-t0)*SR);add(fx,t0,rain(n)*swell(n,.5,.7),g)
def tensao(t0,t1,g=1,bpm=60):
    for m in(33,40,45,46): add(mus,t0,strings(m,max(2.5,t1-t0),380),.42*g)
    t=t0
    while t<t1-.3: add(mus,t,drum(44),.42*g);add(mus,t+.26,drum(40),.26*g);t+=60/bpm
# gancho: show e corte seco
add(fx,0,crowd(max(2,A(1)-.05)),.05);batida(0,A(1)-.1,[Am,Fa],96,.8);cordas(0,A(1)-.1,[Am],6,.3,1200);n0=int((A(1)-.06)*SR);mus[n0:]=0;fx[n0:]=0;add(fx,A(1)-.05,boom(),.6)
chuva(A(2),F(7)+.4);tensao(A(2),A(6),1,56);cordas(A(6),F(7)+1,[Am,Fa],5,.3,600)
for t in(pal(3,'homens'),): add(fx,t,boom(),.45)
add(fx,A(8),whoosh(.9),.35);add(fx,A(8)+.1,boom(),.4)
dedil(A(9),F(15)+.5,[C,Am,Fa,G]);cordas(A(11),F(15)+.8,[C,Am,Fa,G],3.2,.16,900);tema(A(12),.3,.55,guitar)
for q in(.1,.45,.6,1.1): add(fx,pal(11,'tiros')+q,bang(),.09)
cordas(A(16),A(19)-.1,[Am,Fa,Dm,E_],4.6,.34,520);dedil(A(16),A(19)-.4,[Am,Fa,Dm,E_],58,.22,piano)
for q in(0,.24,.48): add(fx,pal(19,'bateram')+q,drum(95,.25),.75)
tensao(A(20),F(22)+.6,.6,46);add(fx,pal(22,'favor'),boom(),.7)
batida(A(23),F(24),[Am,Fa],84,.55,0);add(fx,pal(24,'presente'),whoosh(.4),.3)
add(fx,A(25),clang(),.4);tensao(A(25),A(28),.75,52);batida(A(28),A(31)-.2,[Am,Dm],80,.7);add(fx,pal(30,'pesava'),boom(),.7);add(fx,pal(30,'corrente'),clang(),.12)
cordas(A(31),F(31)+1,[Fa,E_],4,.35,500);dedil(A(32),A(33),[C,G],72,.22,piano);cordas(A(33),A(35),[Am,Dm],4,.35,460);tensao(A(35),A(36),.9,84);cordas(A(36),F(38)+1.2,[Am,Fa,Dm,E_],3.6,.42,800);tema(A(37),.34,.6);add(fx,pal(38,'dívida'),boom(),.7)
add(fx,A(39),whoosh(.6),.35);chuva(A(39),A(45)-.1,.055);tensao(A(39),A(43),.9,72);tensao(A(43),pal(44,'empurrou'),1.1,120);add(fx,max(0,A(41)-.0),tique(),.5);add(fx,A(42),tique(),.5);add(fx,A(43)-.05,riser(max(.6,A(45)-A(43)-.1)),.18)
i=int((A(45)-.14)*SR);j=int((A(45)-.05)*SR);mus[i:]=0;fx[i:]=0;add(fx,A(45)-.12,bang(0),.5);add(fx,A(45)-.1,boom(),.9);n=int(3.6*SR);add(fx,A(45),np.sin(2*np.pi*3150*t_(n))*swell(n,.05,3),.014)
chuva(A(46),F(50)+1.6,.04);add(fx,A(46),bang(),.12);cordas(A(47),F(50)+1.6,[Am,Fa,C,G],4.6,.34,720);tema(A(48),.36,.7);tema(A(50),.34,.72,guitar)
chuva(A(51),A(53),.03);cordas(A(51),A(56)-.3,[Am,Dm,Fa,E_],5.2,.32,480);dedil(A(52),A(53)-.3,[Am,Fa],56,.2,piano);add(fx,pal(55,'pena'),clang(),.35);add(fx,A(56),clang(),.55);add(fx,A(56),boom(),.5)
n=int((F(57)-A(57)+1)*SR);add(fx,A(57),filt(rng.normal(size=n),'low',260)*swell(n,.6,.8),.16);cordas(A(57),A(61),[Dm,Am,Fa],5.4,.3,420)
dedil(A(61),F(65)+.6,[C,Am,Fa,G],64,.26,piano);cordas(A(62),F(65)+1,[C,Am,Fa,G],3.75,.3,900);tema(A(63)+.2,.34,.6,guitar)
dedil(A(66),A(69),[C,G,Am,Fa],84,.3);batida(A(69),F(71)+.2,[C,G,Am,Fa],92,.75);cordas(A(69),F(71)+.6,[C,G,Am,Fa],2.6,.26,1400)
for i in(69,70): add(fx,A(i),riser(1.1),.15)
add(fx,A(72),crowd(max(2,F(72)-A(72))),.03);dedil(A(72),F(73)+.6,[C,Am,Fa,G],68,.24,piano);cordas(A(72),F(73)+1,[C,Am,Fa,G],3.5,.26,900)
batida(A(74),F(76)+.2,[C,G,Am,Fa],96,1);cordas(A(74),F(76)+.6,[C,G,Am,Fa],2.5,.26,1700)
for w in('são','rio','salvador'): add(fx,pal(75,w),boom(),.4);add(fx,pal(75,w),crowd(1.5),.045)
dedil(A(77),F(78)+.8,[Am,Fa],60,.24,piano);cordas(A(77),F(78)+1,[Am,Fa],4.6,.28,520)
add(fx,A(79),boom(),.8);tensao(A(79),A(84),.85,54);add(fx,pal(80,'mensagem'),tique(),.35);add(fx,pal(80,'mensagem')+.1,tique(),.35)
add(fx,A(84),crowd(max(2.2,F(85)-A(84))),.05);add(fx,A(84),riser(1.4),.15);tensao(A(85),A(86),1,70);batida(A(86),pal(86,'e'),[Am,Fa],96,.8)
cordas(A(87),A(89),[Am,Fa,C,G],3.4,.34,800);dedil(A(87),A(89),[Am,Fa,C,G],66,.22,piano);tensao(A(89),F(89)+.2,1,104);add(fx,pal(89,'atirou')-1.2,riser(1.2),.16);add(fx,pal(89,'atirou'),boom(),1)
tensao(A(90),A(92),.7,60);add(fx,pal(90,'viram'),whoosh(.7),.4);cordas(A(92),A(94)-.2,[Am,Dm,E_],4,.38,700);add(fx,pal(93,'algem'),clang(),.18);add(fx,A(93)+.6,crowd(max(2,F(93)-A(93))),.04)
cordas(A(94),A(98),[C,G,Am,Fa],3.4,.4,1500);dedil(A(94),A(98),[C,G,Am,Fa],72,.26,piano);tema(A(95),.42,.62);tema(A(96),.4,.62);add(fx,A(96),crowd(max(3,F(96)-A(96)+1)),.05)
for t in np.arange(A(96),F(96)+.5,60/72): add(mus,t,drum(48),.4)
def uivo(d=1.5):
    n=int(d*SR);t=t_(n);f=np.interp(t,[0,.25*d,.6*d,d],[330,560,590,400])*(1+.008*np.sin(2*np.pi*5.5*t));ph=2*np.pi*np.cumsum(f)/SR;return filt(sum(np.sin(ph*k)/k**1.7 for k in range(1,6)),'low',2200)*np.sin(np.pi*np.minimum(t/d,1))**.8*.5
dedil(A('C0'),F('C0')+.6,[C,G,Am,Fa],88,.32);cordas(A('C0'),F('C0')+.6,[C,G,Am,Fa],3,.16,900);chuva(pal('C0','um')-.1,pal('C0','dividia')-.6,.035);add(fx,pal('C0','uivava')+.35,uivo(),.05)
chuva(A('C1')-1,pal('C1','ficou'),.045);cordas(A('C1'),F('C1')+1.2,[Am,Fa,C,G],4.4,.36,760);tema(pal('C1','deitou'),.36,.7);dedil(pal('C1','ficou')-.2,F('C1')+1,[C,G],60,.22,piano)
cordas(A('C2'),F('C2')+.8,[Am,Fa,Dm,E_],4.8,.32,600);dedil(A('C2'),F('C2')+.6,[Am,Fa,C,G],58,.24,piano);chuva(pal('C2','podia'),pal('C2','podia')+1.8,.04)
cordas(A('C3'),F('C3')+1.2,[C,Am,Fa,G],4.6,.36,900);dedil(A('C3'),F('C3')+1,[C,Am,Fa,G],56,.26,piano);tema(pal('C3','cantou'),.36,.72,guitar);tema(pal('C3','dormiu')-1.4,.3,.75)
dedil(A(98),DUR-.3,[C,G,Am,Fa],80,.32);cordas(A(98),DUR-.2,[C,G,Am,Fa],3,.28,1300);tema(A(101),.32,.6);tema(A(102)+.2,.3,.6,guitar)
# transições leves nos cortes de cena
mus=verb(mus,2.4,.3);fx=verb(fx,2.2,.22);vz=voz+.055*(verb(filt(voz,'high',300),1.0,1)-filt(voz,'high',300))
e=np.convolve(np.abs(voz[::48]),np.ones(180)/180,'same');duck=1-.6*np.clip(np.interp(np.arange(N),np.arange(len(e))*48,np.convolve(e,np.ones(250)/250,'same'))/.045,0,1)
r=lambda x:np.sqrt(np.mean(x**2));mus*=.075/r(mus);mx=vz+mus[:N]*duck*.5+fx[:N]*(.45+.55*duck)*.9;fo=int(1*SR);mx[-fo:]*=np.linspace(1,0,fo);sf.write(B+'/mix_.wav',mx/max(1,np.abs(mx).max()/.97),SR)
subprocess.run(['ffmpeg','-y','-v','error','-i',B+'/mix_.wav','-af','loudnorm=I=-14:TP=-1.2:LRA=11','-ar','48000','-ac','2',B+'/mix.wav'],check=True);print('voz/música dB',round(20*np.log10(r(vz)/r(mus[:N]*duck*.5)),1))
