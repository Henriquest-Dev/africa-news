// capa do vídeo: antes | depois. node capa.cjs <saida.jpg> [variante]
const A=require('./arte.cjs'),fs=require('fs'),{P}=A,V=process.argv[3]||'a';(async()=>{await A.carregar();
const W=1920,H=1080,M=952,cv=A.createCanvas(W,H),c=cv.getContext('2d'),img=n=>A.loadImage(__dirname+'/fotos/pronto/'+n);
const cobre=(i,x,w,o={})=>{const k=Math.max(w/i.width,H/i.height)*(o.z||1),l=i.width*k,h=i.height*k;c.drawImage(i,x+(w-l)*(o.ax??.5),(H-h)*(o.ay??.5),l,h)};
const lado=(x,w,f)=>{c.save();c.beginPath();c.rect(x,0,w,H);c.clip();f();c.restore()};
const luz=(x,y,r,cor)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,cor);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H)};
// contorno claro para o boneco saltar do fundo
const recorte=(cor,b,f)=>{const t=A.createCanvas(W,H),d=t.getContext('2d');f(d);const s=A.createCanvas(W,H),e=s.getContext('2d');for(let i=0;i<40;i++)e.drawImage(t,Math.cos(i/40*6.283)*b,Math.sin(i/40*6.283)*b);e.globalCompositeOperation='source-in';e.fillStyle=cor;e.fillRect(0,0,W,H);c.drawImage(s,0,0);c.drawImage(t,0,0)};
const letra=(d,s,x,y,t,cor,b)=>{d.font=`800 ${t}px "Baloo 2","Baloo2",Baloo`;d.textAlign='center';d.textBaseline='middle';d.lineJoin='round';d.lineWidth=b;d.strokeStyle='#14121c';d.strokeText(s,x,y);d.fillStyle=cor;d.fillText(s,x,y)};
const fav=await img('paraii@sol.jpg'),pal=await img('palco@.jpg');
lado(0,M,()=>{c.filter='blur(5px) saturate(1.35) brightness(1.12)';cobre(fav,-20,M+40,{z:1.15,ax:.55,ay:.6});c.filter='none';
 recorte('#fff',9,d=>{A.boneco(d,'davi',440,600,2.65,{capuz:0,sobr:-.55,olhar:.05,palpebra:.42,boca:'X',semSombra:1,lagrima:.0,bracos:{L:[-82,171,-46,139,0],R:[146,84,150,158,1]},pernas:{tipo:'sem'},item:0});
  const r=P.o_radio;if(r){d.save();d.translate(827,800);d.rotate(.12);const h=430,w=h*r.width/r.height;d.drawImage(r,-w/2,-h*.72,w,h);d.restore();d.fillStyle='#14121c';d.beginPath();d.arc(827,840,58,0,7);d.fill();d.fillStyle='#8a5136';d.beginPath();d.arc(827,840,46,0,7);d.fill()}
  letra(d,'PCC',440,1008,138,'#fff',26)})});
lado(M,W-M,()=>{c.filter='blur(3px) saturate(1.3) brightness(1.3)';cobre(pal,M-20,W-M+40,{z:1.1});c.filter='none';luz(1440,420,760,'rgba(255,190,40,.55)');
 c.fillStyle='#ffd23a';let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<70;i++){c.save();c.translate(M+R()*(W-M),R()*H);c.rotate(R()*6);c.globalAlpha=.9;c.fillStyle=['#ffd23a','#fff','#ff4b4b'][i%3];c.fillRect(-9,-4,18,8);c.restore()}
 recorte('#ffd23a',9,d=>A.boneco(d,'davif',1440,600,2.65,{oculos:1,oculosY:-6,fecho:1,micro:1,boca:'A',sobr:-.3,semSombra:1,corrente:'grossa',pernas:{tipo:'sem'}}));
});
c.fillStyle='#14121c';c.fillRect(M-8,0,16,H);
// seta
c.save();c.translate(958,235);c.beginPath();c.moveTo(-190,60);c.quadraticCurveTo(-40,-70,95,-28);c.lineTo(80,-92);c.lineTo(215,22);c.lineTo(62,88);c.lineTo(78,30);c.quadraticCurveTo(-40,-6,-172,92);c.closePath();c.lineJoin='round';c.lineWidth=34;c.strokeStyle='#fff';c.stroke();c.lineWidth=16;c.strokeStyle='#14121c';c.stroke();c.fillStyle='#ff2a2a';c.fill();c.restore();
const f=A.createCanvas(1280,720);f.getContext('2d').drawImage(cv,0,0,1280,720);fs.writeFileSync(process.argv[2],f.toBuffer('image/jpeg',93))})()
