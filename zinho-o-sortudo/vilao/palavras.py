import sys,json,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2)
for g in sys.argv[1:]:
    f=f'../build/vilao/voz/g{g}.wav';x,s=sf.read(f);x=resample_poly(x,2,3).astype('float32')
    S,_=m.transcribe(x,language='pt',word_timestamps=True,beam_size=3);w=[[round(a.start,3),round(a.end,3),a.word.strip()] for q in S for a in q.words]
    json.dump(w,open(f[:-4]+'.json','w'),ensure_ascii=False);print(g,len(w),' '.join(q[2] for q in w[:14]),flush=True)
