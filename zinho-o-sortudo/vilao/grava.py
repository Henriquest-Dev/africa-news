# grava a narração por grupos de partes. A chave fica só no cabeçalho temporário, fora do repositório.
import sys,os,json
sys.path.insert(0,os.environ.get('VOZ','/tmp/claude-0/s/369791308272/scratchpad/g'));from voz import pede
from concurrent.futures import ThreadPoolExecutor
O='../build/vilao/voz/';G=[[0,1],[2,3],[4],[5,6],[7],[8,9],[10],[11,12],[13],[14,15],[16],[17],[18],[19]]
ORDEM=[0,1,2,3,4,5,16,6,7,8,17,9,18,10,11,19,12,13,14,15]
def partes():
    P=[]
    for l in open('roteiro.txt'):
        l=l.strip()
        if not l: continue
        if l[0]=='#': P.append(dict(tom=l.split('|')[2].strip(),l=[]))
        else: a,b=l.rsplit('|',1);P[-1]['l'].append((a.strip(),float(b)))
    return P
E='''Narre como um ator brasileiro que conta uma história real a uma só pessoa, de madrugada, voz grave e humana, ritmo natural, tom %s:'''
def um(g,mod=None):
    P=partes();f=O+f'g{g}.wav'
    if os.path.exists(f): return
    t='\n\n'.join(' '.join(x[0] for x in P[k]['l']) for k in G[g]);tom='; depois, '.join(P[k]['tom'] for k in G[g])
    for m in([mod] if mod else ['gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts']):
        r=pede(t,f,m,'Charon',E%tom);print(g,m,len(t.split()),r[:200],flush=True)
        if r.startswith('ok'): open(O+f'g{g}.mod','w').write(m);return
if __name__=='__main__':
    a=[int(x) for x in sys.argv[1:]] or range(len(G))
    with ThreadPoolExecutor(3) as e: list(e.map(um,a))
