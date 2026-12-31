# corre com o python que tem faster-whisper: tempos de cada palavra da narração
import glob,json,os,sys,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
B=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'build/recorte');m=None
for f in sorted(glob.glob(B+'/n_*.wav')):
    j=f[:-4]+'.json'
    if f.endswith('.tmp.wav') or os.path.exists(j): continue
    m=m or WhisperModel(os.environ.get('WM','small'),device='cpu',compute_type='int8',cpu_threads=int(os.environ.get('TH','2')))
    x,sr=sf.read(f);x=resample_poly(x,2,3).astype(np.float32) if sr==24000 else x.astype(np.float32)
    s,_=m.transcribe(x,language='pt',word_timestamps=True,beam_size=5,condition_on_previous_text=False);w=[[round(float(q.start),3),round(float(q.end),3),q.word.strip()] for g in s for q in g.words];json.dump(w,open(j,'w'),ensure_ascii=False);print(os.path.basename(f),' '.join(q[2] for q in w),flush=True)
