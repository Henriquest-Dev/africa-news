// fotos limpas (sem legenda) para a capa: node capa.mjs  ->  out/hades/capa_*.jpg ; depois python3 capa.py
import fs from 'fs';import {servidor,pagina,RAIZ} from './serve.mjs';import {planos} from './planos.mjs';
const s=await servidor(),{b,p}=await pagina(s,1920),S=planos();
for(const id of process.argv.slice(2).map(Number)){const x=S.find(q=>q.id==id);await p.evaluate(async x=>{window.s=x;await M.monta(x)},x);
 const r=await p.evaluate(async([t,T])=>{await quadroFinal(window.s,t,T,[],.9);M.desenha();return M.foto(.95)},[x.dur*.7,x.ini+x.dur*.7]);fs.writeFileSync(RAIZ+`/out/hades/capa_${id}.jpg`,Buffer.from(r.split(',').pop(),'base64'))}
await b.close();s.close();
