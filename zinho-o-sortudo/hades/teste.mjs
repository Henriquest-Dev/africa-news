// node teste.mjs saida.jpg '<json de planos>' [t]  -> folha com os planos pedidos
import fs from 'fs';import {servidor,pagina} from './serve.mjs';const [,,out,js,tt]=process.argv,S=JSON.parse(js.startsWith('@')?fs.readFileSync(js.slice(1)):js);const s=await servidor(),{b,p}=await pagina(s,960);
for(let i=0;i<S.length;i++){try{const r=await p.evaluate(async([x,t])=>{x.ini=0;x.dur=x.dur||4;window.s=x;if(!x.arte)await M.monta(x);const q=await quadroFinal(x,t,t,[],.9);return[q,x.arte?[]:confere(x)]},[S[i],S[i].t??(tt?+tt:1.5)]);fs.writeFileSync(out.replace('.jpg',`_${i}.jpg`),Buffer.from(r[0],'base64'));if(r[1].length)console.log(i,r[1].join('; '))}catch(e){console.log('ERRO',i,e.message.slice(0,600))}}
await b.close();s.close();
