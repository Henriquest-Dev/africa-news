# Narração completa: blocos de frases, mesma voz de referência. Retoma de onde parou.
import torch,time,soundfile as sf,glob,json,os,hashlib,sys
torch.set_num_threads(int(os.environ.get('TH','4')))
from qwen_tts import Qwen3TTSModel
R='/home/user/africa-news/zinho-o-sortudo'; O=R+'/build/recorte'; os.makedirs(O,exist_ok=True)
D=json.load(open(R+'/recorte/roteiro.json')); B=[]; cur=[]
for i,(t,g) in enumerate(D):
    cur.append(i); n=sum(len(D[k][0].split()) for k in cur)
    if g>=.7 or n>=34: B.append(cur); cur=[]
if cur: B.append(cur)
json.dump(B,open(O+'/blocos.json','w')); print(len(B),'blocos',flush=True)
P=glob.glob('/root/.cache/huggingface/hub/models--Qwen--Qwen3-TTS-12Hz-1.7B-Base/snapshots/*')[0]
T0='Três da manhã. De um lado, a polícia. Do outro, o PCC. E no meio... você. Do seu lado está o seu irmão, Caio. Dezessete anos.'
m=Qwen3TTSModel.from_pretrained(P,device_map='cpu',dtype=torch.float32); pr=m.create_voice_clone_prompt(R+'/recorte/voz-ref.wav',T0)
for k,b in enumerate(B):
    t=' '.join(D[i][0] for i in b); h=hashlib.md5(t.encode()).hexdigest()[:10]; f=f'{O}/n_{h}.wav'
    if os.path.exists(f): continue
    t0=time.time()
    for tent in range(3):
        w,sr=m.generate_voice_clone(text=t,language='Portuguese',voice_clone_prompt=pr); d=len(w[0])/sr; n=len(t.split())
        if .27*n<d<1.0*n+3: break
    sf.write(f+'.tmp.wav',w[0],sr); os.rename(f+'.tmp.wav',f); print(k,h,n,'palavras',round(d,1),'s em',round(time.time()-t0),flush=True)
print('FIM')
