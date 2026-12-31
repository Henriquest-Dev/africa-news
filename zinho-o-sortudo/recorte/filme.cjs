// node filme.cjs ver [linha.plano|linha ...] [--w 640]  → previas/   |  node filme.cjs → MP4 (4 processos)
const fs=require('fs'),path=require('path'),os=require('os'),{spawn,spawnSync}=require('child_process');
const A=require('./arte.cjs'),X=require('./cenas.cjs'),{clamp,k01}=A,S=Math.sin,PI=Math.PI;
const R=path.join(__dirname,'..'),B=path.join(R,'build/recorte'),FPS=30,LW=1920,LH=1080;fs.mkdirSync(B,{recursive:true});
const rot=JSON.parse(fs.readFileSync(path.join(__dirname,'roteiro.json')));
const nz=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
// linha do tempo: a verdadeira vem de voz.py; sem ela, uma estimativa para as prévias
let TL;const tf=path.join(B,'tempo.json');
if(fs.existsSync(tf))TL=JSON.parse(fs.readFileSync(tf));else throw Error('falta tempo.json: corre som.py');
// planos com início e fim absolutos
const PL=[];TL.linhas.forEach((l,z)=>{const i=l.id,ini=z?l.a:0,fim=TL.linhas[z+1]?.a??TL.dur;
 const acha=(g,de)=>{const m=g.match(/^(.*?)(\d)?$/);let n=+(m[2]||1);if(/^\d+$/.test(g)){n=1;m[1]=g}for(const w of l.ws)if(w[0]>=de-1e-3&&nz(w[2]).startsWith(nz(m[1]))&&--n===0)return w[0];return null};
 const ps=X.K[i].map((p,j)=>{if(j===0)return{p,t:ini};const t=acha(p[0],l.a);if(t===null)throw Error(`linha ${i}: gatilho "${p[0]}" não existe`);return{p:p[1],t:t-.06}});
 ps.forEach((q,j)=>{const a=q.t,b=ps[j+1]?.t??fim;PL.push({...q.p,i,j,a,b,W:w=>{const t=acha(w,l.a);if(t===null)throw Error(`linha ${i}: palavra "${w}" não existe`);return t-a}})})});
// legendas: 1 a 4 palavras de cada vez
const GR=[];TL.linhas.forEach(l=>{let g=[];const fecha=()=>{if(g.length)GR.push(g);g=[]};for(const w of l.ws){const n=g.reduce((s,q)=>s+q[2].length+1,0);if(g.length&&(g.length>=4||n+w[2].length>24||/[.!?…:,]$/.test(g[g.length-1][2])))fecha();g.push(w)}fecha()});
const FORTE=/^(pcc|caramelo|cachorro|fã|caio|medo|arma|favor|polícia|irmão|irmãos|corrente|dívida|tiro|nome|silêncio|nivaldo|sozinha|final|música|mãe|crime|cobra|promessa|vazia|metade)$/;
function legenda(c,t){let g=null;for(let k=0;k<GR.length;k++){const q=GR[k];if(t>=q[0][0]-.04)g=k;else break}if(g===null)return;const q=GR[g],fim=Math.min(GR[g+1]?.[0][0]??1e9,q[q.length-1][1]+.55);if(t>fim)return;
 let F=84;c.save();c.font=F+'px LEG';const sp=26;let tot=q.reduce((s,w)=>s+c.measureText(w[2]).width,0)+(q.length-1)*sp;const e=clamp((t-q[0][0]+.04)/.12),esc=.8+.2*(1-(1-e)**3);
 c.translate(LW/2,128);c.scale(esc,esc);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';let x=-tot/2;const its=q.map(w=>{const l=c.measureText(w[2]).width,r=[w,x+l/2];x+=l+sp;return r});
 for(const f of[0,1])for(const [w,cx] of its){const on=t>=w[0]-.02&&t<w[1]+.05,p=on?1+.12*S(Math.min(1,(t-w[0])/.14)*PI*.75):1;c.save();c.translate(cx,on?-4:0);c.scale(p,p);if(!f){c.strokeStyle='#111014';c.lineWidth=21;c.strokeText(w[2],0,5);c.strokeText(w[2],0,0)}else{c.fillStyle=on?(FORTE.test(nz(w[2]))?'#ff5a4d':'#ffd12e'):'#fff';c.fillText(w[2],0,0)}c.restore()}c.restore()}
const tela=A.createCanvas(LW,LH),c=tela.getContext('2d');
// grão e vinheta prontos
const grao=[0,1,2,3].map(()=>{const k=A.createCanvas(480,270),q=k.getContext('2d'),d=q.createImageData(480,270);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=15}q.putImageData(d,0,0);return k});
const FX={
 // gotas recortadas de uma fotografia de chuva verdadeira, em três distâncias, com salpicos no chão
 chuva(t,g=1){const G=[3,4,7,11,12,22,24,31,39,44],im=A.P.gotas;c.save();for(const [n,v,w,h,al,q] of[[150,2.1,5,58,.42,0],[80,1.7,9,120,.55,7],[14,1.5,26,300,.26,3]])for(let i=0;i<n;i++){const u=(t*v*(.85+(i%7)*.05)+i*.6180339)%1,x=(i*(173.3+q*31))%2200-60-u*110,y=u*(1300+h)-h-60;c.globalAlpha=Math.min(1,1.3*al)*g*(.55+.45*((i*37)%10)/10);c.save();c.translate(x,y);c.rotate(.085);c.drawImage(im,G[(i+q)%10]*32,0,32,128,-w/2,0,w,h);c.restore()}
  for(let i=0;i<46;i++){const u=(t*2.6+i*.381)%1,k=Math.floor(t*2.6+i*.381),x=(k*733+i*419)%LW,y=860+(k*97+i*61)%215,r=5+u*17;c.globalAlpha=(1-u)*.5*g;c.drawImage(im,12*32,0,32,128,x-r,y-r*.22,r*2,r*.45);for(const d of[-1,0,1])c.drawImage(im,44*32,0,32,128,x+d*r*.8-1.5,y-26*u*(1.2-u)*(d?1:1.5),3,9)}c.restore()},
 chuvaj(t){FX.chuva(t,.4)},
 sirene(t){c.save();c.globalCompositeOperation='screen';const f=S(t*9);for(const [x,cor,a] of[[0,'255,30,40',f],[LW,'40,80,255',-f]]){const g=c.createRadialGradient(x,300,0,x,300,1300);g.addColorStop(0,`rgba(${cor},${.42*Math.max(0,a)+.05})`);g.addColorStop(1,`rgba(${cor},0)`);c.fillStyle=g;c.fillRect(0,0,LW,LH)}c.restore()},
 fogo(t){c.save();c.globalCompositeOperation='screen';const g=c.createRadialGradient(960,1150,0,960,1150,1100);g.addColorStop(0,`rgba(255,120,30,${.4+.12*S(t*13)*S(t*7.3)})`);g.addColorStop(1,'rgba(255,80,0,0)');c.fillStyle=g;c.fillRect(0,0,LW,LH);for(let i=0;i<26;i++){const u=(t*.4+i*.381)%1;c.fillStyle=`rgba(255,170,70,${1-u})`;c.beginPath();c.arc((i*241)%LW+S(t*2+i)*40,1080-u*900,2+i%4,0,7);c.fill()}c.restore()},
 flashes(t){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const q=Math.floor(t*6+i*1.7),h=(q*7919+i*104729)%997/997;if(h<.35){const x=(q*331+i*577)%LW,y=560+(q*173+i*91)%420,g=c.createRadialGradient(x,y,0,x,y,90);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-90,y-90,180,180)}}c.restore()},
 poeira(t){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<30;i++){const u=(t*.06+i*.381)%1;c.fillStyle=`rgba(255,225,170,${.28*S(u*PI)})`;c.beginPath();c.arc((i*271+S(t*.6+i)*60)%LW,1080-u*1100,3+i%5,0,7);c.fill()}c.restore()},
 azul(){c.save();c.fillStyle='rgba(20,70,130,.2)';c.fillRect(0,0,LW,LH);c.restore()},
 sombra(){const g=c.createRadialGradient(960,560,250,960,560,1100);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.72)');c.fillStyle=g;c.fillRect(0,0,LW,LH)},
 linhas(t){c.save();c.strokeStyle='rgba(255,255,255,.6)';for(let i=0;i<22;i++){const y=(i*97+Math.floor(t*15)*53)%1080;c.lineWidth=3+i%5;c.beginPath();c.moveTo((i*311)%700-200,y);c.lineTo((i*311)%700+500+(i%4)*200,y);c.stroke()}c.restore()},
 confete(t){for(let i=0;i<70;i++){const u=(t*.28+i*.618)%1;c.save();c.translate((i*197)%LW+S(t*2+i)*40,u*1200-60);c.rotate(t*4+i);c.fillStyle=['#ffd12e','#ff4b6e','#7fe0d2','#fff','#9157bd'][i%5];c.fillRect(-9,-5,18,10);c.restore()}},
 rebobina(t){c.save();c.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<5;i++)c.fillRect(0,(t*1900+i*260)%1200-60,LW,26);c.restore()},
 nuvens(t){c.save();for(let i=0;i<7;i++){const x=((i*390+t*40*(1+i%3))%2600)-340,y=850+(i%3)*70;const g=c.createRadialGradient(x,y,0,x,y,330);g.addColorStop(0,'rgba(255,236,205,.8)');g.addColorStop(1,'rgba(255,236,205,0)');c.fillStyle=g;c.save();c.translate(0,y*.55);c.scale(1,.45);c.fillRect(x-340,y-340,680,680);c.restore()}c.restore()},
 fim(){},tremor(){},raios(){},raiosm(){}};
function raios(t,a,b){c.fillStyle=a;c.fillRect(-300,-300,2520,1680);c.fillStyle=b;for(let i=0;i<14;i++){const q=i/14*2*PI+t*.12;c.beginPath();c.moveTo(960,600);c.lineTo(960+Math.cos(q)*2200,600+S(q)*2200);c.lineTo(960+Math.cos(q+.22)*2200,600+S(q+.22)*2200);c.fill()}}
async function quadro(T){
 let k=PL.length-1;while(k>0&&PL[k].a>T+1e-6)k--;const p=PL[k],u=T-p.a,dur=p.b-p.a,tt=Math.floor(T*15+1e-6)/15,uu=Math.max(0,u-(T-tt)),n=Math.floor(T*7.5)%4;
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.fillStyle='#000';c.fillRect(0,0,LW,LH);
 if(p.i===88)await A.foto('parasol@sepia');const [x0,y0,z0,x1,y1,z1]=p.k,q=clamp(u/dur),e=q*q*(3-2*q)*.5+q*.5,tre=p.fx.includes('tremor')?7:0,punch=1+.05*Math.max(0,1-u/.22)**2;
 const z=(z0+(z1-z0)*e)*punch,cx=x0+(x1-x0)*e+S(T*41)*tre,cy=y0+(y1-y0)*e+S(T*53)*tre;
 c.save();
 if(p.bg==='preto'){}else if(p.bg==='branco'){c.fillStyle='#fff';c.fillRect(0,0,LW,LH)}
 else{const zb=1+(z-1)*.7,bx=960+(cx-960)*.7,by=540+(cy-540)*.7;c.save();c.translate(960,540);c.scale(zb,zb);c.translate(-bx,-by);
  if(p.bg==='vazio'){const m=p.fx.includes('raiosm');raios(T,m?'#3a1418':'#1f2a44',m?'#521a20':'#2a3a5e')}else{const im=await A.foto(p.bg);c.drawImage(im,-90,-50,2100,1181);if(p.fx.includes('raios')){c.save();c.globalAlpha=.28;c.globalCompositeOperation='screen';raios(T,'#000','#ffdf90');c.restore()}}c.restore()}
 if(p.bg==='vazio'||/~/.test(p.bg)){const g=c.createRadialGradient(960,560,300,960,560,1150);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=g;c.fillRect(0,0,LW,LH)}
 if(p.fx.includes('nuvens'))FX.nuvens(T);
 c.translate(960,540);c.scale(z,z);c.translate(-cx,-cy);A.desenho(n);X.set(c,uu,tt,dur,p.W,n);p.f();c.restore();
 for(const f of p.fx)if(f!=='nuvens')FX[f](T);
 const v=c.createRadialGradient(960,540,520,960,540,1200);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');c.fillStyle=v;c.fillRect(0,0,LW,LH);c.drawImage(grao[Math.floor(T*15)%4],0,0,LW,LH);
 const tr=p.tr;if(tr==='flash'&&u<.35){c.fillStyle=`rgba(255,244,220,${(1-u/.35)**2})`;c.fillRect(0,0,LW,LH)}if(tr==='tiro'&&u<.25){c.fillStyle=`rgba(255,255,255,${1-u/.25})`;c.fillRect(0,0,LW,LH)}if(tr==='branco'&&u<1.1){c.fillStyle=`rgba(255,255,255,${1-u/1.1})`;c.fillRect(0,0,LW,LH)}if(tr==='preto'&&u<.9){c.fillStyle=`rgba(0,0,0,${1-u/.9})`;c.fillRect(0,0,LW,LH)}
 if(!tr&&u<.2&&k){const w=(1-u/.2)**2;c.fillStyle=`rgba(0,0,0,${.35*w})`;c.fillRect(0,0,LW,LH)}
 legenda(c,T);if(T>TL.dur-.8){c.fillStyle=`rgba(0,0,0,${k01(T,TL.dur-.8,TL.dur-.1)})`;c.fillRect(0,0,LW,LH)}
}
module.exports={PL,TL,GR,quadro};
if(require.main===module)(async()=>{await A.carregar();const modo=process.argv[2];
 if(modo==='ver'){const at=+(process.env.AT||.6),alvo=process.argv.slice(3),D=path.join(B,'previas');fs.mkdirSync(D,{recursive:true});const m=A.createCanvas(640,360),q=m.getContext('2d');
  for(const p of PL){const id=`${p.i}.${p.j}`;const z=TL.linhas.findIndex(l=>l.id===p.i);if(alvo.length&&!alvo.includes(id)&&!alvo.includes(String(p.i)))continue;try{await quadro(p.a+(p.b-p.a)*at)}catch(e){console.log('ERRO',id,p.bg,e.message);continue}q.drawImage(tela,0,0,640,360);fs.writeFileSync(path.join(D,`${String(z).padStart(3,'0')}_${p.i}_${p.j}.jpg`),m.toBuffer('image/jpeg',88));if(alvo.length&&alvo.length<4)fs.writeFileSync(path.join(D,`G${id}.jpg`),tela.toBuffer('image/jpeg',90))}return}
 const N=Math.round(TL.dur*FPS),PT=path.join(B,'partes');fs.mkdirSync(PT,{recursive:true});const BL=600,parte=k=>path.join(PT,`p${String(k).padStart(3,'0')}.mp4`);
 if(modo==='parte'){for(let k=+process.argv[3];k*BL<N;k+=+process.argv[4]){if(fs.existsSync(parte(k)))continue;const tmp=parte(k)+'.tmp.mp4',ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r',FPS,'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','1',tmp],{stdio:['pipe','inherit','inherit']});
   for(let f=k*BL;f<Math.min(N,(k+1)*BL);f++){await quadro(f/FPS);const d=Buffer.from(c.getImageData(0,0,LW,LH).data.buffer);if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();const x=await new Promise(r=>ff.on('close',r));if(x)process.exit(1);fs.renameSync(tmp,parte(k));console.log('parte',k,'de',Math.ceil(N/BL))}return}
 const np=+(process.env.NP||4),r=await Promise.all([...Array(np)].map((_,i)=>new Promise(r=>spawn(process.execPath,[__filename,'parte',i,np],{stdio:'inherit'}).on('close',r))));if(r.some(x=>x))throw Error('falhou');
 const n=Math.ceil(N/BL);fs.writeFileSync(path.join(PT,'l.txt'),[...Array(n)].map((_,k)=>`file '${parte(k)}'`).join('\n'));fs.mkdirSync(path.join(R,'out/recorte'),{recursive:true});const out=path.join(R,'out/recorte/do-pcc-ao-palco-2d.mp4');
 if(spawnSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',path.join(PT,'l.txt'),'-i',path.join(B,'mix.wav'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-aac_coder','fast','-aac_tns','0','-aac_pns','0','-b:a','192k','-shortest','-movflags','+faststart',out],{stdio:'inherit'}).status)throw Error('ffmpeg');console.log('pronto',out)
})().catch(e=>{console.error(e);process.exit(1)});
