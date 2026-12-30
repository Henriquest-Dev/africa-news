"""Vozes (Edge TTS, com tempo de cada palavra), canto afinado por nota (WORLD), trilha e efeitos sintetizados.
Saída: build/pop/mix.wav + build/pop/timeline.json (falas, palavras e envelope da boca)."""
import asyncio, json, os, subprocess, re
import certifi
_ca = os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt'
if os.path.exists(_ca): certifi.where = lambda: _ca   # proxy da sessão; a verificação TLS continua ligada
import numpy as np, soundfile as sf, pyworld as pw, edge_tts
from scipy.signal import butter, sosfilt, resample_poly
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = f'{R}/build/pop'; os.makedirs(B, exist_ok=True)
D = json.loads(subprocess.run(['node', '-e', f'import("{R}/pop/historia.mjs").then(m => console.log(JSON.stringify({{falas: m.cenas.map(c => ({{...c, s: c.set}})), vozes: Object.fromEntries(Object.entries(m.vozes).map(([k, v]) => [k, {{v: v[0], rate: v[1], pitch: v[2]}}]))}})))'], capture_output=True, text=True, check=True).stdout); SR = 48000; FPS = 30; rng = np.random.default_rng(7)

async def say(i, f, sem):
    v = D['vozes'][f['w']]; mp3 = f'{B}/v{i:02d}.mp3'; key = f.get('diz', f['t']) + json.dumps(v); meta = f'{B}/v{i:02d}.json'
    if os.path.exists(meta) and json.load(open(meta))['key'] == key: return
    async with sem:
        for tent in range(4):
            try:
                ws = []; buf = b''
                async for c in edge_tts.Communicate(f.get('diz', f['t']), v['v'], rate=v['rate'], pitch=v['pitch'], boundary='WordBoundary').stream():
                    if c['type'] == 'audio': buf += c['data']
                    elif c['type'] == 'WordBoundary': ws.append([c['offset'] / 1e7, c['duration'] / 1e7, c['text']])
                break
            except Exception as e:
                if tent == 3: raise
                await asyncio.sleep(2 ** tent)
    open(mp3, 'wb').write(buf); json.dump({'key': key, 'ws': ws}, open(meta, 'w'))

async def main():
    sem = asyncio.Semaphore(5); await asyncio.gather(*[say(i, f, sem) for i, f in enumerate(D['falas'])])
asyncio.run(main())

def filt(x, kind, fc): return sosfilt(butter(2, fc, kind, fs=SR, output='sos'), x)
def load(i):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{B}/v{i:02d}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def sing(x, ws, notes, slow=1.75, shift=-12):
    """cada palavra fica numa nota da melodia (com vibrato), mais arrastada do que a fala"""
    f0, t = pw.harvest(x, SR); sp = pw.cheaptrick(x, f0, t, SR); ap = pw.d4c(x, f0, t, SR)
    n = f0.copy()
    for k, (o, d, _) in enumerate(ws):
        m = (t >= o - 0.02) & (t < (ws[k + 1][0] if k + 1 < len(ws) else 99) - 0.02)
        tt = t[m] - o; n[m] = np.where(f0[m] > 0, hz(notes[k % len(notes)] + shift) * 2 ** (0.35 * np.sin(2 * np.pi * 5.5 * tt) * np.clip(tt * 4, 0, 1) / 12), 0)
    idx = np.clip(np.arange(0, len(n), 1 / slow).astype(int), 0, len(n) - 1)
    y = pw.synthesize(n[idx], sp[idx].copy(order='C'), ap[idx].copy(order='C'), SR)
    return y, [[o * slow, d * slow, w] for o, d, w in ws]

T = 0.0; lines = []; clips = []
for i, f in enumerate(D['falas']):
    x = load(i); ws = json.load(open(f'{B}/v{i:02d}.json'))['ws']
    if f.get('sc'): x, ws = sing(x, ws, f['sc'])
    a = max(0, ws[0][0] - 0.04); e = min(len(x) / SR, ws[-1][0] + ws[-1][1] + 0.12); x = x[int(a * SR):int(e * SR)]
    n = int(0.02 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    rms = np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)); x = np.tanh(x * 0.17 / rms * 1.15) / 1.05
    # pontuação original de volta às palavras (o serviço devolve-as sem pontuação)
    tk = f['t'].split(); out = []; j = 0
    if 'diz' in f and len(ws) == len(tk): ws = [[o, d, w] for (o, d, _), w in zip(ws, tk)]
    for tkw in tk:
        norm = lambda s: re.sub(r'\W', '', s).lower(); acc = ''; st = None
        while j < len(ws) and norm(acc) != norm(tkw): acc += ws[j][2]; st = ws[j][0] if st is None else st; j += 1
        out.append([round(T + f.get('pre', 0) + (st if st is not None else ws[-1][0]) - a, 3), tkw])
    v0 = T + f.get('pre', 0); hop = SR // FPS; k = int(np.ceil(len(x) / hop))
    env = [float(np.sqrt(np.mean(x[q * hop:(q + 1) * hop] ** 2))) for q in range(k)]; mx = max(env)
    end = v0 + len(x) / SR + f.get('gap', 0.15) + 0.17
    lines.append({**{k: q for k, q in f.items() if k in ('w', 't', 's', 'pre', 'gap', 'som', 'sc', 'coro', 'f', 'sai', 'fim')}, 'i': i, 'a': round(T, 3), 'v': round(v0, 3), 'b': round(end, 3), 'env': [round(min(1, q / mx * 1.15), 2) for q in env], 'ws': out})
    clips.append((v0, x)); T = end
DUR = T; N = int(DUR * SR) + SR
voz = np.zeros(N)
for v0, x in clips: p = int(v0 * SR); voz[p:p + len(x)] += x


# ── trilha de cinema sintetizada (original): cordas, piano, tambores, zumbido, chuva, multidão ──
t_ = lambda n: np.arange(n) / SR
def add(buf, t, x, g=1.0):
    p = int(t * SR); q = max(0, -p); p = max(0, p)
    if p < len(buf) and q < len(x): x = x[q:q + len(buf) - p]; buf[p:p + len(x)] += x * g
def swell(n, a, r): t = t_(n); return np.minimum(1, t / a) * np.minimum(1, (n / SR - t) / r)
def strings(m, d, br=700):
    n = int(d * SR); t = t_(n); y = np.zeros(n)
    for k, det in enumerate((-.09, -.03, .04, .1)): f = hz(m + det) * (1 + .0025 * np.sin(2 * np.pi * (4.6 + k * .3) * t + k)); y += 2 * ((np.cumsum(f) / SR + k * .23) % 1) - 1
    return filt(y, 'low', br) * swell(n, min(1.2, d * .35), min(1.4, d * .35)) * .25
def piano(m, d=2.6):
    n = int(d * SR); t = t_(n); y = sum(np.sin(2 * np.pi * hz(m) * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + k * .9)) / k ** 1.5 for k in range(1, 7)); return y * np.minimum(t / .004, 1) * np.minimum((d - t) / .1, 1) * .5
def drum(f=46, d=.9): n = int(d * SR); t = t_(n); return np.sin(2 * np.pi * (f * t + 2.4 * (1 - np.exp(-t / .05)))) * np.exp(-t / .24) + .25 * filt(rng.normal(size=n), 'low', 500) * np.exp(-t / .06)
def bang(far=1): n = int(.9 * SR); t = t_(n); return filt(rng.normal(size=n), 'low', 1500 if far else 5200) * (np.exp(-t / .035) + .22 * np.exp(-t / .28)) * (1.6 if far else 2)
def rain(n): return filt(rng.normal(size=n), 'band', [900, 7500]) * .5 + filt(rng.normal(size=n), 'low', 420) * .5
def crowd(d):
    n = int(d * SR); x = sum(filt(rng.normal(size=n), 'band', [f, f * 1.35]) * (1 + .5 * np.sin(2 * np.pi * rng.uniform(1, 4) * t_(n) + f)) for f in (420, 700, 1100, 1700, 2600)); return x * swell(n, .5, .9)
def clang(): n = int(1.6 * SR); t = t_(n); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in ((130, .5), (290, .5), (611, .35), (1177, .25), (2010, .15))) * .35 + filt(rng.normal(size=n), 'low', 900) * np.exp(-t / .05)
def verb(x, d=2.2, wet=.28):
    n = int(d * SR); ir = filt(rng.normal(size=n), 'low', 4200) * np.exp(-t_(n) / (d / 5)); ir /= np.sqrt((ir ** 2).sum()); L = len(x) + n; k = 1 << (L - 1).bit_length(); return x + wet * np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(ir, k), k)[:len(x)]
mus = np.zeros(N); fx = np.zeros(N)
# blocos seguidos com o mesmo clima
blocos = []
for l in lines:
    md = 'guerra' if l['f'] == 'guerra' else 'flash' if l['f'] == 'flash' else {'cela': 'cela', 'patio': 'cela', 'cemiterio': 'cela', 'papel': 'cela', 'oficina': 'oficina', 'estudio': 'oficina', 'portao': 'portao', 'camarim': 'camarim', 'delegacia': 'camarim', 'casa': 'camarim'}[l['s']] if l['s'] not in ('laje', 'palco', 'plateia') else {'flash': 'flash', 'manha': 'manha'}.get(l['f'], 'palco')
    if blocos and blocos[-1][0] == md: blocos[-1][2] = l['b']; blocos[-1][3].append(l)
    else: blocos.append([md, l['a'], l['b'], [l]])
TEMA = [60, 64, 67, 65, 64, 62, 60, 62, 64, 60]
AC = {'flash': [[48, 55, 60, 64], [45, 52, 60, 64], [41, 53, 57, 60], [43, 50, 59, 62]], 'casa': [[45, 52, 57, 60], [41, 48, 57, 60], [38, 50, 53, 57], [40, 52, 56, 59]], 'manha': [[48, 55, 64, 67], [43, 55, 62, 67], [45, 57, 60, 64], [41, 53, 60, 65]]}
morte = next(i for i, l in enumerate(lines) if 'Aquele tiro' in l['t']); conf = next(i for i, l in enumerate(lines) if l['t'].startswith('Quando eu tinha')); canta2 = next(i for i, l in enumerate(lines) if l.get('coro'))
for md, t0, t1, ls in blocos:
    d = t1 - t0
    if md == 'guerra':
        n = int((d + .4) * SR); add(fx, t0, rain(n) * swell(n, .3, .4), .055); calmo = ls[0]['i'] >= morte or any(l['i'] == morte for l in ls); tm = lines[morte]['a'] if calmo else t1
        for m in (33, 40, 45): add(mus, t0, strings(m, max(2, tm - t0), 380), .5)
        k = 0
        while t0 + k * .5 < tm - .3: add(mus, t0 + k * .5, drum(44 if k % 4 else 38), [.6, .16, .3, .16][k % 4]); k += 1
        if calmo:
            for j in range(int((t1 - tm) / 4.2) + 1):
                for m in ([45, 52, 57, 60], [41, 48, 57, 60], [36, 48, 55, 64], [43, 50, 59, 62])[j % 4]: add(mus, tm + j * 4.2, strings(m, min(5, t1 - tm - j * 4.2 + .8), 800), .42)
    elif md in ('flash', 'manha', 'oficina', 'portao'):
        ch = AC['casa'] if ls[0]['s'] == 'x' else AC['flash' if md in ('flash', 'oficina') else 'manha']; k = 0
        while k * 3.4 < d - .5:
            tt = t0 + k * 3.4; casa = any(l['s'] in ('casa', 'rua', 'cela') and l['a'] <= tt < l['b'] for l in ls); cc = (AC['casa'] if casa else ch)[k % 4]
            for m in cc[:3]: add(mus, tt, strings(m, 4.2, 650 if casa else 900), .34)
            for q in range(4): add(mus, tt + q * .85, piano(cc[[1, 2, 3, 2][q]] + 12 * (not casa)), .22)
            if not casa and md != 'oficina': add(mus, tt + .42, piano(TEMA[k % len(TEMA)] + 12), .2)
            k += 1
    elif md == 'cela':
        for m in (33, 45, 52): add(mus, t0, strings(m, d + .5, 420), .42)
        for k in range(int(d / 2.8)): add(mus, t0 + 1 + k * 2.8, piano(TEMA[k % 10], 3), .2)
    elif md == 'camarim':
        for m in (31, 38, 43): add(mus, t0, strings(m, d + .3, 360), .55)
        k = 0
        while k * 1.05 < d - .4: add(mus, t0 + k * 1.05, drum(40, .5), .5); add(mus, t0 + k * 1.05 + .24, drum(40, .5), .3); k += 1
    else:   # palco: hino que cresce; pausa quando ele não canta; refrão com o coro
        b = .62; k = 0; pr = AC['manha']
        while t0 + k * b < t1 - .2:
            tt = t0 + k * b; i = max(j for j, l in enumerate(lines) if l['a'] <= tt + 1e-6); mudo = conf - 1 <= i < canta2
            if mudo:
                if k % 8 == 0: [add(mus, tt, strings(m, 8 * b, 400), .36) for m in (33, 40, 45)]
                if i > conf and k % 2 == 0: add(mus, tt, drum(40, .6), .28)
            else:
                cc = pr[(k // 4) % 4]; grande = i < conf or i >= canta2
                if k % 4 == 0: [add(mus, tt, strings(m, 4 * b + .6, 1500), .3) for m in cc]
                add(mus, tt, piano(cc[1 + k % 3] + 12, 1.6), .16)
                if grande: add(mus, tt, drum(48, .5), .5 if k % 2 == 0 else .12); (k % 2 == 1) and add(mus, tt, filt(rng.normal(size=int(.2 * SR)), 'band', [900, 4200]) * np.exp(-t_(int(.2 * SR)) / .06), .2)
            k += 1
for l in lines:
    a, b = l['a'], l['b']; som = l.get('som', [])
    if 'tiros' in som or 'tiros-longe' in som: q = 'longe' in som[0]; [add(fx, a + rng.uniform(0, b - a - .2), bang(1), rng.uniform(.05, .13) * (.5 if q else 1)) for _ in range(5 if q else 11)]
    if 'tiro' in som: add(fx, b - .25, bang(0), .7)
    if 'impacto' in som: add(fx, l['v'] if l['s'] == 'plateia' else b - 1.15, drum(34, 1.8), .9)
    if 'silencio' in som: n = int(1.9 * SR); add(fx, a, np.sin(2 * np.pi * 2900 * t_(n)) * swell(n, .02, 1.5), .03)
    if 'porta' in som: add(fx, a + .1, drum(80, .3), .5); add(fx, a + .38, drum(80, .3), .5)
    if 'clang' in som: add(fx, a + .05, clang(), .4)
    if 'multidao' in som: add(fx, a, crowd(b - a + .8), .055)
    if l.get('sai') == 'branco': n = int(.9 * SR); add(fx, b - .8, filt(rng.normal(size=n), 'band', [500, 5000]) * (t_(n) / .9) ** 3, .25)
    if l['f'] == 'guerra' and l['i'] < morte: n = int((b - a) * SR); add(fx, a, np.sin(2 * np.pi * np.cumsum(620 + 170 * np.sin(2 * np.pi * .45 * (t_(n) + a))) / SR), .009)
for l in lines:   # canto: eco de sala; no palco, coro de cem mil vozes por baixo
    if l.get('sc'):
        p, q = int(l['v'] * SR), int(l['b'] * SR); x = voz[p:q].copy(); voz[p:q] = verb(x, 2.4, .4)
        if l.get('coro'):
            for dl in rng.uniform(.02, .16, 9): add(fx, l['v'] + dl, x * rng.uniform(.5, 1), .13)
mus = verb(mus, 2.6, .35); mus *= .5 / np.percentile(np.abs(mus), 99.7)
e = sosfilt(butter(1, 4, 'low', fs=SR, output='sos'), np.abs(voz)); duck = 1 - .5 * np.clip(e * 9, 0, 1)
tr = lines[-1]['v'] + len(lines[-1]['env']) / FPS; [add(mus, tr + .2 + j * .42, piano(m + 12, 2), .12) for j, m in enumerate(TEMA[:5])]
mix = (verb(voz, 1.0, .05) + mus * duck * .42 + fx * (.6 + .4 * duck))[:int(DUR * SR)]; f = int(1.2 * SR); mix[-f:] *= np.linspace(1, 0, f); mix = np.tanh(mix * 1.1); mix *= .93 / np.abs(mix).max()
sf.write(f'{B}/mix.wav', mix, SR); json.dump({'fps': FPS, 'dur': round(DUR, 3), 'lines': lines}, open(f'{B}/timeline.json', 'w'), ensure_ascii=False)
print('duração', round(DUR, 1), 's', len(lines), 'planos')
