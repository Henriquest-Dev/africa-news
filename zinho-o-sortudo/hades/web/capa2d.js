// camada 2D por cima do 3D: cor, vinheta, chuva, neve, legenda palavra a palavra, passagens
import './motor.js';
const C=document.createElement('canvas'),W=C.width=+(new URLSearchParams(location.search).get('w')||1920),H=C.height=W*9/16,c=C.getContext('2d',{alpha:false}),u=W/1920;
const fonte=new FontFace('Baloo','url(/hades/web/Baloo2-ExtraBold.ttf)');await fonte.load();document.fonts.add(fonte);
const vin={};const vinheta=a=>vin[a]??=(()=>{const k=document.createElement('canvas');k.width=W;k.height=H;const x=k.getContext('2d');x.scale(W/480,H/270);const g=x.createRadialGradient(240,125,95,240,135,290);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(2,3,8,${a})`);x.fillStyle=g;x.fillRect(0,0,480,270);const b=x.createLinearGradient(0,205,0,270);b.addColorStop(0,'rgba(0,0,0,0)');b.addColorStop(1,'rgba(0,0,0,.45)');x.fillStyle=b;x.fillRect(0,205,480,65);return k})();
const suaveN=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const rnd=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
function chuva(T,f=1){for(let i=0;i<230*f;i++){const p=.45+rnd(i)*.9,v=(1500+900*p)*u,y=((rnd(i+500)*H*1.3+T*v*1.25)%(H*1.25))-H*.12,x=rnd(i+900)*W*1.1-y*.07,l=(34+54*p)*u;c.strokeStyle=`rgba(205,222,245,${.13+.2*p})`;c.lineWidth=(1+1.5*p)*u;c.beginPath();c.moveTo(x,y);c.lineTo(x-l*.07,y+l);c.stroke()}}
function neve(T,f=1){for(let i=0;i<150*f;i++){const p=.4+rnd(i),y=((rnd(i+500)*H+T*75*p*u)%(H*1.05))-20,x=(rnd(i+900)*W+Math.sin(T*.8+i)*26*u+W)%W;c.fillStyle=`rgba(245,249,255,${.35+.4*rnd(i+33)})`;c.beginPath();c.arc(x,y,(1.5+3.6*p*p)*u,0,7);c.fill()}}
function pinga(T){const k=(T%1.9)/1.9;if(k<.45){const y=k/.45;c.fillStyle='rgba(215,232,250,.8)';c.beginPath();c.ellipse(W*.79,H*1.05*y*y,4*u,13*u,0,0,7);c.fill()}}
// legenda: grupos curtos, palavra dita em amarelo
function grupos(l){if(l.g)return l.g;const g=[];let a=[];for(const w of l.w){a.push(w);const n=a.map(x=>x[0]).join(' ').length;if(/[.?!:;,]$/.test(w[0])&&n>12||n>27){g.push(a);a=[]}}if(a.length){if(g.length&&a.length==1&&g.at(-1).map(x=>x[0]).join(' ').length<26)g.at(-1).push(...a);else g.push(a)}return l.g=g}
function legenda(ls,T){for(const l of ls){if(T<l.a-.05||T>l.b+.3)continue;const G=grupos(l);let k=0;while(k<G.length-1&&T>=G[k+1][0][1]-.06)k++;const g=G[k];if(T<g[0][1]-.12)return;c.font=`${62*u}px Baloo`;c.textBaseline='alphabetic';c.lineJoin='round';const sp=17*u,L=g.map(w=>c.measureText(w[0]).width),tot=L.reduce((a,b)=>a+b,0)+sp*(g.length-1);let x=(W-tot)/2;const y=H*.925;const ap=Math.min(1,(T-g[0][1]+.12)/.1);c.globalAlpha=ap;g.forEach((w,i)=>{const on=T>=w[1]-.03&&(i==g.length-1||T<g[i+1][1]-.03);c.lineWidth=13*u;c.strokeStyle='#08080c';c.strokeText(w[0],x,y);c.fillStyle=on?'#ffd23f':'#fff';c.fillText(w[0],x,y);x+=L[i]+sp});c.globalAlpha=1;return}}
// brilho suave à volta do que é luminoso
const F=document.createElement('canvas');F.width=320;F.height=180;const fx=F.getContext('2d',{willReadFrequently:false});
function florir(s){fx.globalCompositeOperation='copy';fx.filter='brightness(1.15) contrast(2.3) blur(5px)';fx.drawImage(C,0,0,320,180);fx.filter='none';c.globalCompositeOperation='screen';c.globalAlpha=s.flor??.2;c.imageSmoothingQuality='low';c.drawImage(F,0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
// gravuras antigas com câmara lenta
const AR={};const carrega=n=>AR[n]??=new Promise((ok,er)=>{const i=new Image;i.onload=()=>{AR['i'+n]=i;ok()};i.onerror=er;i.src='/assets/hades/arte/'+n+'.jpg'});
function arte(s,t){const i=AR['i'+s.arte],k=suaveN(t/s.dur)*.5+t/s.dur*.5,a=s.de||[.5,.5,1],b=s.ate||[.5,.45,1.15],x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,z=a[2]+(b[2]-a[2])*k,e=Math.max(W/i.width,H/i.height)*z,w=W/e,h=H/e,sx=Math.max(0,Math.min(i.width-w,x*i.width-w/2)),sy=Math.max(0,Math.min(i.height-h,y*i.height-h/2));c.drawImage(i,sx,sy,w,h,0,0,W,H);c.globalCompositeOperation='multiply';c.fillStyle=s.tinta||'#c98a5c';c.globalAlpha=.55;c.fillRect(0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
function compoe(s,t,T,ls,total){const L=s.L||{vin:.6};c.globalCompositeOperation='source-over';c.globalAlpha=1;if(s.arte)arte(s,t);else{c.imageSmoothingQuality='medium';c.drawImage(window.M.R.domElement,0,0,W,H);florir(s)}if(L.filtro){c.globalCompositeOperation=L.filtro[1];c.globalAlpha=L.filtro[2];c.fillStyle=L.filtro[0];c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c.globalAlpha=1}
 const f=s.fx||'';if(f.includes('chuva'))chuva(T,f.includes('fraca')?.5:1);if(f.includes('neve'))neve(T);if(f.includes('pinga'))pinga(t);
 c.drawImage(vinheta(s.vin??L.vin),0,0,W,H);
 if(s.num){const k=suaveN(t/.35),x=W*.05-(1-k)*60*u,y=H*.19;c.globalAlpha=k;c.font=`${(s.num.length>9?92:118)*u}px Baloo`;c.textAlign='left';const w=c.measureText(s.num).width;c.fillStyle='rgba(8,8,14,.72)';c.fillRect(x-26*u,y-104*u,w+62*u,140*u);c.fillStyle=s.numc||'#ffd23f';c.fillRect(x-26*u,y-104*u,12*u,140*u);c.fillStyle='#fff';c.fillText(s.num,x+8*u,y);c.globalAlpha=1}
 let e=0;if(s.abre)e=Math.max(e,1-t/s.abre);if(s.fecha)e=Math.max(e,1-(s.dur-t)/s.fecha);if(e>0){c.fillStyle=`rgba(0,0,0,${Math.min(1,e)})`;c.fillRect(0,0,W,H)}
 if(s.flash&&t<.18){c.fillStyle=`rgba(255,255,255,${.85*(1-t/.18)})`;c.fillRect(0,0,W,H)}
 legenda(ls,T);return C}
window.quadroFinal=async(s,t,T,ls,q=.93)=>{if(!s.arte){window.M.quadro(t);window.M.desenha()}else await carrega(s.arte);compoe(s,t,T,ls);const b=await new Promise(r=>C.toBlob(r,'image/jpeg',q));const a=new Uint8Array(await b.arrayBuffer());let o='';for(let i=0;i<a.length;i+=32768)o+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(o)};
window.confere=s=>window.M.confere(s);
window.pronto2=1;
