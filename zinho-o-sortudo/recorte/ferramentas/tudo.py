import json,os,sys,hashlib,time
sys.path.insert(0,os.path.dirname(__file__));from voz import pede
from concurrent.futures import ThreadPoolExecutor
R='/home/user/africa-news/zinho-o-sortudo';O='/tmp/claude-0/s/369791308272/scratchpad/g/v'
D=json.load(open(R+'/recorte/roteiro.json'));INI=[0,8,16,25,32,39,51,61,72,79,89,98]
B=[list(range(a,b)) for a,b in zip(INI,INI[1:]+[len(D)])];json.dump(B,open(O+'/blocos.json','w'))
TOM=['tenso, noite de guerra, voz baixa e firme','nostálgico e terno, com um meio sorriso','preocupado, depois frio quando o Nivaldo aparece','sombrio, quase a sussurrar um aviso','dor de irmão, a voz embarga no fim','tensão a subir, urgente; depois do tiro, destroçado','luto, pesado','emocionado, delicado, quase a chorar','esperança a crescer, orgulho','ameaça, suspense contido','clímax: firme, revolta, depois alívio e emoção','ternura, paz, e convite sincero no fim']
E0='''Narre como um brasileiro que conta uma história real a um amigo de madrugada, voz grave e humana, ritmo ágil, tom %s:'''
def texto(b): return ' '.join(D[i][0] for i in b)
def um(k):
    b=B[k];t=texto(b);h=hashlib.md5(t.encode()).hexdigest()[:10];f=f'{O}/n_{h}.wav'
    if os.path.exists(f): return
    n=' '.join(D[i][0]+('\n\n' if D[i][1]>=1.0 else '') for i in b)
    for m in(os.environ.get('MOD','gemini-3.8-flash-tts'),'gemini-3.1-flash-tts-preview','gemini-2.5-pro-preview-tts','gemini-2.5-flash-preview-tts'):
        r=pede(n,f,m,'Charon',E0%TOM[k]);print(k,m,len(t.split()),'palavras',r,flush=True)
        if r.startswith('ok'): return
if __name__=='__main__':
    a=[int(x) for x in sys.argv[1:]] or range(len(B))
    with ThreadPoolExecutor(3) as e: list(e.map(um,a))
