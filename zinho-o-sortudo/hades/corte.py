# alinha as palavras ditas com o guião
import json,re,unicodedata,difflib
from grava import partes,G,O
N=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
def alinha(g):
    P=partes();L=[(k,i,x[0]) for k in G[g] for i,x in enumerate(P[k]['l'])];W=json.load(open(O+f'g{g}.json'))
    T=[(N(w),n) for n,(k,i,t) in enumerate(L) for w in t.split() if N(w)];a=[N(w[2]) for w in W]
    m=difflib.SequenceMatcher(None,[t[0] for t in T],a,autojunk=False);par={}
    for b in m.get_matching_blocks():
        for j in range(b.size): par[b.a+j]=b.b+j
    return L,W,T,par
