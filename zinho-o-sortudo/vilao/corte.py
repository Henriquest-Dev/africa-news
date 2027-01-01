# encontra onde começa o texto verdadeiro em cada gravação e alinha as palavras ditas com o roteiro
import json,re,unicodedata,difflib,os,wave
from grava import partes,G,O
N=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
def alinha(g):
    P=partes();L=[(k,i,x[0]) for k in G[g] for i,x in enumerate(P[k]['l'])];W=json.load(open(O+f'g{g}.json'))
    T=[(N(w),n) for n,(k,i,t) in enumerate(L) for w in t.split() if N(w)];a=[N(w[2]) for w in W]
    m=difflib.SequenceMatcher(None,[t[0] for t in T],a,autojunk=False);par={}
    for b in m.get_matching_blocks():
        for j in range(b.size): par[b.a+j]=b.b+j
    return L,W,T,par
if __name__=='__main__':
    tot=0
    for g in range(len(G)):
        if not os.path.exists(O+f'g{g}.json'): print(g,'sem transcrição');continue
        L,W,T,par=alinha(g);i0=[k for k in sorted(par) if all(k+j in par and par[k+j]==par[k]+j for j in range(4))][0];p=max(0,par[i0]-i0)
        d=wave.open(O+f'g{g}.wav');D=d.getnframes()/d.getframerate();tot+=D-W[p][0]
        falta=[T[i][0] for i in range(len(T)) if i not in par]
        print(g,'começa',W[p][0],'antes:',' '.join(w[2] for w in W[max(0,p-4):p]),'| 1as:',' '.join(w[2] for w in W[p:p+5]),f'| {D-W[p][0]:.0f}s | diferentes {len(falta)}/{len(T)}',falta[:14])
    print('total',round(tot/60,2),'min')
