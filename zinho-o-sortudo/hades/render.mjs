// node render.mjs ver [filtro] -> um fotograma por plano em out/vilao/prev ; node render.mjs filme k n -> planos k mod n em mp4
import fs from 'fs';import {spawn} from 'child_process';import {servidor,pagina,RAIZ} from './serve.mjs';import {planos,TEMPO as TT} from './planos.mjs';
const [,,modo,a1,a2]=process.argv,TEMPO=TT(),S=planos(),B=RAIZ+'/out/hades/',FPS=24;if(modo=="filme")process.env.QP??="&q=.75";fs.mkdirSync(B+'prev',{recursive:true});fs.mkdirSync(B+'seg',{recursive:true});
const ver=modo=='ver',s=await servidor();let {b,p}=await pagina(s,ver?960:1920);
const escolhe=ver?S.filter(x=>{if(!a1)return 1;if(/^\d+\/\d+$/.test(a1)){const[k,n]=a1.split('/');return x.id%n==k}return a1.split(',').some(q=>q.includes('-')?x.id>=+q.split('-')[0]&&x.id<=+q.split('-')[1]:q==x.id)}):(a1.includes(',')?S.filter(x=>a1.split(',').includes(''+x.id)):S.filter(x=>x.id%+a2==+a1));
escolhe.sort((a,b)=>a.c<b.c?-1:a.c>b.c?1:a.id-b.id);
// memória do navegador deste processo (GB): reabre quando passa do limite
function pesa(){const F={},M={};for(const d of fs.readdirSync('/proc'))if(/^\d+$/.test(d))try{const s=fs.readFileSync('/proc/'+d+'/stat','utf8'),q=s.slice(s.lastIndexOf(')')+2).split(' ');(F[q[1]]??=[]).push(d);M[d]=q[21]*4096/2**30}catch{}let t=0;const v=x=>(F[x]||[]).forEach(y=>{t+=M[y];v(y)});v(process.pid);return t}
const tenta={};
for(const x of escolhe){if(ver&&process.env.FALTA&&fs.existsSync(B+'prev/'+String(x.id).padStart(3,'0')+'.jpg'))continue;if(pesa()>(+process.env.MAXGB||3.3)){await b.close();({b,p}=await pagina(s,ver?960:1920))}
 const ls=TEMPO.l.filter(l=>l.b+.4>x.ini&&l.a<x.ini+x.dur+.1),f=B+'seg/'+String(x.id).padStart(3,'0')+'.mp4',chave=JSON.stringify(x);
 if(!ver&&fs.existsSync(f)&&fs.existsSync(f+'.k')&&fs.readFileSync(f+'.k','utf8')==chave)continue;
 try{await p.evaluate(async x=>{window.s=x;if(!x.arte)await M.monta(x)},x);
  if(ver){const t=x.dur*(a2?+a2:.55);const r=await p.evaluate(async([t,T,ls])=>{const q=await quadroFinal(window.s,t,T,ls,.85);return[q,window.s.arte?[]:confere(window.s)]},[t,x.ini+t,ls]);fs.writeFileSync(B+'prev/'+String(x.id).padStart(3,'0')+'.jpg',Buffer.from(r[0],'base64'));if(r[1].length)console.log(x.id,x.ref,r[1].join('; '))}
  else{const n0=Math.round(x.ini*FPS),n1=Math.round((x.ini+x.dur)*FPS),ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-threads','1','-g','48','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-r',FPS,f],{stdio:['pipe','inherit','inherit']});
   await p.evaluate(ls=>window.ls=ls,ls);for(let n=n0;n<n1;n++){const t=n/FPS-x.ini,q=await p.evaluate(([t,T])=>quadroFinal(window.s,Math.max(0,t),T,window.ls),[t,n/FPS]);if(!ff.stdin.write(Buffer.from(q,'base64')))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));fs.writeFileSync(f+'.k',chave);console.log(x.id,n1-n0,new Date().toISOString().slice(11,19))}
 }catch(e){if(/crash|closed/.test(e.message)&&!tenta[x.id]){tenta[x.id]=1;await b.close().catch(()=>0);({b,p}=await pagina(s,ver?960:1920));escolhe.push(x);console.log('repete',x.id);continue}console.log('ERRO',x.id,x.ref,e.message.slice(0,300))}}
await b.close();s.close();
