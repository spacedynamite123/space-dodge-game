// Everything drawn in neon: tubes of light, planets as records, the ship as the needle.
// Carried over from the approved style board. The helpers clamp, smooth, mix and TAU come from game.js.

const W=[
 {n:'Home Orbit',bg:'#04282c',body:'#0b4245',line:'#7dffcf',two:'#ffd9a0',ink:'#eafff8',ship:'#ffffff',flame:'#ff8a3c'},
 {n:'Ice',bg:'#1743a3',body:'#2a5cc6',line:'#d6f4ff',two:'#ffffff',ink:'#f3faff',ship:'#ffffff',flame:'#ff8a3c'},
 {n:'Fire',bg:'#2b0720',body:'#520f2e',line:'#ff6a3d',two:'#ffc98a',ink:'#fff0e8',ship:'#ffffff',flame:'#ffd34d'},
 {n:'Gold',bg:'#4a2a00',body:'#6e4305',line:'#ffd24a',two:'#fff1b8',ink:'#fff8e2',ship:'#ffffff',flame:'#ff8a3c'},
 {n:'Inverse',bg:'#ff8ad8',body:'#3d0838',line:'#ffd3f1',two:'#ffffff',ink:'#33052f',ship:'#33052f',flame:'#7a1fff'}
];
const cl=clamp,ss=smooth,$=i=>document.getElementById(i);

let GL=1; // glow setting
function tube(g,path,col,w=2,a=1,glow=1){glow*=GL;g.strokeStyle=col;
 if(glow){g.globalAlpha=.1*a*glow;g.lineWidth=w*7;g.beginPath();path();g.stroke();g.globalAlpha=.22*a*glow;g.lineWidth=w*3.2;g.beginPath();path();g.stroke()}
 g.globalAlpha=a;g.lineWidth=w;g.beginPath();path();g.stroke();g.globalAlpha=1}
const ring=(g,r,a=0,b=TAU)=>{g.moveTo(Math.cos(a)*r,Math.sin(a)*r);g.arc(0,0,r,a,b)};
const crackPts=[[-1.02,.1],[-.62,-.12],[-.38,.14],[-.08,-.1],[.2,.12],[.5,-.14],[.72,.08],[1.02,-.08]];

let SKIN=SHIPS[0]; // the ship you fly, from ships.js
function ship(g,x,y,z,k,o={}){const w=W[k],q=o.skin||SKIN,hull=()=>q.hull(g);g.save();g.translate(x,y);g.rotate(o.tilt||0);g.scale(z,z);
 const f=o.flame??1;tube(g,()=>{for(const[a,b]of q.jets){g.moveTo(a,b);g.lineTo(a,b+13*f)}},q.flame,q.jet,1,1.3);
 g.globalAlpha=1;g.fillStyle=q.fill;g.beginPath();hull();g.fill();
 if(q.mark)tube(g,()=>q.mark(g),q.line,1.3,.6,0);
 tube(g,hull,o.hit?w.line:q.line,2.2,o.hit?.55:1,1.2);
 if(q.seat){const[a,b,c,d,e]=q.seat;g.fillStyle=e;g.beginPath();g.ellipse(a,b,c,d,0,0,TAU);g.fill()}
 g.rotate(-(o.tilt||0));
 if(o.ammo!=null)for(let i=0;i<12;i++){const a=-Math.PI/2+i*TAU/12,on=i<o.ammo;tube(g,()=>{g.moveTo(Math.cos(a)*42,Math.sin(a)*42);g.lineTo(Math.cos(a)*47,Math.sin(a)*47)},w.ship,2.4,on?1:.2,0)}
 g.restore()}

function trail(g,x1,y1,x2,y2,col,z,a){g.save();for(let i=0;i<4;i++){g.globalAlpha=a*[.1,.18,.4,1][i];g.fillStyle=i===3?'#fff':col;const b=[22,13,7,2.6][i]*z,l=Math.hypot(x2-x1,y2-y1)||1,nx=-(y2-y1)/l*b,ny=(x2-x1)/l*b;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2+nx,y2+ny);g.lineTo(x2-nx,y2-ny);g.closePath();g.fill()}g.restore()}
const txt=(g,s,x,y,z,col,al='left',a=1)=>{g.globalAlpha=a;g.fillStyle=col;g.textAlign=al;g.font=`${z}px "Tilt Neon", "Instrument Sans", sans-serif`;g.fillText(s,x,y);g.globalAlpha=1};

function stars(g,w,h,k,t){const p=W[k];g.fillStyle=k===4?p.ink:p.two;for(let i=0;i<46;i++){const x=((i+1)*.5698403%1)*w,y=((i*.7548777+t*(.012+.012*(i%3)))%1)*h*.86;g.globalAlpha=.22+.13*(i%4);g.beginPath();g.arc(x,y,i%9?1:1.9,0,TAU);g.fill()}g.globalAlpha=1}
function backdrop(g,w,h,k,t){const p=W[k];g.fillStyle=p.bg;g.fillRect(0,0,w,h);
 // the world itself: a giant record turning below you
 const R=Math.max(w,h)*.95,cx=w*.5,cy=h+R*.62;g.save();g.translate(cx,cy);g.globalAlpha=k===4?.16:.5;g.fillStyle=k===4?'#fff':p.body;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
 for(let i=0;i<9;i++)tube(g,()=>ring(g,R-i*(i>3?24:19)-(i>3?14:0),Math.PI,TAU),k===4?p.ink:p.line,1.3,i?.16:.5,0);
 for(let i=0;i<5;i++){const a=-Math.PI/2+((i/5*1.6+t*.02)%1.6-.8);tube(g,()=>{for(let j=0;j<6;j++)ring(g,R-j*20-4,a,a+.05+.02*j)},k===4?p.ink:p.two,1.6,.3,0)}g.restore();
 stars(g,w,h,k,t)}

const dot=(g,x,y,r,c,a=1)=>{g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.globalAlpha=1};
const warn=(g,path,c,t,a=.95)=>{g.save();g.setLineDash([9,12]);g.lineDashOffset=-t*46;g.strokeStyle=c;g.lineWidth=2.6;g.globalAlpha=a;g.beginPath();path();g.stroke();g.restore()};

// the record label is an eye: it follows the ship, and crosses out when the boss is open
function eye(g,x,y,r,k,lx,ly,st){const w=W[k];g.save();g.translate(x,y);dot(g,0,0,r*1.22,w.body);dot(g,0,0,r,w.two);
 if(st<0){for(const s of[-1,1])tube(g,()=>{g.moveTo(-r*.45,-r*.45*s);g.lineTo(r*.45,r*.45*s)},w.body,r*.2,1,0)}
 else{const a=Math.atan2(ly-y,lx-x);dot(g,Math.cos(a)*r*.32,Math.sin(a)*r*.32,r*.46,w.body);dot(g,Math.cos(a)*r*.32-r*.14,Math.sin(a)*r*.32-r*.15,r*.11,'#fff');
  g.beginPath();g.arc(0,0,r*1.03,0,TAU);g.clip();g.fillStyle=w.body;g.fillRect(-r*1.1,-r*1.1,r*2.2,r*(.62+(1-st)*1.3));tube(g,()=>{g.moveTo(-r,-r*(.48-(1-st)*1.3));g.lineTo(r,-r*(.48-(1-st)*1.3))},w.line,r*.09,1,0)}
 g.restore()}

const xpos=(v,R)=>{const i=Math.min(4,Math.floor(v)),f=v-i,bw=R*.145;return[-Math.PI/2+f*3*TAU,R*.975-i*bw*1.06-bw*.1-f*bw*.8]};
const zigz=(g,r1,r2,s)=>{for(let i=0;i<=5;i++)g[i?'lineTo':'moveTo'](mix(r1,r2,i/5),(i%2?1:-1)*s)};
// run: {len, marks:[[place, 0 skim | 1 slice | 2 hit]], won}
function runRecord(g,cx,cy,R,v,time,run){const cur=0,T=run.len,bw=R*.145,col=i=>i===4?'#ff8ad8':W[i].line;g.save();g.translate(cx,cy);dot(g,0,0,R,'#120a18');
 for(let i=0;i<5;i++){const o=R*.975-i*bw*1.06;g.globalAlpha=i<v?.9:.35;g.fillStyle=i===4?'#4a0f44':W[i].bg;g.beginPath();g.arc(0,0,o,0,TAU);g.arc(0,0,o-bw,0,TAU,true);g.fill();g.globalAlpha=1;tube(g,()=>g.arc(0,0,o-bw*.5,0,TAU),col(i),1,i<v?0:.3,0);
  const e=Math.min(1,v-i);if(e>0)tube(g,()=>{const n=Math.ceil(e*170);for(let j=0;j<=n;j++){const[a,r]=xpos(i+Math.min(e,j/170)*.9999,R);g[j?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}},col(i),cl(R/170,1,2.1),.8,.7)}
 for(const[q,t]of run.marks){if(q>v||t===2)continue;const[a,r]=xpos(q,R);if(t)tube(g,()=>{g.moveTo(Math.cos(a)*(r-bw*.2),Math.sin(a)*(r-bw*.2));g.lineTo(Math.cos(a)*(r+bw*.2),Math.sin(a)*(r+bw*.2))},'#fff',cl(R/120,1.6,3),1,0);else dot(g,Math.cos(a)*r,Math.sin(a)*r,cl(R/95,1.9,3.6),'#fff')}
 for(const[q,t]of run.marks){if(q>v+.001||t!==2)continue;const[a,r]=xpos(q,R);g.save();g.rotate(a);tube(g,()=>zigz(g,r-bw*.62,r+bw*.62,bw*.13),'#ff5a4a',cl(R/75,2.4,4.6),1,1.1);g.restore()}
 const[a,r]=xpos(Math.min(v,T),R),sx=Math.cos(a)*r,sy=Math.sin(a)*r;eye(g,0,0,R*.17,cur,sx,sy,run.won?-1:1);
 const done=v>=T-.001;ship(g,sx,sy,cl(R/210,.6,1.4),cur===4?0:cur,{tilt:a+Math.PI+(done&&!run.won?.5:0),flame:done&&!run.won?.1:1.4,hit:false});
 if(done&&!run.won)tube(g,()=>{for(let j=0;j<8;j++){const b=j*TAU/8+.3,c=R*.1,d=R*(.135+.012*Math.sin(time*6+j));g.moveTo(sx+Math.cos(b)*c,sy+Math.sin(b)*c);g.lineTo(sx+Math.cos(b)*d,sy+Math.sin(b)*d)}},'#ff5a4a',cl(R/110,1.6,3),.9,.8);g.restore()}

// ---------- planets ----------
// A planet is drawn once per size and reused, so a full screen stays smooth. Only the label notch turns.
const SPR=new Map();let sprScale=2;
function clearSprites(scale){sprScale=scale||sprScale;SPR.clear()}
function record(r){r=Math.round(r);let s=SPR.get(r);if(s)return s;
 const w=W[0],lw=cl(r/34,1.3,2.6),pad=Math.ceil(lw*4)+2,size=r+pad,c=document.createElement('canvas'),n=Math.max(2,Math.round(r/11));c.width=c.height=Math.ceil(size*2*sprScale);
 const g=c.getContext('2d');g.lineCap='round';g.scale(sprScale,sprScale);g.translate(size,size);g.fillStyle=w.body;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
 g.save();g.clip();g.globalAlpha=.28;g.fillStyle='#000';g.beginPath();g.rect(-r*1.2,-r*1.2,r*2.4,r*2.4);g.arc(-r*.28,-r*.3,r*1.06,0,TAU,true);g.fill();g.restore();
 for(let i=0;i<n;i++){const q=r*(1-i*.62/n),edge=i===0;tube(g,()=>ring(g,q),w.line,edge?lw:lw*.7,edge?1:.42,edge?1:0);if(!edge)for(const a of[-2.55,.6])tube(g,()=>ring(g,q,a,a+.5),w.two,lw*.8,.85,0)}
 dot(g,0,0,r*.24,w.two);dot(g,0,0,Math.max(1.5,r*.055),w.body);s={c,size,r};SPR.set(r,s);return s}
function disc(g,r,t,a=1){const s=record(r),k=r/s.r,z=s.size*k,n=t*.9;g.globalAlpha=a;g.drawImage(s.c,-z,-z,z*2,z*2);g.fillStyle=W[0].body;g.beginPath();g.arc(Math.cos(n)*r*.155,Math.sin(n)*r*.155,Math.max(1,r*.028),0,TAU);g.fill();g.globalAlpha=1}
const crackLine=(g,r)=>()=>crackPts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0]*r,p[1]*r));
// split: 0 is whole, above 0 the halves drift apart
function planet(g,x,y,r,t,o={}){const sp=o.split||0,ang=o.ang??-.35,a=o.alpha??1;if(r<=0||a<=0)return;g.save();g.translate(x,y);
 if(!o.crack&&!sp)disc(g,r,t,a);
 else{g.rotate(ang);const off=r*.035;for(const s of[-1,1]){g.save();g.translate(sp*r*.35*s,s*(off+sp*r*.95));g.rotate(sp*.5*s);g.beginPath();g.moveTo(-r*1.5,s*r*1.6);[[-1.5,.1],...crackPts,[1.5,-.08]].forEach(p=>g.lineTo(p[0]*r,p[1]*r));g.lineTo(r*1.5,s*r*1.6);g.closePath();g.clip();g.rotate(-ang);disc(g,r,t,a);g.restore()}
  if(o.crack&&!sp){tube(g,crackLine(g,r),W[0].two,cl(r/20,2,4),.8+.2*Math.sin(t*9),2);tube(g,crackLine(g,r),'#fff',cl(r/34,1.2,2.4),1,0)}g.rotate(-ang)}
 if(o.lit){const n=Math.max(2,Math.round(r/11)),lw=cl(r/34,1.3,2.6);for(let i=0;i<n;i++){const q=r*(1-i*.62/n),h=.75*(1-i/n);tube(g,()=>ring(g,q,o.lit.a-h,o.lit.a+h),W[0].two,lw*1.5,o.lit.v,1.4)}}
 if(o.flash)dot(g,0,0,r,'#fff',o.flash*.45);g.restore()}
