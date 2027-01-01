// exporta cada corpo em repouso (metros) para o Blender modelar a túnica
import fs from 'fs';import {servidor,pagina} from './serve.mjs';const s=await servidor(),{b,p}=await pagina(s,320),O='assets/hades/corpo/';
const N=await p.evaluate(()=>[...new Set(Object.values(M.ROUPA).map(r=>r.b))]);for(const n of N){const r=await p.evaluate(n=>M.GR.despeja(n),n);fs.writeFileSync(O+n+'.json',JSON.stringify(r))}console.log(N.length,N.join(' '));await b.close();s.close();
