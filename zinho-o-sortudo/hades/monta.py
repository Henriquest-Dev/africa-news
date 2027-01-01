# corta cada frase das gravações, junta pela ordem da história e escreve build/vilao/narra.wav + tempo.json
import json,numpy as np,soundfile as sf,sys
from corte import alinha,N
from grava import partes,G,O
SR=24000;P=partes();ALVO=15*60+20;FR={};H=int(.01*SR)
for g in range(len(G)):
    x,_=sf.read(O+f'g{g}.wav');x=x.astype('f4');L,W,T,par=alinha(g)
    e=np.sqrt(np.convolve(x**2,np.ones(H*2)/(H*2),'same'))[::H]
    # só vale o que vem depois das instruções
    i0=[k for k in sorted(par) if all(k+j in par and par[k+j]==par[k]+j for j in range(4))][0];par={k:v for k,v in par.items() if k>=i0 or v>=par[i0]-i0}
    ini=max(0,par[i0]-i0);tt=[None]*len(T)
    for k,v in par.items(): tt[k]=(W[v][0],W[v][1])
    if tt[0] is None: tt[0]=(W[ini][0],W[ini][1])
    if tt[-1] is None: tt[-1]=(W[-1][0],W[-1][1])
    k=0
    while k<len(tt):
        if tt[k] is None:
            b=k
            while tt[b] is None:b+=1
            a0,b0=tt[k-1][1],tt[b][0];n=b-k
            for j in range(n): tt[k+j]=(a0+(b0-a0)*j/n,a0+(b0-a0)*(j+1)/n)
            k=b
        k+=1
    ref=np.percentile(e[int(W[ini][0]*100):],85)
    cut=[max(0,W[ini][0]-.25)]
    idx=[[i for i,t in enumerate(T) if t[1]==n] for n in range(len(L))]
    for n in range(len(L)-1):
        a,b=tt[idx[n][-1]],tt[idx[n+1][0]];lo,hi=int((a[0]+.6*(a[1]-a[0]))*100),int((b[0]+.12)*100);hi=max(hi,lo+8)
        s=e[lo:hi];m=s.min()*1.5+1e-5;run=[q for q in range(len(s)) if s[q]<=m];cut.append((lo+run[len(run)//2])/100)
    cut.append(len(x)/SR)
    for n,(kp,i,t) in enumerate(L):
        a,b=int(cut[n]*100),int(cut[n+1]*100);v=np.where(e[a:b]>ref*.035)[0];a1=(a+max(0,v[0]-6))/100;b1=(a+min(b-a,v[-1]+16))/100
        y=x[int(a1*SR):int(b1*SR)]*(.11/ref);f=int(.02*SR);y[:f]*=np.linspace(0,1,f);y[-f*3:]*=np.linspace(1,0,f*3)
        FR[kp,i]=(y,[(t.split()[j] if 0 else None,round(tt[q][0]-a1,3),round(tt[q][1]-a1,3)) for j,q in enumerate(idx[n])],t,P[kp]['l'][i][1],e[a:b].min()/ref)
seq=[(k,i) for k in range(17) for i in range(len(P[k]['l']))];fala=sum(len(FR[s][0]) for s in seq)/SR;pau=sum(FR[s][3] for s in seq);esc=(ALVO-fala-1.5)/pau;print('fala',round(fala/60,2),'pausas',round(pau,1),'escala',round(esc,2));esc=min(esc,1.66)
buf=[np.zeros(int(.8*SR),'f4')];t=.8;S=[]
for s in seq:
    y,w,tx,p,mn=FR[s];ws=[z for z in tx.split() if N(z)];assert len(ws)==len(w),(tx,len(ws),len(w))
    S.append(dict(p=s[0],i=s[1],t=tx,a=round(t,3),b=round(t+len(y)/SR,3),w=[[z,round(t+max(0,q[1]),3),round(t+max(0.05,q[2]),3)] for z,q in zip(ws,w)]));g=p*esc
    if mn>.12: print('corte ruidoso',s,round(float(mn),2),tx[:50])
    buf+=[y,np.zeros(int(g*SR),'f4')];t+=(len(y)+int(g*SR))/SR
x=np.concatenate(buf);sf.write('../build/hades/voz_crua.wav',np.clip(x,-.98,.98),SR);json.dump(dict(total=round(len(x)/SR,2),l=S),open('../build/hades/tempo.json','w'),ensure_ascii=False);print('total',round(len(x)/SR/60,2),'pico',abs(x).max())
c=0
for s in S:
    r=len(s['w'])/(s['b']-s['a'])
    if r>4.6 or r<1.3: print('ritmo',s['p'],s['i'],round(r,1),s['t'][:60])
import subprocess
subprocess.run(['ffmpeg','-v','error','-y','-i','../build/hades/voz_crua.wav','-ar','48000','../build/hades/voz.wav'],check=True)
