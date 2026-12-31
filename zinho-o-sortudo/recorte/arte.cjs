// Personagens 2D de traço grosso com roupa, bonés e correntes de fotografias reais. Origem = centro da cabeça; pés a +258.
const path=require('path'),fs=require('fs'),C=require('@napi-rs/canvas');
const {createCanvas,loadImage,GlobalFonts}=C,PD=path.join(__dirname,'pecas'),FD=path.join(__dirname,'fotos');
GlobalFonts.registerFromPath(path.join(PD,'Baloo2-ExtraBold.ttf'),'LEG');
const cav=require('path').join(__dirname,'../node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2');if(fs.existsSync(cav))GlobalFonts.registerFromPath(cav,'MAO');
const P={},F={};
async function carregar(){for(const f of fs.readdirSync(PD))if(/png$/.test(f))P[f.slice(0,-4)]=await loadImage(path.join(PD,f))}
async function foto(n){if(!F[n])F[n]=await loadImage(path.join(FD,'pronto',n+'.jpg'));return F[n]}
const T='#111014',S=Math.sin,PI=Math.PI;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,k01=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const mola=(t,f=15,am=7)=>t<=0?0:1-Math.exp(-am*t)*Math.cos(f*t);
const golpe=t=>{const n=t*30;if(n<-4||n>14)return 1;const K=[[-4,1],[-1,.93],[2,1.09],[5,.965],[9,1.015],[14,1]];for(let i=1;i<K.length;i++)if(n<=K[i][0]){const u=(n-K[i-1][0])/(K[i][0]-K[i-1][0]);return K[i-1][1]+(K[i][1]-K[i-1][1])*u}return 1};
// traço vivo: cada desenho sai ligeiramente diferente
let SD=0;const desenho=n=>{SD=n};
function mao(c,sd){const A=1.5,dx=(x,y)=>A*S(x*.052+y*.031+sd*2.3)+A*.5*S(x*.12-y*.093+sd*4.9),dy=(x,y)=>A*S(y*.049-x*.036+sd*3.1)+A*.5*S(y*.13+x*.081+sd*1.7);
 const Q=(x,y)=>[x+dx(x,y),y+dy(x,y)];let k=0;
 const volta=(cx,cy,rx,ry,rot,a0,a1)=>{const N=Math.max(8,Math.round(Math.abs(a1-a0)*2.6)),co=Math.cos(rot),si=S(rot),q=[],cheia=Math.abs(a1-a0)>6;for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N,e=rx*Math.cos(a),f=ry*S(a);q.push(Q(cx+e*co-f*si,cy+e*si+f*co))}
  if(cheia){q.pop();const n=q.length,m=(i,j)=>[(q[i%n][0]+q[j%n][0])/2,(q[i%n][1]+q[j%n][1])/2];c.moveTo(...m(n-1,0));for(let i=0;i<n;i++)c.quadraticCurveTo(...q[i],...m(i,i+1));c.closePath()}else{c.lineTo(...q[0]);for(let i=1;i<q.length;i++)c.lineTo(...q[i])}};
 const X={moveTo:(x,y)=>c.moveTo(...Q(x,y)),lineTo:(x,y)=>c.lineTo(...Q(x,y)),quadraticCurveTo:(a,b,x,y)=>c.quadraticCurveTo(...Q(a,b),...Q(x,y)),bezierCurveTo:(a,b,d,e,x,y)=>c.bezierCurveTo(...Q(a,b),...Q(d,e),...Q(x,y)),arc:(x,y,r,a,b)=>volta(x,y,r,r,0,a,b),ellipse:(x,y,rx,ry,ro,a,b)=>volta(x,y,rx,ry,ro,a,b),stroke:()=>{const w=c.lineWidth;k++;c.lineWidth=w*(1+.12*S(sd*2.7+k*1.9));c.stroke();c.lineWidth=w}};
 return new Proxy(c,{get:(t,p)=>{if(X[p])return X[p];const v=t[p];return typeof v==='function'?v.bind(t):v},set:(t,p,v)=>{t[p]=v;return true}})}
const traco=(c,w=7,cor=T)=>{c.lineWidth=w;c.strokeStyle=cor;c.lineCap=c.lineJoin='round'};

const GENTE={
 davi:{pele:'#8a5136',cab:'cachos',roupa:'moletom',manga:'#1b1c33',cavanhaque:1},
 davif:{pele:'#8a5136',cab:'cachos',roupa:'couro',manga:'#4a1f24',cavanhaque:1,corrente:'ouro',camisa:'#111'},
 davij:{pele:'#8a5136',cab:'cachos',roupa:'jeans',manga:'#7f9cbf',cavanhaque:1,camisa:'#f1eee6'},
 davip:{pele:'#8a5136',cab:'raspado',roupa:'#e9e4d6',manga:'#e9e4d6',cavanhaque:1},
 davic:{pele:'#8a5136',cab:'cachos',roupa:'#f2c230',manga:'#f2c230'},
 caio:{pele:'#94593b',cab:'curto',roupa:'bomber',manga:'#3c3b40',bone:1,camisa:'#c8352c'},
 caioc:{pele:'#94593b',cab:'curto',roupa:'#2f8fc4',manga:'#2f8fc4'},
 mae:{pele:'#7d4730',cab:'coque',roupa:'#b05aa0',pintas:1,manga:'#b05aa0',cilios:1},
 nivaldo:{pele:'#b57f5c',cab:'penteado',roupa:'terno',manga:'#e8e6e1',bigode:'#e9e9ea',corrente:'grossa',oculos:1,camisa:'#1a1a1d'},
 bia:{pele:'#e0a37c',cab:'ruivo',roupa:'#3f7f63',manga:'#3f7f63',cilios:1},
 pm:{pele:'#a56b48',cab:'curto',roupa:'#59606b',manga:'#59606b',quepe:1,colete:1},
 pm2:{pele:'#6f3d29',cab:'curto',roupa:'#59606b',manga:'#59606b',quepe:1,colete:1},
 capanga:{pele:'#7a4a33',cab:'touca',roupa:'#1d1e22',manga:'#1d1e22'},
 capanga2:{pele:'#b07a55',cab:'touca',roupa:'#2a2320',manga:'#2a2320',corrente:'ouro'},
 menina:{pele:'#7d4730',cab:'pompom',roupa:'#ff8a3c',manga:'#ff8a3c',cilios:1},
 menino:{pele:'#a56b48',cab:'curto',roupa:'#4aa564',manga:'#4aa564'},
 guarda:{pele:'#c08a66',cab:'curto',roupa:'#2c4159',manga:'#2c4159',quepe:1},
};
const POSES={
 repouso:{L:[-82,171,-46,139,0],R:[82,171,46,139,0]},cruzados:{L:[36,122,-112,196,1],R:[-34,140,112,190,1]},
 celebrar:{L:[-128,-2,-112,86,0],R:[128,-2,112,86,0]},peito:{L:[-82,171,-46,139,0],R:[8,132,112,186,1]},aberto:{L:[-135,112,-84,150,0],R:[135,112,84,150,0]},
 rosto:{L:[-46,48,-140,130,1],R:[46,48,140,130,1]},cabeca:{L:[-96,-40,-160,70,1],R:[96,-40,160,70,1]},aponta:{L:[-82,171,-46,139,0],R:[150,40,104,104,0]},
 estende:{L:[-82,171,-46,139,0],R:[150,110,100,150,0]},puxa:{L:[-150,110,-100,150,0],R:[82,171,46,139,0]},abraca:{L:[-30,140,-120,170,1],R:[30,140,120,170,1]},
 violao:{L:[-108,118,-110,190,1],R:[12,146,120,196,1]},micro:{L:[-120,120,-90,160,0],R:[26,92,116,170,1]},grade:{L:[-70,60,-120,120,1],R:[70,60,120,120,1]},
 empurra:{L:[-146,84,-90,120,0],R:[-120,120,-20,150,1]},oracao:{L:[-6,130,-110,190,1],R:[8,130,112,190,1]},caido:{L:[-120,150,-80,130,0],R:[60,120,110,150,1]},
};
const mix=(A,B,k)=>{A=POSES[A]||A;B=POSES[B]||B;const f=(a,b)=>[0,1,2,3].map(i=>lerp(a[i],b[i],k)).concat(k>.5?b[4]:a[4]);return{L:f(A.L,B.L),R:f(A.R,B.R)}};
function braco(c,p,l,b){const sx=l*50,cor=p.manga;const arco=(k)=>{c.beginPath();c.moveTo(sx,90);if(k===1)c.quadraticCurveTo(b[2],b[3],b[0],b[1]);else{const m=(a,b)=>lerp(a,b,k),q=[m(sx,b[2]),m(90,b[3])],r=[m(b[2],b[0]),m(b[3],b[1])];c.quadraticCurveTo(q[0],q[1],m(q[0],r[0]),m(q[1],r[1]))}};
 traco(c,10);arco(1);c.stroke();traco(c,31);arco(.8);c.stroke();traco(c,18,cor);arco(.8);c.stroke();
 c.fillStyle=T;c.beginPath();c.arc(b[0],b[1],15,0,7);c.fill();c.fillStyle=p.pele;c.beginPath();c.arc(b[0],b[1],9.5,0,7);c.fill()}
function cabeloTras(c,p){c.fillStyle=T;if(p.cab==='ruivo'){traco(c,7);c.fillStyle='#a8452a';c.beginPath();c.moveTo(-112,-20);c.bezierCurveTo(-126,-130,126,-130,112,-20);c.quadraticCurveTo(136,70,96,112);c.lineTo(-96,112);c.quadraticCurveTo(-136,70,-112,-20);c.fill();c.stroke()}
 if(p.cab==='coque'){c.fillStyle='#4b4a50';traco(c,7);c.beginPath();c.arc(0,-126,40,0,7);c.fill();c.stroke()}
 if(p.cab==='pompom')for(const d of[-1,1]){c.beginPath();c.arc(d*92,-88,44,0,7);c.fill()}}
function cabeloFrente(c,p){const h=p.cab;traco(c,7);
 const calota=(cor,b=-36,w=0)=>{c.fillStyle=cor;c.beginPath();c.moveTo(-104,-10+w);c.bezierCurveTo(-112,-96,-68,-117,0,-117);c.bezierCurveTo(68,-117,112,-96,104,-10+w);c.quadraticCurveTo(74,b,0,b-16);c.quadraticCurveTo(-74,b,-104,-10+w);c.closePath();c.fill();c.stroke()};
 if(h==='cachos'){calota(T,-44);c.fillStyle=T;for(let j=0;j<9;j++){const a=PI+.22+j*(PI-.44)/8;c.beginPath();c.arc(Math.cos(a)*92,S(a)*96-6,24,0,7);c.fill()}c.strokeStyle='#3a3339';c.lineWidth=3.5;for(let j=0;j<9;j++){const a=PI+.3+j*(PI-.6)/8;c.beginPath();c.arc(Math.cos(a)*90,S(a)*94-6,11,3.6,6.4);c.stroke()}}
 else if(h==='curto'||h==='pompom'){calota(T,-48)}
 else if(h==='raspado'){c.save();c.globalAlpha=.55;calota('#1c1614',-44);c.restore()}
 else if(h==='coque'){calota('#4b4a50',-46);c.strokeStyle='#8b8a90';c.lineWidth=4;for(const d of[-40,0,40]){c.beginPath();c.moveTo(d*.5,-112);c.quadraticCurveTo(d*1.2,-90,d*1.5,-62);c.stroke()}}
 else if(h==='ruivo'){c.fillStyle='#a8452a';c.beginPath();c.moveTo(-106,0);c.bezierCurveTo(-116,-100,-60,-118,0,-117);c.bezierCurveTo(70,-117,114,-90,106,0);c.quadraticCurveTo(80,-60,10,-66);c.quadraticCurveTo(-60,-62,-106,0);c.closePath();c.fill();c.stroke()}
 else if(h==='penteado'){calota('#d9d9dc',-52);c.strokeStyle='#9b9ba2';c.lineWidth=4;for(const d of[-60,-25,10,45]){c.beginPath();c.moveTo(d,-64);c.quadraticCurveTo(d+22,-96,d+48,-104);c.stroke()}}
 else if(h==='touca'){c.fillStyle='#17181b';c.beginPath();c.moveTo(-107,-14);c.bezierCurveTo(-114,-100,-68,-124,0,-124);c.bezierCurveTo(68,-124,114,-100,107,-14);c.quadraticCurveTo(0,-44,-107,-14);c.closePath();c.fill();c.stroke();c.strokeStyle='#33343a';c.lineWidth=4;for(let x=-80;x<=80;x+=20){c.beginPath();c.moveTo(x,-36+Math.abs(x)*.12);c.lineTo(x*.96,-58+Math.abs(x)*.12);c.stroke()}}
 if(p.quepe){c.fillStyle='#3b414b';c.beginPath();c.moveTo(-108,-44);c.quadraticCurveTo(-140,-128,-60,-138);c.quadraticCurveTo(0,-152,60,-138);c.quadraticCurveTo(140,-128,108,-44);c.closePath();c.fill();c.stroke();c.fillStyle=T;c.beginPath();c.moveTo(-112,-42);c.quadraticCurveTo(0,-84,112,-42);c.quadraticCurveTo(0,-20,-112,-42);c.fill();c.fillStyle='#d9b64a';c.beginPath();c.arc(0,-100,15,0,7);c.fill();c.stroke()}
}
function gota(c,x,y,r,a=1){c.save();c.globalAlpha=a;c.beginPath();c.moveTo(x,y-r*1.7);c.quadraticCurveTo(x+r*1.2,y-r*.2,x+r*.8,y+r*.4);c.arc(x,y+r*.35,r*.85,0,PI);c.quadraticCurveTo(x-r*1.2,y-r*.2,x,y-r*1.7);c.fillStyle='#bfe6ff';c.fill();c.lineWidth=2.5;c.strokeStyle=T;c.stroke();c.restore()}
/* o: rot, giro (corpo inteiro), cara -1..1, olhar, olharY, olho (abertura), fecho, sobr (+triste −zangado), sobrY, palpebra, boca (X F A E I O U sorriso triste),
   bracos, pernas {tipo:marcha|sentado|joelhos|sem, fase, dir}, est, lagrima 0..1, brilho, capuz, oculos, bone, corrente, silhueta, violao, micro, item(c), semSombra */
function boneco(c0,quem,x,y,s,o={}){
 const p={...GENTE[quem],...(o.traje||{})},f=o.cara??0,L=o.olhar??0,B=POSES[o.bracos]||o.bracos||POSES[o.violao?'violao':o.micro?'micro':'repouso'],g=o.pernas||{};
 c0.save();c0.translate(x,y);c0.scale(s*(o.vira?-1:1),s);let c=mao(c0,SD+quem.length*1.3);
 if(o.giro){c.translate(0,170);c.rotate(o.giro);c.translate(0,-170)}
 if(o.est&&o.est!==1){c.translate(0,258);c.scale(1/Math.sqrt(o.est),o.est);c.translate(0,-258)}
 if(!o.semSombra&&g.tipo!=='sem'){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,(g.tipo==='sentado'||g.tipo==='joelhos'?232:262),104,13,0,0,7);c.fill()}
 const sap=(x,y,d)=>{c.fillStyle=o.tenis||'#f2efe8';traco(c,5);c.beginPath();c.moveTo(x-12,y-11);c.lineTo(x+12*1,y-11);c.quadraticCurveTo(x+d*30,y-6,x+d*27,y+5);c.lineTo(x-d*13,y+5);c.closePath();c.fill();c.stroke()};
 traco(c,13);
 if(g.tipo==='marcha'){for(const q of[0,.5]){const a=((g.fase+q)%1+1)%1,A=g.amp||46,d=g.dir||1;let fx,l=0;if(a<.5)fx=A*(1-4*a);else{const u=(a-.5)*2;fx=A*(-1+2*u);l=S(u*PI)*26}fx*=d;traco(c,13);c.beginPath();c.moveTo(d*4,172);c.quadraticCurveTo(fx*.5+d*(6+l*.7),214,fx,250-l);c.stroke();sap(fx,253-l,d)}}
 else if(g.tipo==='sentado')for(const d of[-1,1]){c.beginPath();c.moveTo(d*36,172);c.quadraticCurveTo(d*92,176,d*78,222);c.stroke();sap(d*78,226,d)}
 else if(g.tipo==='joelhos')for(const d of[-1,1]){c.beginPath();c.moveTo(d*34,172);c.quadraticCurveTo(d*52,226,d*22,224);c.lineTo(d*84,226);c.stroke()}
 else if(g.tipo!=='sem')for(const d of[-1,1]){traco(c,13);c.beginPath();c.moveTo(d*36,172);c.lineTo(d*37,250);c.stroke();sap(d*37,253,d)}
 const bob=o.resp||0;c.translate(0,bob);
 for(const [q,b] of[[-1,B.L],[1,B.R]])if(!b[4]&&b[1]<88)braco(c,p,q,b);
 const tr=()=>{c.beginPath();c.moveTo(-50,57);c.quadraticCurveTo(-68,105,-72,176);c.lineTo(72,176);c.quadraticCurveTo(68,105,50,57);c.closePath()};
 traco(c,8);tr();c.fillStyle=p.roupa[0]==='#'?p.roupa:'#333';c.fill();
 if(p.roupa[0]!=='#'&&P['r_'+p.roupa]){c.save();tr();c.clip();c0.drawImage(P['r_'+p.roupa],-76,54,152,126);const G=c0.createLinearGradient(-72,0,72,0);G.addColorStop(0,'rgba(0,0,0,.35)');G.addColorStop(.3,'rgba(0,0,0,0)');G.addColorStop(.75,'rgba(0,0,0,0)');G.addColorStop(1,'rgba(0,0,0,.4)');c0.fillStyle=G;c0.fillRect(-80,50,160,140);c.restore()}
 else{c.save();tr();c.clip();c.fillStyle='rgba(0,0,0,.14)';c0.beginPath();c0.ellipse(60,150,60,120,.2,0,7);c0.fill();if(p.pintas){c.fillStyle='#fff';for(const [a,b] of[[-44,112],[-10,140],[26,108],[50,146],[-48,162],[10,170]]){c.beginPath();c.arc(a,b,7,0,7);c.fill()}}
  if(p.colete){c.fillStyle='#22262c';c0.fillRect(-46,70,92,110);c.fillStyle='#e8e8e8';c0.font='19px LEG';c0.textAlign='center';c0.fillText('POLÍCIA',0,122)}c.restore()}
 traco(c,8);tr();c.stroke();
 const cor=o.corrente===undefined?p.corrente:o.corrente;if(cor){const im=P[cor==='grossa'?'corrente_grossa':'corrente'];if(im){const w=cor==='grossa'?104:92,h=cor==='grossa'?98:104;c0.save();c0.shadowColor='rgba(0,0,0,.6)';c0.shadowBlur=5;c0.shadowOffsetY=3;c0.drawImage(im,-w/2,50,w,h);c0.restore();if(o.brilhoC){estrela(c0,w*.22,50+h*.8,18*Math.abs(S(o.brilhoC*4)),o.brilhoC,'#fff6cc')}}}
 if(o.violao){c0.save();c0.translate(-4,138);c0.rotate(-1.12+(o.violaoR||0));const im=P.violao;c0.shadowColor='rgba(0,0,0,.5)';c0.shadowBlur=8;c0.drawImage(im,-54,-178,108,277);c0.restore()}
 for(const [q,b] of[[-1,B.L],[1,B.R]])if(!b[4]&&b[1]>=88)braco(c,p,q,b);
 // cabeça
 c.save();c.translate(0,90);c.rotate(o.rot||0);c.translate(0,-90+(o.cabY||0));
 if(o.capuz){c.fillStyle='#15162a';traco(c,8);c.beginPath();c.ellipse(0,-6,124,126,0,0,7);c.fill();c.stroke()}
 cabeloTras(c,p);traco(c,8);
 c.fillStyle=p.pele;for(const d of[-1,1]){c.beginPath();c.arc(d*104-f*8,12,18,0,7);c.fill();c.stroke()}
 c.beginPath();c.ellipse(0,0,107,101,0,0,7);c.fillStyle=p.pele;c.fill();
 c0.save();c0.beginPath();c0.ellipse(0,0,105,99,0,0,7);c0.clip();c0.fillStyle='rgba(40,8,0,.17)';c0.beginPath();c0.ellipse(70,60,96,108,.5,0,7);c0.fill();c0.fillStyle='rgba(255,225,190,.13)';c0.beginPath();c0.ellipse(-44,-34,56,46,-.4,0,7);c0.fill();c0.restore();
 traco(c,8);c.beginPath();c.ellipse(0,0,107,101,0,0,7);c.stroke();
 if(!o.capuz)cabeloFrente(c,p);else{c.save();c.beginPath();c.ellipse(0,0,104,98,0,0,7);c.clip();c.fillStyle='#15162a';c.beginPath();c.ellipse(0,-104,124,58,0,0,7);c.fill();traco(c,7);c.stroke();c.restore()}
 const ex=20*f,ab=o.olho??1,fe=o.fecho||0,ocl=o.oculos??p.oculos;
 for(const d of[-1,1]){const cx=ex+d*39,rx=31,ry=31*ab*(1-fe),cy=10;
  if(ry<5){traco(c,6);c.beginPath();c.moveTo(cx-26,cy);c.quadraticCurveTo(cx,cy+(o.feliz?-14:12),cx+26,cy);c.stroke()}
  else{c0.save();c0.beginPath();c0.ellipse(cx,cy,rx,ry,0,0,7);c0.fillStyle='#fff';c0.fill();c0.clip();const pr=(o.brilho?16:11)*(o.pupila||1),px=cx+L*17,py=cy+1+(o.olharY||0)*Math.min(16,ry*.55);c0.fillStyle=T;c0.beginPath();c0.arc(px,py,pr,0,7);c0.fill();c0.fillStyle='#fff';c0.beginPath();c0.arc(px-pr*.35,py-pr*.4,pr*.32,0,7);c0.fill();if(o.brilho){c0.beginPath();c0.arc(px+pr*.35,py+pr*.4,pr*.2,0,7);c0.fill()}
   if(o.lagrima){c0.fillStyle='rgba(150,215,255,.75)';c0.beginPath();c0.ellipse(cx,cy+ry*(1.05-.35*Math.min(1,o.lagrima)),rx,ry*.55,0,0,7);c0.fill()}
   if(o.palpebra){c0.fillStyle=p.pele;c0.fillRect(cx-40,cy-ry-4,80,ry*o.palpebra+4);c0.fillStyle='rgba(0,0,0,.18)';c0.fillRect(cx-40,cy-ry-4,80,ry*o.palpebra+4);c0.fillStyle=T;c0.fillRect(cx-40,cy-ry+ry*o.palpebra-3,80,6)}c0.restore();traco(c,6.5);c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,7);c.stroke()}
  if(p.cilios&&ry>=5){traco(c,5);for(const k of[0,1]){c.beginPath();c.moveTo(cx+d*(22+k*6),cy-ry*.62+k*9);c.lineTo(cx+d*(33+k*7),cy-ry*.62-9+k*9);c.stroke()}}
  const by=-34+(o.sobrY||0)-(ab>1?(ab-1)*28:0)+(ab<1?(1-ab)*14:0)+fe*7,w=(o.sobr||0)*12;traco(c,p.bigode?9:8,p.bigode?'#b9b9be':T);c.beginPath();c.moveTo(cx-d*22,by-w);c.quadraticCurveTo(cx,by-6,cx+d*24,by+w);c.stroke()}
 if(o.lagrima)for(const d of[-1,1]){const cx=ex+d*44,n=o.lagrima;c0.save();c0.globalAlpha=.85;c0.fillStyle='#a8dcff';c0.beginPath();c0.moveTo(cx-6,34);c0.quadraticCurveTo(cx-10*n-3,60,cx+d*8-7*n,36+60*Math.min(1,n));c0.lineTo(cx+d*8+7*n,36+60*Math.min(1,n));c0.quadraticCurveTo(cx+10*n+3,60,cx+6,34);c0.fill();c0.restore();const u=((SD*.13+(o.t||0)*.9+(d>0?.5:0))%1);gota(c0,cx+d*(8+u*10),88+u*80,8+3*n,1-u*u)}
 if(ocl&&P.oculos){c0.save();c0.translate(ex,(o.oculosY||0)+12);c0.drawImage(P.oculos,-88,-34,176,74);c0.restore()}
 let my=62;if(p.bigode){my=74;c.save();c.translate(ex,50);c.fillStyle=p.bigode;traco(c,5);c.beginPath();c.moveTo(-44,14);c.quadraticCurveTo(-30,-14,0,-6);c.quadraticCurveTo(30,-14,44,14);c.quadraticCurveTo(20,8,0,9);c.quadraticCurveTo(-20,8,-44,14);c.closePath();c.fill();c.stroke();c.restore()}
 else{traco(c,4.5);c.beginPath();c.moveTo(ex-9+f*6,40);c.quadraticCurveTo(ex+f*12,47,ex+9+f*6,40);c.stroke()}
 const b=o.boca||'X';if(b==='sorriso'||b==='triste'){traco(c,7);const q=b==='sorriso'?1:-1;c.beginPath();c.moveTo(ex-28,my+(q<0?10:-2));c.quadraticCurveTo(ex,my+(q>0?22:-12),ex+28,my+(q<0?10:-2));c.stroke()}else c0.drawImage(P['Boca_'+b],ex-34,my-34,68,68);
 if(p.cavanhaque){c.fillStyle=T;c.beginPath();c.ellipse(ex*.9,my+27,13,8,0,0,7);c.fill()}
 if((o.bone??p.bone)&&P.bone){c0.save();c0.translate(6+f*6,-66+(o.boneY||0));c0.rotate(o.boneR||0);c0.drawImage(P.bone,-134,-78,262,150);c0.restore()}
 c.restore();
 for(const [q,b] of[[-1,B.L],[1,B.R]])if(b[4])braco(c,p,q,b);
 if(o.micro){c0.save();c0.translate(B.R[0]+4,B.R[1]+16);c0.rotate(-.42);c0.drawImage(P.micro,-25,-62,50,50*P.micro.height/P.micro.width);c0.restore();c.fillStyle=T;c.beginPath();c.arc(B.R[0],B.R[1]+8,14,0,7);c.fill();c.fillStyle=p.pele;c.beginPath();c.arc(B.R[0],B.R[1]+8,9,0,7);c.fill()}
 if(o.item)o.item(c0,B,c);
 c0.restore();
}
function estrela(c,x,y,r,rot=0,cor='#fff'){c.save();c.translate(x,y);c.rotate(rot);c.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,q=i%2?r*.28:r;c.lineTo(Math.cos(a)*q,S(a)*q)}c.closePath();c.fillStyle=cor;c.fill();c.restore()}
module.exports={createCanvas,loadImage,carregar,foto,P,F,GENTE,POSES,mix,boneco,desenho,mao,traco,golpe,clamp,lerp,k01,mola,estrela,gota,T};
