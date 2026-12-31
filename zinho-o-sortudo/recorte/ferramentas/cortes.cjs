// procura cabeças, cabelos e chapéus cortados pela margem do ecrã
const A=require('../arte.cjs'),X=require('../cenas.cjs'),F=require('../filme.cjs');(async()=>{await A.carregar();const k=+process.argv[2],n=+process.argv[3];let id,R={};
X.nota=(c,q,x,y,s,H,o)=>{const m=c.getTransform(),P=(a,b)=>[m.a*a+m.c*b+m.e,m.b*a+m.d*b+m.f],w=(o.bone===0?125:150)*s,[l,t]=P(x-w,y-H*s),[r,b]=P(x+w,y+100*s);if(r<30||l>1890)return;const e=[t<-4&&'topo '+Math.round(t),l<-12&&'esq '+Math.round(l),r>1932&&'dir '+Math.round(r),b>1090&&'baixo '+Math.round(b)].filter(Boolean);if(e.length){(R[id]??=new Set()).add(q+' '+e.join(','))}};
for(let i=k;i<F.PL.length;i+=n){const p=F.PL[i];id=p.i+'.'+p.j;for(const u of[.12,.55,.97])await F.quadro(p.a+(p.b-p.a)*u)}for(const j in R)console.log(j,[...R[j]].join(' ; '))})()
