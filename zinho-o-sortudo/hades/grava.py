# narração com a mesma voz e direção do vídeo "O vilão": grava por grupos de partes. A chave fica só no cabeçalho temporário, fora do repositório.
import sys,os,time
sys.path.insert(0,os.environ.get('VOZ','/tmp/claude-0/s/369791308272/scratchpad/g'));from voz import pede
A=os.path.dirname(os.path.abspath(__file__));O=A+'/../build/hades/voz_g/';G=[[0],[1],[2],[3,4],[5,6],[7,8],[9],[11],[12],[13],[14],[15,16],[10]]
def partes():
    P=[]
    for l in open(A+'/roteiro.txt'):
        l=l.strip()
        if not l: continue
        if l[0]=='#': P.append(dict(tom=l.split('|')[1].strip(),l=[]))
        else: a,b,_=l.split('|');P[-1]['l'].append((a.strip(),float(b)))
    return P
E='''Narre como um ator brasileiro que conta uma história real a uma só pessoa, de madrugada, voz grave e humana, ritmo natural, tom %s:'''
def um(g,ms):
    P=partes();f=O+f'g{g}.wav'
    if os.path.exists(f): return 'já'
    t='\n\n'.join(' '.join(x[0] for x in P[k]['l']) for k in G[g])
    for m in ms:
        r=pede(t,f,m,'Charon',E%'; depois, '.join(P[k]['tom'] for k in G[g]));print(g,m,len(t.split()),r[:600].replace('\n',' '),flush=True)
        if r.startswith('ok'): open(O+f'g{g}.mod','w').write(m);return r
    return r
if __name__=='__main__':
    # um pedido de cada vez, dentro do limite de 3 por minuto; para se o limite do dia acabar
    ms=os.environ.get('MOD','gemini-3.8-flash-tts').split(',')
    for v in range(4):
        for g in [int(x) for x in sys.argv[1:]] or range(len(G)):
            if os.path.exists(O+f'g{g}.wav'): continue
            r=um(g,ms);time.sleep(24)
            if 'PerDay' in r or 'per_day' in r or 'limit: 10' in r: print('LIMITE DO DIA');raise SystemExit
        if all(os.path.exists(O+f'g{g}.wav') for g in range(len(G))): print('FIM');break
