import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
A='../assets/vilao/obj/'
def le(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'video-assets/1.0'}),timeout=60).read()
def um(n):
    try:
        d=json.loads(le('https://api.polyhaven.com/files/'+n))['gltf']['1k']['gltf'];o=A+n;os.makedirs(o,exist_ok=True);open(o+'/m.gltf','wb').write(le(d['url']))
        for k,v in d['include'].items():
            assert '..' not in k and k[0]!='/';p=os.path.join(o,k);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(le(v['url']))
        return n+' ok'
    except Exception as e: return n+' ERRO '+str(e)[:80]
with ThreadPoolExecutor(5) as e: print(list(e.map(um,sys.argv[1:])))
