# um pedido de cada vez, respeitando o limite de 3/minuto; só o modelo 3.8 para a voz ficar igual
import tudo,hashlib,os,time
for volta in range(6):
    falta=[k for k in range(len(tudo.B)) if not os.path.exists(f"{tudo.O}/n_{hashlib.md5(tudo.texto(tudo.B[k]).encode()).hexdigest()[:10]}.wav")]
    if not falta: print('FIM');break
    for k in falta:
        b=tudo.B[k];t=tudo.texto(b);f=f"{tudo.O}/n_{hashlib.md5(t.encode()).hexdigest()[:10]}.wav";n=' '.join(tudo.D[i][0]+('\n\n' if tudo.D[i][1]>=1 else '') for i in b)
        r=tudo.pede(n,f,'gemini-3.8-flash-lite-tts','Charon',tudo.E0%tudo.TOM[k]);print(k,r[:420].replace('\n',' '),flush=True);time.sleep(25)
        if 'PerDay' in r: print('LIMITE DIÁRIO');raise SystemExit
    time.sleep(40)
