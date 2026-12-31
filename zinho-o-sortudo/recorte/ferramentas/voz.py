import json,subprocess,base64,sys,re,wave
def pede(texto,out,modelo,voz,estilo):
    b=dict(contents=[dict(parts=[dict(text=estilo+'\n\n'+texto)])],generationConfig=dict(responseModalities=['AUDIO'],speechConfig=dict(voiceConfig=dict(prebuiltVoiceConfig=dict(voiceName=voz)))))
    r=subprocess.run(['curl','-s','-m','240','-H','@/tmp/claude-0/s/369791308272/scratchpad/g/h.txt','-H','Content-Type: application/json','-d','@-',f'https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent'],input=json.dumps(b),capture_output=True,text=True).stdout
    d=json.loads(r)
    if 'error' in d: return str(d['error'].get('code'))+' '+d['error']['message'][:400]
    try: p=d['candidates'][0]['content']['parts'][0]['inlineData']
    except Exception: return 'sem áudio '+r[:300]
    pcm=base64.b64decode(p['data']);sr=int((re.search(r'rate=(\d+)',p['mimeType']) or [0,24000])[1])
    with wave.open(out,'wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(pcm)
    return f'ok {len(pcm)/2/sr:.1f}s'
