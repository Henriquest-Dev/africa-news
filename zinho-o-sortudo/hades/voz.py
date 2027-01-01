# narração de reserva (edge-tts), frase a frase, com o tempo exato de cada palavra -> build/hades/{voz.wav,tempo.json}
import certifi,os
if os.path.exists('/root/.ccr/ca-bundle.crt'): certifi.where=lambda:'/root/.ccr/ca-bundle.crt'
import edge_tts,asyncio,json,subprocess,hashlib,re,numpy as np,soundfile as sf
A=os.path.dirname(os.path.abspath(__file__));B=A+'/../build/hades/';SR=48000
P=[]
for l in open(A+'/roteiro.txt'):
    l=l.strip()
    if l and l[0]!='#': a,b=l.rsplit('|',1);P.append((a.strip(),float(b),len(PT)-1))
    elif l: PT=globals().setdefault('PT',[]);PT.append(l)
RIT=[3,1,6,7,2,8,3,1,6,2,3,5,3,7,6,5,1]
def pros(t,k):
    h=int(hashlib.md5(t.encode()).hexdigest(),16);r=RIT[k]+h%5-2;p=-13+(h//7)%5-2
    if len(t)<28: r-=5;p-=3
    if t.endswith('?'): p+=5
    return f'{r:+d}%',f'{p:+d}Hz'
async def um(i,s):
    t,_,k=P[i];r,p=pros(t,k);f=B+f'voz/{i:03d}-'+hashlib.md5((t+r+p).encode()).hexdigest()[:8]
    if os.path.exists(f+'.json'): return f
    async with s:
        for n in range(5):
            try:
                w=[];au=b''
                async for c in edge_tts.Communicate(t,'pt-BR-AntonioNeural',rate=r,pitch=p,boundary='WordBoundary').stream():
                    if c['type']=='audio': au+=c['data']
                    elif c['type']=='WordBoundary': w.append([c['offset']/1e7,(c['offset']+c['duration'])/1e7,c['text']])
                assert au and w;open(f+'.mp3','wb').write(au);json.dump(w,open(f+'.json','w'));return f
            except Exception as e: err=e;await asyncio.sleep(2+n*3)
        raise err
async def main():
    s=asyncio.Semaphore(5);return await asyncio.gather(*[um(i,s) for i in range(len(P))])
F=asyncio.run(main());t=.5;Y=[];L=[]
for (tx,pa,k),f in zip(P,F):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f+'.mp3','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32);W=json.load(open(f+'.json'));a=max(0,W[0][0]-.06);b=min(len(x)/SR,W[-1][1]+.12);y=x[int(a*SR):int(b*SR)].copy();n=int(.02*SR);y[:n]*=np.linspace(0,1,n);y[-n*3:]*=np.linspace(1,0,n*3)
    # palavras com a pontuação do texto
    tk=tx.split();norm=lambda z:re.sub(r'\W','',z.lower());ws=[];j=0
    for q in tk:
        if j<len(W): ws.append([q,round(t+W[j][0]-a,3),round(t+W[j][1]-a,3)]);j+=1
    if len(tk)!=len(W): print('contagem',len(tk),len(W),tx[:60])
    L.append(dict(a=round(t,3),b=round(t+len(y)/SR,3),t=tx,w=ws));Y.append((t,y));t+=len(y)/SR+pa*.95+.1
T=round(t+.6,2);o=np.zeros(int(T*SR),np.float32)
for a,y in Y: o[int(a*SR):int(a*SR)+len(y)]+=y
sf.write(B+'voz_crua.wav',o,SR)
# calor e presença de estúdio: tira o som metálico, dá corpo e uma sala muito leve
subprocess.run(['ffmpeg','-v','error','-y','-i',B+'voz_crua.wav','-af','highpass=f=70,equalizer=f=140:t=q:w=1:g=3,equalizer=f=420:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1.2:g=1.6,equalizer=f=7200:t=q:w=1.5:g=-3.5,acompressor=threshold=-21dB:ratio=3:attack=8:release=160:makeup=3,aecho=0.9:0.5:23|41:0.07|0.05,lowpass=f=12500',B+'voz.wav'],check=True)
json.dump(dict(total=T,l=L),open(B+'tempo.json','w'),ensure_ascii=False);print('total',T,round(T/60,2),len(L))
