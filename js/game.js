{
const $=i=>document.getElementById(i),R=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,T=48;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const cv=$('cv'),X=cv.getContext('2d',{willReadFrequently:true}),Y=$('ink').getContext('2d');let W,H,dpr,z,now=0;
let detail=0,pixel=1,inkScale=1;                 // detail: pixels per drawing unit, or 0 for smooth graphics. pixel: how big one pixel is on the screen
const size=()=>{const screen=devicePixelRatio||1;W=innerWidth;H=innerHeight;z=clamp(Math.min(W/720,H/480),.8,1.9);inkScale=Math.min(screen,2);dpr=inkScale;
  if(detail){({pixel,zoom:z}=Pixels.fit(z,detail,screen));dpr=1/pixel}cv.width=Math.ceil(W*dpr);cv.height=Math.ceil(H*dpr);cv.style.width=cv.width/dpr+'px';cv.style.height=cv.height/dpr+'px';$('ink').width=W*inkScale;$('ink').height=H*inkScale};
addEventListener('resize',size);size();
const seed=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};

/* ---------- drawing helpers ---------- */
const paths=new Map(),P=(c,col,d)=>{let p=paths.get(d);if(!p)paths.set(d,p=new Path2D(d));c.fillStyle=col;c.fill(p)};
const L=(c,col,w,d)=>{let p=paths.get(d);if(!p)paths.set(d,p=new Path2D(d));c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.stroke(p)};
const E=(c,col,x,y,rx,ry=rx)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()};
const RR=(c,col,x,y,w,h,r=0)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const glow=(c,x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
/* sprites are drawn once and kept. In pixel graphics they also get their outline and light once */
const canvas=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e};
const sculpted=c=>{const{width:w,height:h}=c.canvas,d=c.getImageData(0,0,w,h);Pixels.sculpt(d.data,w,h);c.putImageData(d,0,0)};
let inBlock=false;const sprites=new Map(),sprite=(name,w,h,f)=>{const key=name+(inBlock?'*':'');let s=sprites.get(key);if(!s){const k=detail||2;s=canvas(Math.ceil(w*k),Math.ceil(h*k));const c=s.getContext('2d',{willReadFrequently:!!detail});c.scale(k,k);f(c);if(detail&&!inBlock)sculpted(c);s.w=w;s.h=h;sprites.set(key,s)}return s};
/* draws something that moves as one solid pixel shape, with a long shadow on the ground. The box says how far it reaches from its feet */
const buffer=canvas(8,8).getContext('2d',{willReadFrequently:true}),shade=canvas(8,8).getContext('2d',{willReadFrequently:true});
const MAN={side:62,up:112,down:18},WIDE={side:112,up:146,down:50},MONSTER={side:112,up:178,down:22},BUILDING={side:176,up:292,down:44};
const REDRAW=1/8;let stills=new WeakMap();          // finished pictures of buildings, redrawn 8 times a second
const roomFor=(c,w,h)=>{if(c.canvas.width<w||c.canvas.height<h){c.canvas.width=Math.max(w,c.canvas.width);c.canvas.height=Math.max(h,c.canvas.height)}};
function block(draw,{side,up,down},shadow=true,still=null){
  const m=X.getTransform(),k=Math.hypot(m.a,m.b),l=Math.ceil(side*k)+2,t=Math.ceil(up*k)+2,w=l*2,h=t+Math.ceil(down*k)+2,x=Math.round(m.e)-l,y=Math.round(m.f)-t;if(x>cv.width||y>cv.height||x+w+t<0||y+h<0)return;
  const old=still&&stills.get(still),put=(to,x,y)=>{if(shadow){const a=to.globalAlpha;to.globalAlpha=a*.26;to.setTransform(1,0,-.75,.36,x+l,y+t);to.drawImage(shade.canvas,0,0,w,t,-l,-t,w,t);to.setTransform(1,0,0,1,0,0);to.globalAlpha=a}to.drawImage(buffer.canvas,0,0,w,h,x,y,w,h)};
  const show=f=>{X.save();X.setTransform(1,0,0,1,0,0);X.imageSmoothingEnabled=false;f();X.restore()};
  if(old&&old.k==k&&now>=old.at&&now<old.at+REDRAW)return show(()=>X.drawImage(old.picture,x,y));
  const c=buffer;roomFor(c,w,h);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;c.setTransform(m.a,m.b,m.c,m.d,l,t);
  c.save();inBlock=true;try{draw(c)}finally{inBlock=false}c.restore();const d=c.getImageData(0,0,w,h);Pixels.sculpt(d.data,w,h);c.putImageData(d,0,0);
  if(shadow){const q=shade;roomFor(q,w,h);q.globalCompositeOperation='copy';q.drawImage(c.canvas,0,0,w,h,0,0,w,h);q.globalCompositeOperation='source-in';q.fillStyle='#0d0a24';q.fillRect(0,0,w,h)}
  if(!still)return show(()=>put(X,x,y));
  const picture=old?.k==k?old.picture:canvas(w+t,h),p=picture.getContext('2d',{willReadFrequently:true});p.imageSmoothingEnabled=false;p.clearRect(0,0,w+t,h);put(p,0,0);
  stills.set(still,{picture,k,at:old?.k==k?now:now-R()*REDRAW});show(()=>X.drawImage(picture,x,y))}
const solid=(c,box,draw,shadow,still)=>detail&&c===X?block(draw,box,shadow,still):draw(c);
/* words are drawn on a sharp layer above the pixels */
const ink=(text,x,y,{size,color,edge=4,alpha=1,font='"Zen Maru Gothic",sans-serif'})=>{const m=X.getTransform(),k=m.a/dpr*inkScale;Y.setTransform(1,0,0,1,m.e/dpr*inkScale+x*k,m.f/dpr*inkScale+y*k);Y.scale(k,k);Y.globalAlpha=alpha;Y.font=`700 ${size}px ${detail?'"Pixelify Sans",':''}${font}`;Y.textAlign='center';Y.lineJoin='round';if(edge){Y.lineWidth=edge;Y.strokeStyle='#1b1430';Y.strokeText(text,0,0)}Y.fillStyle=color;Y.fillText(text,0,0)};

/* hair styles. top goes around the head. hang falls behind the body, and w makes it sway. front goes over the face */
const plait=(c,o,n)=>{for(let i=0;i<n;i++){E(c,o.hair,(i%2?1.4:-1.4),i*6,4.6-i*.25,4);E(c,'#0002',(i%2?2.6:-.2),i*6+1.500,2.4,2)}E(c,o.sash,0,n*6-2,3.2);P(c,o.hair,`M-3 ${n*6} L0 ${n*6+8} L3 ${n*6}Z`)};
const HAIR={
  spiky:{top:(c,o)=>P(c,o.hair,'M-15 -36 L-24 -42 L-17 -47 L-23 -57 L-12 -56 L-11 -67 L-2 -59 L6 -69 L9 -58 L20 -61 L17 -49 L24 -44 L15 -36Z')},
  short:{top:(c,o)=>P(c,o.hair,'M-16 -36 Q-20 -60 -4 -61 L2 -65 L5 -60 Q20 -58 16 -36Z')},
  long:{hang(c,o){P(c,o.hair,'M-16 -46 Q-23 -22 -17 -9 Q0 -4 17 -9 Q23 -22 16 -46Z');P(c,'#0002','M6 -46 Q12 -22 8 -7 Q13 -7 17 -9 Q23 -22 16 -46Z')},top:(c,o)=>P(c,o.hair,'M-17 -30 Q-20 -60 0 -60 Q20 -60 17 -30Z')},
  ponytail:{hang(c,o,w){c.translate(10,-54);c.rotate(-w*.03);P(c,o.hair,'M-4 -4 Q18 -12 21 10 Q22 26 12 36 Q13 14 -2 6Z');E(c,o.sash,2,0,4)}},
  pigtails:{hang(c,o,w){for(const s of[-1,1]){c.save();c.translate(s*15,-48);c.rotate(-s*.25+w*.02);P(c,o.hair,'M-3 -3 Q-9 14 0 28 Q9 14 3 -3Z');E(c,o.sash,0,0,3.6);c.restore()}}},
  bun:{top(c,o){E(c,o.hair,0,-61,7.5);E(c,'#0002',2,-60,5)}},
  bob:{top:(c,o)=>P(c,o.hair,'M-18 -28 Q-22 -60 0 -60 Q22 -60 18 -28 Q14 -25 9 -28 L-9 -28 Q-14 -25 -18 -28Z')},
  curly:{top(c,o){for(let i=0;i<9;i++){const a=Math.PI*(.95+i*1.1/8);E(c,o.hair,Math.cos(a)*16,-44+Math.sin(a)*15,7.5)}}},
  mohawk:{top:(c,o)=>P(c,o.hair,'M-6 -50 L-9 -66 L-4 -64 L-3 -76 L2 -69 L7 -75 L7 -63 L11 -64 L7 -50Z')},
  messy:{top:(c,o)=>P(c,o.hair,'M-15 -32 L-23 -33 L-19 -40 L-27 -45 L-19 -50 L-22 -60 L-12 -57 L-8 -67 L-1 -59 L8 -67 L10 -58 L21 -61 L18 -51 L27 -48 L20 -41 L24 -34 L15 -32Z')},
  sweep:{top:(c,o)=>P(c,o.hair,'M-17 -34 Q-21 -60 2 -62 Q24 -61 20 -36 L16 -34Z'),front:(c,o)=>{P(c,o.hair,'M-14 -46 Q-8 -59 6 -57 Q18 -53 15 -30 Q10 -32 9.500 -39 Q8 -45 -2 -47 Q-9 -48 -14 -46Z');P(c,'#0002','M15 -46 Q17 -38 15 -30 Q12 -32 12 -40Z')}},
  wolf:{hang:(c,o)=>P(c,o.hair,'M-16 -46 L-24 -22 L-16 -26 L-13 -13 L-6 -22 L0 -11 L6 -22 L13 -13 L16 -26 L24 -22 L16 -46Z'),top:(c,o)=>P(c,o.hair,'M-16 -34 L-23 -38 L-18 -46 L-20 -58 L-9 -57 L-3 -65 L4 -58 L14 -63 L16 -51 L22 -39 L16 -34Z')},
  flame:{top(c,o){P(c,o.hair,'M-16 -38 Q-25 -50 -17 -64 Q-14 -57 -10 -58 Q-13 -72 1 -84 Q0 -73 6 -68 Q10 -71 10 -78 Q20 -66 17 -54 Q20 -56 22 -60 Q25 -46 16 -38Z');P(c,'#ffffff3a','M-5 -58 Q-6 -68 0 -75 Q0 -67 5 -60Z')}},
  wavy:{hang(c,o){P(c,o.hair,'M-16 -46 Q-27 -38 -20 -30 Q-28 -21 -20 -14 Q-22 -6 -14 -4 Q-8 -9 0 -5 Q8 -9 14 -4 Q22 -6 20 -14 Q28 -21 20 -30 Q27 -38 16 -46Z');P(c,'#0002','M8 -46 Q17 -36 10 -28 Q18 -20 11 -6 L14 -4 Q22 -6 20 -14 Q28 -21 20 -30 Q27 -38 16 -46Z')},top:(c,o)=>P(c,o.hair,'M-18 -32 Q-23 -48 -14 -56 Q-8 -64 0 -60 Q8 -64 14 -56 Q23 -48 18 -32Z')},
  braid:{hang(c,o,w){c.translate(15,-42);c.rotate(-.12-w*.02);plait(c,o,6)},top:(c,o)=>P(c,o.hair,'M-16 -36 Q-20 -60 0 -60 Q20 -60 17 -36Z')},
  braids:{hang(c,o,w){for(const s of[-1,1]){c.save();c.translate(s*17,-38);c.rotate(-s*.1+w*.015);plait(c,o,4);c.restore()}},top:(c,o)=>P(c,o.hair,'M-18 -34 Q-19 -60 0 -60 Q19 -60 18 -34Z')},
  buns:{top(c,o){for(const s of[-1,1]){E(c,o.hair,s*13,-59,8);E(c,'#0002',s*13+2,-58,5);E(c,o.sash,s*10,-54,3.2)}}},
  topknot:{top(c,o){P(c,o.hair,'M-3 -58 Q-14 -66 -9 -75 Q-3 -70 0 -78 Q4 -70 10 -74 Q13 -65 3 -58Z');RR(c,o.sash,-5,-62,10,5,2)}},
  afro:{top(c,o){for(let i=0;i<12;i++){const a=i*TAU/12;if(Math.sin(a)<.6)E(c,o.hair,Math.cos(a)*18,-49+Math.sin(a)*16,9)}E(c,o.hair,0,-51,21,18);E(c,'#ffffff1f',-7,-60,7,5)}},
  buzz:{front:(c,o)=>L(c,'#0003',1.500,'M-9 -51 L-7 -53 M-2 -54 L0 -56 M6 -53 L8 -55')}};
/* outfits. inner is the color under a coat, arm the sleeve color, leg the trousers. behind is drawn first, body over the chest,
   and sleeve over one arm: x grows away from the body, and y 0 is the feet. o.robe is the outfit color and o.trim the second color */
const inside=(c,d,f)=>{c.save();let p=paths.get(d);if(!p)paths.set(d,p=new Path2D(d));c.clip(p);f();c.restore()};
const COAT={left:'M-11 -32.500 L-3.500 -33 L-5 -4 L-18 -3 L-14 -26Z',right:'M11 -32.500 L3.500 -33 L5 -4 L18 -3 L14 -26Z',back:'M-11 -32.500 L11 -32.500 L14 -26 L18 -3 L-18 -3 L-14 -26Z',sleeve:'M-4 -30.500 L3 -30.500 L7.500 -14 L-4.500 -13Z'};
/* a coat that hangs open. pattern(c, o, part) draws on it, and part is 'left', 'right' or 'sleeve' */
const haori=pattern=>({inner:'#2b2a3e',
  body(c,o,back){for(const part of back?['back']:['left','right']){P(c,o.robe,COAT[part]);inside(c,COAT[part],()=>{pattern(c,o,part);RR(c,'#0002',7,-34,14,34)})}if(!back)L(c,o.trim,2,'M-3.800 -32.500 L-5 -5 M3.800 -32.500 L5 -5')},
  sleeve(c,o,side){P(c,o.robe,COAT.sleeve);inside(c,COAT.sleeve,()=>pattern(c,o,'sleeve',side))}});
const hem=(c,o)=>{RR(c,o.trim,-20,-8,40,2.600);RR(c,o.trim,-6,-17,16,2.200)};
const checks=(c,o)=>{for(let y=0;y<8;y++)for(let x=0;x<9;x++)if((x+y)%2)RR(c,o.trim,-22.500+x*5,-35+y*5,5,5)};
const flames=(c,o,part)=>part=='sleeve'?P(c,o.trim,'M-6 -12 L-6 -18 L-3.500 -22 L-1.500 -18 L1.500 -24 L3.500 -18.500 L6 -21 L9 -12Z'):P(c,o.trim,'M-20 0 L-20 -10 L-16 -17 L-13 -10 L-9 -20 L-6 -10 L-3 -15 L0 -9 L3 -15 L6 -10 L9 -20 L13 -10 L16 -17 L20 -10 L20 0Z');
const waves=(c,o)=>{c.strokeStyle=o.trim;c.lineWidth=1.500;for(let y=0;y<5;y++)for(let x=0;x<6;x++){c.beginPath();c.arc(-20+x*8+(y%2)*4,-3-y*6.500,3.700,Math.PI,TAU);c.stroke()}};
const split=(c,o,part,side)=>{if(part=='right'||part=='back'||side>0)RR(c,o.trim,part=='back'?0:-20,-36,40,36)};
const slim=(c,col)=>RR(c,col,-3.500,-30,7,15,4),wide=(c,o)=>{P(c,o.robe,COAT.sleeve);L(c,o.trim,2,'M-4 -14 L7 -15')},collar=(c,col,w=2.600)=>L(c,col,w,'M-6 -32.500 L1 -23 M6 -32.500 L-1 -23');
const star=(c,col,x,y,r)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10-TAU/4,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.fill()};
const fluff=(c,y,w,r)=>{for(let x=-w;x<=w;x+=r*1.300)E(c,'#f7f2ff',x,y,r,r*.9)};
const OUTFITS={
  suit:{},haori:haori(hem),checks:haori(checks),flames:haori(flames),waves:haori(waves),split:haori(split),
  kimono:{body(c,o,back){P(c,o.robe,'M-12 -32 L12 -32 L15.500 -2 L-15.500 -2Z');P(c,'#0002','M4 -32 L12 -32 L15.500 -2 L5 -2Z');if(!back){collar(c,o.trim);L(c,'#0003',1.500,'M0 -14 L4 -2')}for(const[x,y]of[[-10,-7],[-4,-4.500],[9,-8],[10,-4]])E(c,o.trim,x,y,1.900);RR(c,o.sash,-13.500,-23,27,8.500,1.500);RR(c,'#0003',-13.500,-19.500,27,1.500);if(back)RR(c,o.sash,-7,-27,14,14,3)},sleeve:wide},
  gi:{arm:o=>o.skin||'#f3c9a0',body(c,o,back){if(!back){P(c,o.skin||'#f3c9a0','M-4 -33 L4 -33 L0 -24Z');collar(c,o.trim,3)}L(c,o.sash,3,'M-3 -16 L-5 -8 M2 -16 L4 -7')},sleeve(c,o){P(c,o.robe,'M-4 -31 L4 -30 L4.500 -24.500 L2.500 -26 L.500 -23.500 L-1.500 -26 L-4 -24Z')}},
  samurai:{inner:'#2b2a3e',arm:()=>'#2b2a3e',body(c,o,back){RR(c,o.robe,-12,-32,24,14,2);for(const y of[-28.500,-24.500,-20.500])RR(c,o.trim,-12,y,24,1.500);for(const x of[-13.500,-4.500,4.500]){RR(c,o.robe,x,-15,8.500,10,1.500);RR(c,o.trim,x,-9,8.500,1.500)}if(!back)E(c,'#ffd34d',0,-29,2.600)},sleeve(c,o){RR(c,o.robe,-5.500,-33,12,13,2);RR(c,o.trim,-5.500,-29,12,1.500);RR(c,o.trim,-5.500,-24.500,12,1.500)}},
  cape:{inner:'#33304a',arm:()=>'#33304a',behind(c,o,w){P(c,o.robe,`M-11 -33 L11 -33 Q17 -18 ${20+w*.6|0} -3 L${10+w*.6|0} -5 L${w*.6|0} -2 L${-10+w*.6|0} -5 L${-20+w*.6|0} -3 Q-17 -18 -11 -33Z`)},
    body(c,o,back){if(back){P(c,o.robe,'M-13 -33 L13 -33 Q19 -18 21 -2 L10 -5 L0 -1 L-10 -5 L-21 -2 Q-19 -18 -13 -33Z');L(c,'#0003',2,'M-6 -28 L-9 -7 M6 -28 L9 -7');star(c,o.trim,0,-18,6)}else star(c,o.trim,0,-26,3.800)},sleeve(c,o){P(c,o.robe,'M-5 -33 L3 -32 L5 -22 L1 -25 L-3 -23Z')}},
  royal:{body(c,o,back){P(c,o.robe,'M-12 -32 L12 -32 L17 -2 L-17 -2Z');P(c,'#0002','M4 -32 L12 -32 L17 -2 L6 -2Z');if(!back){RR(c,'#f7f2ff',-3,-32,6,30);for(const y of[-25,-17,-9])E(c,'#24212f',y%2?-.800:.800,y,1.100)}L(c,o.trim,2.400,'M-15.500 -7 L15.500 -7');fluff(c,-2.500,15,2.700);fluff(c,-31.500,10,3)},sleeve(c,o){P(c,o.robe,COAT.sleeve);for(const x of[-3,.500,4,6.500])E(c,'#f7f2ff',x,-14.500,2.300)}},
  hoodie:{plain:1,leg:()=>'#3a4460',body(c,o,back){RR(c,o.robe,-13,-32,26,24,5);RR(c,'#0002',5,-31,8,22,4);RR(c,o.trim,-12.500,-10,25,2.600,1);if(back){P(c,o.robe,'M-11 -32 Q-12 -18 0 -17 Q12 -18 11 -32Z');L(c,'#0004',1.800,'M-10.500 -28 Q-9 -18 0 -17 Q9 -18 10.500 -28')}else{E(c,o.robe,0,-31,14.500,5.500);E(c,'#0004',0,-31.500,10,3.500);P(c,'#0003','M-7 -18.500 L7 -18.500 L10 -11 L-10 -11Z');L(c,o.trim,1.800,'M-3.500 -28 L-4 -21.500 M3.500 -28 L4 -21.500')}},sleeve(c,o){slim(c,o.robe);RR(c,o.trim,-3.500,-18,7,2.400)}},
  varsity:{plain:1,leg:()=>'#3a4460',arm:o=>o.trim,body(c,o,back){RR(c,o.robe,-12.500,-32,25,23,4);RR(c,o.trim,-12.500,-11.500,25,3);RR(c,o.robe,-12.500,-10.500,25,1);if(back)star(c,o.trim,0,-22,6.500);else{RR(c,'#f7f2ff',-2.500,-32,5,20.500);L(c,'#0003',1,'M-2.800 -31 L-2.800 -12 M2.800 -31 L2.800 -12');L(c,o.trim,1.800,'M-10 -26 L-9 -21 L-7.500 -24 L-6 -21 L-5 -26')}},sleeve(c,o){slim(c,o.trim);RR(c,o.robe,-3.500,-18,7,2.600)}},
  puffer:{plain:1,body(c,o,back){RR(c,o.robe,-14,-32,28,25,6);for(const y of[-25,-19,-13]){RR(c,'#0003',-14,y,28,1.500);RR(c,'#ffffff26',-13,y+1.600,26,1.500)}if(!back)L(c,o.trim,2,'M0 -29 L0 -8');fluff(c,-31,11,3.600)},sleeve(c,o){RR(c,o.robe,-4.500,-31,10,17,5);RR(c,'#0003',-4.500,-25,10,1.500);RR(c,'#0003',-4.500,-20,10,1.500);for(const x of[-2.500,.800,4])E(c,'#f7f2ff',x,-14.500,2.200)}},
  sweater:{plain:1,leg:()=>'#4a3b34',body(c,o){RR(c,o.robe,-12.500,-32,25,23.500,4);for(const y of[-28,-22,-16])RR(c,o.trim,-12.500,y,25,3);RR(c,o.robe,-8,-34,16,4,2)},sleeve(c,o){slim(c,o.robe);RR(c,o.trim,-3.500,-27,7,2.800);RR(c,o.trim,-3.500,-21.500,7,2.800)}},
  tshirt:{plain:1,leg:()=>'#3a4460',arm:o=>o.skin||'#f3c9a0',body(c,o,back){RR(c,o.robe,-12,-32,24,23,3);RR(c,'#0002',5,-32,7,23,3);if(!back)star(c,o.trim,0,-20,6.500);L(c,o.trim,1.600,'M-5 -31.500 Q0 -28.500 5 -31.500')},sleeve(c,o){RR(c,o.robe,-4.500,-31,8.500,8,2);RR(c,o.trim,-4.500,-24.500,8.500,1.500)}},
  overalls:{plain:1,arm:o=>o.trim,leg:o=>o.robe,body(c,o,back){RR(c,o.trim,-12,-32,24,14,3);RR(c,o.robe,-12.500,-18,25,11,2);RR(c,o.robe,-7.500,-25,15,9,1.500);L(c,o.robe,3,'M-6 -24 L-9 -32 M6 -24 L9 -32');if(!back){E(c,'#ffd34d',-6,-24,1.500);E(c,'#ffd34d',6,-24,1.500);RR(c,'#0003',-3.500,-20.500,7,4.500,1)}},sleeve(c,o){slim(c,o.trim)}},
  uniform:{plain:1,leg:o=>o.robe,body(c,o,back){RR(c,o.robe,-12,-32,24,24,3);RR(c,'#0002',5,-32,7,24,3);RR(c,o.robe,-7,-35,14,5,1);RR(c,o.trim,-7,-31,14,1.500);if(!back){L(c,'#0004',1.200,'M0 -29 L0 -9');for(const y of[-26.500,-21,-15.500])E(c,'#ffd34d',2.200,y,1.500);RR(c,o.trim,-9.500,-24,5,1.800)}},sleeve(c,o){slim(c,o.robe);RR(c,o.trim,-3.500,-18.500,7,1.600)}}};
const armColor=o=>OUTFITS[o.clothes]?.arm?.(o)||o.robe;
/* face expressions. eyes is how the eyes look (left and right), the rest is lines around x=0 */
const FACES={
  calm:{},smile:{mouth:c=>L(c,'#5a2430',1.800,'M-3.800 -33 Q0 -30 3.800 -33')},
  laugh:{eyes:['joy','joy'],mouth(c){P(c,'#6b1f2c','M-5 -34 L5 -34 Q4.500 -28.500 0 -28.500 Q-4.500 -28.500 -5 -34Z');RR(c,'#fff',-4,-34,8,1.600);E(c,'#ff8a94',0,-30,2.200,1.200)}},
  happy:{eyes:['joy','joy'],mouth:c=>L(c,'#5a2430',1.800,'M-3.800 -33 Q0 -30 3.800 -33'),cheeks:'#ff7d8e99'},
  wink:{eyes:['open','joy'],mouth(c){L(c,'#5a2430',1.800,'M-3.800 -33 Q0 -30 3.800 -33.500')}},
  smirk:{mouth:c=>L(c,'#5a2430',1.800,'M-3 -31.800 Q2 -31 5 -34.500'),brows:'M-9.500 -46.500 L-2 -46 M2 -46.500 Q6 -50 9.500 -47.500'},
  angry:{mouth:c=>L(c,'#5a2430',1.900,'M-4 -31 Q0 -34 4 -31'),brows:'M-10 -48 L-1.500 -43.800 M10 -48 L1.500 -43.800'},
  sad:{mouth:c=>L(c,'#5a2430',1.800,'M-3.500 -30.800 Q0 -33.800 3.500 -30.800'),brows:'M-9.500 -44.800 L-3 -48 M9.500 -44.800 L3 -48',tear:1},
  surprised:{eyes:['wide','wide'],mouth(c){E(c,'#6b1f2c',0,-31.500,2.400,2.900)},brows:'M-8.500 -48.500 Q-5 -51 -2 -48.500 M8.500 -48.500 Q5 -51 2 -48.500'},
  sleepy:{eyes:['half','half'],mouth(c){E(c,'#6b1f2c',0,-32,1.800,1.500)}},
  silly:{eyes:['open','joy'],mouth(c){L(c,'#5a2430',1.800,'M-4.500 -33.500 Q0 -31 4.500 -33.500');P(c,'#ff6f80','M-.500 -32.500 L4 -32.800 Q4.500 -27.500 2 -27.500 Q-.500 -27.500 -.500 -32.500Z')}},
  fangs:{mouth(c){P(c,'#6b1f2c','M-5.500 -34 Q0 -32.500 5.500 -34 Q4.500 -29 0 -29 Q-4.500 -29 -5.500 -34Z');P(c,'#fff','M-4.500 -34 L-3 -30.500 L-1.800 -33.300Z M4.500 -34 L3 -30.500 L1.800 -33.300Z')},brows:'M-9.500 -47.500 L-2 -45 M9.500 -47.500 L2 -45'}};
const drawEye=(c,o,x,fx,col,kind)=>{if(kind=='joy')return L(c,'#22183b',2.200,`M${x-3.500} -38.500 Q${x} -44 ${x+3.500} -38.500`);const k=kind=='wide'?1.180:1;
  E(c,'#fff',x,-39.800,3.800*k,4.500*k);E(c,col,x+fx*.15,-39.500,kind=='wide'?2.300:2.900,kind=='wide'?3.100:4);E(c,'#0b081899',x+fx*.15,-41.200,2.500,2);E(c,'#120c22',x+fx*.15,-39.400,1.200,2);E(c,'#ffffff66',x+fx*.15,-37,1.500,.9);E(c,'#fff',x-1.100,-41.600,1.200,1.400);
  L(c,'#1b1226',1.500,`M${x-4} -42.600 Q${x} -46.600 ${x+4} -42.600`);
  if(kind=='half'){P(c,o.skin||'#f3c9a0',`M${x-4.800} -46 L${x+4.800} -46 L${x+4.800} -40.300 L${x-4.800} -40.300Z`);L(c,'#22183b',1.700,`M${x-3.800} -40 L${x+3.800} -40`)}};
const drawExpression=(c,f,fx)=>{c.save();c.translate(fx,0);if(f.cheeks)for(const s of[-1,1])E(c,f.cheeks,s*8.500,-35,2.600,1.700);if(f.tear)P(c,'#7cc8ff','M7.500 -36.500 Q10 -32.500 7.500 -31.500 Q5 -32.500 7.500 -36.500Z');f.mouth?.(c);if(f.brows)L(c,'#22183b',2.200,f.brows);c.restore()};
/* extras. fx moves them with the face, and back is true when you see the ninja from behind */
const EXTRAS={
  mask(c,o,fx,back){if(!back)P(c,'#262233',`M${-12+fx} -36.5 Q${fx} -33.5 ${12+fx} -36.5 Q${11+fx} -28 ${fx} -27 Q${-11+fx} -28 ${-12+fx} -36.5Z`)},
  glasses(c,o,fx,back){if(back)return;c.strokeStyle='#1b1430';c.lineWidth=1.8;for(const x of[-5.4+fx,5.4+fx]){c.beginPath();c.arc(x,-40,5.4,0,TAU);c.stroke()}L(c,'#1b1430',1.8,`M${-14+fx*.4} -42 L${-10.5+fx} -41 M${10.5+fx} -41 L${14+fx*.4} -42`)},
  scarf(c,o,fx,back,w){c.save();c.translate(fx>0?-9:9,-28);c.rotate((fx>0?1:-1)*(.35+w*.04));P(c,'#b3261c','M-4 -2 L5 -2 L7 20 L-2 22Z');c.restore();RR(c,'#e8452f',-13,-32,26,8,4)},
  flower(c,o,fx){const x=fx>0?-11:11;for(let i=0;i<5;i++)E(c,'#ff8fc0',x+Math.cos(i*TAU/5)*4,-54+Math.sin(i*TAU/5)*4,3.4);E(c,'#ffe14d',x,-54,2.6)},
  ears(c,o){P(c,o.hair,'M-15 -50 L-15 -69 L-3 -57Z M15 -50 L15 -69 L3 -57Z');P(c,'#ff9ab8','M-12.500 -54 L-12.500 -63 L-6 -57Z M12.500 -54 L12.500 -63 L6 -57Z')},
  patch(c,o,fx,back){if(back)return L(c,'#1b1430',2,'M-15 -46 L15 -40');L(c,'#1b1430',2,`M${-14+fx*.3} -46 L${14+fx*.3} -36`);E(c,'#1b1430',5+fx,-40,5.2,5.6)},
  whiskers(c,o,fx,back){if(!back)L(c,'#3a2230',1.4,`M${-11+fx} -36 L${-6+fx} -35 M${-11+fx} -32.500 L${-6+fx} -33 M${11+fx} -36 L${6+fx} -35 M${11+fx} -32.500 L${6+fx} -33`)},
  hat(c){P(c,'#d9b26a','M-28 -49 Q-10 -62 0 -76 Q10 -62 28 -49 Q0 -41 -28 -49Z');P(c,'#b98f4a','M28 -49 Q0 -41 -28 -49 Q0 -53 28 -49Z');L(c,'#b98f4a',1.4,'M0 -74 L-14 -53 M0 -74 L14 -53 M0 -74 L0 -52')},
  horns(c){P(c,'#fff2d6','M-13 -53 Q-20 -62 -15 -74 Q-13 -64 -5 -58Z M13 -53 Q20 -62 15 -74 Q13 -64 5 -58Z');P(c,'#d9a35c','M-13 -53 Q-16 -57 -16.500 -61 L-9 -61 L-5 -58Z M13 -53 Q16 -57 16.500 -61 L9 -61 L5 -58Z')},
  crown(c){P(c,'#ffcf3f','M-12 -55 L-14 -69 L-7 -62 L0 -73 L7 -62 L14 -69 L12 -55Z');P(c,'#0002','M4 -55 L7 -62 L14 -69 L12 -55Z');E(c,'#e8452f',0,-59.500,2.200);E(c,'#4a9fe8',-7.500,-58.500,1.700);E(c,'#4a9fe8',7.500,-58.500,1.700)},
  headphones(c,o,fx){c.strokeStyle='#2d2a3a';c.lineWidth=4;c.beginPath();c.arc(0,-43,18,Math.PI*1.040,Math.PI*1.960);c.stroke();for(const s of[-1,1]){RR(c,'#2d2a3a',s*17-4,-48,8,14,3);RR(c,'#ff5fa2',s*18.500-2,-45,4,8,2)}},
  /* paper cards that swing under the ears: a red sun over dark hills */
  earrings(c,o,fx,back,w){for(const s of[-1,1]){c.save();c.translate(s*14.500+fx*.4,-37);c.rotate(calm?0:w*.045);c.scale(.74,.84);E(c,'#ffd75e',0,0,1.700);L(c,'#c98a1f',1.200,'M0 1 L0 3.500');RR(c,'#2a1b2e',-4.600,3,9.200,14.500,1.200);RR(c,'#fff8ea',-3.600,4,7.200,12.500,.600);E(c,'#d9261f',0,8.300,2.700);P(c,'#2a1b2e','M-3.600 16.500 L-3.600 13.800 Q-1.800 11.600 0 13.600 Q1.800 11.600 3.600 13.800 L3.600 16.500Z');c.restore()}},
  freckles(c,o,fx,back){if(!back)for(const s of[-1,1])for(const[x,y]of[[6.500,-34.500],[9.500,-35.500],[8.200,-32.500]])E(c,'#a5583acc',s*x+fx,y,1)},
  /* it goes behind the eye: a hole in the shape of the eye keeps it off, and a closed eye needs a smaller hole */
  scar(c,o,fx,back){if(back)return;const closed=FACES[o.face]?.eyes?.[1]=='joy';c.save();c.translate(fx,0);c.beginPath();c.rect(-20,-60,40,40);c.ellipse(5,closed?-40.800:-40.300,4.700,closed?3:5.600,0,0,TAU);c.clip('evenodd');L(c,'#a8323a',2,'M9 -46.500 L6.600 -31.500');c.restore()},
  bandage(c,o,fx,back){if(back)return;c.save();c.translate(fx,-36);c.rotate(-.12);RR(c,'#f5dfc0',-5.500,-2,11,4,1.800);RR(c,'#dfb98c',-1.800,-2,3.600,4);c.restore()}};
/* the dark mark across your face in a mode: one piece on each cheek and one between the eyes. Nothing under the nose, or it looks like a mustache */
const both=(c,draw)=>{for(const k of[-1,1]){c.save();c.scale(k,1);draw();c.restore()}};
const FACE_MARKS={
  /* small flames that climb up next to the eyes */
  flame(c,col){both(c,()=>P(c,col,'M11.400 -33.400 Q12.400 -38 10.600 -42.500 Q10.500 -38.400 9.200 -36 Q8.400 -34.700 7 -35.600 Q6.600 -33.400 8 -32.600 Q9.700 -32 11.400 -33.400Z'));P(c,col,'M0 -37.500 Q-2 -40.500 0 -46 Q2 -40.500 0 -37.500Z')},
  /* cold wind that curls on the cheeks, and an ice crystal */
  frost(c,col){both(c,()=>L(c,col,1.500,'M11.500 -38 Q11.600 -32.400 8 -32 Q5 -32.400 5.800 -34.400 Q7 -35.600 8 -34.200'));P(c,col,'M0 -46.500 L1.600 -42 L0 -37.500 L-1.600 -42Z')},
  /* cracks, like in hot lava */
  blaze(c,col){both(c,()=>L(c,col,1.300,'M6 -36.200 L8 -34 L6 -32.600 L7 -30.400 M8 -34 L11 -37'));L(c,col,1.300,'M.8 -46 L-.9 -42.800 L.9 -40.600 L0 -37.500')}};
/* draws the mark only on the face, also when you look to the side. */
const faceMarks=(c,fx,{shape,skin,mask},covered)=>{c.save();c.beginPath();c.ellipse(fx*.7,-40,12.5,11.5,0,0,TAU);c.clip();c.translate(fx,0);FACE_MARKS[shape](c,covered?mask:skin);c.restore()};
/* oni, frozen and inferno mode: flames behind the hero, then sparks that float up beside them */
const auraFlame=(c,col,w,h,speed)=>{const n=7,t=calm?0:now*speed,tip=i=>h*(.42+.58*Math.sin(Math.PI*(i+.5)/n))*(1+.1*Math.sin(t+i*2.3));c.fillStyle=col;c.beginPath();c.moveTo(-w*.6,4);
  for(let i=0;i<n;i++){const x=-w+2*w*(i+.5)/n,end=-w+2*w*(i+1)/n,sway=Math.sin(t*.7+i*1.7)*4;if(!i)c.quadraticCurveTo(-w*1.25,-h*.2,x+sway,-tip(i));else c.quadraticCurveTo(x-w/n,-tip(i)*.8,x+sway,-tip(i));if(i<n-1)c.quadraticCurveTo(x+w/n*.6,-tip(i)*.8,end,-Math.min(tip(i),tip(i+1))*.72)}
  c.quadraticCurveTo(w*1.25,-h*.2,w*.6,4);c.fill()};
const auraBack=(c,{glow:light,flames,heart})=>{glow(c,0,-42,88,light+'99');auraFlame(c,flames[0],40,108,7);auraFlame(c,flames[1],35,97,6);auraFlame(c,flames[2],25,76,8);glow(c,0,-36,38,heart+'cc')};
const auraFront=(c,{sparks})=>{for(let i=0;i<10;i++){const k=((calm?0:now*.55)+seed(i+1))%1;E(c,sparks[i%3?0:1],(i%2?1:-1)*(21+seed(i+20)*18)+Math.sin(k*6+i)*3,-k*100,1.5*(1-k)+.3,2.6*(1-k)+.5)}};
/* flames that always go straight up from a line of points, like a burning blade. size is how tall they get */
const blaze=(c,{flames,heart},points,size)=>{[[flames[0],1],[flames[2],.72],[heart,.42]].forEach(([col,part],layer)=>{c.fillStyle=col;points.forEach(([x,y],i)=>{const t=calm?i:now*9+i*2.1+layer,h=size*part*(.75+.25*Math.sin(t)),w=size*.22*(.5+part*.5),lean=Math.sin(t*.6)*size*.12;
  c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w,y-h*.45,x+lean,y-h);c.quadraticCurveTo(x+w,y-h*.45,x+w,y);c.quadraticCurveTo(x,y+w*.8,x-w,y);c.fill()})})};
/* the sword in your hand. In a mode it is a blade of light: white inside, glowing outside, and on fire */
const heldSword=(c,{edge,fire},turn)=>{if(fire){const at=r=>[FIGURE.hand[0]+Math.sin(turn)*r,FIGURE.hand[1]-Math.cos(turn)*r];glow(c,...at(24),30,fire.glow+'88');blaze(c,fire,[10,15,20,25,30,35,39].map(at),27)}
  c.save();c.translate(...FIGURE.hand);c.rotate(turn);const color=fire?fire.glow:edge;if(color)L(c,color+'66',fire?11:15,'M0 -6 L0 -40');if(!fire)L(c,'#1b1430',7,'M0 -5 L0 -38');L(c,color||'#f4f2fb',fire?6.500:4,'M0 -5 L0 -38');if(color)L(c,'#fff',fire?3:1.5,'M0 -7 L0 -36');L(c,'#ffd98a',4,'M-5 -5 L5 -5');L(c,'#e8452f',4.5,'M0 -3 L0 5');c.restore()};
/* people: feet at 0,0. dir 0 down, 1 up, 2 left, 3 right */
/* the hairstyles, faces and extras are drawn around a big head, and the outfits on a short body. These put them on an anime figure */
const headY=y=>(y+28.5)*FIGURE.head+FIGURE.chin;
const onHead=(c,draw)=>{c.save();c.translate(0,headY(0));c.scale(FIGURE.head,FIGURE.head);draw();c.restore()};
const onBody=(c,draw)=>{c.save();c.translate(0,-FIGURE.up);c.scale(FIGURE.wide,1);draw();c.restore()};
/* two long legs with boots. From the side the feet go forward and back and the knees bend. From the front, a foot that steps
   towards you comes closer. side is -1 for left, 1 for right and 0 for the front, and near is -1 when you see the back */
const drawLegs=(c,col,{legs,bob,stride,hip},walking,side,near)=>{legs.forEach(({forward,lift,knee,foot,tilt},i)=>{const k=i?1:-1,far=side&&k<0,bent=side&&knee,hipX=k*(side?walking?2:5.500:6),hipY=bent?-hip:FIGURE.hips+1-bob*1.500;
  const footX=bent?hipX+side*foot.x:side?(walking?0:hipX)+side*forward*stride:hipX*(walking?.85:1.050),footY=bent?hipY+foot.y:-4-lift*(side?5:knee?11:6)+(side?0:near*forward*1.800),kneeX=bent?hipX+side*knee.x:(hipX+footX)/2+side*(lift*4.500+(walking?.8:0)),kneeY=bent?hipY+knee.y:(hipY+footY)/2-lift*(side?1:2.500);
  const line=(color,w,...spots)=>{c.strokeStyle=color;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();spots.forEach(spot=>c.lineTo(...spot));c.stroke()},shin=t=>[kneeX+(footX-kneeX)*t,kneeY+(footY-kneeY)*t];
  line(col,bent?8:9,[hipX,hipY],[kneeX,kneeY],[footX,footY]);if(bent)line(col,8.600,[hipX,hipY],[(hipX+kneeX)/2,(hipY+kneeY)/2]);line('#0d0a1a',bent?7:7.800,shin(.62),[footX,footY]);
  const[x,y]=shin(.5);RR(c,'#ffffff59',x-4.200,y-1,8.400,2);
  c.save();c.translate(footX,footY);c.rotate(side*(bent?tilt:lift*.55-Math.max(0,forward)*(1-lift)*.18));RR(c,'#0d0a1a',-4.500+side*1.500,-.5,9,4.500,1.800);c.restore();
  if(bent&&!far)line('#ffffff1f',2,[(hipX+kneeX)/2,(hipY+kneeY)/2],[kneeX,kneeY]);if(far)line('#0004',bent?8:9,[hipX,hipY],[kneeX,kneeY],[footX,footY]);else if(!bent)RR(c,'#0002',hipX+1,FIGURE.hips,2.700,8)})};
/* folds and an open collar for the simple ninja suit */
const suitFolds=(c,o,back)=>{L(c,'#0003',1.300,'M-7 -27 L-3.500 -22 M7.500 -26 L4 -22 M-5 -14 L-8 -8 M4 -14 L6.500 -7.500 M0 -14 L0 -7');L(c,'#ffffff24',1.300,'M-9 -29 L-6 -23 M-8 -14 L-10.500 -9');if(!back&&!o.hood){P(c,o.skin||'#f3c9a0','M-4.500 -34.500 L4.500 -34.500 L0 -27Z');L(c,'#0005',1.500,'M-5.500 -33.500 L1.500 -24 M5.500 -33.500 L0 -26')}};
const ELBOW=-23;                                 // how high the elbow is on the short body
const SHORT_FRINGE=['buzz','mohawk','sweep'];
/* hair in front: pointy strands with a shadow on the face, and a shine on top */
const drawFringe=(c,o,fx)=>{if(SHORT_FRINGE.includes(o.style))return P(c,o.hair,'M-14 -44 Q-8 -56 4 -56 Q15 -54 14 -43 Q6 -50 -14 -44Z');c.save();c.translate(fx*.4,0);const strands='M-15 -40 L-14 -50 Q-8 -58.500 2 -58.500 Q15 -56 15 -40 L12 -46.500 L8.500 -43.500 L5 -48 L1 -43.800 L-2 -48.500 L-6.500 -43.800 L-10 -48Z';
  c.save();c.translate(0,1.800);P(c,'#3a102838',strands);c.restore();P(c,o.hair,strands);L(c,'#0002',1.200,'M5 -48 L3.500 -54 M-2 -48.500 L-1 -55 M-10 -48 L-8 -54');L(c,'#ffffff55',2,'M-9.500 -55 Q-4 -58 3 -57.300');c.restore()};
function person(c,o,dir=0,step=0){if(detail&&c===X)return block(k=>person(k,o,dir,step),MAN);
  const pose={...(o.flying==null?Walk.pose(step,o.running):Walk.flight(o.flying)),...(o.bow&&{lean:o.bow*.5})},fx=dir==2?-5:dir==3?5:0,back=dir==1,w=Math.sin(now*4)*3,skin=o.skin||'#f3c9a0';
  const fit=OUTFITS[o.clothes]||{},style=!o.hood&&HAIR[o.style],hang=()=>{if(style?.hang){c.save();c.scale(dir==3?-1:1,1);style.hang(c,o,w);c.restore()}};
  E(c,'#0004',0,0,15,5);
  const side=Math.sign(fx),lifted=draw=>{c.save();c.translate(side?side*(step?1:0):pose.sway*1.200,-pose.rise);if(pose.lean&&side){c.translate(0,FIGURE.hips);c.rotate(side*pose.lean);c.translate(0,-FIGURE.hips)}draw();c.restore()};
  /* an arm turns around the shoulder. From the front it gets shorter when it swings away. The hand with the sword stays still.
     When you walk sideways, the far arm is behind your body and the near arm swings in front of it */
  const waving=k=>o.cheer||(k==(dir==2?-1:1)&&o.wave)||0,shake=calm?0:Math.sin(now*11)*.32; // a waving arm goes up next to the head
  const armed=o.swing!=null||o.fire,farArm=side&&step&&!(armed&&side>0)?side:0;
  const arm=k=>{const swing=k>0&&armed?0:pose.arms[k>0?1:0],shift=!side||!step||(k>0&&armed)?0:k==side?-side*4:side*6;c.save();c.translate(shift+k*13.5,-30);c.rotate((side?-side*swing*pose.swing:-k*Math.abs(swing)*.06)-k*(2.75+shake)*waving(k));if(!side)c.scale(1,1+(back?-1:1)*swing*.14);c.translate(-k*13.5,30);
    /* the arm is drawn in two halves, and the lower half turns around the elbow */
    const edge=(y,h)=>{if(side)RR(c,'#0d0a2466',k*13.5-5.300,y,10.600,h,5)}; // a dark edge, so you can see the arm in front of the body
    const bend=k>0&&armed?0:pose.elbows[k>0?1:0],whole=()=>{RR(c,armColor(o),k*13.5-4,-32,8,17,4);RR(c,'#0002',k*13.5+.8,-29,2.700,13,1.500);if(fit.sleeve){c.save();c.translate(k*13.5,0);c.scale(k,1);fit.sleeve(c,o,k);c.restore()}};
    const half=(top,high,draw)=>{c.save();c.beginPath();c.rect(k*13.5-14,top,28,high);c.clip();draw();c.restore()},hand=()=>E(c,skin,k*13.5,-14,3.4);
    if(bend<.05){whole();hand()}else{const lower=()=>{c.save();c.translate(k*13.5,ELBOW);c.rotate(side?-side*bend:k*bend*(back?.15:.35+.4*Math.max(0,swing)));c.translate(-k*13.5,-ELBOW);edge(ELBOW-3,13);half(ELBOW-.5,20,whole);hand();c.restore()},upper=()=>{edge(-33,13);E(c,armColor(o),k*13.5,ELBOW,3.900);half(-40,40+ELBOW+.5,whole)};upper();lower()}
    c.restore()};
  if(!back)lifted(()=>{onHead(c,()=>{if(o.band){c.strokeStyle=o.band;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(-fx*2,-46);c.quadraticCurveTo(-18-fx,-46+w,-26-fx*1.5,-36+w);c.stroke()}hang()});onBody(c,()=>fit.behind?.(c,o,w))});
  drawLegs(c,fit.leg?.(o)||o.leg||'#2c2850',pose,step,side,back?-1:1);if(o.lava&&!step)drawLegLava(c);
  lifted(()=>{onBody(c,()=>{
    if(o.blade&&!back&&o.swing==null&&!o.fire){if(o.edge)L(c,o.edge+'66',10,'M-20 -9 L24 -36');L(c,'#1b1430',5.500,'M-20 -9 L15 -30.500');L(c,o.edge||'#d9d4e8',2.500,'M-20 -9 L15 -30.500');L(c,'#ffd98a',3,'M15.500 -34 L18.500 -29');L(c,'#e8452f',3.600,'M18.500 -32.600 L26 -37.200')}
    if(farArm&&!o.lifting)arm(farArm);
    P(c,skin,'M-5.500 -41 L5.500 -41 L5.800 -35.500 L9 -32 L-9 -32 L-5.800 -35.500Z');RR(c,'#0003',-5.500,-38,11,2.500);
    P(c,fit.inner||o.robe,'M-13 -30 Q-10 -34 0 -34.500 Q10 -34 13 -30 L11 -19 L14 -8 Q0 -4 -14 -8 L-11 -19Z');P(c,'#0003','M4 -34 Q10 -33.500 13 -30 L11 -19 L14 -8 Q9 -5.500 4 -5.500 L6 -19Z');
    if(!o.clothes||o.clothes=='suit')suitFolds(c,o,back);
    if(!fit.plain){RR(c,o.sash||'#e8452f',-12,-21,24,5,2);RR(c,'#0003',-12,-17.500,24,1.500)}fit.body?.(c,o,back);
    if(!o.lifting)for(const k of[-1,1])if(k!=farArm)arm(k);
  });
  onHead(c,()=>{style?.top?.(c,o);if(o.horn)drawHorn(c,fx);
    if(o.hood)E(c,o.hood,0,-43,16,15);else if(back){E(c,skin,0,-40,12,11.500);E(c,o.hair,0,-44.500,16,14);L(c,'#0002',1.300,'M-7 -50 L-8.500 -36 M0 -51 L0 -33 M7 -50 L8.500 -36')}else E(c,o.hair,0,-46,16,13);
    if(back)hang();if(o.horn&&!o.hood)hornHair(c,fx,o.hair);
    if(!back){
      if(o.hood){P(c,skin,`M${-12+fx} -46 Q${fx} -50 ${12+fx} -46 L${11+fx} -38 Q${fx} -35 ${-11+fx} -38Z`);P(c,'#0003',`M${-12+fx} -46 Q${fx} -50 ${12+fx} -46 L${11.8+fx} -44.500 Q${fx} -47.500 ${-11.8+fx} -44.500Z`)}
      else{c.save();c.translate(fx*.7,0);P(c,skin,'M-12.300 -43 Q-12.500 -52 0 -52 Q12.500 -52 12.300 -43 Q12 -34.500 5.500 -30.300 Q0 -27.200 -5.500 -30.300 Q-12 -34.500 -12.300 -43Z');P(c,'#7a203018','M5 -51 Q12.500 -50 12.300 -43 Q12 -34.500 5.500 -30.300 Q0 -27.200 -5.500 -30.300 Q6 -31 8 -40Z');c.restore();E(c,'#7a203055',fx*1.200,-35.500,1,.7)}
      const face=FACES[o.face],ey=o.old?'#5b4b6d':(o.eye||'#4a3140');for(const x of[-5+fx,5+fx])if(o.hood){L(c,ey,3,x<fx?`M${x-2.500} -42.500 L${x+2.500} -40.800`:`M${x-2.500} -40.800 L${x+2.500} -42.500`);E(c,'#fff',x,-41.700,1)}else if(o.old)L(c,ey,1.800,`M${x-3} -40 Q${x} -42.500 ${x+3} -40`);else drawEye(c,o,x,fx,ey,face?.eyes?.[x<fx?0:1]);
      if(!o.hood&&!o.old&&!face?.mouth)L(c,'#7a2a38',1.300,`M${fx-1.800} -32.800 L${fx+1.800} -32.800`);
      if(face)drawExpression(c,face,fx);if(!o.hood)drawFringe(c,o,fx);if(style?.front){c.save();c.translate(fx*.5,0);style.front(c,o);c.restore()}
      if(o.mad)L(c,'#0d0a14',2.600,`M${-10+fx} -47.500 L${-1+fx} -43.500 M${10+fx} -47.500 L${1+fx} -43.500`);
      if(o.old){P(c,'#f4f0fa',`M${-8+fx} -35 Q${fx} -37.500 ${8+fx} -35 Q${5+fx} -18 ${fx} -12 Q${-5+fx} -18 ${-8+fx} -35Z`);L(c,'#0002',1.200,`M${-3+fx} -32 L${-1.500+fx} -20 M${3+fx} -32 L${1.500+fx} -20`)}
    }
    if(o.band){RR(c,o.band,-16,-53,32,5.500,2.500);RR(c,'#0002',-16,-49.500,32,2,1);if(!back){RR(c,'#e6e2f2',-6+fx,-54,12,7.500,2);RR(c,'#8d89a6',-3+fx,-51,6,1.500)}}
    EXTRAS[o.extra]?.(c,o,fx,back,w);
    if(o.marks&&!back)faceMarks(c,fx,o.marks,o.extra=='mask');
    if(o.ice){crystal(c,-11,-53,-.6,13,4);crystal(c,-4,-57,-.15,17,4.500);crystal(c,5,-56,.35,12,4)}if(o.lava&&!back)L(c,'#ff7a1c',1.800,`M${fx-11} -38 L${fx-8} -34 L${fx-9} -31 M${fx+10} -40 L${fx+7.500} -36`);if(o.halo)drawHalo(c,fx);
  });
  if(o.ice||o.lava)onBody(c,()=>o.ice?drawIce(c):drawLava(c));
  if(o.swing!=null)heldSword(c,o,-1.3+o.swing*2.9);else if(o.fire&&!o.lifting)heldSword(c,o,.8);
  if(o.blade&&back&&!o.fire)onBody(c,()=>{L(c,'#1b1430',7,'M-13 -10 L10 -34');L(c,'#4a3a2a',4.500,'M-13 -10 L10 -34');L(c,'#ffd98a',3.500,'M8 -37 L13 -32.500');L(c,'#e8452f',4.500,'M12 -36.500 L19 -43')});});
}
/* every account made in the game has its own saved ninja and look. player is '' for everybody else */
const PLAYER_KEY='wisteria-blade-player';let player=(()=>{try{return localStorage.getItem(PLAYER_KEY)||''}catch{return''}})();const own=key=>player?key+':'+player:key;
const LOOK_KEY='wisteria-blade-look';let look,HERO;
const setLook=l=>{look=l;HERO=Look.toPerson(l);try{localStorage.setItem(own(LOOK_KEY),JSON.stringify(l))}catch{}};
const loadLook=()=>{try{return JSON.parse(localStorage.getItem(own(LOOK_KEY)))}catch{return null}};setLook(Look.clean(loadLook()));
/* one leg from the hip (x,y) down to the ground; swing moves the foot and lifts it */
const leg=(c,col,w,x,y,swing)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+swing,-w/2-Math.max(0,swing)*.5);c.stroke()};
const stride=(s,size)=>s?Math.sin(s*7)*size:0;
const bigGolem=(c,o,s,k0)=>{const k=stride(s,5);E(c,'#0004',0,0,32,8);P(c,k0[0],`M-21 ${-24-Math.max(0,k)|0} l16 0 l2 ${24} l-21 0Z M5 ${-24-Math.max(0,-k)|0} l16 0 l3 ${24} l-21 0Z`);c.translate(0,-Math.abs(k)*.4);
  P(c,k0[1],'M-30 -62 L-46 -50 L-49 -26 L-42 -12 L-30 -18 L-31 -40Z M30 -62 L46 -50 L49 -26 L42 -12 L30 -18 L31 -40Z');P(c,k0[2],'M-30 -62 L-46 -50 L-47 -40 L-31 -48Z');P(c,k0[3],'M-31 -62 L-12 -72 L18 -71 L32 -58 L26 -26 L-24 -24Z');P(c,k0[0],'M18 -71 L32 -58 L26 -26 L4 -25 L14 -48Z');P(c,k0[2],'M-31 -62 L-12 -72 L2 -71 L-10 -50Z');P(c,k0[4],'M-6 -46 L4 -52 L10 -42 L2 -34Z');
  P(c,k0[5],'M-15 -70 L-18 -84 L-8 -94 L8 -93 L17 -82 L14 -69Z');P(c,k0[1],'M8 -93 L17 -82 L14 -69 L2 -70Z');P(c,k0[4],'M-18 -84 L-8 -94 L0 -93 L-8 -82Z');for(const x of[-7,7])P(c,o.mad?'#ff3b2f':k0[6],`M${x-4} -82 L${x+4} -82 L${x+2} -77 L${x-3} -77Z`);if(o.mad)L(c,k0[6],3.500,'M-13 -88 L-3 -83 M13 -88 L3 -83');P(c,k0[7],'M-20 -70 Q-10 -78 0 -71 Q10 -77 20 -69 Q10 -64 0 -67 Q-10 -63 -20 -70Z')};
const MOLE_FINGERS=[-.5,.22,.94,1.66];           // which way each finger of a paw points, with a claw at the end
/* ---------- true forms: what 100 mastery adds to the body and to the battlefield ---------- */
/* one big horn that grows out of the hair. It is drawn before the hair, so the hair hides its root, and hornHair puts a few locks around it */
const hornHair=(c,fx,col)=>{c.save();c.translate(fx*.4-2,0);P(c,col,'M-1 -53 L1.500 -62 L5 -57.500 L8.500 -64 L11 -57 L16.500 -61 L15.500 -53Z');P(c,'#0002','M5 -57.500 L8.500 -64 L8 -55Z M11 -57 L16.500 -61 L13 -54Z');c.restore()};
const drawHorn=(c,fx)=>{c.save();c.translate(fx*.4-.5,-12.500);c.scale(.8,.86);P(c,'#0a0204','M0 -48 Q-1 -64 9 -72 Q17 -78 30 -80 Q23 -73 20 -65 Q17 -57 15 -47Z');P(c,'#8f1420','M2 -49 Q1.500 -62 10.500 -70 Q17 -75.500 26 -78 Q20.500 -72 18 -65 Q15 -57 13 -48.500Z');P(c,'#e0505a','M3.500 -50 Q3 -62 11.500 -69.500 Q17 -74 23 -76.500 Q14 -69 10.500 -62 Q8 -56 7 -49.500Z');L(c,'#4a060e',1.200,'M3 -55.500 Q9 -53 15 -54.500 M5 -63 Q11 -60 17.500 -62');c.restore()};
/* a pointed crystal: x and y are its root, turn is where it points */
const crystal=(c,x,y,turn,long,wide=4)=>{c.save();c.translate(x,y);c.rotate(turn);P(c,'#1f5fa8',`M${-wide-1} 2 L${-wide} ${-long*.65|0} L0 ${-long-2} L${wide} ${-long*.65|0} L${wide+1} 2Z`);P(c,'#8fdcff',`M${1-wide} 1 L${1.200-wide} ${-long*.62|0} L0 ${-long} L${wide-1.200} ${-long*.62|0} L${wide-1} 1Z`);P(c,'#f4fcff',`M${1-wide} 1 L${1.200-wide} ${-long*.62|0} L0 ${-long} L-.6 1Z`);c.restore()};
const BODY_ICE=[[-15,-31,-.9,17,4.500],[-10,-33,-.35,13,4],[15,-31,.9,16,4.500],[10,-33,.4,12,4],[-17,-21,-1.500,10,3],[17,-20,1.500,9,3],[-7,-20,-.4,10,3.500],[5,-13,.5,10,3.500],[-3,-10,-.2,8,3],[9,-24,.7,8,3]];
const drawIce=c=>{for(const[x,y,turn,long,wide]of BODY_ICE)crystal(c,x,y,turn,long,wide)};
const LAVA_CRACKS='M-11 -31 L-6 -27 L-8 -22 L-2 -18 L-4 -12 L-9 -8 M-2 -18 L4 -21 L3 -27 L9 -31 M4 -21 L10 -17 L8 -10 M-15 -30 L-12.500 -25 L-15 -20 M14.500 -30 L12.500 -26 L15 -21 L13 -17';
const drawLava=c=>{const heat=calm?.8:.7+.3*Math.sin(now*4);glow(c,0,-20,24,'#ff6a1f88');L(c,'#ff3b0f',4,LAVA_CRACKS);L(c,'#ffa31f',2.300,LAVA_CRACKS);c.save();c.globalAlpha*=heat;L(c,'#fff2a0',1.200,LAVA_CRACKS);c.restore();if(!calm)for(let i=0;i<4;i++){const k=(now*.6+seed(i+2))%1;E(c,'#ff8a1c',-10+i*6.500,-14+k*13,1.800*(1-k)+.6,2.600)}};
const LEG_CRACKS='M-7 -19 L-4.500 -15 L-7.500 -11 L-5 -7 M7 -19 L4.500 -14.500 L7.500 -10 L5.500 -6';
const drawLegLava=c=>{L(c,'#ff3b0f',3.400,LEG_CRACKS);L(c,'#ffd23f',1.500,LEG_CRACKS)};
const drawHalo=(c,fx)=>{const y=-72+(calm?0:Math.sin(now*2.500)*1.500);glow(c,fx*.5,y,28,'#ffe08acc');for(const[col,w]of[['#c98a1f',6.500],['#ffd75e',4.500],['#fffbe0',1.800]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(fx*.5,y,15,4.600,0,0,TAU);c.stroke()}};
/* lights that go over the whole battlefield, behind everybody. on goes from 0 to 1 */
const wash=(top,bottom,on)=>{const g=X.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bottom);X.globalAlpha=on;X.fillStyle=g;X.fillRect(-30,-30,W+60,H+60);X.globalAlpha=1};
const TRUE_GROUND={
  dark(gy,s,on){wash('#050002d9','#3a040a99',on);for(let i=0;i<9;i++){const x=((seed(i+3)+(calm?0:now*.02*(1+i%3)))%1.300-.15)*W;X.globalAlpha=on*.5;E(X,i%2?'#5c0610':'#0a0204',x,gy+(12+i%4*8)*s,70*s,9*s)}X.globalAlpha=1},
  cold(gy,s,on){wash('#0f3f8a88','#dff4ff77',on);X.globalAlpha=on;for(let i=0;i<8;i++){const x=(.04+i*.13+seed(i)*.04)*W;E(X,'#e6f8ffaa',x,gy+(20+seed(i+4)*16)*s,46*s,7*s)}for(let i=0;i<13;i++){const x=(i+.5)/13*W;for(const j of[-1,0,1]){X.save();X.translate(x+j*9*s,gy+4*s);X.scale(s*on,s*on);crystal(X,0,0,j*.35+(seed(i)-.5)*.3,(16+seed(i*3+j+2)*30)*(j?.65:1),6);X.restore()}}X.globalAlpha=1},
  melt(gy,s,on){
    wash('#ffc04a99','#ff7a1faa',on);X.globalAlpha=on;X.fillStyle='#3a0f0a';X.fillRect(-30,gy+4*s,W+60,H);
    for(const[col,grow]of[['#c9260f',1],['#ff7a1c',.84],['#ffd23f',.55]])for(let i=0;i<12;i++){const x=(i+.5+(seed(i+5)-.5)*.7)/12*W,y=gy+(14+seed(i+6)*34)*s,r=(26+seed(i+7)*30)*s*on*(1+(calm?0:.06*Math.sin(now*2+i)));E(X,col,x,y,r*grow,r*.27*grow)}
    X.lineCap=X.lineJoin='round';for(const[col,w]of[['#ff5a14',4],['#ffe26a',1.600]]){X.strokeStyle=col;X.lineWidth=w*s;for(let i=0;i<9;i++){let x=(i+seed(i+12)*.6)/9*W,y=gy+8*s;X.beginPath();X.moveTo(x,y);for(let j=0;j<5;j++)X.lineTo(x+=(seed(i*7+j)-.4)*34*s,y+=(5+seed(i+j*3)*6)*s);X.stroke()}}
    for(let i=0;i<14;i++){const k=((calm?.4:now*(.5+seed(i)*.4))+seed(i+9))%1;X.globalAlpha=on*(1-k);E(X,'#fff2a0',(i+.5)/14*W,gy+(26+seed(i+6)*20-k*44)*s,(2+3*(1-k))*s)}X.globalAlpha=1},
  warm(gy,s,on){wash('#ffd98a77','#ffb35c55',on);for(let i=0;i<5;i++){const x=(.02+i*.24)*W+(calm?0:Math.sin(now*.5+i)*14*s),wide=(16+seed(i)*22)*s,g=X.createLinearGradient(0,0,0,gy);g.addColorStop(0,'#fff6d8aa');g.addColorStop(1,'#fff6d800');X.globalAlpha=on*.7;X.fillStyle=g;X.beginPath();X.moveTo(x-wide*.4,-20);X.lineTo(x+wide*.4,-20);X.lineTo(x+wide*1.500+50*s,gy+20*s);X.lineTo(x-wide+50*s,gy+20*s);X.fill()}X.globalAlpha=1}};
const TRUE_AIR={dark:()=>drawPetals(X,'#5c0610cc'),cold:()=>drawSnow(X),melt:()=>drawEmbers(X),warm:(gy,s)=>feathers(14,W/2,gy*.5,W,gy*1.100,.1)};
function trueGround(air,gy,s,on){if(on>0)TRUE_GROUND[air](gy,s,on)}
function trueAir(air,gy,s,on){if(on<=0)return;X.globalAlpha=on;TRUE_AIR[air](gy,s);X.globalAlpha=1}
/* one big angel wing on the left. open goes from 0 (folded) to 1. Each row of feathers lies on top of the row before */
const feather=(c,x,y,turn,long,wide,edge,fill)=>{c.save();c.translate(x,y);c.rotate(turn);P(c,edge,`M-3 0 Q${long*.5|0} ${-wide} ${long|0} 0 Q${long*.5|0} ${wide} -3 0Z`);P(c,fill,`M-1 0 Q${long*.5|0} ${2-wide} ${long-3|0} 0 Q${long*.5|0} ${wide-2} -1 0Z`);c.restore()};
const angelWing=(c,open,side=-1)=>{const beat=calm?0:Math.sin(now*5);c.save();c.scale(-side,1);glow(c,-34,-54,58*open+1,'#ffe9a0aa');c.save();c.translate(-4,-36);c.rotate((1-open)*-.8+beat*.13);c.scale(.25+.75*open,.45+.55*open+beat*.05);
  for(const[n,long,wide,edge,fill]of[[10,1,9,'#d9a93f','#ffffff'],[8,.62,8,'#e8c765','#fff6da'],[6,.36,7,'#f0d98a','#ffffff']])for(let i=n-1;i>=0;i--){const u=i/(n-1);feather(c,-34+30*u,-32+30*u**1.300,-1.850-u*2.050,(56-26*u)*long,wide,edge,fill)}
  L(c,'#d9a93f',8,'M0 0 Q-10 -26 -35 -33');L(c,'#fffdf2',5,'M0 0 Q-10 -26 -35 -33');c.restore();c.restore()};
const scratches=c=>{const y=headY(-38);L(c,'#a8323c',1.500,`M1 ${y-3} L6 ${y+1} M3 ${y-5} L8 ${y-1} M-11 -26 L-5 -21 M5 -18 L10 -13`);L(c,'#f4ead8',3,'M-17 -23 L-10 -21');E(c,'#5a4a6a88',-6,-12,5,3);E(c,'#5a4a6a88',7,-28,4,3)};
const ART={
 dummy(c,o){E(c,'#0003',0,0,20,6);RR(c,'#5a3324',-4,-40,8,40,2);L(c,'#7a4a2a',7,'M-27 -36 L27 -36');P(c,'#e0b860','M-14 -44 Q0 -50 14 -44 L16 -12 L9 -16 L4 -9 L-3 -15 L-9 -9 L-16 -13Z');L(c,'#b98a35',2,'M-7 -40 L-8 -18 M0 -42 L0 -20 M7 -40 L8 -18');RR(c,'#c9503c',-15,-30,30,5,2);E(c,'#e0b860',0,-57,14,13);RR(c,'#c9503c',-14,-62,28,5,2);L(c,'#5a3324',2.5,'M-8 -56 l5 5 m0 -5 l-5 5 M3 -56 l5 5 m0 -5 l-5 5')},
 hero(c,o,d,s){if(o.aura)auraBack(c,o.mode.aura);for(const side of[1,-1].slice(2-(o.mode?.wear?.wing||0)))angelWing(c,o.grow??1,side);person(c,{...(o.mode?Modes.look(HERO,o.mode,calm?.6:.5+.5*Math.sin(now*6)):HERO),swing:o.swing,lifting:o.lifting,running:o.running,flying:o.flying,cheer:o.cheer,edge:S?Forge.color(S):''},d,s);if(o.hurt)scratches(c);if(o.aura)auraFront(c,o.mode.aura)},
 ninja(c,o,d,s){person(c,{mad:o.mad,robe:o.col||'#3a3548',hood:o.col?'#5e1526':'#262233',eye:'#ff3b2f',sash:'#111',blade:1,skin:'#d8b9a2',band:o.col?'#ffd98a':0},d,s)},
 lamp(c,o,d,s){const b=Math.sin(now*3)*1.5,k=stride(s,6);E(c,'#0004',0,0,14,5);leg(c,'#3b2230',5,-6,-10,k);leg(c,'#3b2230',5,6,-10,-k);c.translate(0,-10+b);c.rotate(k*.015);glow(c,0,-22,o.mad?56:46,o.mad?'#ff3b2faa':'#ffb35c88');
  E(c,'#f08a3c',0,-22,19,24);P(c,'#ffc36b','M-13 -38 Q0 -46 6 -44 Q-8 -24 -4 -1 Q-14 -4 -18 -18Z');L(c,'#b4501f',1.5,'M-17 -32 Q0 -28 17 -32 M-19 -22 Q0 -18 19 -22');
  RR(c,'#3b2230',-10,-50,20,7,3);RR(c,'#3b2230',-9,-1,18,5,2);E(c,'#fff',0,-29,7);E(c,o.mad?'#d81f1f':'#22183b',0,-28,3.4);if(o.mad)L(c,'#5a1010',3.5,'M-9 -39 L0 -33 L9 -39');
  P(c,'#7a1d1d','M-13 -16 Q0 -10 13 -16 Q10 -5 0 -5 Q-10 -5 -13 -16Z');P(c,'#ff5a6e','M-4 -10 L5 -10 Q9 4 3 13 Q-3 8 -4 -10Z')},
 umb(c,o,d,s){const b=s?Math.abs(Math.sin(s*5))*13:Math.abs(Math.sin(now*2))*2;E(c,'#0004',0,0,13,5);c.translate(0,-b);RR(c,'#e7b98d',-3.5,-18,7,17,3);RR(c,'#6b3a22',-8,-3,18,4,2);
  P(c,'#8a3fb0','M0 -66 Q22 -48 25 -16 Q12 -22 0 -15 Q-12 -22 -25 -16 Q-22 -48 0 -66Z');P(c,'#a964cf','M0 -66 Q-6 -40 0 -15 Q-12 -22 -25 -16 Q-22 -48 0 -66Z');L(c,'#5e2580',1.6,'M0 -66 Q-6 -40 -1 -15 M0 -66 Q12 -42 13 -19');
  E(c,'#fff',0,-37,9);E(c,o.mad?'#d81f1f':'#22183b',1,-36,4.5);if(o.mad)L(c,'#2f0f45',4,'M-11 -49 L0 -42 L11 -49');P(c,'#ff5a6e','M-6 -25 Q0 -22 7 -25 Q7 -10 1 -8 Q-4 -12 -6 -25Z')},
 kappa(c,o,d,s){const k=stride(s,6),b=s?k:Math.sin(now*3)*1.5;E(c,'#0004',0,0,20,6);c.rotate(k*.012);E(c,'#6f5a2e',0,-20,20,19);leg(c,'#3f9a66',9,-7,-10,k);leg(c,'#3f9a66',9,7,-10,-k);E(c,'#4fb578',0,-20,14,15);E(c,'#e4dc9a',0,-18,9,11);
  L(c,'#4fb578',7,`M-14 -26 L-22 ${-14+b|0} M14 -26 L22 ${-14-b|0}`);E(c,'#4fb578',0,-44,16,14);P(c,'#26402f','M-18 -46 L-12 -58 L-4 -54 L4 -54 L12 -58 L18 -46 L9 -50 L0 -48 L-9 -50Z');E(c,'#bdeaff',0,-56,9,3.5);
  E(c,'#fff',-6,-44,4);E(c,'#fff',6,-44,4);for(const x of[-6,6])E(c,o.mad?'#d81f1f':'#22183b',x,-43,2.2);if(o.mad)L(c,'#17301f',3.5,'M-12 -51 L-3 -46 M12 -51 L3 -46');P(c,'#f0b43c','M-8 -38 Q0 -42 8 -38 Q0 -29 -8 -38Z')},
 fox(c,o,d,s){const a=o.col||'#fff3e6',k=o.col?'#e9fbff':'#ff8a5c',w=Math.sin(now*3)*4;E(c,'#0004',0,0,24,6);glow(c,8,-26,44,(o.col||'#ffb35c')+'55');
  for(const[i,y]of[[0,-52],[1,-40],[2,-26]]){c.fillStyle=i==1?a:k;c.beginPath();c.moveTo(12,-14);c.quadraticCurveTo(38,-8+i*2,40-i*2,y+w);c.quadraticCurveTo(26,-26,12,-18);c.fill()}
  const g=stride(s,9),far=o.col?'#5fa9d6':'#d9c3b4';leg(c,far,6,-6,-11,-g);leg(c,far,6,10,-11,g);P(c,a,'M-14 -24 Q4 -32 18 -18 L18 -8 L-14 -8Z');P(c,'#0002','M-14 -12 L18 -12 L18 -8 L-14 -8Z');leg(c,a,6,-11,-11,g);leg(c,a,6,15,-11,-g);
  P(c,a,'M-30 -30 L-28 -50 L-19 -41 L-10 -42 L-3 -50 L-3 -30 Q-10 -18 -24 -18 L-33 -22Z');P(c,k,'M-27 -46 L-26 -37 L-21 -40Z M-4 -46 L-5 -36 L-10 -40Z');if(o.mad){E(c,'#d81f1f',-22,-30,2.6);E(c,'#d81f1f',-9,-30,2.6);L(c,'#22183b',3,'M-27 -37 L-19 -32 M-4 -37 L-12 -32')}else L(c,'#22183b',2.2,'M-25 -31 L-20 -29 M-11 -29 L-7 -32');E(c,'#22183b',-32,-22,2.4);E(c,'#e8452f',-16,-37,2,4)},
 hare(c,o,d,s){const k=s?Math.abs(Math.sin(s*5)):0,b=k*13;E(c,'#0003',0,0,18-k*4,5);c.translate(0,-b);c.rotate(s?(k-.5)*.16:0);E(c,'#fff',18,-15,5.5);E(c,'#dfeafa',2,-13,17,12.5);E(c,'#f8fbff',0,-15,15,10.5);RR(c,'#c9d9ef',4,-6,14,6,3);RR(c,'#f8fbff',-14,-6,9,6,3);
  P(c,'#dfeafa','M-9 -34 Q-6 -58 2 -60 Q5 -48 -2 -32Z');P(c,'#f8fbff','M-17 -34 Q-19 -60 -12 -63 Q-5 -52 -9 -32Z');P(c,'#ffb3c9','M-14.500 -38 Q-16 -54 -12 -57 Q-8 -50 -11 -37Z');E(c,'#f8fbff',-12,-27,12,10.5);P(c,'#7fd0f7','M-17 -36 L-23 -53 L-11 -37Z');
  E(c,o.mad?'#d81f1f':'#22183b',-16,-28,2.5,3.2);E(c,'#fff',-17,-29,.9);E(c,'#ff8fa3',-23,-24,2);RR(c,'#fff',-21,-20,4,4,1);if(o.mad)L(c,'#3a4a6e',3,'M-22 -36 L-13 -31')},
 daruma(c,o,d,s){const k=stride(s,1);E(c,'#0003',0,0,22,6);c.rotate(k*.1);L(c,'#6b4230',3.500,'M-16 -26 L-33 -38 M-28 -34 L-31 -44 M16 -26 L33 -36 M28 -33 L33 -43');E(c,'#cbdaf0',0,-17,21,18);E(c,'#f8fbff',-3,-19,18,16);E(c,'#cbdaf0',0,-44,15.500,14);E(c,'#f8fbff',-2,-45,13.500,12.500);
  RR(c,'#c9503c',-14,-35,28,6,3);P(c,'#a83a2a','M6 -31 L13 -31 L15 -15 L7 -17Z');RR(c,'#3a4a6e',-13,-61,26,5,2);RR(c,'#4c608c',-9,-74,18,14,2);RR(c,'#c9503c',-9,-64,18,3);
  E(c,o.mad?'#d81f1f':'#22183b',-6,-47,2.600,3);E(c,o.mad?'#d81f1f':'#22183b',6,-47,2.600,3);P(c,'#ff8a2f','M-1 -45 L-14 -40 L0 -40Z');for(const y of[-24,-17,-10])E(c,'#22183b',0,y,2);if(o.mad)L(c,'#22183b',3,'M-11 -54 L-3 -50 M11 -54 L3 -50');L(c,'#22183b',2,o.mad?'M-5 -36.500 Q0 -39 5 -36.500':'M-5 -38 Q0 -36 5 -38')},
 wolf(c,o,d,s){const g=stride(s,10),a='#8fa6cf',l='#e6eefb',f='#5f76a3';E(c,'#0003',0,0,27,6);P(c,a,'M14 -22 Q34 -30 38 -46 Q46 -26 30 -14 Q22 -10 14 -14Z');P(c,l,'M34 -34 Q38 -40 38 -46 Q44 -32 35 -21Z');leg(c,f,7,-7,-13,-g);leg(c,f,7,13,-13,g);
  P(c,a,'M-18 -30 Q2 -36 21 -24 L21 -9 L-15 -9Z');P(c,l,'M-16 -18 Q0 -10 12 -9 L-15 -9Z');leg(c,a,7,-12,-13,g);leg(c,a,7,18,-13,-g);
  P(c,a,'M-32 -36 L-31 -57 L-22 -47 L-13 -48 L-6 -58 L-3 -34 L3 -26 L-8 -18 L-24 -17 L-38 -24Z');P(c,l,'M-34 -29 L-24 -32 L-12 -26 L-8 -18 L-24 -17 L-38 -24Z');P(c,'#3d4f78','M-28 -51 L-28 -44 L-24 -46Z M-9 -52 L-9 -44 L-13 -47Z');E(c,'#22183b',-38,-25,3,2.500);P(c,'#fff','M-32 -20 l3 6 l3 -5z M-24 -18 l3 5 l2 -5z');
  E(c,o.mad?'#e02020':'#7fe0ff',-25,-36,3);E(c,o.mad?'#e02020':'#7fe0ff',-12,-36,3);L(c,'#26345a',3,o.mad?'M-31 -44 L-22 -39 M-5 -44 L-14 -39':'M-29 -40 L-22 -40 M-8 -40 L-15 -40')},
 monkey(c,o,d,s){const k=stride(s,7),b=s?k:Math.sin(now*3)*1.500;E(c,'#0003',0,0,22,6);leg(c,'#8d7a86',10,-8,-12,k);leg(c,'#8d7a86',10,8,-12,-k);c.rotate(k*.01);L(c,'#b9a7b3',9,`M-15 -34 L-29 ${-18+b|0} L-25 ${-6+b|0} M15 -34 L29 ${-18-b|0} L25 ${-6-b|0}`);E(c,'#e8705f',-25,-4+b,5);E(c,'#e8705f',25,-4-b,5);
  E(c,'#b9a7b3',0,-25,19,18);E(c,'#e3d6df',0,-22,12,13);P(c,'#cbbac6','M-22 -48 L-26 -56 L-18 -58 L-16 -68 L-7 -64 L0 -72 L7 -64 L16 -68 L18 -58 L26 -56 L22 -48 L24 -40 L15 -33 L-15 -33 L-24 -40Z');E(c,'#e8705f',0,-46,14,11.500);E(c,'#f59a86',0,-41,8.500,6);P(c,'#fff','M-9 -64 Q0 -74 9 -64 Q0 -59 -9 -64Z');
  for(const x of[-5.500,5.500]){E(c,'#fff',x,-49,3.800);E(c,o.mad?'#d81f1f':'#22183b',x,-48.500,2.200)}if(o.mad){L(c,'#4a2230',3.500,'M-12 -57 L-3 -52 M12 -57 L3 -52');RR(c,'#5a1a22',-6,-42,12,6,2);RR(c,'#fff',-5,-42,10,2)}else L(c,'#7a2a30',2,'M-5 -40 Q0 -37 5 -40')},
 lady(c,o,d,s){const b=Math.sin(now*2)*3;glow(c,0,-34,58,'#a9e4ff88');c.save();c.translate(0,-6+b);c.scale(1.120,1.120);person(c,{mad:o.mad,robe:'#d9ecff',leg:'#a9cdf0',hair:'#1d2440',style:'long',skin:'#f1f7ff',sash:'#4f9fe0',eye:o.mad?'#d81f1f':'#2f8fe0',bigEyes:1},d,0);onHead(c,()=>{L(c,'#8fd3ff',2,'M10 -58 L17 -66 M13 -62 L19 -60');E(c,'#dff5ff',18,-67,3)});c.restore();for(let i=0;i<5;i++){const a=now*1.300+i*TAU/5;E(c,'#fff',Math.cos(a)*30,-32+Math.sin(a)*9+b,2.400)}},
 golem(c,o,d,s){bigGolem(c,o,s,['#5fa8d8','#6fb6e2','#d6f1ff','#8fcdf0','#e8f8ff','#a9dcf7','#1d3f78','#f8fbff'])},
 magma(c,o,d,s){glow(c,0,-44,70,o.mad?'#ff3b1faa':'#ff7a2f77');c.save();bigGolem(c,o,s,['#33222b','#46303a','#6b4a50','#54393f','#ffb52e','#5d4149','#ffd34d','#ff6b2a']);L(c,'#ff6b2a',3.500,'M-24 -56 L-14 -46 L-20 -34 M14 -62 L8 -50 L18 -40 L12 -30 M-40 -44 L-36 -28 M40 -46 L38 -30');L(c,'#ffd34d',1.400,'M-24 -56 L-14 -46 L-20 -34 M14 -62 L8 -50 L18 -40 L12 -30');c.restore()},
 imp(c,o,d,s){const b=Math.sin(now*4)*3+(s?Math.sin(s*9)*3:0);E(c,'#0003',0,0,14,4);c.translate(0,-9+b);glow(c,0,-26,44,'#ff7a2f77');for(let i=0;i<5;i++)flame(c,-13+i*6.5,-38,6,20+(i==2?14:i%2*7),i%2?'#ffb52e':'#ff6b2a',i);c.strokeStyle='#c93422';c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(9,-6);c.quadraticCurveTo(25,-3,23,-19-b);c.stroke();E(c,'#ffb52e',23,-21-b,4,5);
  E(c,'#d8412d',0,-10,10,10);E(c,'#ffb07a',0,-8,6,6);L(c,'#d8412d',4.500,'M-9 -13 L-17 -6 M9 -13 L17 -6 M-4 -2 L-5 4 M4 -2 L5 4');E(c,'#e8553c',0,-30,16,14);P(c,'#3a1420','M-14 -38 L-20 -52 L-7 -43Z M14 -38 L20 -52 L7 -43Z');for(const x of[-6,6]){E(c,'#fff',x,-31,4.200,4.800);E(c,o.mad?'#d81f1f':'#22183b',x,-30,2.200)}if(o.mad)L(c,'#3a1420',3,'M-12 -39 L-3 -34 M12 -39 L3 -34');P(c,'#3a1420','M-7 -23 Q0 -20 7 -23 Q4 -16 0 -16 Q-4 -16 -7 -23Z');P(c,'#fff','M-5 -22.500 l2 4 l2 -3.500z M5 -22.500 l-2 4 l-2 -3.500z')},
 bat(c,o,d,s){const f=calm?0:Math.sin(now*9),b=Math.sin(now*3)*4;E(c,'#0003',0,0,16,4);c.translate(0,-34+b);for(const k of[-1,1]){c.save();c.scale(k,1);c.rotate(-f*.3);P(c,'#4a323b','M6 -8 Q24 -30 48 -24 Q44 -12 46 2 Q38 -4 32 4 Q26 -2 20 8 Q14 0 6 6Z');P(c,'#c9502f','M9 -5 Q24 -22 42 -19 Q38 -10 39 -4 Q34 -7 30 0 Q24 -5 19 3 Q14 -2 9 2Z');c.restore()}
  E(c,'#5d4149',0,0,14,15);E(c,'#7a5a60',0,4,8,9);P(c,'#4a323b','M-12 -9 L-15 -26 L-4 -14Z M12 -9 L15 -26 L4 -14Z');P(c,'#ff7a2f','M-11 -12 L-13 -21 L-6 -14Z M11 -12 L13 -21 L6 -14Z');for(const x of[-5,5]){E(c,'#ffe14d',x,-4,3.800);E(c,o.mad?'#d81f1f':'#22183b',x,-3.500,2)}if(o.mad)L(c,'#2a1a22',3,'M-11 -11 L-2 -7 M11 -11 L2 -7');P(c,'#fff','M-4 3 l2 6 l2 -6z M4 3 l-2 6 l-2 -6z');L(c,'#2a1a22',3,'M-5 14 L-6 19 M5 14 L6 19')},
 crab(c,o,d,s){const k=stride(s,4),b=s?0:Math.sin(now*2.5)*2;E(c,'#0003',0,0,34,7);c.strokeStyle='#7a2a20';c.lineWidth=5;c.lineCap='round';for(const e of[-1,1])for(let i=0;i<3;i++){c.beginPath();c.moveTo(e*(12+i*4),-14);c.lineTo(e*(25+i*5),-20+i*5);c.lineTo(e*(27+i*6)+k*(i%2?1:-1),-1);c.stroke()}
  for(const e of[-1,1]){c.save();c.scale(e,1);L(c,'#a83a28',7,'M18 -22 L34 -34');c.translate(38,-40+b*e);P(c,'#c9452f','M-10 8 Q-16 -10 0 -18 Q2 -8 -2 -2 Q8 -6 12 -14 Q18 2 6 12 Q-4 16 -10 8Z');c.restore()}
  P(c,'#a83a28','M-30 -14 Q-28 -40 0 -42 Q28 -40 30 -14 Q0 0 -30 -14Z');P(c,'#7a2a20','M8 -41 Q28 -38 30 -14 Q18 -7 6 -6 Q20 -22 8 -41Z');L(c,'#ffb52e',3,'M-18 -32 L-10 -24 L-16 -14 M2 -38 L-2 -26 L8 -20 M16 -32 L20 -20');L(c,'#7a2a20',4,'M-8 -38 L-9 -50 M8 -38 L9 -50');for(const x of[-9,9]){E(c,'#fff',x,-53,5.500);E(c,o.mad?'#d81f1f':'#22183b',x,-52,2.800)}if(o.mad)L(c,'#3a1420',3.500,'M-16 -61 L-4 -56 M16 -61 L4 -56');L(c,'#3a1420',2.500,'M-7 -12 Q0 -16 7 -12')},
 sala(c,o,d,s){const g=stride(s,8),a='#e8702f',l='#ffd08a',f='#a8431f';E(c,'#0003',0,0,32,6);P(c,a,'M14 -20 Q36 -20 46 -36 Q54 -20 40 -8 Q26 0 12 -8Z');flame(c,47,-32,6,22,'#ff6b2a',1);flame(c,47,-32,3.5,12,'#ffe14d',2);leg(c,f,7,-9,-10,-g);leg(c,f,7,15,-10,g);for(let i=0;i<5;i++)flame(c,-12+i*8,-25,5,14+(i%2)*7,i%2?'#ffb52e':'#ff5a2a',i);
  P(c,a,'M-20 -26 Q4 -32 22 -22 L22 -8 Q0 -2 -20 -8Z');P(c,l,'M-20 -14 Q0 -6 20 -10 Q0 -2 -20 -7Z');leg(c,a,7,-14,-10,g);leg(c,a,7,20,-10,-g);P(c,a,'M-48 -24 Q-44 -42 -26 -42 Q-10 -40 -10 -24 Q-14 -12 -30 -12 Q-46 -13 -48 -24Z');P(c,l,'M-48 -22 Q-30 -16 -14 -18 Q-20 -11 -30 -12 Q-45 -13 -48 -22Z');E(c,'#a8431f',-20,-38,3);E(c,'#a8431f',-14,-33,2);
  E(c,'#fff',-32,-31,5);E(c,o.mad?'#d81f1f':'#22183b',-33,-30.500,2.800);if(o.mad)L(c,'#4a1a14',3.500,'M-41 -39 L-28 -35');E(c,'#4a1a14',-45,-26,1.500);L(c,'#4a1a14',2,'M-46 -20 Q-34 -15 -22 -19');P(c,'#fff','M-40 -18 l2 5 l2 -4z M-32 -17 l2 5 l2 -5z')},
 samurai(c,o,d,s){glow(c,0,-34,52,'#ff5a2a55');person(c,{mad:o.mad,robe:'#2a2030',hood:'#1d1524',eye:'#ff5a2a',sash:'#ff7a2f',leg:'#120c18',skin:'#4a3844',blade:1},d,s);onBody(c,()=>{P(c,'#3d2f45','M-19 -32 L-6 -34 L-9 -22 L-20 -20Z M19 -32 L6 -34 L9 -22 L20 -20Z');L(c,'#ff7a2f',2,'M-8 -26 L-3 -18 L-7 -11 M7 -27 L3 -21 L9 -14');});onHead(c,()=>{P(c,'#ffb52e','M0 -54 Q-16 -58 -17 -74 Q-10 -64 0 -62 Q10 -64 17 -74 Q16 -58 0 -54Z');E(c,'#c93422',0,-57,3.500)})},
 infernos(c,o,d,s){const k=stride(s,7),b=s?-Math.abs(k)*.4:Math.sin(now*2)*2;E(c,'#0005',0,0,46,10);glow(c,0,-76,112,o.mad?'#ff3b1f99':'#ff7a2f77');for(const e of[-1,1]){c.save();c.scale(e,1);c.translate(24,-88+b);c.rotate(calm?0:Math.sin(now*2.4)*.07);P(c,'#3a1420','M0 6 Q24 -46 66 -52 Q58 -34 62 -14 Q50 -22 44 -4 Q34 -14 26 6 Q16 -2 4 20Z');P(c,'#a8301f','M6 4 Q26 -34 56 -42 Q50 -28 52 -20 Q44 -22 40 -10 Q32 -16 24 0 Q16 -6 6 12Z');c.restore()}
  for(const x of[-15,15]){const y=Math.max(0,x<0?k:-k);RR(c,'#2b1a24',x-12,-30-y|0,24,30,6);L(c,'#ff6b2a',2.500,`M${x-4} ${-24-y|0} L${x+3} ${-15-y|0} L${x-2} ${-6-y|0}`)}c.translate(0,b);L(c,'#2b1a24',21,'M-36 -76 L-54 -46 M36 -76 L54 -46');L(c,'#ff6b2a',3,'M-40 -72 L-48 -60 L-46 -52 M40 -72 L48 -60 L46 -52');for(const x of[-56,56]){flame(c,x,-40,12,30,'#ff6b2a',x);flame(c,x,-40,7,18,'#ffe14d',x+1);E(c,'#3a262f',x,-36,12)}
  P(c,'#33202b','M-42 -84 Q0 -106 42 -84 Q46 -52 30 -22 L-30 -22 Q-46 -52 -42 -84Z');P(c,'#22141d','M12 -95 Q32 -92 42 -84 Q46 -52 30 -22 L14 -22 Q30 -56 12 -95Z');P(c,'#ff6b2a','M-14 -76 L0 -84 L14 -76 L18 -54 L8 -32 L0 -26 L-8 -32 L-18 -54Z');P(c,'#ffd34d','M-7 -70 L0 -76 L7 -70 L9 -54 L0 -36 L-9 -54Z');L(c,'#ff6b2a',3,'M-34 -78 L-26 -66 L-32 -52 L-24 -40 M34 -78 L26 -66 L32 -52 L24 -40');
  for(let i=0;i<7;i++)flame(c,-24+i*8,-120,9,30+16*Math.sin(Math.PI*(i+.5)/7),i%2?'#ffb52e':'#ff4a1f',i);P(c,'#f5ead2','M-20 -118 Q-46 -122 -46 -150 Q-34 -136 -12 -130Z M20 -118 Q46 -122 46 -150 Q34 -136 12 -130Z');P(c,'#33202b','M-27 -104 Q-30 -130 0 -132 Q30 -130 27 -104 Q22 -82 0 -78 Q-22 -82 -27 -104Z');P(c,'#22141d','M8 -131 Q30 -128 27 -104 Q22 -84 4 -79 Q22 -104 8 -131Z');
  P(c,o.mad?'#fff2a8':'#ffd34d','M-20 -112 L-5 -105 L-17 -101Z M20 -112 L5 -105 L17 -101Z');L(c,'#120a10',4,'M-24 -118 L-4 -108 M24 -118 L4 -108');P(c,'#ff6b2a','M-16 -95 Q0 -101 16 -95 Q12 -84 0 -84 Q-12 -84 -16 -95Z');P(c,'#120a10','M-15 -95 l4 7 l4 -8 l4 9 l3 -9 l3 9 l4 -9 l4 8 l4 -7 Q0 -101 -15 -95Z')},
 beetle(c,o,d,s){const k=stride(s,4);E(c,'#0004',0,0,28,7);for(const e of[-1,1])for(let i=0;i<3;i++)leg(c,'#131b37',5,e*(10+i*5),-14,e*(9+i*3)+k*(i%2?1:-1));glow(c,0,-30,56,'#4ff0dc77');E(c,'#1b3f66',0,-26,28,24);P(c,'#285f8f','M-28 -26 Q-24 -50 -2 -50 L-2 -4 Q-26 -6 -28 -26Z');for(const[x,y,r]of[[-14,-34,5],[14,-34,5],[-15,-18,4],[15,-18,4],[-7,-25,3],[7,-25,3]]){E(c,'#4ff0dc',x,y,r);E(c,'#d9fff8',x-1,y-1,r*.45)}L(c,'#131b37',2.500,'M0 -50 V-5');
  E(c,'#22305a',0,-48,15,11);L(c,'#22305a',4,'M-6 -57 L-14 -70 M6 -57 L14 -70');E(c,'#4ff0dc',-14,-71,3.500);E(c,'#4ff0dc',14,-71,3.500);for(const x of[-6,6]){E(c,'#fff',x,-49,4.200);E(c,o.mad?'#d81f1f':'#22183b',x,-48,2.200)}if(o.mad)L(c,'#0b1024',3,'M-12 -56 L-3 -52 M12 -56 L3 -52');P(c,'#d6e2ff','M-7 -41 L-11 -32 L-3 -38Z M7 -41 L11 -32 L3 -38Z')},
 shroom(c,o,d,s){const k=stride(s,4);E(c,'#0004',0,0,24,7);glow(c,0,-52,60,'#ff9be066');E(c,'#8f7aa8',-9,-4-Math.max(0,k),8,5);E(c,'#8f7aa8',9,-4-Math.max(0,-k),8,5);P(c,'#efe2f4','M-15 -4 Q-20 -30 -12 -46 L12 -46 Q20 -30 15 -4 Q0 2 -15 -4Z');P(c,'#cbb4d8','M5 -46 L12 -46 Q20 -30 15 -4 Q10 -1 4 -1 Q14 -22 5 -46Z');P(c,'#a8479a','M-36 -44 Q-34 -84 0 -86 Q34 -84 36 -44 Q18 -36 0 -37 Q-18 -36 -36 -44Z');P(c,'#c765b8','M-36 -44 Q-34 -84 0 -86 Q-16 -70 -16 -38 Q-28 -39 -36 -44Z');for(const[x,y,r]of[[-20,-58,6],[2,-72,7],[20,-56,6],[-4,-50,4]]){E(c,'#ffc4ee',x,y,r,r*.8)}
  for(const x of[-6,6]){E(c,'#22183b',x,-28,2.600,3.500);if(o.mad)E(c,'#d81f1f',x,-28,2,2.600)}L(c,'#6b4a78',3.500,o.mad?'M-12 -37 L-2 -32 M12 -37 L2 -32':'M-11 -35 L-3 -33 M11 -35 L3 -33');L(c,'#6b4a78',2.500,'M-6 -15 Q0 -21 6 -15')},
 frog(c,o,d,s){const b=s?Math.abs(Math.sin(s*7))*9:0;E(c,'#0004',0,0,32,8);c.translate(0,-b);P(c,'#1f6f72','M-34 -4 Q-42 -24 -22 -30 L-14 -4Z M34 -4 Q42 -24 22 -30 L14 -4Z');E(c,'#2f8f8a',0,-26,28,24);E(c,'#a5ecd8',0,-18,18,16);glow(c,0,-18,30,'#8fe9ff77');for(const r of[5,10,14]){c.strokeStyle='#5fc8c0';c.lineWidth=1.800;c.beginPath();c.arc(0,-17,r,0,TAU);c.stroke()}for(const x of[-15,15]){E(c,'#2f8f8a',x,-50,11);E(c,'#ffe9a0',x,-51,7.500);E(c,o.mad?'#d81f1f':'#22183b',x,-51,o.mad?4.500:5.500,o.mad?4.500:2)}if(o.mad)L(c,'#134a4c',4,'M-27 -61 L-7 -56 M27 -61 L7 -56');L(c,'#134a4c',3,'M-18 -36 Q0 -28 18 -36');for(const x of[-22,22])for(const i of[-6,0,6])E(c,'#5fd0c0',x+i,-2,3.500,2.500)},
 slime(c,o,d,s){const q=calm?0:Math.sin(now*3+(s||0)*6)*.07;E(c,'#0004',0,0,32,8);glow(c,0,-28,60,'#8fd3ff88');c.save();c.scale(1+q,1-q);P(c,'#4f9fe0','M-32 -3 Q-38 -30 -20 -48 Q0 -66 20 -48 Q38 -30 32 -3 Q0 6 -32 -3Z');P(c,'#8fd3ff','M-26 -8 Q-32 -28 -16 -44 Q0 -57 14 -46 Q-8 -40 -10 -8 Q-20 -5 -26 -8Z');E(c,'#fff6c8',8,-24,11);E(c,'#4f9fe0',13,-27,9.500);E(c,'#fff',-15,-40,5,3.500);for(const x of[-10,8]){E(c,'#22183b',x,-30,3.200,4.500);if(o.mad)E(c,'#d81f1f',x,-30,2.200,3)}if(o.mad)L(c,'#1d3f78',3,'M-17 -41 L-6 -36 M15 -41 L4 -36');L(c,'#1d3f78',2.500,o.mad?'M-7 -16 Q-1 -22 5 -16':'M-7 -19 Q-1 -13 5 -19');c.restore()},
 spider(c,o,d,s){const k=stride(s,5),b=s?0:Math.sin(now*2.5)*2;E(c,'#0004',0,0,38,8);c.lineCap='round';for(const e of[-1,1])for(let i=0;i<4;i++){c.strokeStyle=i%2?'#7a5fe0':'#5a45b8';c.lineWidth=5;c.beginPath();c.moveTo(e*8,-30+b);c.lineTo(e*(24+i*5),-54+i*10+b);c.lineTo(e*(30+i*5)+k*(i%2?1:-1),-1);c.stroke()}c.translate(0,b);E(c,'#33287a',0,-36,20,18);gem(c,-10,-42,26,'#b79bff','#7a5fe0',-6);gem(c,10,-42,24,'#8fe9ff','#3f9fe0',6);gem(c,0,-44,34);E(c,'#463a94',0,-24,14,11);
  for(const[x,y,r]of[[-6,-26,4],[6,-26,4],[-11,-31,2.500],[11,-31,2.500]]){E(c,'#fff',x,y,r);E(c,o.mad?'#d81f1f':'#22183b',x,y,r*.55)}if(o.mad)L(c,'#1c1548',3,'M-12 -34 L-2 -30 M12 -34 L2 -30');P(c,'#d6f8ff','M-6 -17 L-3 -7 L-1 -16Z M6 -17 L3 -7 L1 -16Z')},
 angler(c,o,d,s){const b=calm?0:Math.sin(now*2.4)*4,t=calm?0:Math.sin(now*7)*5;E(c,'#0004',0,0,28,6);c.translate(0,-14+b);P(c,'#1c3570',`M22 -26 L46 ${-44+t|0} L42 -26 L46 ${-8+t|0}Z`);P(c,'#1c3570','M-4 -48 L14 -62 L18 -42Z');E(c,'#285099',0,-26,30,24);P(c,'#1c3570','M4 -49 Q30 -46 30 -26 Q28 -4 2 -2 Q22 -24 4 -49Z');P(c,'#0b1024','M-30 -26 Q-14 -28 -4 -14 Q-12 -5 -22 -8 Q-30 -14 -30 -26Z');P(c,'#fff','M-28 -25 l3 8 l3 -8z M-21 -25 l3 8 l3 -7z M-14 -22 l2 7 l4 -5z M-23 -9 l3 -6 l2 7z M-15 -7 l2 -6 l3 6z');E(c,'#fff',-9,-34,6);E(c,o.mad?'#d81f1f':'#22183b',-10,-33,3);if(o.mad)L(c,'#0b1024',3.500,'M-18 -42 L-4 -39');
  L(c,'#3f6fc0',3,'M-2 -48 Q-14 -78 -34 -66');glow(c,-36,-60,34,'#fff2a8cc');E(c,'#ffe14d',-36,-60,6.500);E(c,'#fff',-37,-62,3)},
 mole(c,o,d,s){const k=stride(s,5);E(c,'#0004',0,0,34,8);for(const x of[-12,12])E(c,'#c98a94',x,-3-Math.max(0,x<0?k:-k),10,5);P(c,'#4a4066','M-28 -8 Q-34 -62 0 -66 Q34 -62 28 -8 Q0 2 -28 -8Z');P(c,'#5f5480','M-28 -8 Q-34 -62 0 -66 Q-18 -44 -14 -5 Q-22 -5 -28 -8Z');for(const e of[-1,1]){c.save();c.scale(e,1);L(c,'#4a4066',12,'M24 -38 L36 -26');for(const turn of MOLE_FINGERS){c.save();c.translate(37,-25);c.rotate(turn);P(c,'#f5ead2','M8 -3 Q18 -3.400 24.500 2.500 Q16 3.400 8 3Z');E(c,'#c98a94',8,0,5,3.900);c.restore()}E(c,'#c98a94',37,-25,9,8.500);E(c,'#dba3ab',35.500,-27,4.500,3.500);c.restore()}
  E(c,'#e8a0ac',0,-38,8,6.500);E(c,'#ffc4cc',-2,-40,3,2);RR(c,'#ffb52e',-19,-59,38,12,5);for(const x of[-9,9]){E(c,'#131b37',x,-53,7);E(c,o.mad?'#ff4a3c':'#8fe9ff',x,-53,4.500)}L(c,'#241d3a',2.500,'M-7 -26 Q0 -21 7 -26');P(c,'#fff','M-4 -24 h8 v6 h-8Z')},
 eel(c,o,d,s){const t=calm?0:now*3;E(c,'#1b86c9aa',0,0,34,9);E(c,'#8fe9ff88',0,-1,24,5);c.lineCap='round';for(const[col,w]of[['#1d5a72',21],['#2f8fa8',15]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(20,-2);c.bezierCurveTo(44+Math.sin(t)*4,-34,-2,-34,6+Math.sin(t)*3,-58);c.quadraticCurveTo(8,-76,-14,-72);c.stroke()}c.strokeStyle='#ffe14d';c.lineWidth=2.500;c.beginPath();c.moveTo(24,-10);c.bezierCurveTo(40+Math.sin(t)*4,-34,0,-36,10+Math.sin(t)*3,-60);c.stroke();
  P(c,'#2f8fa8','M2 -86 Q-22 -92 -40 -72 Q-34 -62 0 -60Z');P(c,'#1d5a72','M4 -84 L22 -98 L14 -78 L24 -70 L4 -64Z');P(c,'#0b1024','M-38 -71 L-14 -70 L-32 -65Z');P(c,'#fff','M-34 -71 l2 5 l2 -5z M-26 -71 l2 5 l2 -5z');E(c,'#fff',-14,-79,5);E(c,o.mad?'#d81f1f':'#22183b',-15,-78.500,2.700);if(o.mad)L(c,'#0b2a38',3,'M-23 -86 L-10 -83');if(calm||now*2%1<.6)L(c,'#fff2a8',2.500,'M30 -44 L38 -52 L36 -42 L44 -48 M-22 -50 L-30 -44 L-26 -40 L-34 -34')},
 wisp(c,o,d,s){const b=calm?0:Math.sin(now*2)*5;E(c,'#0003',0,0,14,4);c.translate(0,-38+b);glow(c,0,0,62,o.mad?'#ff9bb0aa':'#c9b0ffaa');flame(c,0,20,24,62,'#7a5fe0',3);flame(c,0,18,17,46,'#b79bff',4);E(c,'#e9dbff',0,2,14,15);for(const x of[-5.500,5.500])E(c,o.mad?'#a8163a':'#33287a',x,0,3.200,5);if(o.mad)L(c,'#33287a',2.500,'M-11 -9 L-3 -5 M11 -9 L3 -5');E(c,'#33287a',0,10,2.600,3.500);for(let i=0;i<4;i++){const a=(calm?0:now*1.500)+i*TAU/4;E(c,'#f2e8ff',Math.cos(a)*30,Math.sin(a)*12,2.600)}},
 knight(c,o,d,s){glow(c,0,-34,54,'#4fc8ff55');person(c,{mad:o.mad,robe:'#26506a',hood:'#1b3a50',eye:'#4ff0dc',sash:'#8a5a3a',leg:'#132a3c',skin:'#7fb0b8',blade:1},d,s);onBody(c,()=>{P(c,'#3f7088','M-19 -32 L-6 -34 L-9 -22 L-20 -20Z M19 -32 L6 -34 L9 -22 L20 -20Z');L(c,'#2f8f6a',3,'M-16 -28 Q-20 -18 -14 -10 M12 -30 Q17 -20 13 -13');});onHead(c,()=>{P(c,'#a8703f','M0 -54 Q-18 -57 -20 -72 Q-10 -64 0 -62 Q10 -64 20 -72 Q18 -57 0 -54Z');E(c,'#ff9be0',0,-58,4);});for(let i=0;i<4;i++){const k=((calm?0:now*.9)+i/4)%1;E(c,'#8fe9ff',-15+i*10,-26+k*26,2,3)}},
 guardian(c,o,d,s){bigGolem(c,o,s,['#26335f','#33457a','#5a70a8','#40548c','#4ff0dc','#4a5e96','#4ff0dc','#2f8f8a']);L(c,'#4ff0dc',2.500,'M-20 -58 L-14 -52 L-20 -46 M18 -60 L24 -54 L18 -48 M-42 -40 L-36 -34 M42 -40 L36 -34')},
 crystal(c,o,d,s){glow(c,0,-50,78,'#b79bff88');c.save();bigGolem(c,o,s,['#4a3aa0','#6a54cc','#c9b0ff','#8a72e8','#e9dbff','#a58cf5','#33206a','#8fe9ff']);gem(c,-32,-58,34,'#8fe9ff','#3f9fe0',-12);gem(c,32,-58,34,'#ff9be0','#b8509a',12);gem(c,0,-88,24);c.restore()},
 below(c,o,d,s){const t=calm?0:now,b=Math.sin(t*1.500)*3;E(c,'#0007',0,0,74,13);glow(c,0,-82,110,o.mad?'#8a2fd088':'#4a3aa088');for(const e of[-1,1])for(let i=0;i<3;i++){const x=e*(46+i*18),h=92-i*22+Math.sin(t*1.300+i*2+e)*7;c.strokeStyle=i%2?'#1a1338':'#120c2a';c.lineWidth=13-i*2;c.lineCap='round';c.beginPath();c.moveTo(e*22,-14);c.quadraticCurveTo(x*1.150,-8,x,-h);c.stroke();E(c,'#1a1338',x,-h,9);for(const f of[-1,0,1]){c.lineWidth=4;c.beginPath();c.moveTo(x+f*5,-h);c.lineTo(x+f*8-e*3,-h-15);c.stroke()}}
  P(c,'#0b0820','M-62 0 Q-52 -30 -48 -76 Q-44 -146 0 -152 Q44 -146 48 -76 Q52 -30 62 0 Q46 -10 34 0 Q22 -9 10 0 Q0 -8 -10 0 Q-22 -9 -34 0 Q-46 -10 -62 0Z');P(c,'#1a1338','M-54 -8 Q-44 -36 -41 -78 Q-37 -138 -4 -145 Q-26 -112 -24 -66 Q-24 -30 -34 -7 Q-44 -12 -54 -8Z');c.translate(0,b);
  P(c,'#d9d4ea','M-24 -118 Q-22 -140 0 -141 Q22 -140 24 -118 Q20 -92 0 -84 Q-20 -92 -24 -118Z');P(c,'#a9a0c8','M8 -140 Q22 -136 24 -118 Q20 -92 0 -84 Q16 -108 8 -140Z');for(const e of[-1,1]){P(c,'#0b0820',`M${e*4} -112 L${e*18} -121 L${e*17} -107 L${e*8} -104Z`);E(c,o.mad?'#ff4a7a':'#c9b0ff',e*12,-112,3.500)}L(c,'#0b0820',2.500,'M-10 -96 L-6 -92 L-2 -96 L2 -92 L6 -96 L10 -93 M2 -141 L-3 -131 L4 -125');
  for(const[x,y,r]of[[-34,-84,6],[34,-90,6],[-28,-38,7],[30,-42,6],[-38,-60,4],[40,-64,4],[-14,-22,4],[14,-20,5]]){const open=o.mad?1:Math.max(.12,Math.sin(t*.8+x));E(c,o.mad?'#ff9bb8':'#e9dbff',x,y,r*1.300,r*open);E(c,'#0b0820',x,y,r*.45,r*.75*open)}glow(c,0,-58,34,'#ffe9a0cc');P(c,'#fff2b8','M0 -76 L5 -63 L18 -58 L5 -53 L0 -40 L-5 -53 L-18 -58 L-5 -63Z');L(c,'#0b0820',3,'M-22 -70 Q0 -80 22 -70 M-22 -46 Q0 -36 22 -46 M-10 -76 V-40 M10 -76 V-40')},
 yeti(c,o,d,s){const k=stride(s,8),b=s?-Math.abs(k)*.400:Math.sin(now*2)*2;E(c,'#0004',0,0,44,10);if(o.mad)glow(c,0,-80,100,'#8fd3ff88');for(const x of[-15,15]){const y=Math.max(0,x<0?k:-k);RR(c,'#dbe6f6',x-11,-28-y|0,22,26,8);RR(c,'#5f8fc4',x-12,-7-y|0,24,8,4)}c.translate(0,b);
  L(c,'#dbe6f6',22,'M-36 -76 L-55 -46 M38 -76 L56 -46');P(c,'#dbe6f6','M-68 -44 L-60 -28 L-53 -36 L-45 -26 L-41 -42Z M68 -44 L60 -28 L53 -36 L45 -26 L41 -42Z');E(c,'#5f8fc4',-55,-27,11);E(c,'#5f8fc4',55,-27,11);
  P(c,'#f8fbff','M-42 -84 Q0 -108 42 -84 L46 -62 L40 -56 L44 -40 L34 -36 L32 -20 L20 -27 L10 -15 L0 -25 L-10 -15 L-20 -27 L-32 -20 L-34 -36 L-44 -40 L-40 -56 L-46 -62Z');P(c,'#cddcf0','M14 -94 Q32 -92 42 -84 L46 -62 L40 -56 L44 -40 L34 -36 L32 -20 L20 -27 L14 -20 Q30 -54 14 -94Z');L(c,'#b7c9e4',3,'M-20 -62 l5 7 l5 -7 M2 -52 l5 7 l5 -7 M-14 -40 l5 7 l5 -7');
  P(c,'#8fb6dd','M-22 -122 Q-40 -126 -42 -146 Q-28 -140 -14 -130Z M22 -122 Q40 -126 42 -146 Q28 -140 14 -130Z');P(c,'#f8fbff','M-33 -104 L-36 -116 L-27 -118 L-24 -131 L-13 -127 L0 -138 L13 -127 L24 -131 L27 -118 L36 -116 L33 -104 L36 -92 L24 -86 L16 -76 L0 -80 L-16 -76 L-24 -86 L-36 -92Z');E(c,'#5f8fc4',0,-103,22,17);E(c,'#7fabda',0,-97,15,10);
  for(const x of[-9,9]){E(c,'#fff',x,-108,5.500,5);E(c,o.mad?'#e02020':'#22305c',x,-107.500,2.800)}L(c,'#f8fbff',5,o.mad?'M-18 -120 L-3 -112 M18 -120 L3 -112':'M-17 -117 L-4 -117 M17 -117 L4 -117');E(c,'#22305c',0,-102,3.500,2.400);P(c,'#22305c','M-13 -95 Q0 -99 13 -95 Q11 -85 0 -85 Q-11 -85 -13 -95Z');P(c,'#fff','M-10 -96 l3 8 l3 -8z M10 -96 l-3 8 l-3 -8z M-6 -85 l2.500 -6 l2.500 6z M6 -85 l-2.500 -6 l-2.500 6z')},
 oni(c,o,d,s){const k=stride(s,8),b=s?-Math.abs(k)*.4:Math.sin(now*2)*2;E(c,'#0005',0,0,40,10);if(o.mad)glow(c,0,-80,95,'#ff3b2f77');RR(c,'#8e2016',-24,-26-Math.max(0,k),19,26,6);RR(c,'#8e2016',6,-26-Math.max(0,-k),19,26,6);
  L(c,'#3a3444',15,'M44 -30 L58 -92');for(const y of[-48,-62,-76,-88])E(c,'#b9b3c8',44+(-30-y)*.23+(y%4?5:-5),y,3.4);
  c.translate(0,b);P(c,'#c93422','M-36 -76 Q0 -94 36 -76 Q40 -44 26 -22 L-26 -22 Q-40 -44 -36 -76Z');P(c,'#8e2016','M10 -86 Q28 -84 36 -76 Q40 -44 26 -22 L12 -22 Q26 -50 10 -86Z');L(c,'#8e2016',3,'M-20 -58 Q-10 -52 -1 -58 Q8 -52 17 -58');
  P(c,'#f0b43c','M-30 -36 L30 -36 L27 -12 L14 -20 L2 -10 L-12 -20 L-26 -12Z');P(c,'#22183b','M-20 -34 l7 0 l-4 9z M-2 -34 l7 0 l-3 9z M14 -34 l7 0 l-4 9z');
  L(c,'#c93422',16,'M-36 -70 L-48 -42 M36 -70 L46 -36');E(c,'#c93422',-48,-38,10);E(c,'#c93422',46,-34,10);
  P(c,'#f5ead2','M-16 -118 Q-26 -130 -22 -146 Q-12 -136 -7 -122Z M16 -118 Q26 -130 22 -146 Q12 -136 7 -122Z');E(c,'#2b1a26',0,-108,29,22);E(c,'#d8412d',0,-100,23,21);
  P(c,'#2b1a26','M-24 -106 L-12 -114 L0 -108 L12 -114 L24 -106 Q20 -128 0 -128 Q-20 -128 -24 -106Z');P(c,o.mad?'#fff':'#ffe14d','M-15 -104 L-4 -99 L-14 -96Z M15 -104 L4 -99 L14 -96Z');if(o.mad)L(c,'#2b1a26',4,'M-19 -111 L-3 -102 M19 -111 L3 -102');P(c,'#3a0d10','M-13 -90 Q0 -95 13 -90 Q10 -82 0 -82 Q-10 -82 -13 -90Z');P(c,'#fff','M-11 -87 l3 -10 l4 9z M11 -87 l-3 -10 l-4 9z')}
};
/* the sign over a monster's head: "!" when it sees you, a throbbing vein mark while it is angry */
const paintMood=(mood,y)=>{const s=calm?1:1+Math.sin(now*(mood=='alert'?18:9))*.12;X.save();X.translate(0,y);X.scale(s,s);
  if(mood=='alert'){E(X,'#fff7e6',0,0,12,14);P(X,'#fff7e6','M-5 11 L5 11 L0 21Z');RR(X,'#e8452f',-2.5,-9,5,11,2);E(X,'#e8452f',0,6.5,2.8)}
  else{E(X,'#1b1430cc',0,0,14);L(X,'#ff4b36',3.6,'M-9 -3 Q-3 -3 -3 -9 M3 -9 Q3 -3 9 -3 M9 3 Q3 3 3 9 M-3 9 Q-3 3 -9 3')}X.restore()};
const paintFoe=f=>{const F=FOES[f.k],size=F.boss?1.05:.9,hop=f.mood=='alert'&&!calm?Math.abs(Math.sin(now*14))*5:0;X.save();X.translate(f.x*T,f.y*T-hop);
  X.save();if(/fox|hare|wolf|sala|angler|eel/.test(F.art)&&f.dir==3)X.scale(-1,1);paint(X,{...F,mad:f.mood!='calm'},0,0,size,f.dir,f.walking?f.walked:0);X.restore();
  if(f.mood!='calm')paintMood(f.mood,F.boss?-172:-103);X.restore()};
const paint=(c,foe,x,y,s,d,st)=>{c.save();c.translate(x,y);c.scale(s,s);solid(c,foe.art!='hero'?MONSTER:foe.mode?.wear||foe.wide?WIDE:MAN,k=>ART[foe.art](k,foe,d,st));c.restore()};

const paintCat=(x,y,s,right)=>{X.save();X.translate(x,y);X.scale(right?-s:s,s);solid(X,MAN,cat);X.restore()};

/* wisteria tree */
function wisteria(c,s=1){
  E(c,'#0003',0,2,60*s,14*s);c.save();c.scale(s,s);
  P(c,'#5a3b3c','M-18 4 Q-6 -20 -14 -50 Q-34 -76 -60 -84 L-56 -92 Q-26 -86 -6 -66 Q0 -92 22 -108 L30 -102 Q12 -84 10 -60 Q34 -84 62 -82 L62 -74 Q30 -72 14 -44 Q10 -18 22 4Z');P(c,'#3f272f','M4 4 Q2 -20 8 -48 Q34 -72 62 -78 L62 -74 Q30 -72 14 -44 Q10 -18 22 4Z');
  const cl=[[-62,-104,42,'#8d63cf'],[60,-104,44,'#7d54bf'],[0,-128,54,'#9a72dc'],[-32,-120,40,'#ac86ea'],[30,-124,38,'#a17ae2']];
  for(const[x,y,r,k]of cl)E(c,k,x,y,r,r*.62);
  for(let i=0;i<46;i++){const x=-98+i*4.3,len=26+seed(i)*46*(1-Math.abs(x)/160),y0=-104+Math.abs(x)*.12-seed(i+9)*14;for(let j=0;j<len;j+=5){const q=j/len;E(c,['#7a4fc4','#a57fe8','#c8abf7','#e9dbff'][Math.min(3,q*3+seed(i+j)|0)],x+(seed(i*j+1)-.5)*3,y0+j,4.6*(1-q)+1.4)}}
  for(let i=0;i<34;i++)E(c,seed(i)>.5?'#d9c4fb':'#bd9cf3',-86+seed(i+3)*172,-146+seed(i+5)*42,4,3);c.restore()}
/* bamboo clump, bottom centre of a 72x130 sprite */
function bamboo(c,v,dark){const g=dark?['#1f5a50','#2e7a66','#173f41','#3c9478']:['#4e9455','#77b867','#35704a','#9ccf7a'];
  for(let i=0;i<4;i++){const x=14+i*13+seed(v*7+i)*7,h=88+seed(v+i*3)*36,w=6+seed(v*3+i)*2;RR(c,g[2],x,130-h,w,h-2,2);RR(c,g[i%2],x,130-h,w*.62,h-2,2);for(let y=130-h+12;y<126;y+=19)RR(c,g[2],x-1,y,w+2,2.4,1);
    for(let k=0;k<4;k++){const y=130-h+k*13,d=k%2?1:-1;c.save();c.translate(x+w/2,y);c.rotate(d*(.5+seed(v+k+i)*.6));P(c,g[k%2?3:1],d>0?'M0 0 Q12 -6 24 0 Q12 4 0 0Z':'M0 0 Q-12 -6 -24 0 Q-12 4 0 0Z');c.restore()}}}
function bush(c,v,dark){const g=dark?['#173f41','#1f5a50','#2e7a66']:['#35704a','#4e9455','#77b867'];E(c,g[0],36,34,33,18);for(let i=0;i<9;i++){c.save();c.translate(10+i*6.5,38);c.rotate((i-4)*.22);P(c,g[1+(i+v)%2],'M-5 0 Q-4 -20 0 -32 Q4 -20 5 0Z');c.restore()}}
function house(c,col,sign,w=4*T){ // bottom centre
  const a=w/2;E(c,'#0003',0,0,a+10,12);RR(c,'#efe2c8',-a+8,-74,w-16,74);RR(c,'#0002',a-46,-74,38,74);RR(c,'#5a3b3c',-a+8,-8,w-16,8);
  for(const x of[-a+8,-a/2,a/2-6,a-15])RR(c,'#5a3b3c',x,-74,7,74);
  RR(c,'#3d2830',-21,-54,42,54,2);RR(c,'#ffe3a3',-18,-51,17,51);RR(c,'#ffd27a',1,-51,17,51);L(c,'#5a3b3c',1.6,'M-18 -36 H18 M-18 -20 H18 M-9 -51 V0 M10 -51 V0');
  for(const x of[-a/2-20,a/2+4]){RR(c,'#ffe3a3',x,-52,20,26);L(c,'#5a3b3c',1.8,`M${x+10} -52 V-26 M${x} -39 H${x+20}`)}
  P(c,col[1],`M${-a-20} -66 Q${-a+16} -84 ${-a+34} -134 L${a-34} -134 Q${a-16} -84 ${a+20} -66 Q0 -76 ${-a-20} -66Z`);P(c,col[0],`M${-a-20} -66 Q${-a+16} -84 ${-a+34} -134 L20 -134 Q30 -90 10 -71 Q-40 -72 ${-a-20} -66Z`);
  for(let i=1;i<8;i++){const x=-a+34+i*(w-68)/8;L(c,'#0002',2,`M${x} -132 L${x*1.28} -73`)}
  RR(c,col[2],-a+24,-142,w-48,11,5);E(c,col[2],-a+24,-138,8);E(c,col[2],a-24,-138,8);
  if(sign&&detail){RR(c,'#8e2015',-27,-75,54,23);RR(c,'#e8452f',-25,-73,50,18);c.fillStyle='#fff7e6';const u=1/detail;Pixels.write(sign,(x,y)=>c.fillRect(Math.round(x)*u*1.001,(y-48+Math.round(48-68*detail))*u,u,u))}else if(sign){RR(c,'#e8452f',-24,-72,48,18,3);c.fillStyle='#fff7e6';c.font='700 13px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.fillText(sign,0,-58)}}
function torii(c,s=1){c.save();c.scale(s,s);E(c,'#0003',-40,0,14,5);E(c,'#0003',40,0,14,5);RR(c,'#c93422',-45,-104,11,104);RR(c,'#c93422',34,-104,11,104);RR(c,'#8e2016',-37,-104,3,104);RR(c,'#8e2016',42,-104,3,104);RR(c,'#c93422',-54,-88,108,9);P(c,'#e8452f','M-68 -124 Q0 -108 68 -124 L64 -106 Q0 -98 -64 -106Z');P(c,'#2b1a26','M-72 -130 Q0 -113 72 -130 L68 -121 Q0 -107 -68 -121Z');RR(c,'#2b1a26',-7,-106,14,22,2);c.restore()}
function stone(c,lit){E(c,'#0004',0,0,17,6);RR(c,'#77738f',-14,-7,28,8,2);RR(c,'#8d89a6',-6,-28,12,22,2);RR(c,'#9d99b5',-13,-46,26,19,3);RR(c,lit?'#ffe9a0':'#2a2540',-7,-43,14,13,2);P(c,'#77738f','M-21 -45 Q-8 -50 0 -61 Q8 -50 21 -45Z');if(lit)P(c,'#ff9b3c','M0 -42 Q6 -35 3 -31 L-3 -31 Q-6 -35 0 -42Z')}
/* ---------- snow scenery ---------- */
const mountain=(c,v)=>{const g=v%2?['#8ea5ca','#6c84ae']:['#9db1d3','#7a92bb'];P(c,g[0],'M2 128 Q38 66 64 16 Q75 2 86 18 Q112 66 148 128Z');P(c,g[1],'M75 8 Q80 10 86 18 Q112 66 148 128 L92 128 Q104 90 84 62 Q88 34 75 8Z');P(c,'#fff','M44 50 L64 16 Q75 2 86 18 L105 52 L94 44 L85 60 L75 46 L63 62 L55 46Z');P(c,'#d3e0f3','M75 8 Q80 8 86 18 L105 52 L94 44 L85 60 L80 48 Q84 28 75 8Z')};
const lampPost=(x,y)=>({x,y,glow:()=>1,draw:c=>{RR(c,'#5a3324',-3,-38,6,38,2);RR(c,'#ffc36b',-7,-54,14,16,3);RR(c,'#fff',-10,-60,20,6,3)}});
/* a house with snow on the roof and icicles */
const snowHouse=(c,col,sign)=>{house(c,col,sign);P(c,'#fff','M-78 -139 Q-78 -149 -66 -149 L66 -149 Q78 -149 78 -139 L72 -112 Q58 -94 46 -108 Q34 -90 20 -106 Q4 -86 -12 -105 Q-28 -90 -42 -107 Q-56 -94 -72 -112Z');P(c,'#d3e0f3','M40 -149 L66 -149 Q78 -149 78 -139 L72 -112 Q58 -94 46 -108 Q52 -128 40 -149Z');
  L(c,'#fff',7,'M-112 -69 Q-70 -77 -30 -78 M112 -69 Q70 -77 30 -78');P(c,'#cfeeff','M-100 -67 l8 -1 l-4 17z M-84 -70 l7 -1 l-3 12z M-46 -74 l7 0 l-3 14z M40 -74 l7 0 l-4 13z M78 -71 l7 1 l-4 15z M94 -68 l7 1 l-3 11z')};
/* the great bell of Snowbell Village. It stays frozen until the yeti is beaten */
const greatBell=(c,free)=>{E(c,'#0003',0,0,62,12);for(const x of[-46,38])RR(c,'#7a4a2a',x,-104,9,104,2);RR(c,'#5a3324',-56,-96,112,9,2);P(c,'#5a6a96','M-74 -100 Q-30 -112 0 -138 Q30 -112 74 -100Z');P(c,'#fff','M-70 -104 Q-30 -116 0 -142 Q30 -116 70 -104 Q52 -104 42 -109 Q24 -103 12 -112 Q-6 -103 -20 -111 Q-42 -103 -70 -104Z');
  c.save();c.translate(0,-88);c.rotate(free&&!calm?Math.sin(now*2)*.09:0);P(c,'#e0a83c','M-26 58 Q-22 6 0 4 Q22 6 26 58Z');P(c,'#b57c22','M6 5 Q22 8 26 58 L12 58 Q14 24 6 5Z');RR(c,'#b57c22',-30,54,60,8,4);L(c,'#8a5a14',3,'M-23 38 L23 38 M-19 20 L19 20');E(c,'#7a4a2a',0,65,6);
  if(!free){P(c,'#a9e4ffcc','M-34 70 L-38 40 L-28 6 L0 -6 L28 6 L38 42 L33 70 L12 64 L0 74 L-14 64Z');P(c,'#ffffffaa','M-28 44 L-20 10 L-10 4 L-18 48Z M14 52 L22 20 L26 40 L20 56Z')}c.restore();if(free)glow(c,0,-56,70,'#ffe9a066')};
/* a mountain with a tunnel through it. 0,0 is the middle of the front entrance */
const tunnelInside=c=>{const g=c.createLinearGradient(0,-90,0,6);g.addColorStop(0,'#0d1226');g.addColorStop(.6,'#1b2547');g.addColorStop(1,'#5a6d99');c.fillStyle=g;c.fillRect(-50,-132,100,138)};
const tunnelMountain=c=>{
  P(c,'#9db1d3','M-158 5 Q-128 -70 -92 -118 Q-52 -178 -14 -214 Q0 -226 14 -214 Q54 -178 92 -118 Q128 -70 158 5 L46 5 L46 -42 Q44 -88 0 -90 Q-44 -88 -46 -42 L-46 5Z');
  P(c,'#7a92bb','M4 -221 Q10 -219 14 -214 Q54 -178 92 -118 Q128 -70 158 5 L46 5 L46 -42 Q45 -70 28 -82 Q52 -118 24 -150 Q26 -190 4 -221Z');
  P(c,'#fff','M-68 -149 Q-40 -188 -14 -214 Q0 -226 14 -214 Q42 -188 70 -148 L52 -154 L38 -130 L20 -152 L2 -124 L-16 -150 L-34 -128 L-50 -154Z');P(c,'#d3e0f3','M4 -221 Q10 -219 14 -214 Q42 -188 70 -148 L52 -154 L38 -130 L22 -150 Q26 -190 4 -221Z');
  L(c,'#4a5c85',15,'M-50 0 L-50 -42 Q-47 -93 0 -95 Q47 -93 50 -42 L50 0');L(c,'#8c9fc6',9,'M-50 -2 L-50 -14 M-50 -25 L-50 -39 M-46 -52 L-40 -67 M-32 -77 L-19 -86 M-6 -91 L6 -91 M19 -86 L32 -77 M40 -67 L46 -52 M50 -39 L50 -25 M50 -14 L50 -2');
  P(c,'#fff','M-46 -84 Q-30 -112 0 -113 Q30 -112 46 -84 Q34 -92 24 -94 Q10 -102 0 -98 Q-12 -103 -24 -94 Q-36 -92 -46 -84Z');P(c,'#cfeeff','M-24 -81 L-17 -84 L-20 -66Z M-8 -87 L0 -88 L-4 -68Z M12 -86 L19 -84 L16 -70Z');
  for(const x of[-76,76]){glow(c,x,-34,34,'#ffb35caa');RR(c,'#5a3324',x-3,-26,6,28,2);RR(c,'#3b2230',x-9,-46,18,5,2);RR(c,'#ffc36b',x-7,-42,14,16,3);RR(c,'#fff',x-10,-50,20,5,2)}
  E(c,'#f6faff',-112,3,34,9);E(c,'#f6faff',114,3,32,9)};
/* fromY is how far in you go before the rock turns see-through, deep is how far back that lasts, clear is how see-through (0 is invisible) */
const tunnel=(x,y)=>[{x,y:y-3.9,draw:c=>{c.translate(0,3.9*T);tunnelInside(c)}},{id:'tunnel',x,y:y+.01,big:1,fromY:.6,deep:4.4,clear:.3,draw:tunnelMountain},
  ...[-1.5,1.5].map(side=>lampPost(x+side,y-2.75))];
const pine=(c,v)=>{const h=v%2?0:14;RR(c,'#5a3b3c',32,108,8,20,2);for(let i=0;i<3;i++){const y=112-i*28-h*.3,w=30-i*7;P(c,i%2?'#2f6a6c':'#275a60',`M36 ${y-44|0} Q${36+w*.5} ${y-16|0} ${36+w} ${y} Q36 ${y+9|0} ${36-w} ${y} Q${36-w*.5} ${y-16|0} 36 ${y-44|0}Z`);P(c,'#f4f8ff',`M36 ${y-44|0} Q${36+w*.4} ${y-22|0} ${36+w*.7} ${y-10|0} Q${36+w*.3} ${y-14|0} ${36+w*.1} ${y-5|0} Q${36-w*.2} ${y-15|0} ${36-w*.65} ${y-9|0} Q${36-w*.4} ${y-22|0} 36 ${y-44|0}Z`)}};
/* ---------- volcano scenery ---------- */
const flame=(c,x,y,w,h,col,i=0)=>{const t=calm?0:now*8+i*2,k=Math.sin(t)*w*.25,q=h*(1+Math.sin(t*1.3)*.1);c.fillStyle=col;c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w*1.1,y-q*.5,x+k,y-q);c.quadraticCurveTo(x+w*1.1,y-q*.5,x+w,y);c.quadraticCurveTo(x,y+w*.5,x-w,y);c.fill()};
const volcano=(c,v)=>{P(c,'#54393f','M4 148 Q50 90 64 30 L106 30 Q120 90 166 148Z');P(c,'#3a262f','M90 30 L106 30 Q120 90 166 148 L106 148 Q114 90 90 30Z');P(c,'#ff6b2a',v%2?'M74 32 Q75 52 66 72 Q71 76 77 62 Q82 74 80 34Z M94 32 Q95 60 106 88 Q109 84 104 66 Q100 48 99 32Z':'M72 32 Q73 58 60 88 Q65 92 72 74 Q76 90 82 100 Q84 74 81 32Z M95 32 Q96 50 104 66 Q106 58 100 32Z');P(c,'#ffc14d',v%2?'M76 34 Q76 48 72 60 Q78 50 78 34Z':'M75 34 Q75 56 69 72 Q77 60 78 34Z');E(c,'#2b1a22',85,30,23,8);E(c,'#ff7a2f',85,31,18,5.500);E(c,'#ffe14d',85,32,11,3)};
const burntTree=(c,v)=>{L(c,'#2a1a22',9,'M36 128 Q33 96 37 60');L(c,'#2a1a22',5,'M36 92 Q24 78 16 62 M36 82 Q50 70 58 50 M37 62 Q34 46 26 34 M37 62 Q44 46 46 28 M20 70 L10 66 M54 60 L64 58');for(const[x,y]of v%2?[[16,62],[46,28],[64,58]]:[[26,34],[58,50],[10,66]]){E(c,'#ff7a2f77',x,y,6);E(c,'#ffd34d',x,y,2.500)}};
const spikes=(c,v)=>{P(c,'#4a323b',v%2?'M6 128 L16 70 L26 58 L34 128Z':'M4 128 L14 84 L24 76 L32 128Z');P(c,'#5d4149','M20 128 L30 38 L42 24 L54 128Z');P(c,'#36232c','M42 24 L54 128 L38 128Z');P(c,'#4a323b','M44 128 L54 74 L62 68 L70 128Z');L(c,'#ff7a2f',2.500,'M34 60 L38 78 L32 94 L38 112 M58 92 L55 106')};
const slag=(c,v)=>{E(c,'#0003',36,46,33,8);P(c,'#4a323b','M6 46 Q4 28 20 24 Q34 12 48 22 Q66 26 66 46 Q36 54 6 46Z');P(c,'#36232c','M44 20 Q66 26 66 46 Q54 50 42 50 Q54 36 44 20Z');L(c,v%3?'#ff7a2f':'#ffb52e',2.500,v%2?'M16 40 L26 32 L32 40 L42 30':'M22 28 L30 38 L26 46 M42 44 L50 34')};
const brazier=(x,y)=>({x,y,glow:()=>1,gc:'#ff7a2f66',draw:c=>{E(c,'#0003',0,0,14,5);L(c,'#2b1a22',4,'M-9 0 L-3 -24 M9 0 L3 -24');flame(c,0,-34,9,28,'#ff6b2a',x);flame(c,0,-34,5,16,'#ffe14d',x+1);P(c,'#3a262f','M-14 -38 L14 -38 Q11 -24 0 -24 Q-11 -24 -14 -38Z')}});
const emberHouse=(c,col,sign)=>{house(c,col,sign);L(c,'#ff7a2f',3,'M-114 -67 Q0 -77 114 -67');for(const x of[-70,70]){L(c,'#2b1a22',2,`M${x} -70 L${x} -58`);E(c,'#ff7a2f66',x,-48,13);E(c,'#e8452f',x,-48,7,9);E(c,'#ffd34d',x,-48,3.500,5)}};
/* the stone phoenix of Emberfall. Its fire comes back when Infernos is beaten */
const phoenixStatue=(c,free)=>{const a=free?'#ff7a2f':'#8d828c',b=free?'#ffc14d':'#aaa0a8',d=free?'#c93422':'#6b616c';E(c,'#0003',0,0,58,12);RR(c,'#4a3a44',-40,-20,80,20,3);RR(c,'#5f4d58',-32,-36,64,18,3);if(free)glow(c,0,-90,100,'#ff9b3c88');
  P(c,a,'M-8 -72 Q-44 -78 -70 -128 Q-66 -92 -56 -80 Q-66 -84 -72 -90 Q-60 -58 -14 -52Z M8 -72 Q44 -78 70 -128 Q66 -92 56 -80 Q66 -84 72 -90 Q60 -58 14 -52Z');P(c,b,'M-10 -68 Q-36 -74 -54 -104 Q-46 -72 -14 -56Z M10 -68 Q36 -74 54 -104 Q46 -72 14 -56Z');P(c,d,'M-12 -46 L-22 -30 L-6 -36 L0 -26 L6 -36 L22 -30 L12 -46Z');P(c,a,'M-14 -44 Q-18 -78 -6 -94 Q-14 -108 0 -114 Q14 -108 8 -94 Q18 -78 14 -44 Q0 -34 -14 -44Z');P(c,b,'M-8 -48 Q-10 -70 0 -80 Q10 -70 8 -48Z');P(c,d,'M-4 -112 L-8 -128 L0 -119 L8 -128 L4 -112Z');P(c,'#ffd98a','M-3 -102 L0 -94 L3 -102Z');for(const x of[-5,5])E(c,'#22183b',x,-104,1.800);
  if(free)for(let i=0;i<5;i++)flame(c,-44+i*22,-20,5,18+i%2*8,i%2?'#ffc14d':'#ff7a2f',i)};
/* ---------- underground scenery ---------- */
const mushroom=(c,x,y,s,col='#4ff0dc',cap='#1f9aa8')=>{RR(c,'#cfeee6',x-2.5*s,y-13*s,5*s,13*s,2*s);P(c,cap,`M${x-13*s} ${y-11*s} Q${x-11*s} ${y-27*s} ${x} ${y-27*s} Q${x+11*s} ${y-27*s} ${x+13*s} ${y-11*s} Q${x} ${y-7*s} ${x-13*s} ${y-11*s}Z`);E(c,col,x-4*s,y-18*s,3*s,2.4*s);E(c,col,x+5*s,y-16*s,2.4*s,2*s);E(c,col,x+1*s,y-23*s,2*s,1.5*s)};
const gem=(c,x,y,h,a='#b79bff',b='#7a5fe0',lean=0)=>{const w=h*.24;P(c,b,`M${x-w} ${y} L${x-w+lean} ${y-h*.7} L${x+lean} ${y-h} L${x+w+lean} ${y-h*.7} L${x+w} ${y}Z`);P(c,a,`M${x-w} ${y} L${x-w+lean} ${y-h*.7} L${x+lean} ${y-h} L${x+lean*.8} ${y}Z`);L(c,'#ffffff99',1.4,`M${x-w*.45+lean*.7} ${y-h*.66} L${x-w*.5} ${y-h*.2}`)};
const caveWall=(c,v)=>{P(c,'#1a2546',v%2?'M4 130 L8 74 L20 52 L30 60 L38 130Z':'M2 130 L10 60 L22 44 L36 130Z');P(c,'#263560','M20 130 L28 38 L42 14 L56 40 L64 130Z');P(c,'#131b37','M42 14 L56 40 L64 130 L46 130 L48 60Z');P(c,'#1a2546','M48 130 L58 78 L66 70 L72 130Z');L(c,'#3a4f86',2,'M32 50 L36 72 L31 92');if(v%6==2){gem(c,20,112,34);gem(c,33,116,24,'#8fe9ff','#3f9fe0',4)}if(v%6==5)for(const y of[70,86,104])E(c,'#2f8f8a',30+y%9,y,7,3)};
const caveFloor=(c,v)=>{E(c,'#0004',36,46,33,8);P(c,'#1a2546','M6 46 Q6 28 22 26 Q36 16 48 26 Q66 28 66 46 Q36 54 6 46Z');P(c,'#131b37','M46 24 Q66 28 66 46 Q54 50 42 50 Q56 38 46 24Z');if(v%6==0){mushroom(c,20,42,1.05);mushroom(c,40,46,.8,'#ff9be0','#a8479a');mushroom(c,54,42,.6)}else if(v%6==3){mushroom(c,48,44,1.2,'#8fe9ff','#2f6fd0');mushroom(c,27,46,.7)}else if(v%6==1){gem(c,24,44,30);gem(c,38,47,22,'#8fe9ff','#3f9fe0',3);gem(c,14,46,16,'#ff9be0','#b8509a',-3)}else L(c,'#3a4f86',2,'M20 32 L28 38 M42 30 L50 36')};
const cavePillar=(c,v)=>{P(c,'#1a2546','M6 130 Q10 60 34 30 Q50 4 76 8 Q108 6 124 44 Q142 76 146 130Z');P(c,'#263560','M22 130 Q28 66 48 40 Q62 18 80 20 Q92 44 78 78 Q74 106 80 130Z');P(c,'#131b37','M96 12 Q116 20 124 44 Q142 76 146 130 L112 130 Q118 60 96 12Z');L(c,'#3a4f86',2.5,'M44 60 L52 78 L46 98 M66 36 L72 56');if(v%2){gem(c,40,124,40);gem(c,58,128,28,'#8fe9ff','#3f9fe0',5)}else{mushroom(c,100,126,1.2);mushroom(c,120,128,.8,'#ff9be0','#a8479a')}};
/* water that falls out of the dark. It stands on the first row of its pool */
const waterfall=(x,y,w=70)=>({x,y,big:1,deco:1,glow:()=>1,gc:'#4fc8ff66',draw:c=>{const t=calm?0:now;P(c,'#131b37',`M${-w/2-14} 0 L${-w/2-10} -128 Q0 -152 ${w/2+10} -128 L${w/2+14} 0Z`);RR(c,'#1b6fb8',-w/2,-126,w,130,6);for(let i=0;i<9;i++){const px=-w/2+5+i*(w-10)/8;for(let j=0;j<3;j++){const k=(t*(.7+i%3*.15)+j/3+seed(i))%1,y0=-122+k*112;RR(c,i%3?'#5fd0ff':'#d6f8ff',px-1.5,y0,3+i%2,Math.min(20,4-y0),1.500)}}for(let i=0;i<7;i++){const k=(t*.9+i/7)%1;E(c,'#e6fbff',-w/2+i*w/6,2-k*9,8*(1-k)+3,4*(1-k)+1.500)}E(c,'#26407a',-w/2-6,-128,14,8);E(c,'#26407a',w/2+6,-128,14,8)}});
/* a flower that repeats the last thing it heard */
let heard='Is somebody there?';
const whisper=(x,y)=>({id:'whisper',x,y,verb:'Listen',glow:()=>1,gc:'#5fc8ff77',draw:c=>{const w=calm?0:Math.sin(now*1.6+x)*2;E(c,'#0004',0,0,12,4);L(c,'#2f8f8a',3.500,`M0 0 Q${-3+w|0} -16 ${w|0} -30`);P(c,'#2f8f8a','M0 -6 Q-14 -8 -17 -18 Q-6 -18 0 -6Z M0 -9 Q13 -12 15 -21 Q5 -21 0 -9Z');c.translate(w,-34);for(let i=0;i<6;i++){const a=i*TAU/6+.3;E(c,i%2?'#4fb8ff':'#7fdcff',Math.cos(a)*8,Math.sin(a)*7,6,5.500)}E(c,'#f2ffff',0,0,4.500)},say:()=>[['Whisper flower',`"...${heard}"`]]});
const oldStone=(x,y,...lines)=>({id:'stone',x,y,verb:'Read',solid:1,glow:()=>1,gc:'#4ff0dc44',draw:c=>{E(c,'#0004',0,0,24,7);P(c,'#33457a','M-21 0 L-23 -44 Q0 -66 23 -44 L21 0Z');P(c,'#22305a','M8 -56 Q20 -52 23 -44 L21 0 L8 0Z');L(c,'#4ff0dc',2.500,'M-12 -40 L-4 -46 L2 -38 M8 -42 L12 -34 M-12 -28 H-2 M4 -26 L12 -26 M-11 -16 L-6 -20 L0 -14 L6 -19 L12 -14')},say:()=>lines.map(l=>['Old stone',l])});
const mossLamp=(x,y)=>({x,y,solid:1,glow:()=>1,gc:'#4ff0dc88',draw:c=>{E(c,'#0004',0,0,16,5);mushroom(c,0,0,1.9);mushroom(c,15,2,.8,'#ff9be0','#a8479a')}});
const mossSign=c=>{E(c,'#0004',0,0,18,5);RR(c,'#5a3b3c',-4,-34,8,34,2);RR(c,'#7a5a4a',-26,-56,52,26,4);L(c,'#2a1c28',2.500,'M-18 -48 H14 M-18 -40 H6');for(const x of[-20,-10,2,14])E(c,'#2f8f8a',x,-56,8,4);E(c,'#4fc0a8',-6,-57,7,2.500)};
const caveArch=c=>{E(c,'#0004',-44,0,18,6);E(c,'#0004',44,0,18,6);P(c,'#263560','M-62 0 Q-70 -70 -44 -104 Q0 -140 44 -104 Q70 -70 62 0 L34 0 Q42 -60 24 -80 Q0 -98 -24 -80 Q-42 -60 -34 0Z');P(c,'#131b37','M44 -104 Q70 -70 62 0 L46 0 Q56 -60 34 -90Z');gem(c,-52,-90,30,'#b79bff','#7a5fe0',-6);gem(c,50,-92,26,'#8fe9ff','#3f9fe0',6);mushroom(c,-52,0,.8);for(const x of[-14,0,14])L(c,'#2f8f8a',2.500,`M${x} -92 L${x+2} ${-74+x%5}`)};
/* a house inside a rock, with a round door you can walk through */
const caveHouse=(c,col,sign)=>{E(c,'#0004',0,0,116,12);P(c,col[1],'M-112 0 Q-120 -66 -78 -104 Q-40 -142 6 -134 Q62 -138 92 -92 Q118 -56 112 0Z');P(c,col[0],'M-112 0 Q-120 -66 -78 -104 Q-40 -142 6 -134 Q24 -126 -10 -112 Q-60 -92 -70 -44 Q-76 -20 -70 0Z');P(c,col[2],'M40 -128 Q74 -118 92 -92 Q118 -56 112 0 L84 0 Q92 -74 40 -128Z');L(c,col[2],2.500,'M-52 -96 L-42 -80 L-50 -66 M54 -84 L62 -66');
  E(c,'#0f1730',0,-26,30,36);RR(c,'#0f1730',-30,-26,60,27,2);E(c,'#ffcf7a',0,-24,23,29);RR(c,'#ffcf7a',-23,-24,46,25);E(c,'#ff9d4a',0,-10,17,20);RR(c,'#ff9d4a',-17,-10,34,11);P(c,'#7a4a3a','M-23 1 L-23 -26 Q-22 -46 -8 -52 L-8 1Z');E(c,'#ffd98a',-12,-22,2);for(const x of[-68,68]){E(c,'#0f1730',x,-46,17,17);E(c,'#ffd98a',x,-46,12.500,12.500);L(c,'#0f1730',2.500,`M${x} -58 V-34 M${x-12} -46 H${x+12}`)}
  mushroom(c,-62,-112,1.5);mushroom(c,-38,-124,.9,'#ff9be0','#a8479a');mushroom(c,74,-104,1.2,'#8fe9ff','#2f6fd0');gem(c,98,-2,34);gem(c,-100,-1,26,'#8fe9ff','#3f9fe0',-4);for(const x of[-30,-16,18,32])L(c,'#2f8f8a',3,`M${x} -66 L${x+1} ${-58+x%4}`);
  if(sign){RR(c,'#5a3b3c',-34,-94,68,23,4);RR(c,'#a9774a',-31,-91,62,17,3);c.fillStyle='#fff7e6';c.font='700 14px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.fillText(sign,0,-78)}};
/* the great star stone of Glowmoss. It shines when the darkness is beaten */
const starStone=(c,free)=>{E(c,'#0004',0,0,54,12);P(c,'#22305a','M-50 0 Q-46 -26 -24 -26 L24 -26 Q46 -26 50 0Z');if(free)glow(c,0,-84,110,'#ffe9a0aa');const a=free?'#fff2b8':'#5a6a98',b=free?'#ffc94a':'#3a4874';gem(c,-28,-18,62,a,b,-12);gem(c,28,-18,58,a,b,12);gem(c,0,-16,122,a,b);if(free)for(let i=0;i<6;i++){const t=(calm?0:now*.8)+i*TAU/6;E(c,'#fff',Math.cos(t)*48,-84+Math.sin(t)*22,3)}else L(c,'#26315c',2.500,'M-8 -90 L2 -72 L-6 -54 M10 -60 L4 -44')};
const lift=c=>{for(const x of[-22,22])L(c,'#7a5a3a',3,`M${x} -8 L${x*.7} -170`);E(c,'#0004',0,0,34,9);RR(c,'#5a3b3c',-32,-20,64,20,5);RR(c,'#8a5f3a',-32,-24,64,10,4);for(const x of[-18,-4,10])RR(c,'#5a3b3c',x,-23,3,20);mushroom(c,24,-22,.6)};
/* furniture for the cave houses */
const mossBed=c=>{E(c,'#0003',0,2,36,9);RR(c,'#5a3b3c',-32,-20,64,22,6);RR(c,'#2f8f8a',-29,-27,58,22,8);RR(c,'#4fc0a8',-29,-27,58,9,5);RR(c,'#f2f0ff',-27,-31,19,14,6)};
const counter=c=>{E(c,'#0003',0,2,46,8);RR(c,'#5a3b3c',-42,-24,84,26,4);RR(c,'#a9774a',-46,-31,92,10,4);P(c,'#fff','M-28 -31 L-21 -44 L-14 -31Z');E(c,'#4ff0dc',4,-37,6);RR(c,'#c9503c',18,-42,12,11,2)};
const shelf=c=>{E(c,'#0003',0,2,30,7);RR(c,'#5a3b3c',-28,-74,56,76,3);for(const y of[-68,-46,-24]){RR(c,'#2b2036',-24,y,48,18,1);for(let i=0;i<4;i++)E(c,['#4ff0dc','#ff9be0','#ffd98a','#b79bff'][(i-y/22|0)&3],-17+i*11.5,y+12,4.5,5.5)}};
const stewPot=c=>{E(c,'#0003',0,2,26,7);L(c,'#7a4a2a',6,'M-16 0 L14 -5 M16 0 L-14 -5');flame(c,0,-2,11,17,'#ff7a2f',2);P(c,'#22283f','M-22 -34 L22 -34 Q21 -9 0 -9 Q-21 -9 -22 -34Z');E(c,'#4ff0dc',0,-34,21,6);for(let i=0;i<3;i++){const k=((calm?0:now*.5)+i/3)%1;E(c,'#c9fff6',-9+i*9,-38-k*24,4*(1-k)+1)}};
const table=c=>{E(c,'#0003',0,2,34,9);RR(c,'#5a3b3c',-5,-20,10,22);E(c,'#a9774a',0,-22,34,12);E(c,'#8a5f3a',0,-19,34,11);E(c,'#a9774a',0,-23,33,11);mushroom(c,-10,-20,.7);E(c,'#fff7e6',12,-24,8,4)};
const drift=(c,v)=>{E(c,'#b7c8e2',36,40,34,15);E(c,'#f6faff',32,34,29,14);E(c,'#fff',46-v*3,29,15,9);if(v==3)L(c,'#5a3b3c',2.5,'M30 32 L28 12 M29 22 L36 15 M29 26 L21 18')};
const tent=c=>{E(c,'#0003',0,0,62,12);P(c,'#c9503c','M0 -92 L60 0 L-60 0Z');P(c,'#0002','M0 -92 L60 0 L18 0Z');P(c,'#3d1a22','M0 -58 L17 0 L-17 0Z');P(c,'#f6faff','M0 -97 L24 -56 L13 -61 L5 -48 L-5 -60 L-14 -50 L-25 -57Z');L(c,'#7a4a2a',4,'M0 -90 L0 -104')};
const campfire=c=>{E(c,'#0003',0,0,22,7);L(c,'#7a4a2a',7,'M-15 -3 L15 -9 M15 -3 L-15 -9');const f=calm?0:Math.sin(now*9)*3;c.save();c.translate(0,-8);c.scale(1,1+f*.03);P(c,'#ff7a2f','M0 -36 Q15 -16 10 -4 Q0 4 -10 -4 Q-15 -16 0 -36Z');P(c,'#ffe14d','M1 -20 Q8 -9 5 -2 Q0 2 -5 -2 Q-7 -9 1 -20Z');c.restore()};
const sign=c=>{E(c,'#0003',0,0,14,5);RR(c,'#7a4a2a',-3,-34,6,34,2);RR(c,'#a9774a',-24,-50,48,24,3);P(c,'#f6faff','M-26 -50 Q0 -60 26 -50 Q12 -46 4 -48 Q-10 -45 -26 -50Z');L(c,'#5a3324',2.5,'M-15 -41 H15 M-15 -34 H8')};
function chest(c,open){E(c,'#0004',0,0,19,6);RR(c,'#7a4a2a',-17,-20,34,20,3);RR(c,'#0003',4,-20,13,20,3);if(open){RR(c,'#2b1a26',-15,-24,30,7,2);RR(c,'#9b6236',-17,-34,34,11,4)}else{RR(c,'#9b6236',-17,-29,34,12,5);RR(c,'#ffd98a',-4,-21,8,9,2)}}
function cat(c){const fur='#2c2836',w=Math.sin(now*2)*4;E(c,'#0004',0,0,14,5);c.strokeStyle=fur;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(10,-5);c.quadraticCurveTo(22,-8,19+w,-22);c.stroke();E(c,'#fff',0,-9,12,10);E(c,fur,5,-12,7,6);P(c,'#fff','M-13 -18 L-12 -31 L-6 -26 L2 -26 L7 -31 L8 -18 Q-2 -10 -13 -18Z');P(c,fur,'M0 -26 L7 -31 L8 -19Z');E(c,'#22183b',-6,-20,1.6,2.4);E(c,'#22183b',2,-20,1.6,2.4);E(c,'#ff8fa3',-2,-17,1.6,1.2)}

/* ---------- maps ---------- */
const grid=(w,h,ch)=>Array.from({length:h},()=>Array(w).fill(ch)),fill=(g,ch,x,y,x2,y2)=>{for(let j=y;j<=y2;j++)for(let i=x;i<=x2;i++)g[j][i]=ch};
const MAPS={};
/* a ball of pure chi that floats over a stone bowl, with little lights around it */
const chiOrb=c=>{const t=calm?0:now,y=-44+Math.sin(t*1.8)*4,spark=front=>{for(let i=0;i<5;i++){const a=t*1.7+i*TAU/5;if(Math.sin(a)>0==front)E(c,'#d6f2ff',Math.cos(a)*27,y+Math.sin(a)*8,2.600)}};
  E(c,'#0005',0,1,24,8);P(c,'#2b1a22','M-21 -15 L21 -15 L13 2 L-13 2Z');P(c,'#7d6562','M-19 -14 L19 -14 L11 0 L-11 0Z');E(c,'#92796f',0,-14,20,6);E(c,'#1f3f7a',0,-14,15,4);
  spark(false);glow(c,0,y,36,'#6fc4ffcc');E(c,'#1d5fc4',0,y,17);E(c,'#3f9ff0',-1,y-1,14.500);E(c,'#8fdcff',-3,y-3,9.500);E(c,'#fff',-5,y-6,4,3);L(c,'#d6f2ff',1.800,`M-9 ${y+6|0} Q0 ${y+13|0} 10 ${y+3|0}`);spark(true)};
/* a dojo room: the floor and walls are one picture, and each training has its own corner */
const boulder=c=>{E(c,'#0003',0,1,30,8);P(c,'#8d89a6','M-28 -6 Q-34 -30 -16 -42 Q4 -52 22 -38 Q34 -22 26 -4 Q0 6 -28 -6Z');P(c,'#6d6988','M8 -46 Q34 -36 30 -18 Q30 -6 26 -4 Q14 2 2 1 Q24 -18 8 -46Z');L(c,'#5b5774',2.5,'M-14 -30 L-6 -22 L-10 -12 M10 -28 L4 -20');RR(c,'#f5ead2',-30,-26,60,6,3);P(c,'#fff','M-12 -23 l4 12 l4 -12z M4 -23 l4 12 l4 -12z')};
const cushion=c=>{E(c,'#0003',0,2,30,9);E(c,'#4a3a8a',0,-3,28,10);E(c,'#6f5ac0',0,-6,26,8);E(c,'#ffd98a',0,-6,4,2)};
const ballRack=c=>{E(c,'#0003',0,0,26,7);for(const x of[-20,15])RR(c,'#5a3324',x,-44,5,44,2);RR(c,'#7a4a2a',-24,-24,48,5,2);RR(c,'#7a4a2a',-24,-46,48,5,2);for(const[x,y]of[[-12,-31],[2,-31],[14,-31],[-6,-53],[9,-53]]){E(c,'#c98f4a',x,y,7);E(c,'#e0ad68',x-2,y-2,3)}};
const room=(village,theme,master)=>{const g=grid(13,10,'#'),spot=(stat,x,y,draw)=>({id:'drill',stat,x,y,verb:DRILLS[stat].name,solid:1,draw});fill(g,'.',1,3,11,8);g[9][6]='.';
  return{g,w:13,h:10,room:1,theme,village,master:master.npc,things:[{id:'master',name:master.name,x:6.5,y:4.5,npc:master.npc,verb:'Talk',solid:1},spot('atk',2.8,4.6,c=>ART.dummy(c)),spot('maxhp',10.2,4.6,boulder),spot('maxmp',2.8,7.4,cushion),spot('def',10.2,7.4,ballRack)]}};
MAPS.dojo=room('town',0,{name:'Master Genzo',npc:{robe:'#b3261c',hair:'#d9d4e4',old:1,style:'bun',sash:'#1b1430',band:'#1b1430',s:1.1}});
MAPS.icedojo=room('village',1,{name:'Master Fubuki',npc:{robe:'#e9f2fc',hair:'#8fb6dd',style:'ponytail',sash:'#3f6fb0',extra:'scarf',band:'#3f6fb0'}});
/* somebody who floats over a cushion and helps you meditate */
const dreamGuide=(name,x,y,npc)=>({id:'dreamer',name,x,y,verb:'Meditate',solid:1,draw:c=>{cushion(c);glow(c,0,-40,54,'#b48cf299');for(let i=0;i<4;i++){const a=(calm?0:now)+i*TAU/4;E(c,'#e9dbff',Math.cos(a)*32,-36+Math.sin(a)*10,2.6)}c.translate(0,-12+(calm?0:Math.sin(now*1.6)*3));const guide=things.find(o=>o.id=='dreamer');person(c,{...npc,...(guide&&Welcome.move(guide,now))})}});
/* Tetsu's anvil. While he works, the hammer swings and sparks fly */
const forge={on:0,swing:0,sparks:0};
const anvil=c=>{E(c,'#0004',0,0,22,6);RR(c,'#7a4a2a',-13,-14,26,14,3);P(c,'#5b5774','M-22 -28 L20 -28 L20 -21 Q10 -20 9 -13 L-9 -13 Q-10 -19 -14 -21 Q-24 -22 -30 -27Z');P(c,'#8d89a6','M-22 -28 L20 -28 L20 -25 L-27 -25Z');
  if(!forge.on)return;glow(c,0,-30,46,'#ff9b3caa');L(c,'#ffb35c',5,'M-24 -31 L22 -31');L(c,'#fff0c0',2,'M-22 -31 L20 -31');L(c,'#e8452f',6,'M22 -31 L31 -31');
  c.save();c.translate(26,-40);c.rotate(-1.5+forge.swing*1.35);L(c,'#7a4a2a',5,'M0 0 L-24 0');RR(c,'#4a4660',-34,-9,12,18,2);c.restore();if(forge.sparks>0)for(let i=0;i<14;i++){const a=-Math.PI*(.1+.8*seed(i+3)),r=(1-forge.sparks)*(34+seed(i+9)*40);E(c,i%2?'#ffe14d':'#ff9b3c',Math.cos(a)*r,-31+Math.sin(a)*r,3*forge.sparks)}};
MAPS.firedojo=room('emberfall',2,{name:'Master Kagero',npc:{robe:'#2b1a26',hair:'#ff7a2f',style:'ponytail',sash:'#ffb52e',band:'#c93422'}});
const dojoDoor=map=>({id:'door',to:map,x:6,y:15.3,verb:'Enter the dojo',draw:()=>{}});
{ const g=grid(27,18,'#');fill(g,'.',2,3,24,15);fill(g,',',3,9,26,10);fill(g,',',10,7,15,11);fill(g,',',4,8,7,9);fill(g,',',18,8,21,9);fill(g,',',5,11,6,15);fill(g,',',3,15,8,15);
  fill(g,'~',17,12,21,14);g[12][17]=g[14][21]='.';
  fill(g,'x',4,6,7,7);fill(g,'x',18,6,21,7);fill(g,'x',4,13,7,14);g[14][5]=g[14][6]='x';fill(g,'x',12,6,13,6);g[10][23]=g[10][23];
  MAPS.town={g,w:27,h:18,things:[
    {x:13,y:6.9,big:1,draw:c=>c.drawImage(sprite('wis',330,300,q=>{q.translate(165,278);wisteria(q,1.55)}),-165,-278,330,300),r:1.6,verb:'Look',say:()=>[['Great Wisteria','The old tree hums softly. Its petals glow brighter each time you grow stronger.']]},
    {x:6,y:8,big:1,draw:c=>c.drawImage(sprite('h1',260,170,q=>{q.translate(130,152);house(q,['#6a5a94','#50427a','#3a2f5c'],'Forge')}),-130,-152,260,170)},
    {x:20,y:8,big:1,draw:c=>c.drawImage(sprite('h2',260,170,q=>{q.translate(130,152);house(q,['#3f7f86','#2d6169','#1f474f'],'Tea')}),-130,-152,260,170)},
    {x:6,y:15,big:1,draw:c=>c.drawImage(sprite('h3',260,170,q=>{q.translate(130,152);house(q,['#8a4a5a','#6b3547','#4d2434'],'Dojo')}),-130,-152,260,170)},
    {x:25.2,y:9.1,big:1,draw:c=>{c.save();c.scale(.9,1);torii(c);c.restore()}},
    {id:'elder',x:14.6,y:8.3,npc:{robe:'#7a5fb0',hair:'#e9e4f4',old:1,sash:'#ffd98a'},verb:'Talk',solid:1},
    {id:'smith',x:8.5,y:8.5,npc:{robe:'#b5562f',hair:'#2b1a26',sash:'#2b1a26',skin:'#d99f72'},verb:'Shop',solid:1},
    {x:9.75,y:8.75,solid:1,draw:anvil},
    {id:'tea',x:17.5,y:8.5,npc:{robe:'#e58ca8',hair:'#3a2230',style:'bun',sash:'#fff7e6'},verb:'Rest',solid:1},
    {id:'kid',x:10.5,y:12.8,npc:{robe:'#5fae6b',hair:'#4a2f22',sash:'#fff7e6'},verb:'Talk',solid:1,s:.8},
    {id:'nekomi',x:17.6,y:12.6,npc:{robe:'#e58ca8',hair:'#ff9b3c',style:'pigtails',extra:'ears',sash:'#fff7e6'},verb:'Talk',solid:1},
    {id:'cat',x:15.3,y:13.4,draw:cat,verb:'Pet',solid:1},dojoDoor('dojo'),dreamGuide('Nemu',23.2,12.4,{robe:'#6f5ac0',hair:'#2b1a4a',style:'long',sash:'#ffd98a',extra:'flower'})]};}
{ const g=grid(39,27,'#'),F=(...a)=>fill(g,'.',...a);F(0,12,2,13);F(2,11,7,15);F(8,12,9,13);F(10,10,16,16);F(12,7,13,9);F(9,2,17,6);F(12,17,13,19);F(9,20,17,24);F(17,12,19,13);F(20,10,26,16);F(23,7,24,9);F(21,2,27,6);F(23,17,24,19);F(21,20,27,24);F(27,12,30,13);F(30,8,37,17);
  fill(g,',',0,12,30,13);fill(g,',',12,4,13,22);fill(g,',',23,4,24,22);
  fill(g,',',36,12,38,13);
  MAPS.dungeon={g,w:39,h:27,dark:1,things:[
    {id:'pass',x:37.9,y:14,big:1,verb:'Look',r:1.9,draw:c=>{torii(c,1.05);P(c,'#f4f8ff','M-76 -137 Q0 -119 76 -137 Q70 -128 60 -130 Q40 -120 20 -123 Q0 -114 -22 -123 Q-44 -120 -60 -130 Q-70 -128 -76 -137Z');if(!World.snowOpen(S))for(let i=0;i<5;i++){const h=62+seed(i+3)*26;P(c,i%2?'#8fcdf0':'#b9e4fa',`M${-36+i*15} 0 L${-33+i*15} ${-h|0} L${-27+i*15} ${-h-9|0} L${-21+i*15} ${-h|0} L${-20+i*15} 0Z`)}}},
    {x:2.2,y:12.1,big:1,draw:c=>{c.save();c.scale(.9,1);torii(c);c.restore()}},
    ...[[13,3.2],[13,23.6],[26.5,3.2]].map(([x,y],i)=>({id:'lan'+i,x,y,lan:i,verb:'Light',solid:1,draw:c=>stone(c,S.lit.includes(i)),glow:()=>S.lit.includes(i)})),
    ...[[5,14.8,'rice2'],[16.3,23.6,'tea2'],[22,3.2,'gold'],[26.4,23.6,'sword']].map(([x,y,l],i)=>({id:'ch'+i,x,y,loot:l,verb:'Open',solid:1,draw:c=>chest(c,S.open.includes(i)),ci:i})),
    {id:'gate',x:28.5,y:14,big:1,verb:'Look',r:1.9,draw:c=>{torii(c,1.05);if(S.lit.length<3){for(let i=0;i<6;i++)RR(c,i%2?'#4b3f70':'#5d4f88',-35+i*12,-84,9,84,3);RR(c,'#ffd98a',-10,-54,20,26,3);L(c,'#c93422',3,'M-4 -48 L4 -34 M4 -48 L-4 -34')}}},
    {id:'spring',x:21.2,y:15.8,verb:'Drink',solid:1,glow:()=>1,gc:'#7cc8ff66',draw:c=>{E(c,'#77738f',0,-3,23,11);E(c,'#7cc8ff',0,-5,17,7);E(c,'#d9f3ff',-5,-7,5,2)}}]};}
/* every mountain village has the same shape: two shops at the top, two houses below, a landmark in the middle and a pool */
function villageMap(theme,{roofs,house,pool,mark,lamp,dojo,people,gate=torii,last=''}){
  const g=grid(30,18,'#'),home=(i,x,y,sign)=>{fill(g,'x',x-2,y-2,x+1,y-1);return{x,y,big:1,glow:()=>1,draw:c=>c.drawImage(sprite(theme+'_home'+i,260,170,q=>{q.translate(130,152);house(q,roofs[i],sign)}),-130,-152,260,170)}};
  fill(g,'.',2,3,27,15);fill(g,',',0,9,29,10);fill(g,',',12,7,17,12);fill(g,',',5,8,8,9);fill(g,',',21,8,24,9);fill(g,pool,12,13,17,15);fill(g,'x',14,6,15,6);
  return{g,w:30,h:18,[theme]:1,things:[home(0,7,8,'Inn'),home(1,23,8,'Shop'),home(2,6,15,'Dojo'),home(3,24,15,last),dojoDoor(dojo),{x:15,y:7,big:1,r:1.8,verb:'Look',...mark},
    {x:1.8,y:10.9,big:1,draw:gate},{x:28.2,y:10.9,big:1,draw:gate},...[[11.4,8.6],[18.6,8.6],[11.4,12.4],[18.6,12.4]].map(p=>lamp(...p)),...people]}}
MAPS.village=villageMap('snow',{house:snowHouse,pool:'i',lamp:lampPost,dojo:'icedojo',mark:{id:'bell',draw:c=>greatBell(c,S.wonSnow)},
  roofs:[['#8a4a5a','#6b3547','#4d2434'],['#6a5a94','#50427a','#3a2f5c'],['#3f7f86','#2d6169','#1f474f'],['#5a6a96','#445279','#303b5c']],people:[
    dreamGuide('Yume',20,13.8,{robe:'#dfe9fb',hair:'#b48cf2',style:'long',sash:'#6f5ac0',extra:'scarf'}),
    {id:'mei',x:9.6,y:8.6,npc:{robe:'#d98a4f',hair:'#3a2230',style:'bun',extra:'scarf',sash:'#fff7e6'},verb:'Rest',solid:1},
    {id:'goro',x:20.4,y:8.6,npc:{robe:'#4f6fa8',hair:'#22183b',extra:'hat',sash:'#ffd98a',skin:'#d99f72'},verb:'Shop',solid:1},
    {id:'chief',x:13,y:8.6,npc:{robe:'#4b6f8a',hair:'#eef2fa',style:'bun',old:1,extra:'scarf',sash:'#ffd98a'},verb:'Talk',solid:1},
    {id:'pon',x:9.8,y:12.6,npc:{robe:'#e58ca8',hair:'#4a2f22',style:'ponytail',extra:'scarf',sash:'#fff7e6'},verb:'Talk',solid:1,s:.8},{x:8.7,y:12.3,solid:1,draw:c=>ART.daruma(c,{},0,0)},
    {id:'fisher',x:16.4,y:14.2,npc:{robe:'#5fae6b',hair:'#2b1a26',extra:'hat',sash:'#2b1a26'},verb:'Talk',solid:1},{x:15,y:14.6,solid:1,draw:c=>{E(c,'#7fb6d6',0,-3,17,8);E(c,'#1d3f6b',0,-3,13,6);L(c,'#7a4a2a',3,'M52 -40 L4 -56');L(c,'#fff',1.2,'M4 -56 L0 -4')}},
    {id:'guard',x:26.2,y:8.6,npc:{robe:'#3d4f78',hair:'#1b1430',style:'ponytail',band:'#e8452f',sash:'#e8452f'},verb:'Talk',solid:1}]});
MAPS.emberfall=villageMap('fire',{house:emberHouse,pool:'l',lamp:brazier,dojo:'firedojo',mark:{id:'phoenix',draw:c=>phoenixStatue(c,S.wonFire)},
  roofs:[['#a8452f','#7d2f22','#54201a'],['#6b4a5e','#4d3345','#33212f'],['#8a5a2f','#66401f','#452a14'],['#7a3a4a','#582834','#3a1a24']],people:[
    dreamGuide('Akumu',20.4,13.8,{robe:'#3a1f4a',hair:'#ff9b6b',style:'long',sash:'#ffb52e',extra:'flower'}),
    {id:'akari',x:9.6,y:8.6,npc:{robe:'#e8864a',hair:'#5a2230',style:'bun',extra:'flower',sash:'#fff7e6',skin:'#d99f72'},verb:'Rest',solid:1},
    {id:'kazan',x:20.4,y:8.6,npc:{robe:'#5e3a2a',hair:'#22183b',extra:'hat',sash:'#ff7a2f',skin:'#a86f4a'},verb:'Shop',solid:1},
    {id:'homura',x:13,y:8.6,npc:{robe:'#8a2f22',hair:'#e6dccf',style:'bun',old:1,sash:'#ffb52e'},verb:'Talk',solid:1},
    {id:'hibi',x:9.8,y:12.6,npc:{robe:'#f0a03c',hair:'#2b1a26',style:'spiky',sash:'#c93422',skin:'#a86f4a'},verb:'Talk',solid:1,s:.8},{x:8.5,y:12.4,solid:1,s:.55,draw:c=>ART.sala(c,{},0,0)},
    {id:'kaji',x:18.5,y:14.5,npc:{robe:'#fff2dc',hair:'#5a3324',extra:'mask',sash:'#c93422'},verb:'Talk',solid:1},{x:17.8,y:14.7,draw:c=>{L(c,'#2b1a22',3,'M22 -16 L-24 -8');E(c,'#8fb0c8',-20,-9,9,5);P(c,'#8fb0c8','M-12 -9 L-4 -15 L-5 -3Z')}},
    {id:'rin',x:26.2,y:8.6,npc:{robe:'#3a2a34',hair:'#c93422',style:'ponytail',band:'#ffb52e',sash:'#ffb52e'},verb:'Talk',solid:1}]});
/* rock next to the paths turns into rivers of lava, or of water. dry is the part that stays rock */
const addLava=({g,w,h},river='l',dry=.35)=>{const near=(x,y)=>[-1,0,1].some(j=>[-1,0,1].some(i=>'.,'.includes(g[y+j]?.[x+i]||'#'))),banks=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(g[y][x]=='#'&&near(x,y)&&seed((x>>1)*13+(y>>1)*29)>dry)banks.push([x,y]);for(const[x,y]of banks)g[y][x]=river};
addLava(MAPS.emberfall);
{ const g=grid(48,30,'#'),F=(...a)=>fill(g,'.',...a),lava=(...a)=>fill(g,'l',...a);
  F(0,14,4,15);F(4,11,12,18);F(7,7,8,11);F(4,3,14,7);F(7,18,8,22);F(4,22,14,27);F(12,14,18,15);F(18,10,26,19);F(21,6,22,10);F(18,2,28,6);F(21,19,22,23);F(18,23,28,27);F(26,14,32,15);F(32,9,45,20);F(46,14,47,15);
  fill(g,',',0,14,32,15);fill(g,',',7,6,8,23);fill(g,',',21,5,22,12);fill(g,',',21,17,22,24);fill(g,',',20,12,24,16);
  lava(21,13,23,15);lava(5,16,5,17);lava(11,12,12,12);lava(9,4,10,5);lava(9,24,10,25);lava(23,3,24,4);lava(23,25,24,25);lava(34,10,36,11);lava(34,18,36,19);lava(42,10,44,11);lava(42,18,44,19);
  MAPS.volcano={g,w:48,h:30,fire:1,things:[
    {id:'deepgate',x:46.4,y:16,big:1,verb:'Look',r:1.9,draw:c=>{torii(c);if(!World.deepOpen(S)){P(c,'#54393f','M-36 0 Q-40 -40 -20 -58 Q4 -80 20 -60 Q40 -44 36 0Z');P(c,'#3a262f','M12 -66 Q40 -44 36 0 L10 0 Q24 -34 12 -66Z')}}},
    {x:2,y:15.9,big:1,draw:torii},...[[13.4,3.7,'meal'],[4.8,26.4,'gold3'],[27.6,2.8,'sword4'],[27.6,26.9,'meal']].map(([x,y,l],i)=>({id:'ch'+(20+i),x,y,loot:l,verb:'Open',solid:1,draw:c=>chest(c,S.open.includes(20+i)),ci:20+i})),
    {id:'chiorb',x:18.8,y:18.5,verb:'Touch',solid:1,glow:()=>1,gc:'#5fb4ffaa',draw:chiOrb},
    {id:'firesign',x:30.4,y:13.7,verb:'Read',solid:1,draw:c=>{E(c,'#0003',0,0,14,5);RR(c,'#3a262f',-3,-34,6,34,2);RR(c,'#6b4638',-24,-50,48,24,3);L(c,'#ff9b3c',2.500,'M-15 -41 H15 M-15 -34 H8')}},
    ...[[33,13],[33,16.9],[39,10],[39,19.8]].map(p=>brazier(...p))]};addLava(MAPS.volcano);}
{ const g=grid(45,30,'#'),F=(...a)=>fill(g,'.',...a);
  F(0,14,3,15);F(2,12,9,18);F(9,14,13,15);F(13,11,20,17);F(16,7,17,11);F(13,3,22,7);F(15,17,16,21);F(12,21,21,26);F(20,14,25,15);F(25,10,32,18);F(28,6,29,10);F(24,3,33,6);F(28,18,29,22);F(24,22,32,27);F(32,14,36,15);F(35,10,43,19);
  fill(g,',',0,14,36,15);fill(g,',',16,6,17,14);fill(g,',',15,15,16,22);fill(g,',',28,5,29,24);fill(g,'i',18,4,21,6);fill(g,'i',38,12,42,17);fill(g,',',44,14,44,15);
  for(const[x,y]of[[14,8],[18,8],[26,7],[30,7]])fill(g,'m',x,y,x+1,y+2); // rock that belongs to the two tunnel mountains
  MAPS.snow={g,w:45,h:30,snow:1,things:[
    ...tunnel(17,11),...tunnel(29,10),
    {x:2,y:15.9,big:1,draw:c=>{c.save();c.scale(.9,1);torii(c);c.restore()}},
    {x:4.6,y:13.7,big:1,draw:tent},{x:7.2,y:16.8,solid:1,draw:campfire,glow:()=>1},
    {id:'aiko',x:6.6,y:13.8,npc:{robe:'#d9628f',hair:'#4a2f22',style:'ponytail',extra:'scarf',sash:'#fff7e6'},verb:'Talk',solid:1},
    ...[[21.6,3.4,'meal'],[12.7,26.3,'gold2'],[32.8,3.4,'sword3'],[31.8,27.3,'meal']].map(([x,y,l],i)=>({id:'ch'+(10+i),x,y,loot:l,verb:'Open',solid:1,draw:c=>chest(c,S.open.includes(10+i)),ci:10+i})),
    {id:'spring',x:31.6,y:11.3,verb:'Drink',solid:1,glow:()=>1,gc:'#ffd9b366',draw:c=>{E(c,'#77738f',0,-3,25,12);E(c,'#8fe0e6',0,-5,19,8);for(let i=0;i<3;i++){const t=(now*.4+i/3)%1;E(c,'#ffffff66',-9+i*9+Math.sin(now*2+i)*2,-10-t*26,5*(1-t)+2)}}},
    {id:'sign',x:33.2,y:13.7,verb:'Read',solid:1,draw:sign},
    {id:'firegate',x:43.7,y:16,verb:'Look',r:1.9,draw:c=>{torii(c);if(!World.fireOpen(S)){P(c,'#54393f','M-36 0 Q-40 -34 -22 -52 Q-6 -78 14 -62 Q38 -48 36 0Z');P(c,'#3a262f','M10 -65 Q38 -48 36 0 L12 0 Q24 -34 10 -65Z');L(c,'#ff7a2f',3,'M-18 -44 L-8 -30 L-16 -14 M6 -56 L2 -36 L12 -20 L6 -6')}else glow(c,0,-40,60,'#ff7a2f66')}}]};}
/* the rope goes from the post over the edge and hangs down into the dark, where it slowly disappears */
const hangingRope=c=>{const way='M2 -17 Q34 -17 64 -5 Q90 5 95 20 L96 46',fade=color=>{const g=c.createLinearGradient(0,16,0,46);g.addColorStop(0,color);g.addColorStop(1,color+'00');return g};
  for(const[col,w]of[['#2a1608',7],['#c99a5a',4.500]])L(c,fade(col),w,way);c.save();c.setLineDash([3,6]);L(c,fade('#8a5f2e'),4.500,way);c.restore();for(const[x,y]of[[91,12],[95,23],[96,34]]){E(c,fade('#2a1608'),x,y,5.500,4.500);E(c,fade('#dcb070'),x,y-.5,4,3)}};
/* a strong post at the edge of the hole */
const ropePost=c=>{E(c,'#0004',2,1,13,5);
  RR(c,'#3a2216',-6,-34,12,36,3);RR(c,'#7a4a2a',-4.500,-33,9,34,2);RR(c,'#a06a3e',-4.500,-33,3,34,1);for(const y of[-22,-18.500,-15]){RR(c,'#2a1608',-7,y-.5,14,4,2);RR(c,'#c99a5a',-6.500,y,13,2.800,1.400)}};
/* the quiet path behind Infernos, where the ground breaks */
{ const g=grid(24,13,'#');fill(g,'.',0,4,21,9);fill(g,',',0,6,21,7);MAPS.trail={g,w:24,h:13,fire:1,things:[{x:1.8,y:8.3,big:1,draw:torii},{id:'rope',x:HOLE.x-3.300,y:HOLE.y+.2,verb:'Climb down',solid:1,r:1.6,when:World.holeOpen,draw:ropePost}]}}
/* Glowmoss Village: every house is a cave you can go inside */
const caveDoor=(to,x,y,verb)=>({id:'door',to,x,y,verb,draw:()=>{}});
{ MAPS.hollow=villageMap('deep',{house:caveHouse,pool:'w',lamp:mossLamp,dojo:'cavedojo',gate:caveArch,last:'Home',mark:{id:'starstone',draw:c=>starStone(c,S.wonDeep)},
    roofs:[['#3f5a94','#2c4274','#1c2b52'],['#5a4a94','#403472','#2a2250'],['#3a6f8a','#285068','#1a3548'],['#4a6a7a','#34505e','#22363f']],people:[
    caveDoor('caveinn',7,8.3,'Enter the inn'),caveDoor('caveshop',23,8.3,'Enter the shop'),caveDoor('cavehome',24,15.3,'Go inside'),
    waterfall(10.5,3.2),waterfall(19.5,3.2),whisper(3.6,13.4),whisper(26.4,4.6),
    {x:4.6,y:10.4,draw:c=>{E(c,'#1f6f72',0,0,44,15);E(c,'#2f8f8a',-6,-4,36,12);E(c,'#4fc0a8',-14,-7,17,6);mushroom(c,34,4,.7)}},
    {id:'lift',x:2.4,y:9.2,verb:'Go up',solid:1,r:1.6,draw:lift},
    dreamGuide('Luma',20.4,12.4,{robe:'#1f6f8a',hair:'#bff6ff',style:'long',sash:'#b79bff',extra:'flower',skin:'#c9d2ea'}),
    {id:'tama',x:12.8,y:8.6,npc:{robe:'#4a3f7a',hair:'#e6f4f4',style:'bun',sash:'#4ff0dc',skin:'#c9d2ea'},verb:'Talk',solid:1},
    {id:'pip',x:9.8,y:12.8,npc:{robe:'#ff9be0',hair:'#3f9fe0',style:'buns',sash:'#fff7e6',skin:'#c9d2ea'},verb:'Talk',solid:1,s:.8},{x:8.6,y:12.6,solid:1,s:.6,draw:c=>ART.beetle(c,{},0,0)},
    {id:'nagi',x:16.4,y:12.5,npc:{robe:'#2f6fd0',hair:'#22183b',extra:'hat',sash:'#4ff0dc',skin:'#b8c4e2'},verb:'Talk',solid:1},
    {id:'oboro',x:26.2,y:8.6,npc:{robe:'#26315c',hair:'#8d63cf',style:'ponytail',band:'#4ff0dc',sash:'#4ff0dc',skin:'#c9d2ea'},verb:'Talk',solid:1}]});
  const{g,things}=MAPS.hollow;things.splice(things.findIndex(o=>o.x==1.8),1);fill(g,'#',0,9,0,10);fill(g,'w',10,3,11,4);fill(g,'w',19,3,20,4);addLava(MAPS.hollow,'w',.72);MAPS.hollow.dim='#040a1e8c';
  const inside=things=>({...room('hollow',3,{npc:{}}),things});
  MAPS.cavedojo=room('hollow',3,{name:'Master Kurai',npc:{robe:'#1b2444',hair:'#d6f8ff',style:'topknot',sash:'#4ff0dc',band:'#b79bff',skin:'#c9d2ea',extra:'mask'}});
  MAPS.caveinn=inside([{id:'mosu',x:6.5,y:4.4,npc:{robe:'#2f8f8a',hair:'#f4d9a0',style:'braids',sash:'#fff7e6',skin:'#c9d2ea'},verb:'Rest',solid:1},...[[2.4,4.6],[2.4,7],[10.6,7]].map(([x,y])=>({x,y,solid:1,draw:mossBed})),{x:10.4,y:4.7,solid:1,draw:stewPot}]);
  MAPS.caveshop=inside([{id:'sabi',x:6.5,y:4.2,r:2,npc:{robe:'#7a5fe0',hair:'#22183b',extra:'glasses',sash:'#ffd98a',skin:'#b8c4e2'},verb:'Shop',solid:1},{x:6.5,y:5.1,solid:1,draw:counter},{x:2.4,y:4.4,solid:1,draw:shelf},{x:10.6,y:4.4,solid:1,draw:shelf},{x:2.3,y:7.8,solid:1,draw:c=>chest(c,0)}]);
  MAPS.cavehome=inside([{id:'sumi',x:8.6,y:4.7,npc:{robe:'#8a4a7a',hair:'#eef2fa',style:'bun',sash:'#ffd98a',skin:'#c9d2ea'},verb:'Talk',solid:1},{id:'dot',x:4.4,y:7.2,npc:{robe:'#4fc0a8',hair:'#8d63cf',style:'bob',sash:'#fff7e6',skin:'#c9d2ea'},verb:'Talk',solid:1,s:.7},{x:6.5,y:6.4,solid:1,draw:table},{x:2.4,y:4.6,solid:1,draw:mossBed},{x:10.6,y:4.7,solid:1,draw:stewPot},{x:10.6,y:7.4,solid:1,draw:shelf}]);
  for(const m of['cavedojo','caveinn','caveshop','cavehome'])MAPS[m].cave=1;}
/* the Underground, twice as big as the volcanoes. w is glowing water, and i is a bridge over it */
{ const g=grid(72,40,'#'),F=(...a)=>fill(g,'.',...a),water=(...a)=>fill(g,'w',...a),path=(...a)=>fill(g,',',...a);
  F(0,17,10,22);F(4,4,18,12);F(8,12,10,17);F(4,27,18,35);F(8,22,10,27);F(12,15,25,24);F(9,19,12,20);F(23,3,39,11);F(18,7,24,8);F(30,11,32,16);F(23,28,39,36);F(18,31,24,32);F(30,23,32,28);F(28,15,41,24);F(24,19,28,20);
  F(43,3,58,11);F(39,7,44,8);F(50,11,52,16);F(43,28,58,36);F(39,31,44,32);F(50,23,52,28);F(44,15,57,24);F(40,19,45,20);F(56,19,60,20);F(60,11,70,28);
  path(0,19,60,20);path(9,8,9,31);path(9,7,57,8);path(9,31,57,32);path(31,8,31,31);path(51,8,51,31);
  water(12,4,15,6);water(17,15,18,24);water(11,29,14,33);water(27,3,30,5);water(35,3,37,5);water(34,15,35,24);water(33,33,37,35);water(46,28,48,30);water(53,3,55,5);water(47,22,49,24);water(61,11,63,13);water(67,11,69,13);water(61,26,63,28);water(67,26,69,28);
  for(let y=0;y<40;y++)for(let x=0;x<72;x++)if(g[y][x]=='w'&&(y==19||y==20||y==31||y==32||y==7||y==8))g[y][x]='i';
  const chests=[[17.4,4.9,'meal2'],[5,34.4,'gold4'],[38.4,3.8,'sword5'],[24.2,35.4,'meal2'],[57.2,4.2,'gold4'],[44.4,35.4,'meal2']];
  MAPS.deep={g,w:72,h:40,deep:1,dim:'#040a1ee6',things:[
    {x:2,y:21.1,big:1,draw:caveArch},...chests.map(([x,y,l],i)=>({id:'ch'+(30+i),x,y,loot:l,verb:'Open',solid:1,glow:()=>1,gc:'#ffd98a33',draw:c=>chest(c,S.open.includes(30+i)),ci:30+i})),
    ...[[13.5,4.2],[18,15.2],[29,3.2],[36.5,3.2],[35,15.2],[47.5,28.2],[54.5,3.2],[62.5,11.2],[68.5,11.2]].map(([x,y])=>waterfall(x,y,x==18||x==35?80:92)),
    ...[[6.4,20.9],[10.6,9.6],[14.8,34.7],[25.2,10.2],[33.2,22.6],[45.2,9.8],[45.4,33.6]].map(p=>whisper(...p)),
    ...[[24.4,18.2],[29.2,14.9+7.8]].map(([x,y])=>({id:'spring',x,y,verb:'Drink',solid:1,glow:()=>1,gc:'#7cc8ffaa',draw:c=>{E(c,'#33457a',0,-3,25,12);E(c,'#7ff0ff',0,-5,19,8);E(c,'#f2ffff',-5,-7,5,2)}})),
    oldStone(7.4,17.9,'Long ago, the people of the caves could see one light above them. They called it the First Star.'),
    oldStone(20.4,16.4,'Then the thing that sleeps under the caves woke up. It was hungry, but not for food. It eats light.'),
    oldStone(37.6,16.4,'It ate the First Star. It ate the fires. Nobody remembers its name, because it ate that too.'),
    oldStone(55.6,16.4,'One day, somebody will fall from the world above, and still have light inside. The dark will be afraid.'),
    {id:'lightgate',x:70.6,y:20.900,big:1,r:2,verb:'Look',glow:()=>World.caveOpen(S),gc:'#ffe9a888',draw:c=>lightGate(c)},{id:'deepsign',x:58.6,y:18.5,verb:'Read',solid:1,glow:()=>1,gc:'#4ff0dc44',draw:mossSign},...[[5,18],[13.6,17.4],[42.4,18.4],[58.6,21.6],[61.2,18],[61.2,21.4]].map(p=>mossLamp(...p))]};addLava(MAPS.deep,'w',.8);F(58,18,59,18);F(58,21,59,21);path(60,19,71,20)}
/* ---------- the rope cave behind the last boss ---------- */
/* a thick rope that hangs down from a hole full of light */
const skyRope=c=>{const g=c.createLinearGradient(0,-280,0,8);g.addColorStop(0,'#fff2c8cc');g.addColorStop(1,'#ffd98a11');P(c,g,'M-34 -280 L34 -280 L66 4 L-66 4Z');E(c,'#ffe9a855',0,2,64,17);E(c,'#0004',0,2,14,5);
  const sway=calm?0:Math.sin(now*1.3)*3,way=`M0 -286 Q${sway} -140 ${sway*1.5} -10`;L(c,'#2a1608',9,way);L(c,'#c99a5a',6,way);c.save();c.setLineDash([4,7]);L(c,'#8a5f2e',6,way);c.restore();for(const y of[-40,-96,-152,-208]){E(c,'#2a1608',sway*(1+y/300),y,8,6);E(c,'#dcb070',sway*(1+y/300),y-1,6,4)}
  if(!calm)for(let i=0;i<8;i++){const k=(now*.12+seed(i))%1;E(c,'#fff6d6',(seed(i+4)-.5)*70,-270+k*262,1.800)}};
/* the wall behind the last boss: cracked stone, and later a hole full of light */
const lightGate=c=>{if(World.caveOpen(S)){P(c,'#263560','M-60 0 Q-68 -74 -40 -106 Q0 -138 40 -106 Q68 -74 60 0Z');P(c,'#ffe9a8','M-38 0 Q-44 -60 -24 -82 Q0 -100 24 -82 Q44 -60 38 0Z');P(c,'#fff8e0','M-20 0 Q-24 -46 -12 -62 Q0 -72 12 -62 Q24 -46 20 0Z');for(const[x,y,r]of[[-56,2,12],[-42,6,8],[52,3,11],[40,7,7]])E(c,'#33457a',x,y,r,r*.6);return}
  P(c,'#1b2850','M-60 0 Q-68 -74 -40 -106 Q0 -138 40 -106 Q68 -74 60 0Z');P(c,'#263560','M-52 0 Q-58 -70 -34 -98 Q0 -124 20 -104 Q-10 -70 0 0Z');L(c,'#0a1024',3,'M-6 -112 L4 -84 L-10 -60 L8 -34 L-2 0 M4 -84 L26 -70 M-10 -60 L-32 -48 M8 -34 L30 -24')};
{ const g=grid(24,13,'#');fill(g,'.',1,4,20,9);fill(g,',',0,6,18,7);fill(g,'w',6,3,8,4);fill(g,'w',12,9,14,9);
  MAPS.ropecave={g,w:24,h:13,deep:1,dim:'#040a1ea8',things:[{x:1.9,y:8.3,big:1,draw:caveArch},waterfall(7.5,3.4),{id:'skyrope',x:17.5,y:6.6,big:1,r:1.900,verb:'Climb up',glow:()=>1,gc:'#ffe9a899',draw:skyRope},
    oldStone(11.5,5.2,'We heard strange music up there, and saw lights in every color. We were too scared to climb. Are you?'),whisper(4.6,9.4),mossLamp(3.4,5),mossLamp(14.6,5.2),mossLamp(20,8.6),mossLamp(9.6,9.4)]}}
/* ---------- Hoshizora City ---------- */
/* Japanese words on signs. From top to bottom if tall is set */
const kanji=(c,text,x,y,size,color,tall)=>{c.fillStyle=color;c.font=`900 ${size}px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif`;c.textAlign='center';c.textBaseline='middle';[...(tall?text:[text])].forEach((part,i)=>c.fillText(part,x,y+i*size*1.080));c.textBaseline='alphabetic'};
/* a building: w and h are its size, wall and trim its colors. sign: over the door. neon: the tall sign on the side */
function tower(c,{w,h,wall,trim,lamp='#ffe3a3',sign,ink='#fff',neon,tall,roof='tank',n=1}){
  const a=w/2;E(c,'#0004',0,1,a+12,11);RR(c,trim,-a-3,-h,w+6,h,2);RR(c,wall,-a,-h+4,w,h-4,2);RR(c,'#00000026',a-w*.24,-h+4,w*.24,h-4);
  const cols=Math.max(2,Math.floor((w-20)/26)),gap=(w-14)/cols;for(let row=0;row*30<h-108;row++)for(let i=0;i<cols;i++){const on=seed(row*7+i*3+n)>.38,x=-a+7+i*gap+3,y=-h+16+row*30;RR(c,'#1d1a33',x-1.500,y-1.500,gap-3,20,1);RR(c,on?(seed(i+row+n)>.8?'#bfe8ff':lamp):'#3b3d66',x,y,gap-6,17,1);if(on)RR(c,'#ffffff55',x,y,gap-6,4,1)}
  if(roof=='tank'){RR(c,'#6d6988',-a+12,-h-20,24,20,3);RR(c,'#8d89a6',-a+12,-h-20,8,20,3);RR(c,'#4a4660',a-40,-h-10,26,10,2)}else if(roof=='dish'){L(c,'#4a4660',3,`M${a-26} ${-h} V${-h-34}`);E(c,'#ff5a4a',a-26,-h-35,3.500);RR(c,'#6d6988',-a+10,-h-9,40,9,2)}
  RR(c,'#1d1a33',-a+4,-52,w-8,52);RR(c,lamp,-a+8,-46,w-16,40);for(let x=-a+8;x<a-10;x+=22)RR(c,'#1d1a33',x-1,-46,2.500,40);RR(c,'#fff8e066',-a+8,-46,w-16,10);RR(c,'#6fd3e0',-15,-44,30,44);RR(c,'#c9f6ff',-13,-42,12,42);RR(c,'#c9f6ff',1,-42,12,42);
  RR(c,'#0003',-a-4,-54,w+8,7);RR(c,trim,-a-6,-76,w+12,24,3);kanji(c,sign,0,-63.500,18,ink);
  if(neon){const len=[...tall].length*18+12,x=a+1,y=-h+18;RR(c,'#15122b',x-2,y-2,26,len+4,3);RR(c,neon,x,y,22,len,3);RR(c,'#15122b',x+2.500,y+2.500,17,len-5,2);kanji(c,tall,x+11,y+15,16,neon,1)}}
const towerAt=(id,x,y,look)=>({x,y,big:1,deep:5,light:[[0,-14,120,'#ffcf8a66'],[0,-64,look.w*.7,(look.neon||'#ffb86b')+'44'],...(look.neon?[[look.w/2+12,24-look.h+[...look.tall].length*9,95,look.neon+'99']]:[])],draw:c=>c.drawImage(sprite('city_'+id,260,320,q=>{q.translate(130,300);tower(q,look)}),-130,-300,260,320)});
/* tiles outside the streets: high buildings, and hedges next to where you walk */
const SKYLINE=[['#5a5f8f','#454a75'],['#76688f','#5a4f73'],['#4f7088','#3c586d'],['#87707f','#6a5664']];
function highrise(c,v){const[a,b]=SKYLINE[v%4],h=78+v*8;RR(c,b,12,126-h,48,h,2);RR(c,a,12,126-h,34,h,2);for(let y=0;y*13<h-12;y++)for(let i=0;i<4;i++)RR(c,seed(v*31+y*5+i)>.5?'#ffe3a3':'#34365c',16+i*11,132-h+y*13,7,8,1);if(v%2){L(c,b,2,`M36 ${126-h} V${112-h}`);E(c,'#ff5a4a',36,112-h,2.500)}}
function hedge(c,v){RR(c,'#7d7a90',8,34,58,15,3);RR(c,'#9a97ad',8,34,58,5,2);for(let i=0;i<7;i++)E(c,['#2f7a4f','#3f9460','#58ad72'][(i+v)%3],13+i*8,30-seed(i+v)*4,8,9);if(v%3==0)for(let i=0;i<4;i++)E(c,'#ff9ac0',16+i*13,24+seed(i)*7,2.600)}
/* cars from the side, driving to the right */
const PAINT={taxi:['#ffc928','#d99a10'],van:['#e9edf5','#b9c2d6'],pink:['#ff8fb4','#d9628f'],mint:['#7fdcc0','#4fae94'],white:['#f6f8ff','#c3c9dd']};
function car(c,kind){const[a,b]=PAINT[kind],van=kind=='van';E(c,'#0005',0,0,60,8);if(van){RR(c,a,-56,-56,110,48,7);RR(c,b,-56,-22,110,14,4);RR(c,'#2a3355',22,-50,24,20,4);RR(c,'#8fd0ee',25,-48,18,16,3);RR(c,'#e8452f',-48,-44,58,10,2);kanji(c,'宅配便',-19,-38.500,11,'#fff')}
  else{P(c,a,'M-36 -28 Q-30 -52 -14 -52 L14 -52 Q28 -52 38 -28Z');P(c,'#2a3355','M-30 -29 Q-25 -47 -13 -47 L-2 -47 L-2 -29Z M2 -47 L13 -47 Q24 -47 31 -29 L2 -29Z');P(c,'#8fd0ee','M-26 -31 Q-22 -44 -12 -44 L-5 -44 L-5 -31Z M5 -44 L12 -44 Q20 -44 26 -31 L5 -31Z');RR(c,a,-54,-32,108,24,9);RR(c,b,-54,-17,108,9,4);RR(c,'#0002',-1,-31,2,20);if(kind=='taxi'){RR(c,'#1d1a33',-11,-61,22,10,3);RR(c,'#fff2a0',-9,-59,18,6,2);for(let i=0;i<8;i++)RR(c,i%2?'#1d1a33':'#fff',-32+i*8,-22,8,4)}}
  for(const x of[-31,31]){E(c,'#15122b',x,-7,10.500);E(c,'#aab0c6',x,-7,5)}E(c,'#fff6c0',52,-24,3.500,4.500);E(c,'#ff4a3a',-53,-24,2.500,4.500)}
/* at night the signs, windows and lamps shine over everything */
const cityLights=(cx,cy)=>{X.save();X.scale(z,z);X.translate(-cx,-cy);X.globalCompositeOperation='lighter';for(const o of things){const sx=(o.x*T-cx)*z,sy=(o.y*T-cy)*z;if(!o.light||sx<-300||sx>W+300||sy<-200||sy>H+400)continue;for(const[dx,dy,r,col]of o.light)glow(X,o.x*T+dx,o.y*T+dy,r,col)}X.restore()};
let traffic=Traffic.start();
const drawCar=({lane,x,kind})=>{const{y,dir}=CITY.lanes[lane];X.save();X.translate(x*T,y*T);X.scale(dir,1);X.globalAlpha=.35;P(X,'#fff2a8','M52 -26 L150 -34 L150 0 L52 -14Z');X.globalAlpha=1;if(kind=='van')X.scale(dir,1);X.drawImage(sprite('car_'+kind+(kind=='van'?dir:''),130,74,c=>{c.translate(65,66);if(kind=='van'&&dir<0){c.save();c.scale(-1,1);car(c,kind);c.restore();RR(c,'#e8452f',-10,-44,58,10,2);kanji(c,'宅配便',19,-38.500,11,'#fff')}else car(c,kind)}),-65,-66,130,74);X.restore()};
/* the train on its bridge behind the houses. It comes by every few seconds */
const drawTrain=()=>{const x=(calm?14:(now*11)%110-34);for(let i=0;i<5;i++)X.drawImage(sprite('train'+(i==4?'front':''),204,66,c=>{RR(c,'#f4f7ff',2,6,198,50,i==4?16:6);RR(c,'#3fae6a',2,38,198,9);RR(c,'#c3c9dd',2,50,198,7,3);for(let k=0;k<6;k++){RR(c,'#2a3355',12+k*31,14,24,18,3);RR(c,'#ffe9a8',14+k*31,16,20,14,2)}if(i==4){RR(c,'#2a3355',176,12,22,20,5);E(c,'#fff6c0',194,46,4)}}),(x+i*4.200)*T,4.650*T-62,204,66)};
const vending=(x,y)=>({id:'vending',x,y,verb:'Buy a drink',solid:1,light:[[0,-34,60,'#8fe9ff66']],draw:c=>{E(c,'#0004',0,0,20,6);RR(c,'#c92f3f',-17,-62,34,62,3);RR(c,'#8f1c2c',9,-62,8,62,2);RR(c,'#eaf8ff',-13,-57,22,32,2);for(let i=0;i<9;i++)RR(c,['#4a9fe8','#5fc06a','#ffb52e','#ff7ab0'][i%4],-11+i%3*7,-54+(i/3|0)*10,5,8,1);RR(c,'#2a1b2e',-11,-17,18,9,1);E(c,'#ffe14d',12.500,-36,2)}});
const cityLamp=(x,y)=>({x,y,light:[[23,-94,46,'#fff0c8aa'],[23,-8,95,'#ffdf9a4d']],draw:c=>{E(c,'#0004',0,0,10,4);L(c,'#4a4a66',4,'M0 0 V-86 Q0 -98 14 -98 H22');RR(c,'#fff6d6',14,-98,18,6,2)}});
const trafficLight=(x,y)=>({x,y,solid:1,draw:c=>{E(c,'#0004',0,0,10,4);L(c,'#4a4a66',4,'M0 0 V-84');RR(c,'#1d1a33',-9,-92,18,30,3);const go=calm||now%8<5;E(c,go?'#4a2a34':'#ff4a3a',0,-84,5);E(c,go?'#3ff08a':'#234a3a',0,-70,5)}});
const bench=(x,y)=>({x,y,solid:1,draw:c=>{E(c,'#0003',0,0,30,6);RR(c,'#8a5a36',-27,-26,54,6,2);RR(c,'#a9774a',-27,-14,54,7,2);for(const k of[-20,16])RR(c,'#4a4a66',k,-9,4,10)}});
const manhole=c=>{E(c,'#33304a',0,0,34,13);E(c,'#05060f',0,-1,28,10);glow(c,0,-1,30,'#4ff0dc55');E(c,'#5d5a78',40,5,27,9);E(c,'#8480a3',40,3,27,9);L(c,'#5d5a78',2,'M20 3 H60 M40 -4 V10');L(c,'#2a1608',6,'M-34 -3 Q-20 -10 -8 0');L(c,'#c99a5a',4,'M-34 -3 Q-20 -10 -8 0');RR(c,'#6d6988',-40,-9,8,12,2)};
{ const g=grid(CITY.width,26,'#'),F=(ch,...a)=>fill(g,ch,...a);F('x',2,3,43,4);F('.',2,5,43,21);F(',',2,7,43,9);F(',',2,14,43,15);F('r',0,10,45,13);for(const[a,b]of[[22,24],[7,8],[37,38]])F('z',a,10,b,13);F('g',17,16,28,19);F(',',22,16,23,19);F(',',2,20,43,21);
  for(const x of[6,13,20.5,28,34.500,40.500])F('x',Math.round(x)-2,5,Math.round(x)+1,6);for(const x of[5,12,33,40])F('x',x-2,17,x+1,19);
  const who=(id,x,y,npc,verb='Talk',more={})=>({id,x,y,npc:{trim:'#fff',...npc},verb,solid:1,...more});
  MAPS.city={g,w:CITY.width,h:26,city:1,things:[
    towerAt('mart',6,7,{w:168,h:112,wall:'#f2f5fb',trim:'#2f9a66',sign:'コンビニ',neon:'#5fe08a',tall:'本',lamp:'#fff8dc',n:2}),towerAt('ramen',13,7,{w:122,h:176,wall:'#b5523f',trim:'#7d2f22',sign:'ラーメン',ink:'#ffe14d',neon:'#ffb52e',tall:'ラーメン',n:5}),
    towerAt('station',20.500,7,{w:172,h:148,wall:'#d9c7a8',trim:'#8a4a3a',sign:'星空駅',roof:'dish',n:9}),towerAt('game',28,7,{w:132,h:212,wall:'#4a3f8f',trim:'#2c2463',sign:'ゲーム',ink:'#7ff0ff',neon:'#ff5fd0',tall:'ゲーム',lamp:'#c9a8ff',n:13}),
    towerAt('hotel',34.500,7,{w:128,h:236,wall:'#5a7a9a',trim:'#33506d',sign:'ホテル',neon:'#5fc8ff',tall:'ホテル',roof:'dish',n:17}),towerAt('sushi',40.500,7,{w:122,h:150,wall:'#e8e0d0',trim:'#2f4a8a',sign:'すし',neon:'#ff6a5a',tall:'すし',n:21}),
    towerAt('flats',5,20,{w:136,h:206,wall:'#c98f7a',trim:'#8a5a4c',sign:'本屋',neon:'#8fe06a',tall:'本屋',n:25}),towerAt('karaoke',12,20,{w:128,h:176,wall:'#7a4a8f',trim:'#4d2c63',sign:'カラオケ',ink:'#ffe14d',neon:'#ff7ab0',tall:'カラオケ',lamp:'#ffc4ec',n:31}),
    towerAt('cafe',33,20,{w:134,h:154,wall:'#efd6b0',trim:'#b5562f',sign:'ねこカフェ',neon:'#ffb52e',tall:'ねこ',n:35}),towerAt('bank',40,20,{w:138,h:224,wall:'#5f6f8f',trim:'#3a4766',sign:'星空ビル',neon:'#7ff0ff',tall:'星空',roof:'dish',n:41}),
    {id:'oldtree',x:26.300,y:18.800,big:1,r:1.900,verb:'Look',light:[[0,-110,170,'#9a72dc55']],draw:c=>c.drawImage(sprite('wis2',300,260,q=>{q.translate(150,240);wisteria(q,1.350)}),-150,-240,300,260)},
    {id:'manhole',x:19,y:18.300,verb:'Climb down',solid:1,r:1.700,draw:manhole},vending(9.700,8),vending(31.500,8),vending(29.800,17.400),bench(27.800,16.900),bench(17.500,16.700),
    ...[3,16.500,24.700,37.600].map(x=>cityLamp(x,9.600)),...[9.500,20.500,30.500,36.500].map(x=>cityLamp(x,15.700)),trafficLight(21.300,9.700),trafficLight(25.700,14.700),trafficLight(6.300,9.700),trafficLight(39.500,14.700),
    dreamGuide('Hikari',22,19.300,{robe:'#ff7ab0',hair:'#7ff0ff',style:'pigtails',clothes:'hoodie',trim:'#fff',sash:'#ffe14d',extra:'headphones'}),
    who('aoi',22.700,8.200,{robe:'#2f4a8a',hair:'#22183b',style:'bob',clothes:'uniform',sash:'#ffd98a'}),who('ken',7.700,8.200,{robe:'#2f9a66',hair:'#5a3324',style:'short',clothes:'tshirt',sash:'#fff'},'Shop'),
    who('yui',34.500,8.200,{robe:'#5a7ab0',hair:'#3a2230',style:'bun',clothes:'sweater',sash:'#fff7e6'},'Rest'),who('haru',13,8.200,{robe:'#fff2dc',hair:'#22183b',style:'buzz',band:'#e8452f',clothes:'overalls',sash:'#e8452f',skin:'#d99f72'}),
    who('riku',27,8.500,{robe:'#ffb52e',hair:'#4a2f22',style:'messy',clothes:'hoodie',sash:'#fff',extra:'headphones'},'Talk',{s:.8}),who('sora',29.300,19.800,{robe:'#b3322b',hair:'#ff9ac0',style:'wavy',clothes:'varsity',sash:'#fff',extra:'glasses'}),
    who('mori',36,15.200,{robe:'#26315c',hair:'#22183b',style:'short',clothes:'uniform',sash:'#ffd98a',skin:'#c98a5a'})]}}
/* roads, crossings, paving stones, and the yellow lines that help blind people find their way */
function cityGround(c,M){const each=f=>{for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)f(M.g[y][x],x*T,y*T,x,y)};c.fillStyle='#3a3753';c.fillRect(0,0,M.w*T,M.h*T);
  each((t,x,y,i,j)=>{if(t=='.'||t==','||t=='x'&&j>4){c.fillStyle=t==','?'#aaa6bd':'#8b88a3';c.fillRect(x,y,T,T);c.fillStyle=t==','?'#9793ac':'#7b7893';for(let k=0;k<2;k++){c.fillRect(x,y+k*24,T,1.500);c.fillRect(x+k*24+(k?0:12),y+k*24,1.500,24)}if(seed(i*13+j*7)>.8)E(c,'#ffffff14',x+24,y+24,16,8)}
    if('rz'.includes(t)){c.fillStyle='#3d3b50';c.fillRect(x,y,T,T);if(seed(i*5+j*3)>.6)E(c,'#ffffff0a',x+20,y+26,18,8)}
    if(t=='g'){c.fillStyle='#5b9a63';c.fillRect(x,y,T,T);for(let k=0;k<5;k++){const a=x+seed(i*7+j+k)*T,b=y+seed(j*9+i+k)*T;P(c,k%2?'#78b877':'#478553',`M${a-5|0} ${b|0} L${a-3|0} ${b-9|0} L${a|0} ${b-3|0} L${a+3|0} ${b-10|0} L${a+5|0} ${b|0}Z`)}if(seed(i*3+j*11)>.55)E(c,'#c8abf7',x+seed(i)*40,y+seed(j)*40,3,2)}
    if(t=='x'&&j<5){c.fillStyle=j==3?'#6d6a88':'#575472';c.fillRect(x,y,T,T);if(j==4){c.fillStyle='#8480a3';c.fillRect(x,y+28,T,7);if(i%3==0){c.fillStyle='#454260';c.fillRect(x+14,y+35,20,13)}}}});
  c.fillStyle='#d6d3e4';c.fillRect(0,10*T-5,M.w*T,5);c.fillRect(0,14*T,M.w*T,5);c.fillStyle='#8480a3';c.fillRect(0,10*T,M.w*T,3);
  for(const y of[9.350,14.350]){c.fillStyle='#e0b632';c.fillRect(2*T,y*T,42*T,13);c.fillStyle='#f6d768';for(let x=2*T;x<44*T;x+=12)c.fillRect(x+3,y*T+4,6,5)}
  each((t,x,y,i,j)=>{if(t=='r'&&j==12&&i%2==0){c.fillStyle='#e9e6f5';c.fillRect(x+4,y-3,T,5)}if(t=='z'){c.fillStyle='#f4f2fb';for(const k of[5,29])c.fillRect(x,y+k,T,13)}});
  for(let i=0;i<150;i++){const a=seed(i)*TAU,r=Math.sqrt(seed(i+7))*150;E(c,i%2?'#c8abf7':'#a57fe8',26.300*T+Math.cos(a)*r,18.800*T+Math.sin(a)*r*.6,3.4,2)}}
const open=(m,x,y)=>{const c=MAPS[m].g[y]?.[x];if(m=='deep'&&x>=71&&!World.caveOpen(S))return 0;if(m=='city')return x>1&&x<CITY.width-2&&'.,rzg'.includes(c||'#');if(m=='volcano'&&x>=46&&!World.deepOpen(S))return 0;if(m=='dungeon'&&x==28&&(y==12||y==13)&&S.lit.length<3)return 0;if(m=='dungeon'&&x>=38&&!World.snowOpen(S))return 0;if(m=='snow'&&x>=44&&!World.fireOpen(S))return 0;return c=='.'||c==','||c=='i'};

/* ground, painted once per map */
const WOOD=[{wall:'#c79a68',beam:'#5a3324',floor:'#b98352',line:'#9a6a40',paper:'#fff0cf',mat:'#a9b06a'},{wall:'#5d7299',beam:'#33446b',floor:'#a8b7cf',line:'#8798b6',paper:'#eaf4ff',mat:'#c4d6ea'},{wall:'#7a4438',beam:'#2b1a1f',floor:'#8f5f4c',line:'#6d4437',paper:'#ffdca6',mat:'#a8452f'},{wall:'#22305a',beam:'#131b37',floor:'#3a4f7a',line:'#2c3f66',paper:'#8fe9ff',mat:'#2f8f8a',cave:1}];
/* a paper screen, standing on x,y */
const screen=(c,k,x,y,w,h)=>{RR(c,k.beam,x,y-h,w,h,2);RR(c,k.paper,x+4,y-h+4,w-8,h-8,1);c.fillStyle=k.beam;for(let i=1;i<3;i++)c.fillRect(x+w*i/3-1,y-h,2,h);for(let i=1;i<4;i++)c.fillRect(x,y-h+h*i/4-1,w,2)};
const scroll=(c,x,y,k=1)=>{c.save();c.translate(x,y);c.scale(k,k);RR(c,'#fff7e6',-20,-76,40,68,1);RR(c,'#5a3324',-24,-80,48,6,3);RR(c,'#5a3324',-24,-10,48,6,3);c.strokeStyle='#1b1430';c.lineWidth=5;c.lineCap='round';c.beginPath();c.arc(0,-43,12,.5,TAU-.1);c.stroke();c.restore()};
/* the inside of a cave house: bare rock, moss and glowing things */
const caveInside=(c,M)=>{const k=WOOD[M.theme];c.fillStyle='#0a1024';c.fillRect(0,0,M.w*T,M.h*T);RR(c,k.beam,T-10,.3*T,11*T+20,8.9*T,40);RR(c,k.floor,T,2.6*T,11*T,6.4*T,26);RR(c,k.floor,6*T,8.8*T,T,1.2*T);
  for(let i=0;i<90;i++)E(c,i%3?k.line:'#46608f',T*1.3+seed(i)*10.4*T,3.2*T+seed(i+.5)*5.5*T,5+i%4*3,3+i%3);RR(c,k.wall,T,.5*T,11*T,2.4*T,30);for(let i=0;i<22;i++)E(c,i%2?'#2c3f72':k.beam,T*1.2+seed(i+3)*10.6*T,.8*T+seed(i+4)*1.8*T,16+i%4*7,9+i%3*4);
  for(let i=0;i<12;i++)P(c,k.beam,`M${T+12+i*43} ${.5*T|0} L${T+24+i*43} ${.5*T+20+seed(i)*30|0} L${T+36+i*43} ${.5*T|0}Z`);for(const[x,h]of[[1.8,40],[4.6,26],[8.6,30],[11.2,42]]){glow(c,x*T,2.6*T,60,'#8fe9ff44');gem(c,x*T,2.95*T,h);gem(c,x*T+13,2.95*T,h*.6,'#8fe9ff','#3f9fe0',4)}
  for(let i=0;i<26;i++)E(c,i%2?'#2f8f8a':'#1f6f72',T*1.2+i*20,2.95*T+seed(i)*6,12,5);E(c,'#1f6f72',6.5*T,6.8*T,2.5*T,1.55*T);E(c,k.mat,6.5*T,6.75*T,2.3*T,1.4*T);for(let i=0;i<30;i++)E(c,'#4fc0a8',4.6*T+seed(i)*3.8*T,5.8*T+seed(i+2)*1.9*T,5,2.500);RR(c,'#4fc0a8',6*T+4,9*T+6,T-8,T-14,8)};
const roomFloor=(c,M)=>{if(M.cave)return caveInside(c,M);const k=WOOD[M.theme],R0=11*T;c.fillStyle='#1b1430';c.fillRect(0,0,M.w*T,M.h*T);c.fillStyle=k.floor;c.fillRect(T,3*T,R0,6*T);c.fillRect(6*T,9*T,T,T);c.fillStyle=k.line;for(let y=0;y<12;y++){c.fillRect(T,3*T+y*T/2,R0,2);for(let x=0;x<4;x++)c.fillRect(T+((x*2.8+y%2*1.4+.6)*T),3*T+y*T/2,2,T/2)}
  RR(c,k.beam,4*T,5*T,5*T,3.4*T,4);RR(c,k.mat,4*T+5,5*T+5,5*T-10,3.4*T-10,2);c.fillStyle=k.beam;c.fillRect(6.5*T-2,5*T,4,3.4*T);
  c.fillStyle=k.wall;c.fillRect(T,.5*T,R0,2.5*T);for(const x of[1.4,3.4,8.2,10.2])screen(c,k,x*T,2.9*T,1.5*T,1.9*T);scroll(c,6.5*T,2.9*T,1.15);RR(c,k.beam,T-6,.4*T,R0+12,12,2);RR(c,k.beam,T-6,2.88*T,R0+12,9,2);for(const x of[1,3.15,5.2,7.65,9.95,11.85])RR(c,k.beam,x*T-4,.5*T,9,2.5*T,1);RR(c,'#c9503c',6*T+4,9*T+6,T-8,T-14,4)};
/* the ground of a whole map. In pixel graphics it gets a rough texture, and shade next to everything tall */
const ground=m=>{const M=MAPS[m];if(!detail)return sprite('g_'+m,M.w*T/2,M.h*T/2,c=>{c.scale(.5,.5);paintGround(c,m,M)});
  let s=sprites.get('g_'+m);if(s)return s;s=canvas(Math.round(M.w*T*detail),Math.round(M.h*T*detail));const c=s.getContext('2d',{willReadFrequently:true});c.scale(detail,detail);paintGround(c,m,M);if(!M.room)groundDepth(c,m,M);
  const d=c.getImageData(0,0,s.width,s.height);Pixels.roughen(d.data,s.width,M.room?7:M.snow?6:M.dark?8:12);s=canvas(s.width,s.height);s.getContext('2d',{willReadFrequently:true}).putImageData(d,0,0);sprites.set('g_'+m,s);return s};
function groundDepth(c,m,M){const wall=(x,y)=>'#m'.includes(M.g[y]?.[x]??'#'),dark=M.snow?'#4a6aa8':'#0a1024';
  for(let i=0;i<M.w*M.h*3;i++){const x=seed(i+.3)*M.w,y=seed(i+.7)*M.h,t=M.g[y|0][x|0],px=x*T,py=y*T,k=i%7;if(t=='.'&&m=='town'&&k<2){E(c,'#0a102433',px+1,py+3,5,2);for(const[a,b]of[[-3,0],[3,0],[0,-3],[0,3]])E(c,['#ffd0e4','#fff2b8','#e2ccff'][i%3],px+a,py+b,2.4);E(c,'#ffb52e',px,py,1.7)}
    else if((t=='.'||t==',')&&k==3&&!M.city){const r=3+seed(i)*4;E(c,dark+'40',px+2,py+2,r+2,r*.7);E(c,M.deep?'#3a5484':M.fire?'#7a5f66':M.snow?'#aabdde':M.dark?'#587a78':'#a9a08c',px,py,r,r*.7);E(c,M.deep?'#6484b8':M.fire?'#a58791':M.snow?'#fff':M.dark?'#7f9f9b':'#d6cdb6',px-1,py-1.500,r*.5,r*.3)}
    else if(t=='.'&&k==5&&M.fire)L(c,'#2b1a22',1.8,`M${px-9|0} ${py|0} L${px-2|0} ${py-4|0} L${px+3|0} ${py+3|0} L${px+10|0} ${py|0}`)}
  /* soft shade below and to the right of everything tall. Lava glows, so it gets none */
  const mask=canvas(c.canvas.width,c.canvas.height),q=mask.getContext('2d',{willReadFrequently:true});q.scale(detail,detail);q.fillStyle=dark;
  for(let y=-1;y<=M.h;y++)for(let x=-1;x<=M.w;x++)if(wall(x,y))q.fillRect(x*T,y*T,T+16,T+18);
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if('liw'.includes(M.g[y][x]))q.clearRect(x*T-8,y*T-8,T+16,T+16);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=M.snow?.26:.42;c.filter=`blur(${9*detail}px)`;c.drawImage(mask,0,0);c.restore();
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]==','){c.fillStyle=dark+(M.snow?'16':'2e');if(M.g[y+1]?.[x]=='.')c.fillRect(x*T,y*T+T+1,T,4);if(M.g[y][x+1]=='.')c.fillRect(x*T+T+1,y*T,4,T)}}
function paintGround(c,m,M){if(M.room)return roomFloor(c,M);if(M.city)return cityGround(c,M);const C={town:['#7fae6c','#3f7a50','#94c07a','#6b9c60','#d9c79c','#c9b485','#e8d9b3'],deep:['#213458','#111a36','#2b4470','#1a2b4c','#344e7c','#283f68','#4a6c9e'],dungeon:['#1d4746','#0f2a30','#2a5f58','#2a5f58','#3a5a5a','#4b6d6b','#4b6d6b'],fire:['#5b454b','#33222b','#6b5257','#4d383f','#7d6562','#624e4e','#92796f'],snow:['#e9f0fb','#bccde6','#fff','#d3dff1','#cddbee','#b7c8e1','#dfe9f6']}[M.snow?'snow':M.fire?'fire':M.deep?'deep':m],town=m=='town';c.fillStyle=C[0];c.fillRect(0,0,M.w*T,M.h*T);
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if('#m'.includes(M.g[y][x]))RR(c,C[1],x*T-6,y*T-6,T+12,T+12,14);
  for(let i=0;i<M.w*M.h*2;i++){const x=seed(i)*M.w,y=seed(i+.5)*M.h,t=M.g[y|0][x|0];if(t!='.')continue;c.save();c.translate(x*T,y*T);if(M.snow||M.fire||M.deep)E(c,M.deep&&i%5==0?'#1f6f72':C[i%3?3:2],0,0,8+i%5*2,3+i%3);else P(c,C[i%3?2:3],'M-7 0 Q-6 -8 -9 -11 Q-3 -8 -2 0 Q-1 -10 1 -14 Q3 -8 3 0 Q5 -7 9 -9 Q6 -4 7 0Z');c.restore()}
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]==',')RR(c,C[4],x*T-5,y*T-5,T+10,T+10,16);
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]==','){const s=seed(x*31+y*7);for(let k=0;k<2;k++)E(c,C[k?5:6],x*T+8+seed(s+k)*32,y*T+8+seed(s+k+4)*32,5+s*6,3+s*4)}
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]=='i'&&!M.deep)RR(c,'#8fc9ea',x*T-9,y*T-9,T+18,T+18,20);
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]=='i'&&!M.deep){RR(c,'#b5e2f6',x*T-3,y*T-3,T+6,T+6,14);if((x+y)%2)L(c,'#e6f7ff',3,`M${x*T+10} ${y*T+34} L${x*T+30} ${y*T+12}`)}
  const lava=(col,grow,round)=>{for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]=='l')RR(c,col,x*T-grow,y*T-grow,T+grow*2,T+grow*2,round)};
  if(M.fire){lava('#2b1a22',12,22);lava('#c9361c',7,18);lava('#ff6a1f',2,9);for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.g[y][x]=='l'){const s=seed(x*17+y*5);E(c,'#ff9a2e',x*T+10+s*26,y*T+12+seed(s*9)*24,15,6);E(c,'#ffd04d',x*T+10+s*26,y*T+12+seed(s*9)*24,8,2.8)}}
  if(M.deep){const wet=(col,grow,round)=>{for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if('wi'.includes(M.g[y][x]))RR(c,col,x*T-grow,y*T-grow,T+grow*2,T+grow*2,round)};wet('#0d1630',11,22);wet('#125a9c',6,18);wet('#1b86c9',0,9);
    for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++){const t=M.g[y][x],s=seed(x*17+y*5);if(t=='w'){E(c,'#2fa8e6',x*T+10+s*26,y*T+12+seed(s*9)*24,16,6);E(c,'#8fe9ff',x*T+10+s*26,y*T+12+seed(s*9)*24,8,2.400)}if(t=='i'){RR(c,'#5a4438',x*T-2,y*T+1,T+4,T-2,3);for(let k=0;k<4;k++)RR(c,k%2?'#a07a54':'#8a6544',x*T+k*12,y*T+3,11,T-6,2)}}}
  if(town)for(const[col,k]of[['#a9956b',12],['#4f9fc0',0],['#62b0cc',-16],['#7cc4da',-38]])E(c,col,19.5*T,13.5*T,122+k,72+k*.8);
  if(town)for(let i=0;i<260;i++){const a=seed(i)*TAU,r=Math.sqrt(seed(i+7))*190;E(c,i%2?'#c8abf7':'#a57fe8',13*T+Math.cos(a)*r,7*T+Math.sin(a)*r*.6+18,3.4,2)}
}

/* ---------- state ---------- */
const KEY='wisteria-blade-1';let S,trail=[],mode='title',foes=[],things=[],near=null,moving=0,dir=0,cam={x:0,y:0},grace=0,B=null,busy=false,shake=0;
/* your name, saved next to your look. A ninja from an older save, or from a code, brings its own */
const CALLED_KEY='wisteria-blade-called';let names;const setNames=n=>{names=Names.read(n);try{localStorage.setItem(own(CALLED_KEY),JSON.stringify(names))}catch{}};
const loadNames=()=>{const read=key=>{try{return JSON.parse(localStorage.getItem(own(key)))}catch{return null}};names=Names.read(read(CALLED_KEY)||read(KEY))};loadNames();
/* another tab saved this ninja, so the one in this tab is old. It must not replace the newer one */
let oldTab=false;addEventListener('storage',e=>{if(e.key==own(KEY)&&S&&mode!='title')oldTab=true});
const save=()=>{if(oldTab)return toast('You played this ninja in another tab, so this tab stopped saving. Go to the main menu and press Continue.');
  try{localStorage.setItem(own(KEY),JSON.stringify(S))}catch{toast('This browser cannot save your game! Copy your ninja code in Account before you close it.')}if(!player)Cloud.played();saveSoon()};
const load=()=>{try{const s=JSON.parse(localStorage.getItem(own(KEY)));return s&&s.lv?Object.assign(Hero.fromSave(s),names):null}catch{return null}};
/* newcomer: what the first villager says when you arrive in a village. host: the villager who spoke last */
let newcomer='',lastHost=null;const hello=()=>lastHost&&things.includes(lastHost)&&Welcome.strength(lastHost,now)>0?lastHost:null;
const greet=()=>{const host=Welcome.meet(things,S,now,{welcome:newcomer});if(host){lastHost=host;newcomer='';note(660,0,.09,'triangle',.05);note(880,.09,.14,'triangle',.05)}};
const enter=(m,x,y)=>{newcomer=PLACES[m]&&!MAPS[S.map]?.room?(m=='town'?'Welcome home':`Welcome to ${PLACES[m]}`)+(Names.you(S)&&', '+Names.you(S))+'!':'';S.map=m;S.x=x;S.y=y;things=[...MAPS[m].things.filter(o=>(o.id!='cat'||!S.mochi)&&(!o.when||o.when(S))),...Quests.lost(S,m).map(lostThing)];trail=[...(free(x-.7,y)?[{x:x-.7,y}]:[]),{x,y}];foes=(SPAWNS[m]||[]).map(([k,x,y],i)=>Monster.create(k,World.spawnId(m,i),x,y)).filter(f=>!S.dead.includes(f.i));if(MAPS[m].snow)S.seenSnow=1;if(MAPS[m].fire)S.seenFire=1;if(MAPS[m].deep)S.seenDeep=1;if(MAPS[m].city)S.seenCity=1;celebrate();grace=1.2;cam.x=x*T;cam.y=y*T;hud();save()};
function hud(){$('hl').textContent='Level '+S.lv;$('ttl').textContent=Names.tag(S,Titles.name(S));$('hg').textContent=S.gold+' gold';$('hb').style.width=S.hp/S.maxhp*100+'%';$('ht').textContent=`Health ${S.hp} / ${S.maxhp}`;$('mb').style.width=S.mp/S.maxmp*100+'%';$('mt').textContent=`Chi ${S.mp} / ${S.maxmp}`;const need=Level.needed(S.lv);$('xb').style.width=S.xp/need*100+'%';$('xt').textContent=`XP ${S.xp} / ${need}`;$('goal').textContent=World.goal(S);
  if(B){$('fn').textContent=B.f.n;$('fb').style.width=B.hp/B.f.hp*100+'%';$('ft').textContent=`${B.hp} / ${B.f.hp}`}}

/* ---------- sound ---------- */
let AC,beat=0,nextNote=0;
const wake=()=>{try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume()}catch{}};
/* settings are saved on their own, so they stay the same in every game */
const SETTINGS_KEY='wisteria-blade-settings';let settings,paused=false;const opt=k=>Settings.value(settings,k);
const setSettings=s=>{settings=s;document.documentElement.dataset.text=opt('text');document.documentElement.dataset.graphics=opt('graphics')?'pixel':'smooth';if(detail!=opt('graphics')){detail=opt('graphics');sprites.clear();size()}try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(s))}catch{}};
const loadSettings=()=>{try{return JSON.parse(localStorage.getItem(SETTINGS_KEY))}catch{return null}};setSettings(Settings.clean(loadSettings()));
const note=(...a)=>play(opt('sounds'),...a),tone=(...a)=>play(opt('music'),...a);
function play(volume,f,t=0,len=.4,type='triangle',v=.12,to){if(!AC||!volume)return;v*=volume;const o=AC.createOscillator(),g=AC.createGain(),s=AC.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+len);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0008,s+len);o.connect(g).connect(AC.destination);o.start(s);o.stop(s+len)}
const SFX={cut(t){note(1500,t,.13,'sawtooth',.035,260)},poof(){note(300,0,.25,'sine',.1,90);note(700,.03,.2,'triangle',.05,240)},miss(){note(420,0,.22,'sine',.08,140)},spot(){note(620,0,.09,'square',.05);note(930,.09,.22,'square',.05)},hit(){note(190,0,.16,'square',.09,60);note(90,0,.2,'sawtooth',.08,40)},perfect(){note(880,0,.2);note(1320,.07,.35)},hurt(){note(160,0,.3,'sawtooth',.1,50)},ok(){note(520,0,.1)},heal(){[523,659,784].forEach((f,i)=>note(f,i*.09,.4))},level(){[440,554,659,880,1108].forEach((f,i)=>note(f,i*.1,.6,'triangle',.14))},lose(){[330,294,247,165].forEach((f,i)=>note(f,i*.22,.6))}};
const SCALE=[0,1,5,7,8,12,13,17],TUNE=[4,-1,3,2,-1,3,0,-1,2,3,4,-1,5,4,3,-1,6,-1,5,4,-1,3,4,-1,2,-1,1,0,-1,-1,0,-1];
function music(){if(!AC||!opt('music'))return;const fight=mode=='battle'||mode=='movie',gap=fight?.17:.3;if(nextNote<AC.currentTime)nextNote=AC.currentTime+.05;while(nextNote<AC.currentTime+.2){const n=TUNE[beat%32],t=nextNote-AC.currentTime,base=fight?196:S&&S.map=='dungeon'?147:S&&MAPS[S.map].snow?262:S&&MAPS[S.map].fire?175:S&&(MAPS[S.map].deep||MAPS[S.map].cave)?139:S&&MAPS[S.map].city?247:220;if(n>=0)tone(base*2**(SCALE[n]/12),t,fight?.35:.9,'triangle',.045);if(beat%8==0)tone(base/2,t,1,'sine',.06);if(fight&&beat%4==0)tone(110,t,.16,'sine',.16,45);beat++;nextNote+=gap}}

/* ---------- waiting, tweens, input ---------- */
const jobs=[];const tween=(o,k,to,ms)=>new Promise(r=>jobs.push({o,k,a:o[k],b:to,t:0,d:ms/1000,r})),wait=ms=>tween({v:0},'v',1,ms);
const keys={};let press=null,pressed=false;const onPress=()=>new Promise(r=>press=r);
const fire=()=>{wake();if(press){const p=press;press=null;p();return true}pressed=true};
let menuEl=null;const btns=()=>[...menuEl.querySelectorAll('button:not(:disabled)')];
/* show buttons, resolve with the picked index */
const menu=(el,opts)=>new Promise(r=>{el.innerHTML='';opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o.n;if(o.d){const s=document.createElement('small');s.textContent=o.d;b.append(s)}b.disabled=!!o.off;if(o.strong)b.className='strong';b.onclick=e=>{e.stopPropagation();wake();SFX.ok();menuEl=null;el.innerHTML='';r(i)};el.append(b)});menuEl=el;btns()[0]?.focus({preventScroll:true})});
const DIRS={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
/* you run while you hold Shift. On a phone, the Run button turns it on and off */
let runOn=false;const running=()=>!!(keys.run||runOn),setRun=on=>{runOn=on;$('run').setAttribute('aria-pressed',on)};
const shift=e=>{if(e.code?.startsWith('Shift'))keys.run=e.type=='keydown'?1:0};addEventListener('keydown',shift);addEventListener('keyup',shift);
/* Run works the moment a finger lands: phones send no click while another finger is on the arrows. A click without a touch (detail 0) comes from the keyboard */
const tapRun=()=>{SFX.ok();setRun(!runOn);$('run').blur()};$('run').onpointerdown=e=>{if(!e.button)tapRun()};$('run').onclick=e=>{if(!e.detail)tapRun()};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.target.tagName=='INPUT'&&e.code!='Escape')return;const k=DIRS[e.code],go=e.code=='Space'||e.code=='Enter'||e.code=='KeyE';
  if(menuEl&&(k||go)){e.preventDefault();const b=btns(),i=b.indexOf(document.activeElement);if(k&&menuEl.classList.contains('panel'))hop(k);else if(k)b[(i+(k=='r'||k=='d'?1:-1)+b.length)%b.length]?.focus();else if(!e.repeat)(b[i]||b[0])?.click();return}
  if(B?.dodge&&(k=='l'||k=='r')){e.preventDefault();if(!e.repeat)sidestep(k=='l'?-1:1);return}
  if(k){keys[k]=1;e.preventDefault()}if(go&&mode!='title'){e.preventDefault();if(!e.repeat)fire()}
  if(!e.repeat&&e.code=='KeyT'&&!closePanel)sayHi();
  if(!e.repeat&&['KeyB','KeyI','Escape'].includes(e.code)){if(closePanel)closePanel();else if(e.code=='Escape')openSettings();else bag()}});
addEventListener('keyup',e=>{const k=DIRS[e.code];if(k)keys[k]=0;if(e.code=='Space'&&mode!='title')e.preventDefault()});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;stick.x=stick.y=0});
addEventListener('pointerdown',e=>{if(B?.dodge&&!paused&&!e.target.closest('button'))return sidestep(e.clientX<W/2?-1:1);if(!paused&&!e.target.closest('button,#pad')&&mode!='title'&&(press||mode=='battle'))fire()});
const stick={x:0,y:0},pad=$('pad'),knob=pad.firstElementChild,ps=e=>{const b=pad.getBoundingClientRect();let x=(e.clientX-b.left-75)/60,y=(e.clientY-b.top-75)/60;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=l>.2?x:0;stick.y=l>.2?y:0;knob.style.transform=`translate(${x*42}px,${y*42}px)`},pe=()=>{stick.x=stick.y=0;knob.style.transform=''};
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);wake();ps(e)};pad.onpointermove=e=>pad.hasPointerCapture(e.pointerId)&&ps(e);pad.onpointerup=pad.onpointercancel=pe;$('act').onclick=()=>fire();
$('gear').onclick=()=>{wake();$('gear').blur();openSettings()};
$('bag').onclick=()=>{$('bag').blur();bag()};

/* ---------- talking ---------- */
const D=$('dlg'),[dn,dp,dc]=D.children;
const show=()=>{const w=mode=='walk'&&!busy;$('pad').hidden=$('act').hidden=$('run').hidden=!(touch&&w);$('bag').hidden=!w;$('hi').hidden=!(w&&Online.status().state=='on')};
async function talk(lines,opts){D.hidden=false;let r;for(let i=0;i<lines.length;i++){const n=lines[i][0],t=Names.speak(lines[i][1],S);dn.textContent=n;dp.textContent=t;const last=opts&&i==lines.length-1;$('more').hidden=!!last;if(!/^(Whisper flower|Old stone)$/.test(n))heard=t.match(/^.*?[.!?]+(?=\s|$)/)?.[0]||t;if(last)r=await menu(dc,opts);else await onPress()}D.hidden=true;return r}
async function scene(f){if(busy)return;busy=true;show();$('tip').hidden=true;try{await f()}finally{busy=false;pressed=false;if(S)celebrate();hud();show();if(mode=='walk')save()}}
/* ---------- items and inventory ---------- */
const katana=(c,a,b)=>{L(c,b,7,'M-13 13 Q4 2 14 -15');L(c,a,4,'M-9 10 Q5 0 14 -15');L(c,'#ffd98a',4,'M-12 5 L-5 12');L(c,'#e8452f',5,'M-10 10 L-16 16')};
const cord=c=>{L(c,'#e8452f',2.5,'M-7 -9 Q0 -24 7 -9');E(c,'#ffd98a',0,-10,3)};
const ICONS={ // drawn around 0,0 in a 44 by 44 square
  rice(c){P(c,'#fff','M0 -16 Q5 -16 9 -8 L16 8 Q18 15 10 15 L-10 15 Q-18 15 -16 8 L-9 -8 Q-5 -16 0 -16Z');P(c,'#0001','M3 -15 Q6 -13 9 -8 L16 8 Q18 15 10 15 L4 15Z');RR(c,'#26402f',-7,3,14,12,1)},
  tea(c){L(c,'#ffffffaa',2,'M-5 -8 Q-9 -12 -5 -17 M4 -8 Q0 -12 4 -17');P(c,'#3f7f86','M-14 -5 L14 -5 Q13 15 6 15 L-6 15 Q-13 15 -14 -5Z');P(c,'#0003','M5 -5 L14 -5 Q13 15 6 15 L3 15Z');E(c,'#9ccf7a',0,-5,14,4)},
  sword0(c){katana(c,'#c9a27a','#7a4a2a')},sword1(c){katana(c,'#f4f2fb','#8d89a6')},sword2(c){glow(c,0,0,21,'#7cc8ffaa');katana(c,'#e2f6ff','#5aa9e6')},
  kite(c){L(c,'#fff7e6',2,'M0 12 Q-10 16 -4 20 Q4 22 8 19');P(c,'#e8452f','M0 -20 L14 -3 L0 14 L-14 -3Z');P(c,'#ff8a6b','M0 -20 L0 14 L-14 -3Z');L(c,'#fff7e6',2,'M0 -20 L0 14 M-14 -3 L14 -3')},
  cups(c){for(const x of[-9,9]){P(c,'#5fae6b',`M${x-9} -6 L${x+9} -6 Q${x+8} 10 ${x} 10 Q${x-8} 10 ${x-9} -6Z`);E(c,'#cfe8b0',x,-6,9,3)}L(c,'#fff9',2,'M-9 -11 Q-13 -15 -9 -19 M9 -11 Q5 -15 9 -19')},
  tools(c){L(c,'#a86f3a',5,'M-12 16 L6 -6');P(c,'#aab4c8','M-4 -14 L6 -20 L18 -6 L10 2Z');P(c,'#7d879c','M10 2 L18 -6 L14 -10 L4 -4Z')},
  mitten(c){P(c,'#e8452f','M-10 8 L-11 -6 Q-10 -19 1 -19 Q11 -18 10 -4 Q18 -12 19 -4 Q18 4 10 8Z');P(c,'#ff7a63','M-7 -2 Q-8 -15 1 -15 Q-3 -10 -3 4Z');RR(c,'#fff7e6',-12,7,24,10,4)},
  bait(c){L(c,'#c9d2e0',3,'M4 -20 L4 6 Q4 16 -5 16 Q-13 15 -12 6 L-8 9');E(c,'#ffb3a8',6,-4,9);E(c,'#ffd8d0',3,-7,4);P(c,'#6fb56b','M6 -13 Q14 -20 18 -13 Q12 -9 6 -13Z')},
  howl(c){P(c,'#8fa6cc','M-14 14 Q-16 -4 -4 -6 L8 -20 L8 -9 L17 -10 L8 0 Q8 12 4 16Z');E(c,'#22183b',5,-8,1.8);L(c,'#dfe9fb',2,'M14 -16 Q19 -18 18 -22 M18 -8 Q22 -8 22 -12')},
  sparky(c){c.save();c.translate(0,14);c.scale(.42,.42);ART.sala(c,{},0,0);c.restore()},
  soup(c){L(c,'#ffb35c',2.5,'M-7 -8 Q-11 -13 -7 -18 M1 -8 Q-3 -13 1 -18 M9 -8 Q5 -13 9 -18');P(c,'#3a262f','M-18 -3 L18 -3 Q16 16 0 16 Q-16 16 -18 -3Z');E(c,'#ff6b2a',0,-3,18,5);E(c,'#ffd34d',-4,-3,6,2)},
  gate(c){RR(c,'#c93422',-14,-10,5,28,1);RR(c,'#c93422',9,-10,5,28,1);P(c,'#e8452f','M-20 -17 Q0 -11 20 -17 L18 -10 Q0 -5 -18 -10Z');RR(c,'#e8452f',-16,-3,32,4,1)},
  clover(c){cord(c);L(c,'#3f8a4a',2.5,'M0 6 Q4 12 3 18');for(const[x,y]of[[-5,-1],[5,-1],[-5,8],[5,8]])E(c,'#5fc07a',x,y,6);E(c,'#cfe8b0',0,3.5,2.5)},
  flake(c){cord(c);L(c,'#a9e4ff',3,'M0 -8 L0 18 M-11 -2 L11 12 M11 -2 L-11 12');L(c,'#fff',1.8,'M-4 -5 L0 -1 L4 -5 M-4 15 L0 11 L4 15');E(c,'#fff',0,5,3)},
  egg(c){glow(c,0,2,20,'#ff7a2faa');E(c,'#c9452f',0,2,13,17);E(c,'#e8705a',-4,-3,6,9);for(const[x,y]of[[4,-6],[-5,8],[6,7]])E(c,'#ffd34d',x,y,2.5)},
  beetle(c){E(c,'#1b3f66',0,0,15,17);P(c,'#285f8f','M-15 0 Q-14 -17 -1 -17 L-1 17 Q-14 16 -15 0Z');for(const[x,y]of[[-7,-6],[7,-6],[-7,6],[7,6]])E(c,'#4ff0dc',x,y,3);L(c,'#131b37',2,'M0 -17 V17')},
  shroom(c){glow(c,0,0,21,'#ff9be0aa');for(const[x,y,r]of[[-7,4,8],[7,-2,9],[1,11,5]]){E(c,'#c765b8',x,y,r);E(c,'#ffc4ee',x-2,y-2,r*.5)}},
  frog(c){E(c,'#33457a',0,2,16,13);for(const r of[4,8,12]){c.strokeStyle='#8fe9ff';c.lineWidth=2;c.beginPath();c.ellipse(0,2,r,r*.8,0,0,TAU);c.stroke()}},
  slime(c){glow(c,0,0,21,'#8fd3ffaa');P(c,'#4f9fe0','M-15 11 Q-18 -12 0 -15 Q18 -12 15 11 Q0 16 -15 11Z');P(c,'#a9e4ff','M-11 8 Q-13 -8 0 -11 Q-6 -2 -5 9Z');E(c,'#fff6c8',5,1,4)},
  spider(c){RR(c,'#5a3b3c',-13,-15,26,5,2);RR(c,'#5a3b3c',-13,11,26,5,2);RR(c,'#c9b0ff',-10,-10,20,21,3);L(c,'#8fe9ff',2,'M-9 -6 L9 -3 M-9 1 L9 4 M-9 7 L9 9')},
  angler(c){glow(c,0,2,21,'#ffe14daa');L(c,'#3f6fc0',3,'M-12 -14 Q4 -20 2 -5');E(c,'#ffb52e',2,5,10);E(c,'#fff2a8',0,2,5)},
  mole(c){P(c,'#f5ead2','M-12 -12 Q8 -16 13 16 Q-2 8 -12 -2Z');P(c,'#cdb98f','M0 -13 Q10 -8 13 16 Q6 0 0 -13Z');RR(c,'#c98a94',-16,-15,10,16,4)},
  eel(c){glow(c,0,0,21,'#8fe9ffaa');P(c,'#ffe14d','M5 -18 L-10 3 L-1 3 L-6 18 L11 -4 L2 -4Z');P(c,'#fff','M4 -12 L-4 1 L2 0Z')},
  wisp(c){glow(c,0,0,22,'#c9b0ffcc');P(c,'#7a5fe0','M0 -19 Q14 -2 10 8 Q5 16 0 16 Q-7 16 -11 8 Q-13 -2 0 -19Z');E(c,'#e9dbff',0,5,6,7);E(c,'#33287a',-2.5,4,1.4,2.4);E(c,'#33287a',2.5,4,1.4,2.4)},
  knight(c){P(c,'#a8703f','M0 14 Q-19 10 -20 -12 Q-10 -3 0 -1 Q10 -3 20 -12 Q19 10 0 14Z');P(c,'#7a4a2a','M0 14 Q19 10 20 -12 Q14 4 0 8Z');E(c,'#4ff0dc',0,3,4)},
  guardian(c){P(c,'#33457a','M-12 -16 L10 -17 L16 4 L6 17 L-13 13 L-17 -3Z');P(c,'#5a70a8','M-12 -16 L10 -17 L2 -6 L-17 -3Z');L(c,'#4ff0dc',2.500,'M-6 0 L2 -2 L-2 10 M7 -2 L8 7')},
  crystal(c){glow(c,0,0,21,'#c9b0ffaa');gem(c,0,17,34);gem(c,-9,17,20,'#8fe9ff','#3f9fe0',-4);gem(c,10,17,18,'#ff9be0','#b8509a',4)},
  below(c){glow(c,0,0,22,'#8a2fd0aa');P(c,'#0b0820','M-14 -9 L-3 -18 L12 -12 L17 4 L4 17 L-12 12 L-17 1Z');P(c,'#33287a','M-14 -9 L-3 -18 L0 -5 L-17 1Z');E(c,'#e9dbff',3,3,6,4);E(c,'#0b0820',3,3,2,3.500)},
  glowdust(c){cord(c);RR(c,'#8fe9ff55',-8,-8,16,22,5);E(c,'#4ff0dc',-2,8,5);E(c,'#d9fff8',3,1,3);E(c,'#4ff0dc',0,-4,2);RR(c,'#7a4a2a',-6,-12,12,5,2)},
  sporecap(c){cord(c);RR(c,'#efe2f4',-4,2,8,13,3);P(c,'#a8479a','M-14 4 Q-12 -11 0 -11 Q12 -11 14 4Z');E(c,'#ffc4ee',-5,-2,3);E(c,'#ffc4ee',5,-1,2.500)},
  echo(c){cord(c);E(c,'#1f6f72',0,4,12);for(const r of[4,8]){c.strokeStyle='#8fe9ff';c.lineWidth=2;c.beginPath();c.arc(0,4,r,0,TAU);c.stroke()}},
  jelly(c){cord(c);P(c,'#4f9fe0','M-12 12 Q-13 -8 0 -9 Q13 -8 12 12 Q0 16 -12 12Z');E(c,'#d9f3ff',-4,-1,4,3);E(c,'#fff6c8',4,6,3)},
  web(c){cord(c);E(c,'#c9b0ff',0,4,12);L(c,'#4a3aa0',1.600,'M-12 4 H12 M0 -8 V16 M-8 -4 L8 12 M8 -4 L-8 12');E(c,'#8fe9ff',0,4,3.500)},
  lure(c){cord(c);glow(c,0,5,18,'#ffe14daa');RR(c,'#5a3b3c',-8,-9,16,4,1);RR(c,'#ffe9a0',-7,-5,14,17,4);RR(c,'#5a3b3c',-8,11,16,4,1);E(c,'#ff9b3c',0,4,3.500,5)},
  drill(c){cord(c);P(c,'#d6e2ff','M-10 -6 L10 -6 L0 17Z');L(c,'#6c84ae',2.500,'M-8 -1 L7 2 M-5 5 L4 8');RR(c,'#ffb52e',-11,-10,22,6,2)},
  zap(c){c.strokeStyle='#8fe9ff';c.lineWidth=5;c.beginPath();c.arc(0,5,10,0,TAU);c.stroke();E(c,'#26506a',0,-8,8);P(c,'#ffe14d','M2 -14 L-4 -7 L0 -7 L-2 -2 L4 -9 L0 -9Z')},
  hush(c){cord(c);glow(c,0,4,18,'#c9b0ffaa');for(let i=0;i<6;i++){const a=i*TAU/6;E(c,i%2?'#4fb8ff':'#7fdcff',Math.cos(a)*7,4+Math.sin(a)*7,5)}E(c,'#f2ffff',0,4,4)},
  tide(c){cord(c);E(c,'#26506a',0,4,13);P(c,'#4fc8ff','M-13 6 Q-7 -4 0 3 Q7 9 13 1 Q12 17 0 17 Q-12 17 -13 6Z');L(c,'#e6fbff',2,'M-12 5 Q-7 -4 0 3 Q7 9 12 1')},
  rune(c){cord(c);P(c,'#40548c','M-11 -8 L10 -9 L13 8 L0 17 L-13 8Z');L(c,'#4ff0dc',2.500,'M-4 -4 L4 -4 L-3 4 L4 5 L0 12')},
  prism(c){cord(c);P(c,'#b79bff','M0 -10 L12 12 L-12 12Z');P(c,'#8fe9ff','M0 -10 L-12 12 L-3 12Z');P(c,'#ff9be0','M0 -10 L12 12 L5 12Z')},
  starheart(c){glow(c,0,0,22,'#ffe9a0cc');P(c,'#33287a','M0 17 Q-20 1 -14 -10 Q-6 -17 0 -8 Q6 -17 14 -10 Q20 1 0 17Z');c.save();c.scale(.6,.6);P(c,'#fff2b8','M0 -17 L5 -5 L17 0 L5 5 L0 17 L-5 5 L-17 0 L-5 -5Z');c.restore()},
  firefly(c){cord(c);glow(c,0,6,18,'#ffe14daa');P(c,'#a9e4ffaa','M0 0 Q-16 -10 -13 6Z M0 0 Q16 -10 13 6Z');E(c,'#33287a',0,0,5,7);E(c,'#ffe14d',0,9,5,6)},
  neon(c){cord(c);E(c,'#15122b',0,5,13);E(c,'#ff5fd0',0,5,11);E(c,'#15122b',0,5,8.500);P(c,'#7ff0ff','M2 -3 L-5 6 L0 6 L-2 13 L5 4 L0 4Z')},
  moss(c){cord(c);E(c,'#1f6f72',0,5,12);for(const[x,y]of[[-5,1],[4,-1],[6,7],[-3,9]])E(c,'#4fc0a8',x,y,5);E(c,'#ff9be0',1,4,2.500)},
  sword5(c){glow(c,0,0,21,'#8fe9ffcc');katana(c,'#e9fdff','#4ff0dc');for(const[x,y]of[[-7,-8],[9,7],[13,-3]])E(c,'#fff2b8',x,y,2)},
  marble(c){glow(c,0,0,18,'#8fd3ffaa');E(c,'#3f8fe0',0,2,13);E(c,'#7fc0f5',-3,-1,8);P(c,'#fff','M-7 6 Q-8 1 -3 2 Q0 -3 4 1 Q9 1 8 6Z');E(c,'#fff',-5,-5,2.500)},
  stew(c){E(c,'#5a3b3c',0,6,17,10);E(c,'#8fd3ff',0,1,15,7);E(c,'#d9f3ff',-4,-1,5,2.500);E(c,'#fff6c8',5,1,3);L(c,'#cdb98f',3,'M8 0 L16 -15')},
  ghosts(c){for(const[x,y,r]of[[-8,5,8],[9,-1,9]]){glow(c,x,y,16,'#c9b0ffcc');E(c,'#b79bff',x,y,r);E(c,'#f2e8ff',x,y,r*.6);E(c,'#33287a',x-2,y,1.300,2);E(c,'#33287a',x+2,y,1.300,2)}},
  sword4(c){glow(c,0,0,21,'#ff7a2fcc');katana(c,'#ffe14d','#d8331f');for(const[x,y]of[[-7,-8],[9,7],[13,-3]])E(c,'#ffb52e',x,y,1.800)},
  imp(c){L(c,'#c93422',5,'M-14 14 Q8 14 6 -4');P(c,'#ff6b2a','M6 -20 Q18 -8 12 0 Q6 5 0 0 Q-6 -8 6 -20Z');P(c,'#ffe14d','M6 -10 Q11 -4 8 0 Q4 2 3 -2Z')},
  bat(c){P(c,'#4a323b','M-17 8 Q-8 -18 17 -14 Q12 -4 14 8 Q6 2 2 12 Q-4 4 -17 8Z');P(c,'#c9502f','M-10 4 Q-4 -10 11 -9 Q7 -2 8 2 Q2 -1 0 6 Q-4 1 -10 4Z')},
  crab(c){P(c,'#c9452f','M-14 12 Q-20 -8 0 -18 Q2 -8 -4 0 Q8 -4 14 -14 Q20 4 6 14 Q-4 20 -14 12Z');L(c,'#ffb52e',2.500,'M-10 8 L-4 4 L-2 12')},
  sala(c){P(c,'#e8702f','M0 -17 Q16 -8 13 6 Q8 17 0 18 Q-8 17 -13 6 Q-16 -8 0 -17Z');P(c,'#ffb35c','M0 -17 Q4 -4 0 18 Q-8 17 -13 6 Q-16 -8 0 -17Z');L(c,'#a8431f',2,'M0 -14 L0 15')},
  samurai(c){P(c,'#2a2030','M-6 -18 L10 -10 L14 6 L2 18 L-12 8 L-14 -8Z');P(c,'#5a4a68','M-6 -18 L10 -10 L-2 -2 L-14 -8Z');P(c,'#40324c','M-2 -2 L10 -10 L14 6 L2 18Z');L(c,'#ff7a2f',2,'M-8 0 L-4 8')},
  magma(c){glow(c,0,0,21,'#ff6b2aaa');P(c,'#54393f','M0 16 Q-18 2 -14 -9 Q-8 -18 0 -9 Q8 -18 14 -9 Q18 2 0 16Z');L(c,'#ff7a2f',3,'M-8 -8 L-2 0 L-7 6 M8 -9 L4 0 L8 5')},
  infernos(c){glow(c,0,0,22,'#ffb52eaa');P(c,'#ff4a1f','M0 -20 Q18 -4 13 9 Q6 19 0 18 Q-9 18 -13 8 Q-16 -2 -7 -8 Q-3 -4 -2 -6 Q-5 -14 0 -20Z');P(c,'#ffb52e','M2 -8 Q11 3 7 11 Q2 17 -4 14 Q-9 8 -4 1 Q0 2 2 -8Z');P(c,'#fff2a8','M1 3 Q5 9 2 13 Q-3 13 -2 8Z')},
  spark(c){cord(c);P(c,'#ff6b2a','M1 -12 Q12 0 8 10 Q0 17 -7 10 Q-11 0 1 -12Z');P(c,'#ffe14d','M1 -2 Q6 5 3 10 Q-1 12 -3 8Z')},
  wing(c){cord(c);P(c,'#6b4a78','M-14 8 Q-6 -10 14 -7 Q9 1 10 9 Q4 4 0 13 Q-5 5 -14 8Z')},
  claw(c){cord(c);P(c,'#c9452f','M-9 12 Q-13 -3 0 -9 Q1 -2 -3 3 Q6 0 10 -6 Q14 7 4 14 Q-3 17 -9 12Z')},
  scale(c){P(c,'#e8702f','M-15 -12 L15 -12 L13 6 L0 17 L-13 6Z');for(const[x,y]of[[-8,-6],[0,-6],[8,-6],[-4,1],[4,1],[0,8]]){E(c,'#a8431f',x,y+1,4.500);E(c,'#ffb35c',x,y,4)}},
  shard(c){cord(c);P(c,'#2a2030','M0 -10 L9 0 L2 17 L-7 4Z');P(c,'#6b5a80','M0 -10 L2 3 L-7 4Z')},
  lavacore(c){glow(c,0,0,21,'#ff7a2faa');E(c,'#54393f',0,0,14);L(c,'#ff7a2f',3,'M-9 -6 L-2 0 L-7 8 M8 -8 L4 0 L10 6');E(c,'#ffe14d',0,0,4)},
  sun(c){P(c,'#ff4a1f','M-17 11 L-18 -10 L-9 -1 L-6 -16 L0 -4 L6 -16 L9 -1 L18 -10 L17 11Z');P(c,'#ffb52e','M-11 9 L-11 0 L-5 4 L0 -5 L5 4 L11 0 L11 9Z');RR(c,'#33202b',-18,9,36,6,3);E(c,'#ffe14d',0,12,2.500)},
  phoenix(c){cord(c);P(c,'#ff7a2f','M0 -8 Q4 -2 16 -7 Q12 7 4 8 L6 17 L0 13 L-6 17 L-4 8 Q-12 7 -16 -7 Q-4 -2 0 -8Z');P(c,'#ffe14d','M0 -3 Q4 4 0 11 Q-4 4 0 -3Z')},
  sword3(c){glow(c,0,0,21,'#ffffffcc');katana(c,'#fff','#8fd3ff');for(const[x,y]of[[-6,-9],[8,8],[12,-2]])E(c,'#dff5ff',x,y,1.800)},
  hare(c){for(const[x,y,r]of[[-7,4,8],[7,4,8],[0,-5,9],[0,6,8]])E(c,'#cbdaf0',x,y+1,r);for(const[x,y,r]of[[-7,2,7],[6,2,7],[-1,-7,8],[0,4,7]])E(c,'#fff',x,y,r)},
  daruma(c){P(c,'#4fb578','M-10 -8 L-18 -16 L-9 -14 L-10 -21 L-3 -12Z');P(c,'#ff8a2f','M-11 -7 Q-6 -15 1 -9 Q12 4 17 18 Q0 12 -10 1Z');L(c,'#c95f12',2,'M-4 -5 L-8 0 M3 2 L-1 6 M9 9 L6 12')},
  wolf(c){P(c,'#f5ead2','M-10 -14 Q2 -18 9 -12 Q12 6 -2 18 Q0 2 -10 -14Z');P(c,'#cdb98f','M3 -15 Q7 -14 9 -12 Q12 6 -2 18 Q7 2 3 -15Z')},
  monkey(c){E(c,'#ff9ab0',-4,2,12,13);E(c,'#ffb9c6',5,2,11,13);P(c,'#4fb578','M0 -10 Q6 -20 15 -16 Q10 -7 0 -10Z');P(c,'#dff5ff','M-13 -4 L-5 -8 L-7 3Z M6 6 L13 2 L10 13Z')},
  lady(c){glow(c,0,2,20,'#8fd3ffaa');P(c,'#7fc8f5','M0 -18 Q14 0 11 8 Q7 17 0 17 Q-7 17 -11 8 Q-14 0 0 -18Z');P(c,'#e8f8ff','M-2 -8 Q-8 2 -6 8 Q-3 10 -2 4Z')},
  golem(c){P(c,'#8fcdf0','M-4 -18 L10 -8 L13 8 L2 17 L-11 10 L-13 -6Z');P(c,'#5fa8d8','M10 -8 L13 8 L2 17 L1 -2Z');P(c,'#e8f8ff','M-4 -18 L10 -8 L1 -2 L-13 -6Z')},
  yeti(c){P(c,'#dbe6f6','M-15 -12 L-6 -16 L0 -12 L8 -17 L16 -10 L13 2 L17 10 L8 11 L4 17 L-3 12 L-11 16 L-12 6 L-17 1Z');L(c,'#a9bfe0',2.500,'M-8 -5 l3 5 l3 -5 M3 -4 l3 5 l3 -5 M-3 5 l3 5 l3 -5')},
  boots(c){P(c,'#8a5330','M-8 -15 L4 -15 L5 3 Q16 4 16 13 L-8 13Z');RR(c,'#fff',-10,-18,16,7,3);RR(c,'#4a2f22',-9,12,26,4,2)},
  wool(c){P(c,'#c9503c','M-14 -10 Q0 -2 14 -10 L15 -2 Q0 7 -15 -2Z');P(c,'#a83a2a','M3 0 L12 -2 L14 17 L5 17Z');L(c,'#ffd98a',2,'M5 11 L14 11')},
  fang(c){L(c,'#7a4a2a',2.500,'M-14 -14 Q0 4 14 -14');P(c,'#f5ead2','M-6 -5 L6 -5 Q5 8 0 17 Q-5 8 -6 -5Z');RR(c,'#ffd98a',-7,-7,14,4,2)},
  peach(c){cord(c);E(c,'#ff9ab0',-3,5,9,10);E(c,'#ffb9c6',4,5,8,10);P(c,'#4fb578','M0 -5 Q5 -11 11 -8 Q7 -2 0 -5Z')},
  mirror(c){RR(c,'#7a4a2a',-3,8,6,10,2);E(c,'#ffd98a',0,-3,14);E(c,'#a9e4ff',0,-3,11);P(c,'#ffffffcc','M-7 0 L2 -11 L5 -9 L-5 4Z')},
  core(c){glow(c,0,0,21,'#5aa9e6aa');P(c,'#3f8fe0','M0 -16 L13 -6 L10 11 L-10 11 L-13 -6Z');P(c,'#a9e4ff','M0 -16 L13 -6 L0 0 L-13 -6Z');E(c,'#fff',0,2,3.500)},
  crown(c){P(c,'#ffd98a','M-16 11 L-17 -9 L-8 0 L0 -15 L8 0 L17 -9 L16 11Z');P(c,'#c98f2e','M4 -8 L8 0 L17 -9 L16 11 L4 11Z');RR(c,'#f8fbff',-17,9,34,6,3);E(c,'#3f8fe0',0,3,3)},
  cloak(c){P(c,'#4b3f8a','M-6 -15 L6 -15 Q14 -6 17 14 L9 11 L4 16 L-3 12 L-9 16 L-17 12 Q-14 -6 -6 -15Z');P(c,'#0003','M2 -15 L6 -15 Q14 -6 17 14 L9 11 L5 15Z');RR(c,'#ffd98a',-6,-16,12,5,2)},
  lamp(c){glow(c,0,2,20,'#ffb35caa');P(c,'#f06a2c','M0 -17 Q14 -2 11 7 Q8 16 0 16 Q-8 16 -11 7 Q-12 0 -5 -5 Q-3 -9 0 -17Z');P(c,'#ffe14d','M1 -4 Q8 4 5 10 Q0 15 -5 10 Q-7 4 1 -4Z')},
  umb(c){P(c,'#a964cf','M-14 -11 L8 -15 L15 10 L2 8 L-3 15 L-10 12Z');P(c,'#7a3aa3','M8 -15 L15 10 L2 8Z');E(c,'#fff',-2,-2,5);E(c,'#22183b',-1,-2,2.4)},
  kappa(c){E(c,'#4a3a1c',0,1,17,15);E(c,'#8a7038',0,-1,15,13);L(c,'#4a3a1c',2,'M-6 -8 L6 -8 L10 0 L5 8 L-5 8 L-10 0Z M-6 -8 L-9 -11 M6 -8 L9 -11 M10 0 L15 0 M-10 0 L-15 0 M5 8 L7 11 M-5 8 L-7 11')},
  fox(c){P(c,'#fff3e6','M-13 14 Q-20 -4 -4 -16 Q-3 -8 4 -12 Q3 -4 11 -5 Q14 10 -2 15Z');P(c,'#ff8a5c','M-11 0 Q-10 -10 -4 -16 Q-3 -8 4 -12 Q3 -4 11 -5 Q4 2 -2 -1 Q-6 4 -11 0Z')},
  ninja(c){E(c,'#22202e',0,4,12);E(c,'#4b465f',-3,1,6,5);L(c,'#c9a27a',2.5,'M4 -7 Q6 -14 12 -13');E(c,'#ffe14d',13,-13,3);E(c,'#ff8a4c',13,-13,1.5)},
  storm(c){glow(c,0,0,21,'#8fd3ffaa');P(c,'#e9fbff','M4 -17 L-11 3 L-2 3 L-5 17 L11 -4 L2 -4Z');P(c,'#5aa9e6','M4 -17 L-11 3 L-2 3Z')},
  capt(c){P(c,'#8c2338','M0 -16 L14 -10 Q14 9 0 16 Q-14 9 -14 -10Z');P(c,'#5e1526','M0 -16 L14 -10 Q14 9 0 16Z');P(c,'#ffd98a','M0 -8 L2.6 -2 L9 -2 L4 2 L6 8 L0 4.6 L-6 8 L-4 2 L-9 -2 L-2.6 -2Z')},
  oni(c){P(c,'#f5ead2','M-13 14 Q-12 -10 13 -16 Q4 -4 7 14Z');P(c,'#cdb98f','M13 -16 Q4 -4 7 14 L0 14 Q-1 -6 13 -16Z');L(c,'#c93422',4,'M-13 13 L8 13')},
  ember(c){cord(c);E(c,'#7a1d1d',0,4,12);P(c,'#ff8a3c','M0 -6 Q9 4 5 10 Q0 14 -5 10 Q-8 3 0 -6Z')},
  paper(c){cord(c);RR(c,'#fff7e6',-8,-8,16,24,2);L(c,'#c93422',2.4,'M-4 -3 H4 M0 -3 V11 M-4 4 H4')},
  shell(c){cord(c);E(c,'#3f9a66',0,4,12,11);E(c,'#8a7038',0,4,8,7);L(c,'#4a3a1c',1.6,'M-5 1 L5 7 M5 1 L-5 7')},
  snowbell(c){cord(c);P(c,'#a9e4ff','M-11 9 Q-10 -9 0 -9 Q10 -9 11 9Z');P(c,'#5fa8d8','M3 -9 Q10 -7 11 9 L5 9Z');RR(c,'#fff',-13,7,26,5,2);E(c,'#ffd98a',0,14,3);L(c,'#fff',1.8,'M-4 -3 L4 5 M4 -3 L-4 5 M0 -5 L0 6')},
  bell(c){cord(c);P(c,'#ffd98a','M-11 9 Q-10 -9 0 -9 Q10 -9 11 9Z');P(c,'#c98f2e','M3 -9 Q10 -7 11 9 L5 9Z');RR(c,'#c98f2e',-13,8,26,4,2);E(c,'#7a4a2a',0,14,3)},
  mask(c){P(c,'#3a3548','M-15 -9 Q0 -15 15 -9 Q15 9 0 15 Q-15 9 -15 -9Z');P(c,'#ff3b2f','M-10 -4 L-3 0 L-9 2Z M10 -4 L3 0 L9 2Z');L(c,'#6d6785',2,'M-5 8 H5')},
  bolt(c){c.strokeStyle='#ffd98a';c.lineWidth=5;c.beginPath();c.arc(0,5,10,0,TAU);c.stroke();E(c,'#2f6da8',0,-8,8);P(c,'#e9fbff','M2 -14 L-4 -7 L0 -7 L-2 -2 L4 -9 L0 -9Z')},
  crest(c){cord(c);P(c,'#ffd98a','M0 -8 L13 -3 Q11 11 0 16 Q-11 11 -13 -3Z');P(c,'#8c2338','M0 -4 L9 0 Q7 9 0 12 Q-7 9 -9 0Z')},
  heart(c){glow(c,0,2,21,'#ff5a3caa');P(c,'#c93422','M0 15 Q-19 1 -13 -9 Q-6 -16 0 -7 Q6 -16 13 -9 Q19 1 0 15Z');P(c,'#ff9a83','M-10 -3 Q-10 -9 -5 -9 Q-8 -6 -8 -1Z')}};
const icon=(id,dark)=>{const e=document.createElement('canvas');const k=detail?1:2;e.width=e.height=44*k;const c=e.getContext('2d');c.scale(k,k);c.translate(22,22);ICONS[id](c);if(detail)sculpted(c);if(dark){c.globalCompositeOperation='source-in';c.fillStyle='#120c22';c.fillRect(-22,-22,44,44)}return e};
const eat=food=>{Hero.eat(S,food);SFX.heal();hud()};
/* everything one tab shows: id, name, text, count, worn, and the button (go) */
const TABS={
  Items:()=>[{id:'rice',n:'Rice ball',d:`Gives back ${Hero.foodPower(S,'rice')} health.`,c:S.rice,act:'Eat',off:S.hp>=S.maxhp&&'Health is full',go:()=>eat('rice')},{id:'tea',n:'Green tea',d:`Gives back ${Hero.foodPower(S,'tea')} chi.`,c:S.tea,act:'Drink',off:S.mp>=S.maxmp&&'Chi is full',go:()=>eat('tea')}].filter(o=>o.c),
  Gear:()=>[...[...S.swords].sort().map(i=>({id:'sword'+i,n:SWORDS[i].name,d:`Sword. ${Hero.perks(SWORDS[i])}.${S.forge?` Upgrades: +${Forge.bonus(S)} attack.`:''}`,on:S.sword==i,act:'Use this sword',off:S.sword==i&&'In your hand',go:()=>Hero.useSword(S,i)})),
    ...(S.cloak?[{id:'cloak',n:CLOAK.name,d:`Cloak. ${Hero.perks(CLOAK)}.`,on:S.cloakOn,act:S.cloakOn?'Take off':'Put on',go:()=>Hero.toggleCloak(S)}]:[]),
    ...S.charms.map(k=>({id:k,n:CHARMS[k].name,d:`Charm. ${Hero.perks(CHARMS[k])}.${Modes.note(S,k)} You can wear ${Hero.charmSlots(S)==2?'two charms':'one charm'}.`,on:Hero.wornCharms(S).includes(k),act:Hero.wornCharms(S).includes(k)?'Take off':'Put on',go:()=>Hero.toggleCharm(S,k)}))],
  Loot:()=>Object.keys(DROPS).map(k=>k in S.loot?{id:k,n:DROPS[k].name,d:`Dropped by: ${FOES[k].n}. Tetsu at the forge pays ${DROPS[k].sell} gold each.`,c:S.loot[k]}:{id:k,n:'Not found yet',d:'A monster somewhere drops this. Which one?',dark:1}),
  Quests:()=>QUESTS.map(q=>{const state=Quests.state(S,q);return state=='new'||state=='locked'?{id:q.id,n:'A secret quest',d:`Someone in ${PLACES[q.home]} needs help. Look for a gold ! over their head.`,dark:1}:{id:q.id,n:q.title,on:state=='done',c:state=='done'?null:`${Quests.progress(S,q)}/${Quests.need(q)}`,d:state=='done'?`Finished! You helped ${q.name}.`:state=='ready'?`Done! Go back to ${q.name} in ${PLACES[q.home]} for your prize.`:`${q.task}. Prize: ${Quests.prize(q)}.`}})};
const PLACES={town:'your village',village:'Snowbell Village',emberfall:'Emberfall Village',hollow:'Glowmoss Village',city:'Hoshizora City'};
let closePanel=null;
const bag=()=>mode=='walk'&&scene(()=>new Promise(done=>{
  const el=$('inv'),make=(par,key,txt,f)=>{const b=document.createElement('button');b.dataset.k=key;b.textContent=txt;b.onclick=()=>{wake();f(b)};par.append(b);return b};let tab='Items',sel='';
  const c=$('me').getContext('2d'),mk=detail?1:2;c.canvas.width=110*mk;c.canvas.height=120*mk;c.scale(mk,mk);c.translate(55,112);c.scale(1.12,1.12);person(c,HERO,0,0);if(detail)sculpted(c);
  const draw=focus=>{const list=TABS[tab](),o=list.find(o=>o.id==sel)||list[0];sel=o?.id;
    $('stats').innerHTML=[['Level',S.lv],['XP',`${S.xp} / ${Level.needed(S.lv)}`],['Health',`${S.hp} / ${S.maxhp}`],['Chi',`${S.mp} / ${S.maxmp}`],['Attack',S.atk],['Defense',S.def],...Object.keys(DRILLS).filter(k=>Dojo.percent(S,k)).map(k=>[`Dojo ${DRILLS[k].word.toLowerCase()}`,`+${Dojo.percent(S,k)}%`]),['Gold',S.gold],...(S.mochi?[['Mochi level',S.mochiLv],['Mochi attack',Mochi.attack(S)]]:[])].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
    $('tabs').innerHTML=$('slots').innerHTML=$('do').innerHTML='';
    for(const t in TABS){const b=make($('tabs'),t,t,()=>{SFX.ok();tab=t;sel='';draw(t)});b.setAttribute('aria-pressed',t==tab)}
    for(const i of list){const b=make($('slots'),'s-'+i.id,'',()=>{SFX.ok();sel=i.id;draw(i.act&&!i.off?'act':'s-'+i.id)});b.setAttribute('aria-label',i.n+(i.c>1?`, ${i.c}`:'')+(i.on?tab=='Quests'?', finished':', in use':''));b.setAttribute('aria-pressed',i==o);b.append(icon(i.id,i.dark));if(i.c!=null)b.append(Object.assign(document.createElement('em'),{textContent:i.c}));if(i.on)b.append(Object.assign(document.createElement('u'),{textContent:tab=='Quests'?'Done':'On'}))}
    $('in').textContent=o?o.n:'Nothing here yet';$('id').textContent=o?o.d:'Monsters sometimes drop food, and Tetsu sells it at the forge.';
    if(o?.act)make($('do'),'act',o.off||o.act,()=>{o.go();if(tab=='Gear')SFX.perfect();hud();save();draw('act')}).disabled=!!o.off;
    (el.querySelector(`[data-k="${focus}"]:not(:disabled)`)||el.querySelector(`[data-k="s-${sel}"]`)||el.querySelector('#tabs button')).focus({preventScroll:true})};
  closePanel=()=>{closePanel=menuEl=null;el.hidden=true;done()};$('shut').onclick=()=>{SFX.ok();closePanel()};el.hidden=false;menuEl=el;draw('Items')}));
/* arrow keys in the inventory: jump to the nearest button that way */
const hop=k=>{const mid=b=>{const q=b.getBoundingClientRect();return[q.x+q.width/2,q.y+q.height/2]},a=document.activeElement,[x,y]=mid(menuEl.contains(a)?a:btns()[0]);let best,bd=1e9;for(const b of btns()){if(b==a)continue;const[p,q]=mid(b),h=k=='l'||k=='r',f=(h?p-x:q-y)*(k=='l'||k=='u'?-1:1),side=Math.abs(h?q-y:p-x),d=f+side*(h?4:.6);if(f>6&&d<bd){bd=d;best=b}}best?.focus()};

const rest=()=>{S.hp=S.maxhp;S.mp=S.maxmp;S.dead=World.afterRest(S.dead);SFX.heal();hud()};
/* shops: every item says what it costs and what happens when you buy it */
const sale=(name,price,d,buy,owned)=>({n:owned?`${name}: owned`:`${name}, ${price} gold`,d,off:owned||S.gold<price,buy:()=>{S.gold-=price;buy()}});
const riceSale=()=>sale('Rice ball',10,`+${Hero.foodPower(S,'rice')} health`,()=>S.rice++),teaSale=()=>sale('Green tea',12,`+${Hero.foodPower(S,'tea')} chi`,()=>S.tea++);
const lootSale=()=>({n:'Sell all monster loot',d:Loot.value(S)?`You get ${Loot.value(S)} gold`:'You have none',off:!Loot.value(S),buy:()=>Loot.sellAll(S)});
async function shop(who,items){for(;;){const list=items(),item=list[await talk([[who,`You have ${S.gold} gold. What do you need?`]],[...list,{n:'Leave'}])];if(!item)return;if(await item.buy()!==false){SFX.heal();hud()}}}
/* katana upgrades: Tetsu lists what he needs, then hammers three times */
async function upgradeKatana(){
  const who='Tetsu the smith',up=Forge.next(S);if(!up){await talk([[who,'This is the best blade I have ever made. There is nothing left to improve!']]);return false}
  const list=Forge.shopping(S).map(({name,have,need})=>`${name} ${Math.min(have,need)}/${need}`).join(', ');
  const i=await talk([[who,`Upgrade ${S.forge+1} of ${UPGRADES.length} gives +${up.atk} attack. I need: ${list}. It works on every katana you own!`]],[{n:'Upgrade',d:`${up.gold} gold`,off:!Forge.ready(S)},{n:'Not now'}]);if(i)return false;
  forge.on=1;for(let k=0;k<3;k++){forge.swing=0;await tween(forge,'swing',1,260);SFX.hit();forge.sparks=1;tween(forge,'sparks',0,420);if(!calm)shake=4;await wait(180)}
  Forge.upgrade(S);hud();SFX.level();await wait(350);forge.on=0;await talk([['Your katana is sharper!',`+${up.atk} attack. That is +${Forge.bonus(S)} from upgrades so far.`+(BLADE_COLORS.some(b=>b.from==S.forge)?' And look, the blade glows in a new color!':'')]]);return false}
const mochiItem=()=>{const cost=Mochi.price(S),now=Mochi.attack(S);if(cost===null)return{n:`Mochi: level ${S.mochiLv}`,d:'The strongest cat ever',off:1};
  return{n:`Train Mochi to level ${S.mochiLv+1}`,d:`${cost} gold. Scratch ${now} to ${Mochi.attack({...S,mochiLv:S.mochiLv+1})}`,off:S.gold<cost,buy:async()=>{Mochi.train(S);SFX.level();hud();await talk([['Nekomi the cat trainer',oneOf(['Swish! Swish! Look at those claws!','She climbed the whole wisteria tree in two seconds!','She beat me at staring. Nobody beats me at staring!'])],['Mochi',`Meow! Mochi is level ${S.mochiLv} now. Her scratch went from ${now} to ${Mochi.attack(S)}.`]])}}};
const forgeItem=()=>{const up=Forge.next(S);return{n:up?`Upgrade katana (${S.forge}/${UPGRADES.length})`:'Katana: finished',d:up?Forge.ready(S)?`Ready! +${up.atk} attack`:'Uses monster loot':'The best blade',buy:upgradeKatana}};
/* what people in Snowbell Village say, before and after the yeti */
const oneOf=lines=>lines[R()*lines.length|0];
const VILLAGERS={
  starstone(){if(!S.wonDeep)return[['The star stone','It is cold and gray. People say a piece of the First Star lived inside it, until something in the dark ate the light.']];SFX.level();return[['The star stone','Ting... ting... It shines like a real star, and all the caves can see it again.']]},
  tama:()=>S.wonDeep?[['Grandma Tama','You did it! I was a little girl the last time I saw our star shine. Thank you, child from above.']]:[['Grandma Tama','Oh my! Somebody fell from the sky again! Well, the last one was a turnip. Welcome to Glowmoss Village!'],['Grandma Tama','We live under the world, where the sun cannot find us. Our star gave us light, until IT came and ate it.'],['Grandma Tama',S.lv<FOES.below.best?`We call it THE ONE BELOW THE WORLD. It is a monster of level ${FOES.below.best}. Rest in our cave houses, train in our dojo, and be careful out there!`:'You still have so much light inside you. Go to the far east, and give us back our star!']],
  pip:()=>[['Pip',S.wonDeep?'The star is back! Is the sun even BIGGER than that? No way!':oneOf(['This is Button. He is a Glow Beetle, but a nice one. He eats socks.','Whisper flowers say whatever they heard last. I taught one to burp!','There is a sword that shines like a star, up in the north, near the waterfall. Crystal Spiders guard it.'])]],
  nagi:()=>[['Nagi the fisher',S.wonDeep?'I can see the fish now! They are uglier than I thought. I love them.':oneOf(['The water glows because the fish are proud of themselves. That is my idea, anyway.','Two blue springs are hidden in the Underground. One drink and you feel brand new.','Lost in the dark? Follow the path in the middle. It always goes east.'])]],
  oboro:()=>[['Oboro the guard',S.wonDeep?'The dark is just dark now. Nothing is looking back at me. It is lovely.':S.lv<62?'Beetles and mushrooms live close to the gate. Start with those. Lightning attacks hurt the water monsters!':S.lv<FOES.below.best?'The far caves are for strong ninjas only: Stone Guardians in the south, Crystal Golems everywhere. Guard when they wind up!':'You are ready. When IT turns off the light, do not panic. Count to three, then block!']],
  sumi:()=>[['Auntie Sumi',S.wonDeep?'We are having a star party tonight! You are the guest of honor.':oneOf(['A visitor! Sit, sit! Have some mushroom stew. Yes, it is supposed to glow.','We dug this house ourselves. If you want a bigger kitchen, you just keep digging.','People up there have a SKY? With nothing on top? That sounds dangerous.'])]],
  dot:()=>[['Dot',S.wonDeep?'I drew you! You are the one with the big sword and the big smile.':oneOf(['I am not scared of the dark. The dark is scared of ME.','Did it hurt when you fell? You made a REALLY big noise!','Mama says do not feed the Moon Slimes. I did. Now there are two.'])]],
  lightgate:()=>[['Cracked wall',World.caveOpen(S)?'The wall fell down when the last boss did. Warm light shines out of a cave behind it.':'There is a thin line of light in the crack. Something is behind this wall!']],
  oldtree:()=>[['The oldest tree','The sign says: GREAT WISTERIA. MORE THAN 500 YEARS OLD. Wait... this is the tree from your village!'],['The oldest tree','Somebody carved a tiny ninja and a cat into the bark. So this city is your home, a very long time from now.']],
  aoi:()=>[['Aoi from the station',oneOf(['Welcome to Hoshizora! It means starry sky. An old story says that a ninja brought our star back, long ago.','The green train comes by every few seconds. It has not been late since 1964!','Is that a real katana? Please keep it in its sheath on the train.'])]],
  haru:()=>[['Haru the ramen cook',oneOf(['One bowl of ramen for the ninja! Extra egg, extra noodles, extra everything!','My family has cooked here forever. Our first recipe was mushroom stew that GLOWS. Can you believe it?','Slurp as loud as you can. That is how I know you like it!'])]],
  riku:()=>[['Riku',oneOf(['Your costume is the best one I have EVER seen! Did you make it yourself?','There is a game about a ninja and a cat in the arcade. The last boss is SO hard.','I pressed perfect ten times in a row! Bet you cannot do that.'])]],
  sora:()=>[['Sora',oneOf(['Say cheese! This photo will get so many hearts.','That old tree is my favorite place. In spring it feels like the petals are dancing.','A rope comes out of that manhole in the park. The city says nobody put it there. Spooky!'])]],
  mori:()=>[['Officer Mori',oneOf(['The cars here always stop for people. But look left and right anyway!','No running on the crossing, please. Yes, ninjas too.','Somebody called about a person with a sword and a cat. You look nice, so carry on.'])]],
  deepgate:()=>[['Rocky gate',World.deepOpen(S)?'The rocks have crumbled. Behind them is a quiet little path. It is almost too quiet.':'Big rocks block the way. The heat of Infernos glued them together.']],
  deepsign:()=>[['Scratched sign',S.wonDeep?'Somebody drew a big star over the warning.':`TURN BACK! ${FOES.below.n} waits in the dark. Do not go on below level ${FOES.below.best}! You are level ${S.lv}. If the light goes out: count 1, 2, 3, then BLOCK.`]],
  phoenix(){if(!S.wonFire)return[['The stone phoenix','It is cold and gray. People say its fire protected the whole mountain, until Infernos stole it.']];SFX.level();return[['The great phoenix','FWOOOSH! Warm golden fire dances over its wings. It looks happy.']]},
  homura:()=>S.wonFire?[['Chief Homura','You beat Infernos, and our phoenix burns again! We will tell this story around every fire, forever.']]:[['Chief Homura','Welcome to Emberfall Village! Mind your toes, the lava is hot.'],['Chief Homura','Infernos, the king of the volcanoes, stole the fire of our phoenix. Now the lava gets higher every day.'],['Chief Homura',S.lv<FOES.infernos.best?`Infernos is a monster of level ${FOES.infernos.best}. Train in our dojo and out in the volcanoes first!`:'You burn brighter than any lava. Go and bring back our fire!']],
  hibi:()=>[['Hibi',S.wonFire?'Mister Toasty did a backflip when Infernos lost!':oneOf(['This is Mister Toasty. He only burns things by accident!','I can hold my breath longer than a bat can fly. I checked.','There is a sword in the north-east of the volcanoes. A DRAGON sword!'])]],
  kaji:()=>[['Kaji the cook',S.wonFire?'Phoenix fire makes the best grilled fish. Try some!':oneOf(['I cook on lava. It takes two seconds. Sometimes one.','There is a chi orb in the middle of the volcanoes. Touch it, and you feel brand new for free!','Tetsu in the wisteria village can use volcano loot to make your katana even better.'])]],
  rin:()=>[['Rin the guard',S.wonFire?'It is quiet out there. I miss yelling at the crabs.':S.lv<32?'Fire Imps and Ash Bats live close by. Start with those!':S.lv<FOES.infernos.best?'Obsidian Samurai guard the north, and Magma Golems guard the south. Guard when they wind up!':'You are ready for Infernos. Go get him!']],
  firesign:()=>[['Burnt sign',S.wonFire?'Somebody wrote: INFERNOS WAS HERE. NOT ANYMORE!':`DANGER! Infernos ahead. Do not enter below level ${FOES.infernos.best}, and train in all the dojos first! You are level ${S.lv}. Ice attacks hurt fire monsters the most.`]],
  firegate:()=>[['Smoking gate',World.fireOpen(S)?'The rocks have melted away. Hot wind blows from the volcanoes.':'Hot rocks block the way. Something big and furry is guarding this place...']],
  bell(){if(!S.wonSnow)return[['The great Snowbell','It is frozen solid. People say its song keeps the mountains safe.']];SFX.level();return[['The great Snowbell','DONNNG! The ice is gone, and the bell sings over the mountains again.']]},
  chief:()=>S.wonSnow?[['Chief Yuki','You beat the yeti, and our bell is singing again! This village will never forget you.']]:[['Chief Yuki','Welcome to Snowbell Village, traveler! It has been so long since anybody came through that gate.'],['Chief Yuki','A yeti sleeps in the far east. Its cold breath froze our great bell, and now monsters are everywhere.'],['Chief Yuki',S.lv<FOES.yeti.best?`Train in the mountains until you are level ${FOES.yeti.best}. Then set our bell free!`:'You look strong enough. Please, set our bell free!']],
  pon:()=>[['Pon',S.wonSnow?'I made a snow yeti! It is nicer than the real one.':oneOf(['This is Mister Carrot. He is a NICE snowman. Please do not hit him!','There are tunnels under the big mountains! I am not allowed in. You are so lucky.','Aiko has a camp just past the east gate. She tells the best scary stories.'])]],
  fisher:()=>[['Taro the fisher',S.wonSnow?'The fish came back! I think they like the bell.':oneOf(['Shhh. The fish are sleeping. So was I.','Goro sells a Snowbell charm. My cousin wore one and a wolf only bit half of him.','The hot spring in the middle of the mountains heals you for free. Do not fish in it. I tried.'])]],
  guard:()=>[['Ren the guard',S.wonSnow?'No monsters at the gate today. I might take a nap!':S.lv<13?'Ice Hares and snowmen live close by. Start with those, and stay away from the golems!':S.lv<FOES.yeti.best?'You are getting strong! Snow Ladies guard a sword in the north-east.':'You are ready for the yeti. Go get it!']]};
async function inn(who,hello,morning){if(await talk([[who,hello]],[{n:'Rest',d:'Full health and chi'},{n:'Not now'}]))return;rest();await talk([[who,morning]])}
/* gives back true if the talk was all about the quest */
async function questTalk(who){const q=Quests.from(who),state=q&&Quests.state(S,q);
  if(state=='doing')await talk([[q.name,`${q.wait} (${Quests.progress(S,q)} of ${Quests.need(q)})`]]);
  if(state=='ready'){Quests.finish(S,q);SFX.level();hud();await talk([[q.name,q.thanks],['Quest finished!',`You get ${Quests.prize(q)}!`]]);return true}
  if(state=='new'&&await talk([[q.name,q.ask]],[{n:"I'll help!",d:q.task},{n:'Not now'}])==0){Quests.accept(S,q);SFX.perfect();await talk([['New side quest!',`${q.task}. You can see all your quests in the inventory.`]]);return true}}
/* a lost thing that lies on the map until you pick it up */
const lostThing=q=>({id:'find',quest:q,x:q.x,y:q.y,verb:'Pick up',glow:()=>1,draw:c=>{E(c,'#0003',0,0,14,4);c.translate(0,-20-(calm?0:Math.sin(now*3)*3));ICONS[q.id](c)}});
const questMark=(c,mark)=>{c.save();c.translate(0,-98-(calm?0:Math.abs(Math.sin(now*3))*5));E(c,'#1b1430',0,0,13);E(c,'#ffd23f',0,0,11);c.fillStyle='#1b1430';c.font='700 18px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.fillText(mark,0,6);c.restore()};
async function use(o){
  if(o.say)return talk(o.say());
  if(o.id=='find'){const q=o.quest;things=things.filter(t=>t!=o);Quests.find(S,q);SFX.perfect();return talk([['You found it!',q.found],['Side quest',`Bring it back to ${q.name}.`]])}
  if(await questTalk(o.id))return;
  if(o.id=='elder'){
    if(S.won){const news=S.wonDeep?'You even brought light to the world below! You are the greatest ninja who ever lived.':S.wonFire?'The oni, the yeti AND Infernos! But my old bones feel the ground shaking. There is a quiet path behind the lair of Infernos. Be careful where you step.':S.wonSnow?"You beat the oni AND the yeti! But I smell smoke. A path to the volcanoes has opened behind the yeti's cave.":World.snowOpen(S)?"You did it, young one! And I feel a cold wind from behind the oni's lair. A path to the Snowy Mountains is open.":`You did it, young one. Look how the wisteria glows! Train until level ${SNOW_LEVEL}, and a frozen path will open behind the oni's lair.`;
      if(!S.seenSnow)return talk([['Elder Fuji',news]]);
      const trips=[['Snowbell Village','village'],...(S.seenFire?[['Emberfall Village','emberfall']]:[]),...(S.seenDeep?[['Glowmoss Village','hollow']]:[]),...(S.seenCity?[['Hoshizora City','city']]:[])],i=await talk([['Elder Fuji',news+' My old magic can send you far away. Where do you want to go?']],[...trips.map(([n])=>({n})),{n:'Not now'}]);
      if(trips[i]){SFX.poof();const[,to]=trips[i];enter(to,...(to=='city'?[18.600,15.400]:[12.5,10]))}return}
    if(!S.quest){await talk([['Elder Fuji','Ah, you are awake. Listen well. Kurogane the oni has moved into our bamboo grove.'],['Elder Fuji','He put out the three stone lanterns and sealed himself behind a gate. Monsters follow him.'],['Elder Fuji','Light all three lanterns and the gate will open. Every win gives you XP, and tougher monsters teach you more.'],['Elder Fuji','In battle, press Space or tap to stop the ring. To hit, stop it between the two green circles. Outside them, you miss! The white circle in the middle is a perfect hit.'],['Elder Fuji','When a monster attacks, stop the ring on the white circle to block.'],['Elder Fuji','And do not go alone. Mochi the cat naps by the pond. Pet her, and she may come with you!']]);S.quest=1;return}
    return talk([['Elder Fuji',S.lit.length<3?`${S.lit.length} of 3 lanterns are burning. Go through the red gate to the east.`:'All the lanterns burn! When Kurogane raises his club, guard. Remember that.']])}
  if(o.id=='nekomi')return S.mochi?shop('Nekomi the cat trainer',()=>[mochiItem()]):talk([['Nekomi the cat trainer','Meow! I mean, hello! I train cats to fight like tigers.'],['Nekomi the cat trainer',S.quest?'See the cat by the pond? Pet her, then bring her to me!':'Talk to the elder first. Then make friends with the cat by the pond!']]);
  if(o.id=='smith')return shop('Tetsu the smith',()=>[riceSale(),teaSale(),sale('Steel katana',60,'+6 attack',()=>Hero.useSword(S,1),S.swords.length>1),sale('Shadow cloak',50,'+5 defense',()=>{S.cloak=1;Hero.toggleCloak(S)},S.cloak),lootSale(),forgeItem()]);
  if(o.id=='goro')return shop('Goro',()=>[riceSale(),teaSale(),sale('Snowbell charm',SNOWBELL_PRICE,Hero.perks(CHARMS.snowbell),()=>S.charms.push('snowbell'),S.charms.includes('snowbell')),lootSale()]);
  if(o.id=='door'){SFX.ok();return enter(o.to,6.5,8.5)}
  if(o.id=='dreamer')return meditate(o);
  if(o.id=='master')return talkToMaster(o);
  if(o.id=='drill')return drill(o.stat);
  if(o.id=='starstone'&&S.wonDeep){const i=await talk([...VILLAGERS.starstone(),['The star stone','You can see your last fight inside the light. Do you want to watch it again?']],[{n:'Watch it again'},{n:'Not now'}]);if(i==0)await finale();return}
  if(o.id in VILLAGERS)return talk(VILLAGERS[o.id]());
  if(o.id=='mei')return inn('Mei','Welcome to the Snowbell Inn! Warm beds and hot soup, all free for brave ninjas. The monsters come back while you sleep.','You snored so loud that snow fell off the roof!');
  if(o.id=='akari')return inn('Akari','Welcome to the Ember Inn! The floor is always warm here. Rest for free, but the monsters come back while you sleep.','Good morning! I toasted your socks for you.');
  if(o.id=='kazan')return shop('Kazan',()=>[riceSale(),teaSale(),sale('Phoenix charm',PHOENIX_PRICE,Hero.perks(CHARMS.phoenix),()=>S.charms.push('phoenix'),S.charms.includes('phoenix')),lootSale()]);
  if(o.id=='mosu')return inn('Mosu','Welcome to the Moss Inn! Our beds are real moss, so please do not water them. Rest for free, but the monsters come back while you sleep.','Good morning! Or good night. Down here, nobody knows.');
  if(o.id=='sabi')return shop('Sabi',()=>[riceSale(),teaSale(),sale('Moss charm',MOSS_PRICE,Hero.perks(CHARMS.moss),()=>S.charms.push('moss'),S.charms.includes('moss')),sale('Extra charm slot',CHARM_SLOT_PRICE,'Wear 2 charms! Only one per ninja',()=>S.charmSlot=1,S.charmSlot),lootSale()]);
  if(o.id=='yui')return inn('Yui','Welcome to the Hoshizora Hotel! Heroes sleep for free. The monsters in the old worlds come back while you sleep.','Good morning! Your cat ordered breakfast. Twice.');
  if(o.id=='ken')return shop('Ken',()=>[riceSale(),teaSale(),sale('Neon charm',NEON_PRICE,Hero.perks(CHARMS.neon),()=>S.charms.push('neon'),S.charms.includes('neon')),lootSale()]);
  if(o.id=='vending'){const i=await talk([['Vending machine','Bzzzt! It glows in the dark and hums a little song.']],[{n:'Green tea, 10 gold',d:'Ice cold!',off:S.gold<10},{n:'Not now'}]);if(i)return;S.gold-=10;S.tea++;SFX.ok();note(140,.12,.16,'square',.08,70);hud();return talk([['Vending machine','CLONK! A can of green tea falls out.']])}
  if(o.id=='skyrope')return climbUp();if(o.id=='manhole')return backDown();
  if(o.id=='rope')return climbDown();
  if(o.id=='lift'){const ways=[['The volcanoes','volcano',45,15],['Your village','town',12.5,10]],way=ways[await talk([['Old lift','A basket on a very long rope. A sign says: PULL TWICE TO GO UP.']],[...ways.map(([n])=>({n})),{n:'Not now'}])];if(way){SFX.poof();enter(...way.slice(1))}return}
  if(o.id=='tea'){const i=await talk([['Hana',"Welcome! Rest here for free. But monsters come back while you sleep, so you can train on them again."]],[{n:'Rest',d:'Full health and chi'},{n:'Not now'}]);if(!i){rest();await talk([['Hana','Good as new. Be careful out there!']])}return}
  if(o.id=='aiko'){const i=await talk([['Aiko',S.wonSnow?'You beat the yeti! Tell Kenji I will be home for dinner.':'I am Aiko, Kenji\'s big sister! I am watching the yeti for Snowbell Village. Warm up by my fire. The monsters come back while you sleep.']],[{n:'Rest',d:'Full health and chi'},{n:'Go home',d:'A shortcut to the wisteria'},{n:'Not now'}]);
    if(i==0){rest();return talk([['Aiko',['The Frost katana is in the north-east. Two Snow Ladies guard it!','A hot spring in the middle of the mountains heals you for free.',`Do not fight the yeti before level ${FOES.yeti.best}. I tried. It sat on me.`][R()*3|0]]])}
    if(i==1){SFX.poof();enter('town',12.5,9.6)}return}
  if(o.id=='sign')return talk([['Old sign',S.wonSnow?'Someone scratched out DANGER and wrote: THE YETI IS GONE!':`DANGER! Yeti ahead. Do not enter below level ${FOES.yeti.best}, and train in the dojos first! You are level ${S.lv}.`]]);
  if(o.id=='pass')return talk([['Frozen gate',World.snowOpen(S)?'The ice has melted. A cold wind blows from the Snowy Mountains.':S.won?`Thick ice blocks the way. It will melt for a ninja of level ${SNOW_LEVEL}.`:'Thick ice blocks the way. Something big is standing in front of it...']]);
  if(o.id=='kid')return talk([['Kenji',S.wonSnow?'You saved my sister! You are the coolest ninja EVER!':S.won?'You beat a real ONI?! My sister Aiko went to the Snowy Mountains and never came back. Can you find her?':['I heard there is a legendary sword in the south-east of the grove. A captain guards it!','If a monster winds up a big attack, pick Guard. My sister taught me that.','A blue spring in the grove heals you for free. I drank it once. I burped for an hour.','Monsters sometimes drop lucky charms! Put one on in your inventory.','Monsters cannot see behind them. Sneak up from the back and you get a free hit!','If an angry monster catches you, it hits first. Run, or get ready to block!'][R()*6|0]]]);
  if(o.id=='cat'){SFX.perfect();if(!Mochi.join(S))return talk([['Mochi','Purrrrr. Mochi looks over at the elder. Maybe he needs your help.']]);
    things=things.filter(t=>t!=o);trail=[{x:o.x,y:o.y},{x:S.x,y:S.y}];SFX.level();return talk([['Mochi','Purrrrr! Mochi rubs against your leg. She wants to come with you!'],['Mochi joined your team!',`She scratches after your turn, and harder if you hit a perfect press. From level ${MOCHI.purrLevel} she can purr to heal you.`]])}
  if(o.id=='chiorb'){S.hp=S.maxhp;S.mp=S.maxmp;SFX.heal();hud();return talk([['Chi orb','Vmmm... Warm blue light flows into your hands. Your health and chi are full.']])}
  if(o.id=='spring'){S.hp=S.maxhp;S.mp=S.maxmp;SFX.heal();hud();return talk([[S.map=='snow'?'Hot spring':'Blue spring',S.map=='snow'?'Warm, bubbly water. Your health and chi are full.':'Cool, sweet water. Your health and chi are full.']])}
  if(o.id=='gate')return talk([['Sealed gate',S.lit.length<3?`A paper seal holds it shut. ${3-S.lit.length} stone lantern${S.lit.length==2?' is':'s are'} still dark.`:'The seal has burned away. You can hear heavy breathing beyond.']]);
  if('lan'in o){if(S.lit.includes(o.lan))return talk([['Stone lantern','It burns with a warm, steady light.']]);S.lit.push(o.lan);SFX.level();hud();return talk([['Stone lantern',S.lit.length<3?`Fire leaps up! ${S.lit.length} of 3 lanterns burn.`:'The last flame rises. Far to the east, a seal burns away and a gate swings open!']])}
  if(o.loot){if(S.open.includes(o.ci))return talk([['Chest','Empty.']]);S.open.push(o.ci);SFX.perfect();const m={rice2:()=>(S.rice+=2,'Two rice balls!'),tea2:()=>(S.tea+=2,'Two cups of green tea, still warm somehow.'),gold:()=>(S.gold+=40,'40 gold!'),sword:()=>(Hero.useSword(S,2),'The Moonlight katana! Your attack goes way up.'),meal:()=>(S.rice+=4,S.tea+=3,'A big lunch box! Four rice balls and three green teas.'),gold2:()=>(S.gold+=300,'300 gold!'),gold3:()=>(S.gold+=1000,'1000 gold!'),gold4:()=>(S.gold+=5000,'5000 gold! Your pockets are SO heavy.'),meal2:()=>(S.rice+=8,S.tea+=6,'A giant picnic! Eight rice balls and six green teas.'),sword5:()=>(Hero.useSword(S,5),'The Starlight katana! A little piece of the First Star shines inside it.'),sword4:()=>(Hero.useSword(S,4),'The Dragon katana! It roars a little when you swing it.'),sword3:()=>(Hero.useSword(S,3),'The Frost katana! It is so cold that it smokes.')}[o.loot]();hud();return talk([['Chest',m]])}
}

/* ---------- battle ---------- */
const say=t=>$('log').textContent=t;
const pop=(who,txt,col='#fff',big)=>B.pops.push({who,txt,col,big,t:0});
const burst=(who,col,n=14)=>{for(let i=0;i<n;i++){const a=R()*TAU,v=60+R()*200;B.fx.push({who,x:0,y:-34,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,t:.5+R()*.4,col})}};
/* the ring closes in until you press; gives back the grade from Timing */
async function ring(who,ms){const kind=who=='foe'?'attack':'block',end=Timing.END[kind];B.ring={who,v:1};const r=B.ring;let hit=null;
  await Promise.race([tween(r,'v',end,ms*opt('timing')*(1-end)),onPress().then(()=>hit=r.v)]);press=null;B.ring=null;return Timing[kind](hit)}
/* start the sword cuts for this hit, and give back how long they take in ms */
function showCuts(kind,grade){const plan=Cuts.plan(kind,grade,Modes.active(B.form)?.aura);B.cuts.push(...plan);for(const c of plan)SFX.cut(c.wait);B.swing=0;tween(B,'swing',1,170);return Cuts.length(plan)*1000}
async function miss(){say('Miss!');pop('foe','Miss!','#c9c4d8');SFX.miss();await wait(350);await tween(B,'hx',0,200)}
async function strike(m,ms=820,anim='slash',element){const strong=Elements.beats(element,B.f.element);const q=await ring('foe',ms);tween(B,'hx',1,110);await wait(110);const cutTime=showCuts(anim,q);if(!q)return miss();const crit=q==2,d=Combat.damage(S.atk*Modes.power(B.form),B.f.def,m*ATTACK_POWER[q]*Elements.boost(element,B.f.element));B.hp=Math.max(0,B.hp-d);if(crit){S.perf++;B.perfect=true;SFX.perfect()}SFX.hit();B.ff=1;tween(B,'ff',0,260);if(!calm)shake=crit?9:4;burst('foe',crit?'#ffe14d':'#c8abf7',crit?26:12);pop('foe',d,crit?'#ffe14d':'#fff',crit);if(strong)burst('foe',ELEMENTS[element].color,18);if(crit||strong)say([crit&&'Perfect!',strong&&'Super strong! '+Elements.why(element,B.f.element)].filter(Boolean).join(' '));hud();await wait(Math.max(150,cutTime-120));await tween(B,'hx',0,200)}
/* petals, snow or sparks that spin around someone */
const SWIRLS={petal:['hero','#ffb3d4'],storm:['foe','#c8abf7'],frost:['foe','#bfe8ff'],flame:['foe','#ff9b3c'],bolt:['hero','#ffe14d'],phoenix:['foe','#ff6b2a']};
const swirl=(who,col)=>{if(calm)return;B.swirl={who,col,v:0};tween(B.swirl,'v',1,1300)};
async function callClones(){SFX.poof();CLONES.forEach(()=>burst('hero','#c9c4d8',9));await tween(B,'clones',1,350)}
async function dropClones(){SFX.poof();burst('hero','#c9c4d8',26);await tween(B,'clones',0,250)}
/* you get hurt. q is how well you blocked */
function hurt(m,q){const d=Math.max(1,Math.round(Combat.damage(B.f.atk*opt('difficulty'),S.def,m)*[1,.6,.2][q]*(B.guard?.4:1)));S.hp=Math.max(0,S.hp-d);if(q==2){S.perf++;SFX.perfect();burst('hero','#7cc8ff',18)}else{SFX.hurt();B.hf=1;tween(B,'hf',0,260);if(!calm)shake=6}pop('hero',d,q==2?'#7cc8ff':'#ff8a7a');hud()}
async function foeHit(m,ms){const q=await ring('hero',ms);tween(B,'ex',1,120);await wait(120);hurt(m,q);say(q==2?'Perfect block! You strike back.':q?'Blocked some of it.':'Ouch!');hud();await wait(160);await tween(B,'ex',0,200);
  if(q==2&&S.hp>0){const c=Combat.damage(S.atk*Modes.power(B.form),B.f.def,.4);B.hp=Math.max(0,B.hp-c);pop('foe',c,'#7cc8ff');B.ff=1;tween(B,'ff',0,200);SFX.hit();hud();await wait(260)}return q}
/* ---------- special moves of the bosses ---------- */
const SPECIAL={
  async spin({power,speed}){B.spin=1;for(const ms of speed)if(S.hp>0&&B.hp>0)await foeHit(power,ms);B.spin=0},
  /* the light goes out, so you cannot see the ring. Three beats, and then you block */
  async dark({power,speed}){SFX.poof();await tween(B,'dark',1,500);for(const ms of speed){if(S.hp<=0||B.hp<=0)break;const beatTime=ms*opt('timing')/4;(async()=>{for(const n of[1,2,3]){await wait(beatTime);if(!B?.ring)return;note(330+n*70,0,.16,'square',.07);pop('hero',n,'#ffe9a0',1)}})();await foeHit(power,ms)}await tween(B,'dark',0,400)},
  async freeze({power,speed}){swirl('foe','#bfe8ff');burst('foe','#dff3ff',40);const q=await foeHit(power,speed);if(S.hp<=0||!Moves.freezes(q))return;B.frozen=1;SFX.miss();burst('hero','#bfe8ff',30);say('You are frozen solid!');await wait(900)},
  async rain({power,speed,waves}){let hits=0;B.dodge={lane:Moves.MIDDLE,x:0,wave:[],v:0};say(touch?'Tap the left or right side to jump away from the lava!':'Press the left and right arrows to jump away from the lava!');await wait(1500);
    for(const wave of Moves.rain(waves)){B.dodge.wave=wave;B.dodge.v=0;await tween(B.dodge,'v',1,speed*opt('timing'));if(!calm)shake=7;SFX.hit();if(wave.includes(B.dodge.lane)){hits++;hurt(power,0);say('Ouch! Hot!')}else{pop('hero','Dodged!','#9cf0a8');say('Nice dodge!')}B.dodge.wave=[];await wait(260);if(S.hp<=0)break}
    if(!hits)say('You dodged everything!');await wait(400);B.dodge=null}};
const sidestep=way=>{const lane=Moves.step(B.dodge.lane,way);if(lane!=B.dodge.lane){B.dodge.lane=lane;SFX.ok()}};
async function special(F){const move=BOSS_MOVES[F.move];say(`${F.n} uses ${move.name}! ${move.hint}`);SFX.lose();if(!calm)shake=12;await wait(1300);await SPECIAL[F.move](move)}
/* frozen ninjas lose their turn; gives back if that happened */
async function thaw(){if(!B.frozen)return false;say('You are stuck in the ice! You lose this turn.');await wait(1200);B.frozen=0;SFX.hit();burst('hero','#dff3ff',30);return true}
/* a friend from your server hits the monster too */
async function helperTurn(h){say(`${h.name} helps you!`);await tween(h,'go',1,200);const d=Combat.damage(S.atk*HELP.power,B.f.def,1);B.hp=Math.max(0,B.hp-d);SFX.hit();B.ff=1;tween(B,'ff',0,200);pop('foe',d,'#9cf0a8');burst('foe','#9cf0a8',12);hud();await wait(140);await tween(h,'go',0,220)}
async function mochiTurn(){
  const {move,amount}=Mochi.act(S,{perfect:B.perfect,foeDef:B.f.def,rest:B.rest});B.rest=Math.max(0,B.rest-1);await wait(150);
  if(move=='purr'){B.rest=MOCHI.purrRest;S.hp=Math.min(S.maxhp,S.hp+amount);say('Mochi purrs. You feel better!');SFX.heal();pop('hero','+'+amount,'#9cf0a8');burst('hero','#ff8fa3',16);hud();return wait(600)}
  say(B.perfect?'Mochi joins in with a super scratch!':'Mochi scratches!');await tween(B,'cx',1,200);B.hp=Math.max(0,B.hp-amount);SFX.hit();B.ff=1;tween(B,'ff',0,200);pop('foe',amount,'#ffb36b',B.perfect);burst('foe','#f08a3c',B.perfect?16:8);hud();await wait(120);await tween(B,'cx',0,220)}
/* these end a fight and say how it went */
async function foeFalls(){const F=B.f;say(`${F.n} is defeated!`);SFX.heal();burst('foe','#e9dbff',50);await tween(B,'die',1,F.boss?1600:700);return'win'}
async function heroFalls(){say('Everything fades to purple...');SFX.lose();await wait(1600);return'lose'}
const outcome=async()=>S.hp<=0?heroFalls():B.hp<=0?foeFalls():'';
/* the free first hit, for whoever surprised the other */
async function firstHit(opening){
  if(opening=='sneak'){say('Sneak attack! Free hit!');SFX.perfect();await wait(700);await strike(FIRST_HIT.sneak)}
  if(opening=='caught'){say(`${B.f.n} caught you! It hits first!`);SFX.spot();await wait(700);await foeHit(FIRST_HIT.caught,1000)}
  return outcome()}
const modeButtons=mode=>mode?[{n:mode.you,d:`Turns left: ${B.form.left}`,off:1}]:Modes.worn(S).map(mode=>{const{name,attack}=Modes.formOf(S,mode);return{n:name,d:B.form.rest?`Resting. Ready in ${Cooldown.words(B.form.rest)}`:`Attack x${attack}, no guard. Mastery ${Modes.mastery(S,mode)}/${MASTERY.max}`,off:B.form.rest}});
async function changeInto(chosen){const{mode,unlocked}=Modes.practice(S,chosen),mastery=Modes.mastery(S,chosen);
  if(unlocked){say(`Mastery ${MASTERY.max}! Something inside you wakes up...`);rumble(12);for(const color of mode.aura.sparks)burst('hero',color,20);await wait(1500)}
  Modes.transform(B.form,mode);say(mode.shout);SFX.lose();SFX.level();if(!calm)shake=unlocked?24:14;B.air=0;if(mode.air)tween(B,'air',1,900);
  for(const color of mode.aura.sparks)burst('hero',color,unlocked?60:30);if(unlocked)pop('hero','True form!','#ffe14d');else if(mode==chosen)pop('hero',`Mastery ${mastery}/${MASTERY.max}`,'#ffe14d');await wait(unlocked?2000:1100)}
const newFight=F=>({f:F,hp:F.hp,hx:0,ex:0,hf:0,ff:0,pops:[],fx:[],ring:null,guard:0,die:0,in:0,turn:0,wind:0,cx:0,perfect:false,rest:0,form:Modes.start(),cuts:[],clones:0,ghosts:{},swirl:null,spin:0,frozen:0,dark:0,dodge:null,helpers:[],resting:{},air:0,film:null});
const skillNote=(j,F)=>{const left=Cooldown.left(B.resting,j),rest=Cooldown.of(j);if(left)return`Resting. Ready in ${Cooldown.words(left)}`;
  return`${j.mp} chi${rest?`, rests ${Cooldown.words(rest)}`:''}. ${Elements.beats(j.element,F.element)?'Super strong! '+Elements.why(j.element,F.element):j.d}`};
async function battle(F,opening='normal'){
  mode='battle';B=newFight(F);const kind=ELEMENTS[F.element];$('fe').textContent=kind?kind.name:'';$('fe').style.background=kind?kind.color:'';B.helpers=F.dream?[]:Friends.near(Online.friends(),S).map(f=>({name:f.name,person:Look.toPerson(f.look),go:0}));$('fight').hidden=$('foe').hidden=false;$('goal').hidden=true;$('cmd').innerHTML='';hud();say(F.dream?`${F.n} appears in your mind!`:`${F.n} blocks your path!`);show();
  await tween(B,'in',1,500);await wait(500);let end=await firstHit(opening);
  while(!end){
    B.guard=0;B.perfect=false;Cooldown.nextTurn(B.resting);const frozen=await thaw();let acted=frozen;
    while(!acted){say(B.wind?`${F.n} is winding up a huge attack! Guard!`:'What will you do?');
      const mode=Modes.active(B.form),modes=Modes.ready(S,B.form),a=await menu($('cmd'),[{n:'Slash',d:'Gives back 2 chi'},{n:'Jutsu',d:'Special moves'},mode?{n:'No guard',d:mode.mood,off:1}:{n:'Guard',d:'Block, +4 chi'},{n:'Item',d:`${S.rice} rice, ${S.tea} tea`},F.dream?{n:'Wake up',d:'End the dream'}:{n:'Escape',d:F.boss?'No escape!':'Smoke bomb',off:F.boss},...modeButtons(mode)]);
      if(a>4){await changeInto(modes[a-5]);continue}
      if(a==0){say('Stop the ring between the two green circles!');await strike(1);S.mp=Math.min(S.maxmp,S.mp+2);acted=1}
      if(a==1){const l=JUTSU.filter(j=>j.lv<=S.lv);say('Choose a jutsu.');const i=await menu($('cmd'),[...l.map(j=>({n:j.n,d:skillNote(j,F),off:S.mp<j.mp||Cooldown.left(B.resting,j)>0,strong:Elements.beats(j.element,F.element)})),{n:'Back'}]);const j=l[i];if(!j)continue;S.mp-=j.mp;Cooldown.use(B.resting,j);say(j.n+'!');hud();await skillFilm(j);B.jut=1;tween(B,'jut',0,900);
        if(j.heal){const h=Math.min(S.maxhp-S.hp,Math.round(S.maxhp*j.heal));S.hp+=h;SFX.heal();pop('hero','+'+h,'#9cf0a8');burst('hero','#9cf0a8',20);swirl('hero','#9cf0a8');await wait(900)}
        else{if(j.anim=='clones')await callClones();else swirl(...SWIRLS[j.anim]);for(let k=0;k<j.hits&&B.hp>0;k++)await strike(j.m,j.hits>1?560:820,j.anim,j.element);if(B.clones)await dropClones()}acted=1}
      if(a==2){B.guard=1;S.mp=Math.min(S.maxmp,S.mp+4);say('You brace yourself.');SFX.ok();await wait(500);acted=1}
      if(a==3){say('Which item?');const i=await menu($('cmd'),[{n:'Rice ball',d:`+${Hero.foodPower(S,'rice')} health`,off:!S.rice},{n:'Green tea',d:`+${Hero.foodPower(S,'tea')} chi`,off:!S.tea},{n:'Back'}]);if(i==2)continue;const food=i?'tea':'rice';eat(food);pop('hero',`+${Hero.foodPower(S,food)}${i?' chi':''}`,'#9cf0a8');await wait(600);acted=1}
      if(a==4){say(F.dream?'You open your eyes...':'Poof! You vanish in a cloud of smoke.');burst('hero','#c9c4d8',40);await wait(800);end='run';acted=1}
    }
    hud();if(end)break;
    if(S.mochi&&B.hp>0)await mochiTurn();
    for(const h of B.helpers)if(B.hp>0)await helperTurn(h);
    const over=!frozen&&Modes.endTurn(B.form);if(over&&B.hp>0){say(over.end);burst('hero','#c9c4d8',24);await wait(700)}
    end=await outcome();if(end)break;
    await wait(300);B.turn++;const rage=F.boss&&B.hp<F.hp/2;
    if(rage&&!B.rage){B.rage=1;say(F.rage);SFX.lose();if(!calm)shake=16;burst('foe','#ff6b3c',50);await wait(1200)}
    if(B.wind){B.wind=0;say('Here comes the huge attack!');await foeHit(2.1,1050)}
    else if(F.charge&&B.turn%F.charge==0){B.wind=1;say(`${F.n} winds up a huge attack!`);SFX.lose();await wait(900)}
    else if(Moves.due(F,B.turn,rage))await special(F);
    else{say(`${F.n} ${F.say}!`);await wait(350);const n=rage?2:F.hits||1;for(let i=0;i<n&&S.hp>0&&B.hp>0;i++)await foeHit(n>1?.62:1,n>1?680:rage?760:900)}
    await wait(350);
    end=await outcome();
  }
  $('fight').hidden=$('foe').hidden=true;B=null;mode='walk';$('goal').hidden=false;return end}
const showDrops=got=>$('drops').replaceChildren(...got.map(({id,name,isNew})=>{const e=document.createElement('span');if(isNew)e.className='rare';e.append(icon(id),isNew?name+' (new charm!)':name);return e}));
const showStones=lv=>{$('stones').innerHTML=Array.from({length:8},(_,i)=>{const n=i+1+Math.max(0,lv-8);return`<span class="${n==lv?'now':n<lv?'on':''}">${n}</span>`}).join('');$('boss').textContent=Level.bossNote(lv,World.nextBoss(S))};
/* one page of the victory screen; resolves with the card that was picked */
const winPage=(title,lv,text,ask,cards)=>{$('lvl').querySelector('h2').textContent=title;showStones(lv);$('gains').textContent=text;$('ask').textContent=ask;return menu($('cards'),cards)};
async function rewards(F,drops){
  const prize=F.gold?`+${F.xp} XP, +${F.gold} gold.`:`+${F.xp} XP.`;showDrops(drops);$('dropped').hidden=!drops.length;S.gold+=F.gold;const levels=Level.gain(S,F.xp);hud();$('lvl').hidden=false;
  if(!levels.length){SFX.heal();await winPage('You won!',S.lv,`${prize} ${Level.needed(S.lv)-S.xp} more XP to reach level ${S.lv+1}.`,'Tougher monsters give more XP',[{n:'Keep going'}])}
  for(const lv of levels){SFX.level();const j=JUTSU.find(j=>j.lv==lv),cards=Level.cards(lv).sort(()=>R()-.5).slice(0,3);
    const i=await winPage(`Level ${lv}!`,lv,`${prize} Level up: +${PER_LEVEL.hp} health, +${PER_LEVEL.mp} chi, +${PER_LEVEL.atk} attack, +${PER_LEVEL.def} defense.`+(j?` New jutsu: ${j.n}!`:''),'Choose your training',cards);Level.train(S,cards[i]);hud()}
  $('lvl').hidden=true}
/* ---------- training in a dojo ---------- */
const praise=q=>pop('hero',q==2?'Perfect!':'Good!',q==2?'#ffe14d':'#9cf0a8');
/* one repeat of each training. They return true if it counts */
const REPEAT={
  async atk(){const q=await ring('foe',820);tween(B,'hx',1,110);await wait(110);showCuts('slash',q);if(q){SFX.hit();B.ff=1;tween(B,'ff',0,600);burst('foe','#e0b860',16);if(!calm)shake=q==2?7:3;praise(q)}else{SFX.miss();pop('foe','Miss!','#c9c4d8')}await wait(260);await tween(B,'hx',0,200);return q>0},
  async def(){const q=await ring('hero',950);B.away=.01;tween(B,'away',1,420);if(q){B.guard=1;SFX.perfect();burst('hero','#7cc8ff',12);praise(q)}else{SFX.hurt();B.hf=1;tween(B,'hf',0,260);if(!calm)shake=5;pop('hero','Bonk!','#ff8a7a')}await wait(450);B.guard=0;return q>0},
  async maxmp(){const q=await ring('foe',1500);if(q){SFX.heal();burst('hero','#8fd3ff',16);praise(q)}else{SFX.miss();pop('hero','Too fast or too slow','#c9c4d8')}await wait(450);return q>0},
  async maxhp(){B.lift=0;B.liftAt=now;while(B.lift<1){await onPress();B.lift=Dojo.lift(B.lift,now-B.liftAt);B.liftAt=now;SFX.ok()}B.lift=1.15;B.liftAt=now;SFX.perfect();praise(2);burst('hero','#9cf0a8',14);await wait(550);B.lift=0;await wait(200);SFX.hit();if(!calm)shake=9;await wait(200);return true}};
async function drill(stat){
  const{village}=MAPS[S.map],{name,word,how}=DRILLS[stat],teacher=things.find(o=>o.id=='master').name,progress=()=>`${word}: +${Dojo.percentIn(S,village,stat)}% of ${DOJO.maxSets*DOJO.perSet}% in this dojo.`;
  if(Dojo.full(S,village,stat))return talk([[teacher,`You finished my ${name.toLowerCase()}! I have nothing more to teach you there.`]]);
  mode='battle';B={...newFight({n:name,hp:1}),drill:stat,reps:0,cheer:0,away:0,lift:0,liftAt:now,shown:0};$('fight').hidden=false;$('goal').hidden=true;$('cmd').innerHTML='';show();
  for(let again=true;again;){B.reps=Dojo.reps(S,village,stat);say(B.reps?`Welcome back! You already did ${B.reps} of ${DOJO.reps}. ${how}`:how);await wait(700);
    while(B.reps<DOJO.reps){if(await REPEAT[stat]()){B.reps++;Dojo.repeat(S,village,stat);save();B.cheer=0;tween(B,'cheer',1,350);say(`${B.reps} of ${DOJO.reps}!`)}else say('That one does not count. Try again!')}
    SFX.level();burst('hero','#ffe14d',40);hud();save();say(`Set done! ${word} +${DOJO.perSet}%. ${progress()}`);await wait(500);
    again=await menu($('cmd'),[...(Dojo.full(S,village,stat)?[]:[{n:'Another set',d:`+${DOJO.perSet}% more`}]),{n:'Stop training'}])==0&&!Dojo.full(S,village,stat)}
  $('fight').hidden=true;B=null;mode='walk';$('goal').hidden=false}
async function talkToMaster({name}){const{village,theme}=MAPS[S.map],stats=Object.keys(DRILLS),done=stats.every(k=>Dojo.full(S,village,k));
  const i=await talk([[name,done?'You learned everything I know. Now I should be YOUR student!':['So, you want to be strong? Good!','The cold makes us strong!','Fire makes the best steel, and the best ninjas!','In the dark, you must see with your ears. And your nose. Mostly your ears.'][theme]+' What do you want to train?']],[...stats.map(k=>({n:DRILLS[k].name,d:`${DRILLS[k].word} +${Dojo.percentIn(S,village,k)}% of ${DOJO.maxSets*DOJO.perSet}%`,off:Dojo.full(S,village,k)})),{n:'Leave'}]);
  if(stats[i])await drill(stats[i])}
/* ---------- boss rematches in your mind ---------- */
async function dream(id,guide){
  await talk([[guide,'Close your eyes. Breathe in... and out... Do not be afraid. Nothing can really hurt you here.']]);
  const F=Dream.boss(id,S),wake=Dream.sleep(S);SFX.lose();const r=await battle(F);wake();grace=2;hud();
  if(r=='win')await rewards(F,[]);
  await talk([[guide,r=='win'?'You won, even in your own mind! That boss will dream about YOU tonight.':r=='lose'?'Wake up! It was only a dream, so you lost nothing. Try again whenever you like.':'Welcome back. The dream will wait for you.']])}
async function meditate({name}){
  const known=Dream.bosses(S),trips=World.trips(S);if(!known.length&&!trips.length)return talk([[name,'I help people fight and travel in their dreams. But your adventure has not started yet! Talk to the elder first, then come back.']]);
  const i=await talk([[name,known.length?'Sit with me. We can bring back any boss you have faced, and they grow as you grow. Or I can send you far away in a dream!':'Sit with me. I can send you far away in a dream! And when you have faced a boss, you can fight it again in your mind.']],
    [...known.map(id=>{const{n,hp,atk}=Dream.boss(id,S);return{n,d:`${hp} health, ${atk} attack`}}),...(trips.length?[{n:'Travel',d:'Wake up in another place'}]:[]),{n:'Not now'}]);
  if(known[i])await dream(known[i],name);else if(i==known.length&&trips.length)await dreamTrip(name,trips)}
async function dreamTrip(guide,trips){
  const i=await talk([[guide,'Where do you want to wake up? I can only send you to places you have been.']],[...trips.map(({name,note})=>({n:name,d:note})),{n:'Not now'}]),to=trips[i];if(!to)return;
  await talk([[guide,'Close your eyes. Think of that place... and sleep.']]);SFX.poof();enter(to.map,to.x,to.y);toast(`You wake up in ${MAP_NAMES[to.map]}.`)}
/* what bosses say before and after the fight */
const minutes=()=>{const m=Math.max(1,Math.round(S.time/60));return`${m} minute${m>1?'s':''}`};
const newMode=({name,charm,attack,turns},news)=>['A new power!',`${news} Wear the ${CHARMS[charm].name} in your inventory to use ${name} in battle: attack x${attack} for ${turns} turns, but you cannot guard. Then it rests for ${MODE_REST} turns. Use it ${MASTERY.max/MASTERY.perUse} times to wake up its true form!`];
const BOSS_TALK={
  oni:{before:()=>[['Kurogane','WHO LIT MY LANTERNS? A tiny ninja? Ha! I have picked bigger things out of my teeth.']],
    after:()=>[['Kurogane','Impossible... beaten... by someone so... small...'],['Narrator','The oni melts into violet petals. Light pours back into the bamboo grove.'],
      ['Narrator',`You beat the oni at level ${S.lv} in ${minutes()}, with ${S.perf} perfect presses. Your village is waiting!`],
      newMode(MODES[0],'The Oni heart glows in your hand.'),
      ['Narrator',`But a cold wind blows behind the oni's lair. At level ${SNOW_LEVEL}, the ice will melt and a path to the Snowy Mountains will open...`]]},
  yeti:{before:()=>[['Yeti','GRRRROOOAAAR! WHO WAKES YETI? YETI WAS HAVING NICE NAP!']],
    after:()=>[['Yeti','Ow... tiny ninja hits hard. Yeti go home now. Yeti sorry.'],['Narrator','The blizzard stops. For the first time in years, the sun shines on the Snowy Mountains.'],
      ['Narrator',`You beat the yeti at level ${S.lv} in ${minutes()}, with ${S.perf} perfect presses.`],newMode(MODES[1],'The Yeti crown sparkles in your hands.'),['Narrator',"But what is that smell? Smoke! Behind the yeti's cave, the hot rocks melt away, and a path to the volcanoes opens..."]]},
  infernos:{before:()=>[['Infernos','WHO DARES TO WALK ON MY LAVA? I EAT NINJAS LIKE YOU FOR BREAKFAST. EXTRA CRISPY!']],
    after:()=>[['Infernos','No... my fire... it is going... out...'],['Narrator','A golden flame flies out of the smoke and races back to Emberfall. The lava slowly cools down.'],
      ['Narrator',`You beat Infernos at level ${S.lv} in ${minutes()}, with ${S.perf} perfect presses.`],newMode(MODES[2],'The Infernal crown burns, but it does not hurt you.'),['Narrator','Behind the lair of Infernos, the rocks crumble. There is a quiet little path. What could go wrong?']]},
  below:{before:()=>[['???','...'],[FOES.below.n,'SO MUCH LIGHT... INSIDE SOMEBODY SO SMALL...'],[FOES.below.n,'I ATE THE STAR. I ATE THE FIRES. I ATE MY OWN NAME. AND I AM STILL HUNGRY.']],
    after:()=>[[FOES.below.n,'It is... warm. I forgot that light is... warm...'],['Narrator','The First Star flies up and up, until it shines over all the caves.'],newMode(ANGEL,'The Heart of the stars beats together with yours.'),['Narrator',`You finished Wisteria Blade at level ${S.lv} in ${minutes()}, with ${S.perf} perfect presses. You are a legend, above the world AND below it!`]]}};
/* who finds you when you lose, by the place where you wake up */
const RESCUE={town:['Hana','You are safe now. The villagers carried you home.'],snow:['Aiko','I found you in the snow and carried you to my camp.'],emberfall:['Akari','Rin pulled you out of the smoke, just in time!'],hollow:['Mosu','Oboro heard you snoring in the dark and carried you home.']};
const meet=f=>scene(async()=>{const F=FOES[f.k];if(F.boss)Dream.face(S,f.k);if(F.boss)await talk(BOSS_TALK[f.k].before());
  const r=await battle(F,Combat.opening({mood:f.mood,boss:F.boss}));grace=2;
  if(r=='win'){S.dead.push(f.i);foes=foes.filter(x=>x!=f);if(F.boss)S[F.wins]=1;const moved=Quests.beat(S,f.k);await rewards(F,Loot.drop(S,f.k));for(const q of moved)toast(`${q.title}: ${Quests.progress(S,q)} of ${Quests.need(q)}`+(Quests.state(S,q)=='ready'?`. Go back to ${q.name}!`:''));if(F.boss){save();if(f.k=='below')await finale();await talk(BOSS_TALK[f.k].after());if(f.k=='below')await wallFalls();else enter('town',22,10)}}
  else if(r=='lose'){const p=World.wakeUp(S.map);rest();enter(p.map,p.x,p.y);const[who,what]=RESCUE[p.map];await talk([[who,what+' You kept your levels and your gold, so try again!']])}
  else Monster.sendHome(f)});

/* ---------- the fall: the ground cracks, opens, and swallows you ---------- */
let fall=null;                                       // how far each part has come, from 0 to 1: crack, open, drop, air, wake
const CRACKS=Array.from({length:11},(_,i)=>{let a=i*TAU/11+seed(i)*.4,x=0,y=0;const p=[[0,0]];for(let k=0;k<8;k++){a+=(seed(i*9+k)-.5)*1.1;const l=16+seed(i*5+k)*18;p.push([x+=Math.cos(a)*l,y+=Math.sin(a)*l*.62])}return p});
const EDGE=Array.from({length:18},(_,i)=>{const a=i*TAU/18,r=100+seed(i+40)*38;return[Math.cos(a)*r,Math.sin(a)*r*.6]});
const rubble=Array.from({length:22},(_,i)=>({a:seed(i+60)*TAU,r:30+seed(i+61)*110,s:4+seed(i+62)*8,v:60+seed(i+63)*90}));
const shape=(points,k,dy=0)=>{X.beginPath();points.forEach(([x,y],i)=>i?X.lineTo(x*k,y*k+dy):X.moveTo(x*k,y*k+dy));X.closePath()};
const oldHole={...HOLE,crack:1,open:1,drop:1};
function drawHole(hole){const{x,y,crack,open:k,drop}=hole;X.save();X.translate(x*T,y*T);X.lineCap=X.lineJoin='round';
  for(const[col,w]of[['#120810',7],['#4ff0dc',2]]){X.strokeStyle=col;for(const p of CRACKS){const n=crack*(p.length-1);X.lineWidth=w*(1.1-crack*.2);X.beginPath();X.moveTo(0,0);for(let i=1;i<p.length;i++){const part=Math.min(1,n-i+1);if(part<=0)break;const[a,b]=p[i-1],[c,d]=p[i];X.lineTo(a+(c-a)*part,b+(d-b)*part)}X.stroke()}}
  if(k>0){X.fillStyle='#1a0d14';shape(EDGE,k*1.08);X.fill();X.fillStyle='#54393f';shape(EDGE,k);X.fill();X.save();shape(EDGE,k);X.clip();X.fillStyle='#2a1820';shape(EDGE,k,16);X.fill();X.fillStyle='#05060f';shape(EDGE,k,34);X.fill();glow(X,0,46*k,90*k+1,'#4ff0dc44');X.restore();
    for(const o of rubble){const t=k+drop;if(t>1.9)break;const r=o.r*(1+k*.3),up=o.v*Math.sin(Math.min(1,t*.55)*Math.PI);E(X,'#3a262f',Math.cos(o.a)*r,Math.sin(o.a)*r*.6-up,o.s,o.s*.8);E(X,'#7a5a62',Math.cos(o.a)*r-1,Math.sin(o.a)*r*.6-up-2,o.s*.6,o.s*.4)}}if(hole==oldHole){X.translate(-3.300*T,.2*T);hangingRope(X)}X.restore()}
/* climbing down the rope: down is how deep you are, dark is how black the screen is. Both go from 0 to 1 */
let climb=null;
const sink=(x,y,draw)=>{const{down}=climb,k=1-down*.5;if(!down)return draw();if(down>=1)return;X.save();X.translate(x*T,y*T+down*58);X.scale(k,k);X.globalAlpha=Math.min(1,(1-down)*2.5);X.translate(-x*T,-y*T);draw();X.restore()};
async function climbDown(){
  dir=1;climb={down:0,dark:0,x:HOLE.x-1.350,y:HOLE.y+.1};const hands=setInterval(()=>{if(climb&&climb.down<1&&!calm)moving+=.03},30);
  try{SFX.ok();await Promise.all([tween(S,'x',climb.x,350),tween(S,'y',climb.y,350)]);trail=[{x:S.x+.5,y:S.y}];tween(climb,'dark',1,1300);await tween(climb,'down',1,1300);
    enter('hollow',4.6,10.5);climb.down=0;dir=0;await tween(climb,'dark',0,600)
  }finally{clearInterval(hands);moving=0;climb=null}}
/* up the rope, out of the dark and into the city. up goes from 0 to 1 */
async function climbUp(){
  const first=!S.seenCity,rope=things.find(o=>o.id=='skyrope');climb={down:0,dark:0,up:0,white:0};
  try{SFX.ok();dir=1;await Promise.all([tween(S,'x',rope.x,350),tween(S,'y',rope.y+.1,350)]);for(let i=0;i<8;i++)note(262*2**(SCALE[i]/12),i*.32,.5,'triangle',.06);await tween(climb,'up',1,calm?1200:3000);
    enter('city',19,19.500);Object.assign(climb,{up:0,white:1});dir=0;await tween(climb,'white',0,900)}finally{climb=null}
  if(first)await talk([['You','Fresh air! I made it! Wait... where are the bamboo and the mountains?'],['You','Lights in every color! Houses as high as the sky! And wagons that move without horses!'],...(S.mochi?[['Mochi','Meow?! (She smells fish. This place is fine.)']]:[]),['Hoshizora City','You climbed so far that you came out in a different time. This is Japan, hundreds of years after your adventure!']])}
async function backDown(){climb={down:0,dark:0};try{SFX.ok();tween(climb,'dark',1,700);await tween(climb,'down',1,700);enter('ropecave',16.200,6.900);climb.down=0;dir=0;await tween(climb,'dark',0,500)}finally{climb=null}}
/* after the last boss: the wall behind it breaks */
async function wallFalls(){enter('deep',67.500,20);dir=3;rumble(14);SFX.hit();await wait(700);await talk([['You','Whoa! The wall behind it fell down! There is a warm light in the east. Where does it come from?']])}
/* the way up: the cave slides down past you, and the lights of the city come closer */
function ropeShaft(){const v=climb.up,s=clamp(Math.min(W/420,H/420),.8,2),run=v*2600*s,mx=W/2,g=X.createLinearGradient(0,0,0,H);g.addColorStop(0,v>.6?'#5a3a9a':'#16224a');g.addColorStop(1,'#04060f');X.fillStyle=g;X.fillRect(0,0,W,H);
  glow(X,mx,-20,H*(.35+v*.95),'#ffe9a899');glow(X,mx-W*.12,0,H*.6*v+1,'#ff5fd077');glow(X,mx+W*.12,0,H*.6*v+1,'#5fe0ff77');E(X,'#fff8e0',mx,-4,W*(.05+.2*v),(12+60*v)*s);
  for(const[layer,near]of[[.55,0],[1,1]])for(const e of[-1,1]){const step=74*s,off=(run*layer)%step;X.fillStyle=near?'#1b2850':'#101a38';X.beginPath();X.moveTo(e<0?0:W,-step*2);for(let i=-2;i<=H/step+2;i++){const n=i-Math.floor(run*layer/step),w=(near?.15:.25)*W+seed(n*3+near*7+e+400)*W*.08,y=i*step+off;X.lineTo(e<0?w:W-w,y);X.lineTo(e<0?w*.8:W-w*.8,y+step*.55)}X.lineTo(e<0?0:W,H+step*2);X.fill()}
  L(X,'#2a1608',9*s,`M${mx} -10 V${H+10}`);L(X,'#c99a5a',6*s,`M${mx} -10 V${H+10}`);for(let i=-1;i<H/(70*s)+1;i++){const y=i*70*s+run%(70*s);E(X,'#2a1608',mx,y,9*s,7*s);E(X,'#dcb070',mx,y-1,7*s,5*s)}
  const pull=calm?0:Math.sin(v*38),hy=H*.62+pull*7*s;if(S.mochi){X.save();X.translate(mx+34*s,hy-24*s);paintCat(0,0,s*.95,false);X.restore()}X.save();X.translate(mx,hy+40*s);X.rotate(pull*.05);paint(X,{art:'hero',cheer:.9+pull*.1},0,0,s*1.500,1,calm?0:v*14);X.restore();
  const white=clamp((v-.82)/.18,0,1);if(white){X.globalAlpha=white;X.fillStyle='#fff8e8';X.fillRect(0,0,W,H);X.globalAlpha=1}}
/* sinks somebody into the hole, or lets them lie on the moss after the landing */
const tumble=(x,y,draw)=>{if(climb)return sink(x,y,draw);if(!fall)return draw();const{drop,wake}=fall,k=1-drop*.75;if(drop>=1)return;X.save();X.translate(x*T,y*T);if(wake){X.translate(18,-6);X.rotate(-Math.PI/2)}else if(drop){X.globalAlpha=Math.min(1,2.2-drop*2.2);X.translate(0,drop*46);X.rotate(calm?0:drop*2.4);X.scale(k,k)}X.translate(-x*T,-y*T);draw();X.restore()};
/* deep under the world: rock walls fly up past you, and the light gets smaller and smaller */
function shaft(){const v=fall.air,s=clamp(Math.min(W/420,H/420),.8,2),run=calm?0:now*1150*s,mx=W/2,g=X.createLinearGradient(0,0,0,H);g.addColorStop(0,v<.5?'#3a1f24':'#101a36');g.addColorStop(1,'#04060f');X.fillStyle=g;X.fillRect(0,0,W,H);
  const light=Math.max(0,1-v*1.25);if(light>0){glow(X,mx,-10,H*.75*light+20,'#ffb98a88');E(X,'#ffe2c0',mx,-6,W*.2*light,34*s*light)}
  for(const[layer,near]of[[.55,0],[1,1]])for(const e of[-1,1]){const step=74*s,off=(run*layer)%step,deep=v>.45;X.fillStyle=near?(deep?'#16224a':'#3a262f'):(deep?'#0d1630':'#2a1820');X.beginPath();X.moveTo(e<0?0:W,-step);for(let i=-1;i<=H/step+2;i++){const n=i+Math.floor(run*layer/step),w=(near?.15:.25)*W+seed(n*3+near*7+e)*W*.08,y=i*step-off;X.lineTo(e<0?w:W-w,y);X.lineTo(e<0?w*.8:W-w*.8,y+step*.55)}X.lineTo(e<0?0:W,H+step);X.fill();
    if(near&&deep)for(let i=-1;i<=H/step+2;i++){const n=i+Math.floor(run/step);if(seed(n+e*5)>.5){const w=.12*W+seed(n*3+7+e)*W*.06,y=i*step-off;glow(X,e<0?w:W-w,y,60*s,n%2?'#4ff0dc77':'#b79bff77');X.save();X.translate(e<0?w:W-w,y);X.scale(s,s);gem(X,0,10,34,...(n%2?['#8fe9ff','#3f9fe0']:[]));X.restore()}}}
  if(!calm){X.strokeStyle='#ffffff33';X.lineWidth=2*s;for(let i=0;i<16;i++){const x=W*(.24+seed(i)*.52),y=H-((run*1.5+seed(i+7)*H*3)%(H*1.4));X.beginPath();X.moveTo(x,y);X.lineTo(x,y+(50+seed(i+2)*70)*s);X.stroke()}for(let i=0;i<14;i++){const x=W*(.28+seed(i+30)*.44),y=H-((run*.6+seed(i+31)*H*3)%(H*1.3));E(X,'#d9c4fb',x+Math.sin(now*3+i)*12,y,5*s,2.6*s)}}
  const turn=calm?0:now*1.9,hy=H*.5+(calm?0:Math.sin(now*3)*12);X.save();X.translate(mx,hy);X.rotate(calm?.4:Math.sin(turn)*.9);paint(X,{art:'hero'},0,40*s,s*1.5,0,calm?0:now*2);X.restore();
  if(S.mochi){X.save();X.translate(mx+92*s,hy-46*s);X.rotate(calm?-.3:-turn*1.2);paintCat(0,14*s,s*1.3,false);X.restore()}
  const dark=clamp((v-.82)/.18,0,1);if(dark){X.globalAlpha=dark;X.fillStyle='#02030a';X.fillRect(0,0,W,H);X.globalAlpha=1}}
const rumble=(power=6)=>{note(52,0,.9,'sawtooth',.16,30);note(70,.1,.7,'square',.06,34);if(!calm)shake=power};
async function fallDown(){
  fall={x:S.x,y:S.y,crack:0,open:0,drop:0,air:0,wake:0};moving=0;dir=0;$('goal').hidden=true;
  try{rumble(5);await wait(900);rumble(8);await tween(fall,'crack',.4,700);await wait(500);SFX.spot();rumble(12);await tween(fall,'crack',1,800);await wait(200);
    rumble(18);SFX.hit();tween(fall,'open',1,650);await wait(350);SFX.lose();await tween(fall,'drop',1,800);
    note(900,0,2.6,'sine',.05,110);await tween(fall,'air',1,calm?1500:3600);
    enter('hollow',4.6,10.5);Object.assign(fall,{air:0,open:0,crack:0,drop:0,wake:1});rumble(16);SFX.poof();await wait(700);await tween(fall,'wake',.45,1500);
    await talk([['You','Ow... ow... Wait. I am alive? This moss is as soft as a bed!']]);fall=null;SFX.ok();
    await talk([...(S.mochi?[['Mochi','Meow! (She landed on her feet. Of course.)']]:[]),['You','It is so dark down here. The hole I fell through is only a tiny dot, far away. But... are those mushrooms glowing?']])
  }finally{fall=null;$('goal').hidden=false}}

/* ---------- the finale: a cutscene after the last boss. movie says which scene of FINALE is playing, and k goes from 0 to 1 ---------- */
let movie=null;
const ANGEL=MODES.find(mode=>mode.wear),part=(k,from,to)=>clamp((k-from)/(to-from),0,1),mix=(a,b,k)=>a+(b-a)*k;
const personCalled=id=>Object.values(MAPS).flatMap(map=>map.things).find(o=>o.id==id);
const FINALE_SOUNDS={rise(){SFX.lose();rumble(10)},beams(){rumble(14);note(110,0,4,'sawtooth',.06,440);note(82,0,4,'square',.05,60)},hurt(){note(70,0,1.500,'sine',.12,50)},memory(){[659,784,988].forEach((f,i)=>note(f,i*.18,.9,'triangle',.05))},awaken(){[262,330,392,523,659,784,1047].forEach((f,i)=>note(f,i*.32,1.600,'triangle',.07))},strike(){SFX.level()},dawn(){SFX.heal()}};
async function playHits(film){const{scene:{hits=[],time}}=film;let at=0;for(const hit of hits){await wait((hit-at)*time*1000);at=hit;if(movie!=film)return;SFX.hit();SFX.cut(0);if(!calm)shake=16}}
async function finale(){
  let skip;const skipped=new Promise(done=>skip=()=>done('skip')),onScreen=hidden=>{$('hud').hidden=$('goal').hidden=hidden;$('skip').hidden=!hidden};
  mode='movie';onScreen(true);show();$('skip').onclick=()=>{SFX.ok();skip()};
  try{for(const scene of FINALE){const film=movie={scene,k:0};D.hidden=!scene.say;dc.innerHTML='';$('more').hidden=true;dn.textContent=scene.who||'';dp.textContent=scene.say||'';FINALE_SOUNDS[scene.id]?.();playHits(film);
    if(await Promise.race([tween(film,'k',1,scene.time*1000),skipped])=='skip')break}}
  finally{movie=null;mode='walk';D.hidden=true;onScreen(false);show()}}

const heroIn=(x,y,s,{turn=0,step=0,flip=1,swing=null,angel=0,hurt=0,flying=null}={})=>{X.save();X.translate(x,y);X.rotate(turn);X.scale(flip,1);paint(X,{art:'hero',mode:angel?ANGEL:null,aura:angel>0,grow:angel,swing,hurt,flying,wide:1},0,0,s*1.150,3,flying==null?step:1);X.restore()};
const bossIn=(x,y,s,flip=-1)=>{X.save();X.translate(x,y);X.scale(flip,1);paint(X,{...FOES.below,mad:1},0,0,s,3,0);X.restore()};
const veil=(col,alpha)=>{if(alpha<=0)return;X.globalAlpha=Math.min(1,alpha);X.fillStyle=col;X.fillRect(-30,-30,W+60,H+60);X.globalAlpha=1};
const feathers=(n,x,y,wide,high,speed=.16)=>{for(let i=0;i<n;i++){const k=((calm?0:now*speed*(.6+seed(i+3)*.8))+seed(i))%1;X.save();X.translate(x+(seed(i+9)-.5)*wide+Math.sin(k*9+i)*14,y+(k-.5)*high);X.rotate(Math.sin(k*8+i)*.9);X.globalAlpha=Math.min(1,k*6,(1-k)*4);P(X,'#e8c765','M-9 0 Q-2 -6 10 0 Q-2 6 -9 0Z');P(X,'#fff','M-7 0 Q-2 -4 8 0 Q-2 4 -7 0Z');X.restore()}X.globalAlpha=1};
/* the boss room. ruin goes from 0 to 1: more and more cracks, broken pillars and falling rocks */
function ruinedRoom(gy,s,ruin){
  deepScene(gy,s,true);X.lineCap=X.lineJoin='round';
  const pieces=(count,i)=>clamp(ruin*(count+1)-i,0,1),dark=X.createLinearGradient(0,0,0,gy);dark.addColorStop(0,'#05030f');dark.addColorStop(1,'#2a1a58');
  /* the pillars of light break in the middle */
  [[.17,40],[.84,44],[.5,30]].forEach(([x,w],i)=>{const n=clamp(ruin*4-i-.6,0,1);if(!n)return;const wide=(w/2+3)*s,top=gy*(.34+i*.05),low=top+gy*.36*n;X.fillStyle=dark;X.beginPath();X.moveTo(W*x-wide,top);for(let j=1;j<6;j++)X.lineTo(W*x-wide+j*wide*.4,top+(j%2?-13:9)*s);X.lineTo(W*x+wide,low);for(let j=1;j<6;j++)X.lineTo(W*x+wide-j*wide*.4,low+(j%2?11:-9)*s);X.fill()});
  /* burning lines where lasers cut the walls */
  for(let i=0;i<7;i++){const n=pieces(7,i);if(!n)continue;const x=(.02+seed(i+51)*.7)*W,y=gy*(.1+seed(i+53)*.7),dx=W*(.16+seed(i+57)*.2)*n,dy=(seed(i+59)-.5)*gy*.5*n;for(const[col,w]of[['#05030f',9],['#ff4a8a',3.500],['#ffd9a0',1.300]]){X.strokeStyle=col;X.lineWidth=w*s;X.beginPath();X.moveTo(x,y);X.lineTo(x+dx,y+dy);X.stroke()}}
  for(let i=0;i<9;i++){const n=clamp(ruin*9-i,0,1);if(!n)continue;X.save();X.translate((.05+seed(i+11)*.9)*W,gy*(.12+seed(i+17)*.62));X.scale(s*.42,s*.42);E(X,'#05030f',0,0,34*n,28*n);
    for(const[col,w]of[['#05030f',11],['#b79bff',3]]){X.strokeStyle=col;X.lineWidth=w;for(let j=0;j<6;j++){const line=CRACKS[(i+j*2)%11];X.beginPath();line.slice(0,2+Math.ceil(n*4)).forEach(([x,y],k)=>k?X.lineTo(x,y):X.moveTo(x,y));X.stroke()}}X.restore()}
  for(const[i,x,lean]of[[0,.13,-.22],[1,.88,.26],[2,.36,.5]]){const n=clamp(ruin*3.500-i,0,1);if(!n)continue;const high=(74-i*16)*s;X.save();X.translate(W*x,gy+14*s);X.rotate(lean*n);RR(X,'#0b0820',-13*s,-high,26*s,high,3);RR(X,'#33287a',-11*s,-high+3*s,22*s,high-3*s,2);RR(X,'#4a3aa0',-11*s,-high+3*s,7*s,high-3*s,2);X.fillStyle='#0b0820';X.beginPath();X.moveTo(-14*s,-high-2);X.lineTo(-5*s,-high+9*s);X.lineTo(3*s,-high+2*s);X.lineTo(14*s,-high+11*s);X.lineTo(14*s,-high-4);X.fill();X.restore()}
  for(let i=0;i<ruin*22;i++){const x=seed(i+31)*W,y=gy+(6+seed(i+37)*34)*s,r=(3+seed(i+41)*7)*s;E(X,'#0b0820',x,y,r*1.150,r*.9);E(X,'#4a3aa0',x-r*.15,y-r*.2,r*.8,r*.55)}
  /* the floor splits open, big rocks fall from the ceiling, and purple fire burns */
  for(let i=0;i<4;i++){const n=pieces(4,i);if(!n)continue;const x=(.1+i*.25+seed(i+71)*.08)*W,y=gy+(12+seed(i+73)*14)*s;for(const[col,k]of[['#05030f',1.250],['#d14bff',.8],['#ffd9ff',.35]]){X.fillStyle=col;X.beginPath();X.moveTo(x-62*s*n,y);for(let j=1;j<6;j++)X.lineTo(x+(j*21-62)*s*n,y-(3+j%2*6)*s*k*n);X.lineTo(x+62*s*n,y+2*s);for(let j=5;j>0;j--)X.lineTo(x+(j*21-60)*s*n,y+(4+(j+1)%2*6)*s*k*n);X.fill()}}
  for(let i=0;i<7;i++){const n=pieces(7,i);if(!n)continue;const x=(.03+i*.155+seed(i+81)*.05)*W,r=(12+seed(i+83)*13)*s,y=mix(-r*2,gy+(8+seed(i+87)*12)*s,n*n);X.save();X.translate(x,y);X.rotate((1-n)*3+seed(i)*1.500);P(X,'#0b0820',`M${-r|0} ${r*.6|0} L${-r*.8|0} ${-r*.5|0} L${-r*.1|0} ${-r|0} L${r*.8|0} ${-r*.6|0} L${r|0} ${r*.4|0} L${r*.2|0} ${r*.8|0}Z`);P(X,'#4a3aa0',`M${-r*.8|0} ${r*.4|0} L${-r*.65|0} ${-r*.4|0} L${-r*.1|0} ${-r*.8|0} L${r*.3|0} ${-r*.1|0} L${-r*.1|0} ${r*.5|0}Z`);X.restore()}
  for(let i=0;i<9;i++){const n=pieces(9,i);if(!n)continue;const x=(.05+i*.11+seed(i+91)*.04)*W,y=gy+(10+seed(i+93)*22)*s;glow(X,x,y-6*s,30*s*n,'#d14bff66');X.save();X.translate(x,y);X.scale(s*n,s*n);for(const[col,size]of[['#8a2fd0',1],['#ff6ad0',.66],['#ffe9ff',.33]])for(const j of[-1,0,1]){const h=(17-Math.abs(j)*6)*size*(calm?1:.8+.2*Math.sin(now*9+i*2+j));X.fillStyle=col;X.beginPath();X.moveTo(j*6-5*size,0);X.quadraticCurveTo(j*6-4*size,-h*.5,j*6,-h);X.quadraticCurveTo(j*6+4*size,-h*.5,j*6+5*size,0);X.fill()}X.restore()}
  if(!calm)for(let i=0;i<ruin*20;i++){const k=(now*(.5+seed(i)*.4)+seed(i+5))%1,x=seed(i+Math.floor(now*(.5+seed(i)*.4)+seed(i+5))*7)*W,r=(3+seed(i+8)*6)*s;X.save();X.translate(x,k*k*gy);X.rotate(k*7+i);P(X,'#0b0820',`M${-r|0} ${r|0} L${-r|0} ${-r*.7|0} L${r*.6|0} ${-r|0} L${r|0} ${r*.6|0}Z`);X.restore()}}
/* rings, sparks and flying stones where two attacks meet. age is in seconds */
function impact(x,y,s,age,col='#b79bff'){if(age<0||age>.7)return;const k=age/.7,out=1-(1-k)**3;X.save();X.translate(x,y);X.globalAlpha=1-k;glow(X,0,0,(40+out*70)*s,'#ffffffcc');for(const[r,c,w]of[[95,col,7],[70,'#fff',4]]){X.strokeStyle=c;X.lineWidth=w*s*(1-k)+1;X.beginPath();X.ellipse(0,0,r*s*out,r*s*out*.72,0,0,TAU);X.stroke()}
  for(let i=0;i<14;i++){const a=i*TAU/14+seed(i+x|0),r=(20+out*(60+seed(i+4)*60))*s;X.strokeStyle=i%2?'#fff':col;X.lineWidth=3*s*(1-k)+.5;X.beginPath();X.moveTo(Math.cos(a)*r*.7,Math.sin(a)*r*.7);X.lineTo(Math.cos(a)*r,Math.sin(a)*r);X.stroke();if(i%3==0)E(X,'#33287a',Math.cos(a)*r*.9,Math.sin(a)*r*.9+k*k*70*s,5*s*(1-k)+1)}X.restore()}
/* a thick beam of light with a bright middle. width is how thick it is */
const DARK_LIGHT=['#5a14a8','#d14bff'],HERO_LIGHT=['#1f6fd8','#7cd0ff'];
function laser(x1,y1,x2,y2,width,[outside,inside]){const w=width*(calm?1:.92+.08*Math.sin(now*14+x1));X.lineCap='round';const a=X.globalAlpha;for(const[c,k,fade]of[[outside,2,.45],[inside,1.100,1],['#fff',.45,1]]){X.globalAlpha=a*fade;X.strokeStyle=c;X.lineWidth=w*k;X.beginPath();X.moveTo(x1,y1);X.lineTo(x2,y2);X.stroke()}X.globalAlpha=a;glow(X,x1,y1,w*2.600,inside+'cc');glow(X,x2,y2,w*4,'#ffffffcc')}
/* a ball of fire and smoke. age is in seconds */
function blast(x,y,s,age){if(age<0||age>.8)return;const k=age/.8,out=1-(1-k)**2;X.save();X.translate(x,y);for(const[size,col,until]of[[30,'#1a0f2e',1],[25,'#b0308f',.8],[19,'#ff7a3c',.62],[12,'#ffe9a0',.45]]){if(k>until)continue;X.globalAlpha=Math.min(1,(until-k)*4);for(let i=0;i<7;i++){const a=i*TAU/7+seed(i+x|0)*2,r=out*(16+seed(i+2)*22)*s;E(X,col,Math.cos(a)*r,Math.sin(a)*r*.85-k*14*s,size*s*(.35+out*.45)*(.7+seed(i+5)*.5))}}X.restore()}
/* where a beam from x,y hits the cave */
const wallHit=(x,y,angle,gy,s)=>{const dx=Math.cos(angle),dy=Math.sin(angle),far=Math.max(0,Math.min(dx>0?(W-x)/dx:dx<0?-x/dx:1e9,dy>0?(gy+24*s-y)/dy:dy<0?(gy*.05-y)/dy:1e9));return[x+dx*far,y+dy*far]};
/* the light that somebody leaves behind while flying. spots starts at the body */
const lightTrail=(spots,s,[outside,inside])=>{X.save();X.lineCap='round';for(const[col,w,fade]of[[outside,30,.35],[inside,15,.6],['#fff',5,.8]])for(let i=1;i<spots.length;i++){const k=1-i/spots.length;X.globalAlpha=k*fade;X.strokeStyle=col;X.lineWidth=w*s*k+1;X.beginPath();X.moveTo(...spots[i-1]);X.lineTo(...spots[i]);X.stroke()}X.restore()};
/* the clash at one moment: they fly apart, dash back, and swap sides at every hit. side is where the hero is: 1 is right of the boss */
const clashAt=(k,hits,gy,s)=>{const n=hits.filter(hit=>hit<=k).length,from=n?hits[n-1]:0,to=hits[n]??1,u=part(k,from,to),spot=j=>CLASH_SPOTS[clamp(j,0,hits.length-1)],[ax,ay]=n?spot(n-1):[.5,.1],[bx,by]=spot(n),e=u*u*(3-2*u),apart=(.045+.2*Math.sin(u*Math.PI))*W,side=n%2?1:-1,x=mix(ax,bx,e)*W,y=gy+22-mix(ay,by,e)*gy*.62;
  return{n,u,from,side,hit:[ax*W,gy+22-ay*gy*.62-34*s],hero:[x+side*apart,y-Math.sin(u*Math.PI)*22*s],boss:[x-side*apart,y+26*s]}};
const BOSS_EYES=[[-34,-84],[34,-90],[-28,-38],[30,-42],[0,-56]];
const PLACE_VIEW={town(gy,s){sky(gy,'#7a62c4','#ffd3b0',['#8f7cc4','#6f5da8']);P2('#6fa565',gy);strands(Math.ceil(W/34),gy*.34)},village:(gy,s)=>snowScene(gy,s,0),emberfall:(gy,s)=>fireScene(gy,s,0),hollow:(gy,s)=>deepScene(gy,s,0)};
const PLACE_AIR={town:()=>drawPetals(X),village:()=>drawSnow(X),emberfall:()=>drawEmbers(X),hollow:()=>drawSpores(X)};
const lyingAt=s=>Math.max(W*.24,78*s);                // where you lie after the big hit, so your head stays on the screen
const FINALE_VIEWS={
  rise(k,{gy,s}){ruinedRoom(gy,s,.1);const up=part(k,.1,.7);heroIn(W*.25,gy+22,s);bossIn(W*.72,gy+22+(1-up)*30*s,s*(.35+.5*up));glow(X,W*.72,gy-50*s,170*s*up+1,'#8a2fd066');veil('#02030a',.55*(1-part(k,0,.5)))},
  clash(k,{gy,s,scene:{hits,time}}){
    const at=clashAt(k,hits,gy,s),{n,u,from,side,hit,hero:[hx,hy],boss:[ox,oy]}=at,age=(k-from)*time,done=n?n-1+Math.min(1,age/.45):0;ruinedRoom(gy,s,.08+.74*done/hits.length);
    if(n){blast(hit[0]+(seed(n)-.5)*W*.5,gy*(.15+seed(n+4)*.5),s*1.300,age-.12);blast(hit[0]+(seed(n+8)-.5)*W*.8,gy+4*s,s*1.500,age-.2)}
    const before=who=>Array.from({length:13},(_,i)=>{const[x,y]=clashAt(Math.max(0,k-i*.022/time*1.500),hits,gy,s)[who];return[x,y-(who=='hero'?32:42)*s]});if(!calm){lightTrail(before('boss'),s*1.300,DARK_LIGHT);lightTrail(before('hero'),s,HERO_LIGHT)}
    bossIn(ox,oy,s*.6,side>0?1:-1);const dash=part(u,.45,.75);heroIn(hx,hy,s*.85,{flip:-side,flying:dash,swing:u>.78?part(u,.78,1):u>.3||u<.12&&n?.99:0,turn:side*mix(.22*Math.sin(Math.min(1,u*2.200)*Math.PI/2),-.25,dash)});
    const p=part(u,.14,.62);if(p>0&&p<1){X.globalAlpha=Math.min(1,p*8,(1-p)*6);BOSS_EYES.forEach(([ex,ey],i)=>{const x=ox+side*ex*s*.6,y=oy+ey*s*.6,end=wallHit(x,y,i*TAU/5+n*1.300+(p-.5)*(i%2?1.100:-1.100),gy,s);laser(x,y,...end,(i==4?11:6)*s,DARK_LIGHT);blast(...end,s*.6,((calm?.2:now*1.600)+i*.17)%.8)});
      if(p>.35&&p<.98){const x=hx-side*50*s,y=hy-38*s,end=wallHit(x,y,Math.atan2(oy-40*s-y,ox-x)+(n%2?.4:-.4),gy,s);laser(x,y,...end,9*s,HERO_LIGHT);blast(...end,s*.8,(p-.35)*1.400)}X.globalAlpha=1}
    if(n)impact(...hit,s*1.150,age)},
  beams(k,{gy,s,scene:{hits,time}}){
    ruinedRoom(gy,s,.82+.15*k);const start=part(k,.06,.16),shiver=calm?0:Math.sin(now*37)*1.500*s,hx=W*.17,hy=gy-26*s+(calm?0:Math.sin(now*4)*4*s),bx=W*.82,by=gy+22,y1=hy-34*s,y2=by-56*s*.9,meet=k<.45?mix(.5,.6,part(k,.16,.4)):mix(.6,.3,part(k,.45,.95)**1.500),x0=hx+58*s,mx=mix(x0,bx,meet),my=mix(y1,y2,meet);
    for(let i=0;i<9;i++){const t=((calm?0:now*.9)+seed(i+2))%1;X.globalAlpha=start*(1-t)*.8;X.strokeStyle=i%2?'#7cd0ff':'#d14bff';X.lineWidth=2*s;X.beginPath();X.ellipse(i%2?hx:bx,i%2?y1:y2,(1-t)*85*s,(1-t)*70*s,0,0,TAU);X.stroke()}X.globalAlpha=1;
    bossIn(bx+shiver*.5,by,s*.9);heroIn(hx-part(k,.5,.95)*14*s+shiver*.4,hy,s,{flying:.01,swing:.99,turn:-.1*part(k,.45,.9)});
    if(start>0){for(let i=0;i<6;i++){const a=i*TAU/6+(calm?0:now*.7)*(i%2?1:-1)+i,end=wallHit(mx,my,a,gy,s);X.globalAlpha=start*.9;laser(mx,my,...end,5*s,i%2?HERO_LIGHT:DARK_LIGHT);X.globalAlpha=1;blast(...end,s*.8,((calm?.2:now*1.300)+i*.19)%.8)}
      laser(x0,y1,mix(x0,mx,start),mix(y1,my,start),26*s*start,HERO_LIGHT);laser(bx,y2,mix(bx,mx,start),mix(y2,my,start),(28+16*part(k,.45,.95))*s*start,DARK_LIGHT);
      const ball=(34+22*k)*s*start+shiver*2;glow(X,mx,my,ball*3.200,'#ffffffaa');E(X,'#b46bff',mx,my,ball*1.150);E(X,'#c9ecff',mx,my,ball*.9);E(X,'#fff',mx,my,ball*.65)}
    hits.forEach((hit,i)=>{const age=(k-hit)*time;impact(mx,my,s*1.600,age,i%2?'#d14bff':'#7cd0ff');blast(W*(.2+i*.3),gy*(.2+i%2*.35),s*1.900,age-.1)});veil('#f4e6ff',part(k,.93,1))},
  smash(k,{gy,s,scene:{hits:[hit,wall],time}}){
    ruinedRoom(gy,s,.97);const fly=part(k,hit,wall),drop=part(k,wall+.05,wall+.3),x=mix(W*.46,lyingAt(s),fly),y=gy+22-mix(mix(0,95,Math.sin(fly*Math.PI/2)),0,drop*drop)*s,lunge=Math.sin(part(k,0,hit*2)*Math.PI);
    bossIn(W*(.76-.16*lunge),gy+22,s*.85);if(fly>0&&!calm&&fly<1)for(let j=0;j<8;j++){X.strokeStyle='#ffffff77';X.lineWidth=2*s;X.beginPath();X.moveTo(x+30*s,y-(6+j*8)*s);X.lineTo(x+(70+seed(j)*90)*s,y-(6+j*8)*s);X.stroke()}
    heroIn(x,y,s,{turn:fly?mix(-.5,-Math.PI/2,fly):0,hurt:fly>0});impact(W*.44,gy-30*s,s*1.300,(k-hit)*time,'#ff5a8a');impact(lyingAt(s)-45*s,gy-90*s,s*1.200,(k-wall)*time)},
  hurt(k,{gy,s}){ruinedRoom(gy,s,1);bossIn(W*mix(.78,.64,k),gy+22,s*mix(.85,1,k));veil('#02030a',.5);const breath=calm?0:Math.sin(now*3)*.03;glow(X,lyingAt(s)-30*s,gy,95*s,'#c9b0ff55');heroIn(lyingAt(s),gy+20,s,{turn:-Math.PI/2+breath,hurt:1});corners(.85)},
  memory(k,{gy,s,scene:{people,place,cat:withCat}}){
    PLACE_VIEW[place](gy,s);PLACE_AIR[place]();const big=s*1.250,spots=people.length>1&&people.length<4?[.62,.79]:people.length>1?[.66,.32,.83,.15]:[.62],nod=i=>calm?0:Math.abs(Math.sin(now*3+i))*3*s;
    people.forEach((id,i)=>{const{npc,s:size=1}=personCalled(id);X.save();X.translate(W*spots[i],gy+24-nod(i));X.scale(big*size,big*size);person(X,npc,spots[i]>.45?2:3,0);X.restore()});
    heroIn(W*(people.length>3?.49:.4),gy+26,big/1.150);if(withCat&&S.mochi)paintCat(W*.57,gy+34,big,false);
    veil('#ffe2b0',.2);const g=X.createRadialGradient(W/2,gy*.62,Math.min(W,H)*.3,W/2,gy*.62,Math.hypot(W,H)*.52);g.addColorStop(0,'#fff4da00');g.addColorStop(1,'#fff4da');X.fillStyle=g;X.fillRect(0,0,W,H);veil('#fff4da',Math.max(1-k*7,(k-.88)/.12))},
  awaken(k,{gy,s,scene:{hits:[change],time}}){
    ruinedRoom(gy,s,1);bossIn(W*mix(.68,.8,part(k,change,change+.2)),gy+22,s*.9);veil('#02030a',.5*(1-part(k,change-.1,change+.1)));
    const beam=part(k,.05,change),up=part(k,.18,change-.05),lift=up*up*(3-2*up),x=mix(lyingAt(s)-18*s,W*.36,lift),y=gy+20-lift*62*s,wide=(16+70*beam)*s,g=X.createLinearGradient(x-wide,0,x+wide,0);g.addColorStop(0,'#fff0b000');g.addColorStop(.5,'#fff6d8dd');g.addColorStop(1,'#fff0b000');X.globalAlpha=beam;X.fillStyle=g;X.beginPath();X.moveTo(x-wide,-20);X.lineTo(x+wide,-20);X.lineTo(x+wide,gy+18*s);X.ellipse(x,gy+18*s,wide,12*s,0,0,Math.PI);X.fill();X.globalAlpha=1;
    const angel=k>change?Math.max(.01,part(k,change,change+.22)):0;heroIn(x+18*s*(1-lift),y+(calm?0:Math.sin(now*2)*4*s*angel),s*1.200,{turn:-Math.PI/2*(1-lift),angel,hurt:!angel,flying:angel?0:null});
    const flash=1-Math.abs(k-change)/.11;if(flash>0){X.globalAlpha=Math.min(1,flash*1.500);glow(X,x,y-40*s,170*s,'#ffffff');E(X,'#fff',x,y-40*s,75*s*flash,85*s*flash);X.globalAlpha=1}
    impact(x,y-40*s,s*1.700,(k-change)*time,'#ffd75e');if(angel){feathers(18,x,y-30*s,W*.55,gy);ink(ANGEL.name,W/2,gy*.2,{size:Math.min(64,W*.075),color:'#ffe9a0',edge:8,alpha:part(k,change+.12,change+.24)})}},
  strike(k,{gy,s,scene:{hits:[cut],time}}){
    const ready=part(k,0,cut-.06),dash=part(k,cut-.06,cut+.03),after=part(k,cut+.12,.92),bx=W*.68,by=gy+22;ruinedRoom(gy,s,1);
    if(after<1){X.save();X.globalAlpha=1-after;bossIn(bx+(calm||!after?0:Math.sin(now*50)*3*s),by,s*.95);X.restore()}
    if(k<cut)for(let i=0;i<5;i++){const p=((calm?.5:now*1.400)+i/5)%1;X.globalAlpha=ready*(1-p);X.strokeStyle='#b46bff';X.lineWidth=6*s;X.beginPath();X.ellipse(bx,by-70*s,(30+p*110)*s,(30+p*80)*s,0,0,TAU);X.stroke()}X.globalAlpha=1;
    const x=W*mix(.3,.9,dash),y=gy-mix(48,30,dash)*s;if(k>cut-.03){X.save();X.globalAlpha=1-part(k,cut+.2,cut+.45);X.translate(bx,by-70*s);X.rotate(-.16);for(const[h,c]of[[17,'#ffcf4a'],[10,'#fff0b0'],[5,'#fff']])E(X,c,0,0,W*.42*part(k,cut-.03,cut+.05),h*s);X.restore()}
    heroIn(x,y,s*1.150,{angel:1,flying:dash,swing:dash?.2+.79*dash:0,turn:dash>0&&dash<1?.35:0});impact(bx,by-70*s,s*2,(k-cut)*time,'#ffd75e');
    if(after)for(let i=0;i<46;i++){const a=seed(i)*TAU,r=(20+seed(i+3)*50+after*130)*s;X.globalAlpha=Math.min(1,after*4)*(1-after*.7);E(X,i%3?'#ffe9a0':'#fff',bx+Math.cos(a)*r,by-70*s+Math.sin(a)*r*.8-after*90*s,(1.500+seed(i+7)*3)*s)}X.globalAlpha=1;feathers(10,W/2,gy*.5,W,gy);veil('#fffdf0',part(k,.84,1))},
  dawn(k,{gy,s}){
    ruinedRoom(gy,s,.6);veil('#ffe9b0',.16);const up=1-(1-part(k,.05,.8))**2,x=W*.6,y=gy*mix(.75,.2,up),r=20*s;glow(X,x,y,gy*.95,'#ffe9a0aa');X.save();X.translate(x,y);X.scale(r/17,r/17);X.rotate(calm?0:Math.sin(now)*.15);P(X,'#ffd34d','M0 -26 L7 -8 L26 0 L7 8 L0 26 L-7 8 L-26 0 L-7 -8Z');P(X,'#fffbe0','M0 -17 L5 -5 L17 0 L5 5 L0 17 L-5 5 L-17 0 L-5 -5Z');X.restore();
    heroIn(W*.38,gy+22,s*1.150,{angel:1});if(S.mochi)paintCat(W*.5,gy+30,s*1.250,false);feathers(16,W/2,gy*.5,W,gy*1.100,.1);veil('#fffdf0',1-part(k,0,.3))}};
function finaleScreen(){const gy=(H-($('dlg').offsetHeight||110)-16)*.9,s=clamp(Math.min(W/250,gy/170),1,3.200),{scene,k}=movie;X.save();if(shake>.3&&opt('shake'))X.translate((R()-.5)*shake*2,(R()-.5)*shake*2);FINALE_VIEWS[scene.id](k,{gy,s,scene});X.globalAlpha=1;X.restore()}

/* ---------- world update ---------- */
const free=(x,y,r=.28)=>{for(const[i,j]of[[x-r,y-r],[x+r,y-r],[x-r,y],[x+r,y]])if(!open(S.map,Math.floor(i),Math.floor(j))||World.inHole(S,i,j)||S.map=='city'&&Traffic.blocks(traffic,i,j))return false;return!things.some(o=>o.solid&&Math.hypot(o.x-x,(o.y-y)*1.3)<.55)};
function walk(dt){
  if(S.map=='city')traffic=Traffic.update(traffic,S,dt);
  S.time+=dt;grace-=dt;let x=(keys.r||0)-(keys.l||0)+stick.x,y=(keys.d||0)-(keys.u||0)+stick.y;const l=Math.hypot(x,y);
  if(l>.1){const v=Walk.speed(running())*dt/Math.max(1,l);if(free(S.x+x*v,S.y))S.x+=x*v;if(free(S.x,S.y+y*v))S.y+=y*v;moving+=Walk.advance(dt,running());dir=Math.abs(x)>Math.abs(y)?(x<0?2:3):y<0?1:0;Mochi.follow(trail,S.x,S.y)}else moving=0;
  if(S.map=='town'&&S.x>26.2){if(S.quest)return enter('dungeon',1.6,13);S.x=25.6;keys.r=0;stick.x=0;return void scene(()=>talk([['You','I should talk to the elder first. He is under the big wisteria.']]))}
  if(World.falls(S))return void scene(fallDown);
  const next=World.leave(S);if(next)return enter(next.map,next.x,next.y);
  near=null;let bd=9;for(const o of things)if(o.verb){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<(o.r||1.35)&&d<bd){bd=d;near=o}}
  greet();
  $('tip').hidden=!near;if(near){$('tip').textContent=(touch?'':'Space: ')+near.verb;$('act').textContent=near.verb}else $('act').textContent='Action';
  if(pressed){pressed=false;if(near){const o=near;scene(()=>use(o));return}}
  for(const f of foes){if(Monster.step(f,S,dt,free,{hidden:grace>0})=='noticed')SFX.spot();const d=Math.hypot(S.x-f.x,S.y-f.y);
    if(d<(FOES[f.k].boss?1.7:.75)&&grace<0){meet(f);return}}
}

/* ---------- drawing the world ---------- */
const petals=Array.from({length:calm?0:46},()=>({x:R(),y:R(),s:.5+R(),p:R()*9}));
/* sparks that rise from the lava */
const drawEmbers=c=>{for(const p of falling()){const x=((p.x+now*.012*p.s+Math.sin(now*1.3+p.p)*.02)%1)*W,y=(1-(p.y+now*.05*p.s)%1)*H,r=1+p.s*1.4;E(c,'#ff6b2a55',x,y,r*2.4);E(c,'#ffc14d',x,y,r)}};
/* tiny lights that float up from the glowing moss */
const drawSpores=c=>{for(const p of falling()){const x=((p.x+now*.008*p.s+Math.sin(now*.7+p.p)*.03)%1)*W,y=(1-(p.y+now*.018*p.s)%1)*H,r=1+p.s;E(c,'#4ff0dc33',x,y,r*2.8);E(c,'#c9fff6',x,y,r)}};
/* two layers of falling snow, with a soft blue edge so it shows up on white ground */
const drawSnow=c=>{for(const layer of[1,1.7])for(const p of falling()){const x=((p.x*layer+now*.03*p.s+Math.sin(now*.9+p.p*layer)*.02)%1)*W,y=((p.y*layer+now*.1*p.s*layer)%1)*H,r=(1.4+p.s*1.6)*layer;E(c,'#8fb0de66',x,y,r+1.2);E(c,'#fff',x,y,r)}};
const falling=()=>petals.slice(0,petals.length*opt('weather'));
const drawPetals=(c,col='#d9c4fb')=>{c.fillStyle=col;for(const p of falling()){const x=((p.x+now*.018*p.s+Math.sin(now+p.p)*.012)%1)*W,y=((p.y+now*.045*p.s)%1)*H;c.beginPath();c.ellipse(x,y,5*p.s,2.6*p.s,now*p.s+p.p,0,TAU);c.fill()}};
/* your title, floating over your head */
const bubble=(text,x,y)=>{X.font='700 15px "Zen Maru Gothic",sans-serif';const w=X.measureText(text).width/2+12;RR(X,'#fff7e6',x-w,y-19,w*2,27,detail?3:10);P(X,'#fff7e6',`M${x-6|0} ${y+6|0} L${x+6|0} ${y+6|0} L${x|0} ${y+15|0}Z`);ink(text,x,y,{size:15,color:'#33204f',edge:0})};
const nameTag=(text,x,y)=>ink(text,x,y,{size:13,color:'#ffd98a'});
/* the darkness of the Underground is a black sheet with holes in it, for everything that glows. The holes of things that never move are cut once */
const DIM=8,lightMaps=new Map(),night=canvas(8,8).getContext('2d',{willReadFrequently:true});
const hole=(c,x,y,r,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(.45,`rgba(0,0,0,${a*.7})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
function lightMap(M){let l=lightMaps.get(M);if(l)return l;l=canvas(M.w*DIM,M.h*DIM);lightMaps.set(M,l);const c=l.getContext('2d',{willReadFrequently:true}),at=(x,y,r,a)=>hole(c,x*DIM,y*DIM,r*DIM,a);c.fillStyle=M.dim;c.fillRect(0,0,l.width,l.height);c.globalCompositeOperation='destination-out';
  for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++){const t=M.g[y][x],v=(x*7+y*13)%6,low=y>0&&M.g[y-1][x]!='#';if(t=='w')at(x+.5,y+.5,1.7,.34);if(t=='#'&&low&&(v==0||v==1||v==3))at(x+.5,y+.3,1.9,.6);if(t=='#'&&!low&&v==2&&M.g[y+1]?.[x]!='#')at(x+.4,y+.6,1.6,.55)}
  for(const o of M.things)if(o.glow)at(o.x,o.y-.7,o.big?3:2.6,.85);return l}
function darkness(M,cx,cy,vw,vh){const k=DIM/T,w=Math.ceil(vw*k)+1,h=Math.ceil(vh*k)+1,c=night;roomFor(c,w,h);c.globalCompositeOperation='copy';c.fillStyle=M.dim;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.globalCompositeOperation='source-over';c.clearRect(-cx*k,-cy*k,M.w*DIM,M.h*DIM);c.drawImage(lightMap(M),-cx*k,-cy*k);
  c.globalCompositeOperation='destination-out';const at=(x,y,r,a)=>hole(c,(x*T-cx)*k,(y*T-cy)*k,r*DIM,a);at(S.x,S.y-.6,4.4+(calm?0:Math.sin(now*2.2)*.12),1);for(const f of foes)at(f.x,f.y-.6,1.5,.7);for(const f of Online.friends())if(f.map==S.map)at(f.x,f.y-.6,3,.9);c.globalCompositeOperation='source-over';
  X.save();X.imageSmoothingEnabled=true;X.drawImage(c.canvas,0,0,w,h,0,0,w/k*z,h/k*z);X.restore();
  /* crystals in the walls twinkle like stars, even in the dark */
  for(let i=0;i<STARS.length;i++){const x=STARS[i][0]*M.w,y=STARS[i][1]*M.h,sx=(x*T-cx)*z,sy=(y*T-30-cy)*z;if(sx<0||sy<0||sx>W||sy>H||M.g[y|0][x|0]!='#')continue;const a=calm?.6:.5+.5*Math.sin(now*STARS[i][2]+i);if(a<.15)continue;X.globalAlpha=a;E(X,i%3?'#d6f8ff':'#c9b0ff',sx,sy,(1+i%3*.6)*z);if(i%7==0){RR(X,'#ffffff',sx-5*z,sy-.6*z,10*z,1.200*z);RR(X,'#ffffff',sx-.6*z,sy-5*z,1.200*z,10*z)}}X.globalAlpha=1;corners(.35)}
const STARS=Array.from({length:420},(_,i)=>[seed(i+.15),seed(i+.65),.6+seed(i)*1.5]);
const still={x:0,y:0};                               // keeps the color pattern in place on the ground
/* the shadows of clouds, warm light from the top left and dark corners */
function skyLight(M,cx,cy){const col=M.snow?'#1c3a7a':M.fire?'#1a0610':'#101a4a';for(let i=0;i<5;i++){const w=(210+seed(i)*150)*z,span=W+w*4,x=((seed(i+3)*span+(calm?0:now*13*z)-cx*z*1)%span+span)%span-w*2,yspan=H+w*2,y=((seed(i+8)*yspan-cy*z)%yspan+yspan)%yspan-w;for(const[a,b,r]of[[0,0,1],[.6,.12,.7],[-.6,.1,.75]])E(X,col+'17',x+a*w,y+b*w,w*.62*r,w*.27*r)}
  const g=X.createLinearGradient(0,0,W*.8,H);g.addColorStop(0,M.snow?'#fff6d92e':M.fire?'#ffb35c30':'#ffe9a838');g.addColorStop(.5,'#ffe9a800');g.addColorStop(1,'#1b104030');X.fillStyle=g;X.fillRect(0,0,W,H);corners(.42)}
function corners(a){const g=X.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.hypot(W,H)*.56);g.addColorStop(0,'#0d081900');g.addColorStop(1,'#0d0819'+Math.round(a*255).toString(16).padStart(2,'0'));X.fillStyle=g;X.fillRect(0,0,W,H)}
/* mist far away, and stones and grass that get bigger when they are closer */
function stage(gy,s){const snow=S?.map=='snow',fire=S?.map=='volcano',deep=S?.map=='deep',dream=B?.f?.dream,mist=dream?'#c79bff':snow?'#ffffff':fire?'#ff8a4c':deep?'#4fc8ff':'#9fd8d0',g=X.createLinearGradient(0,gy-120*s,0,gy+16*s);g.addColorStop(0,mist+'00');g.addColorStop(1,mist+'52');X.fillStyle=g;X.fillRect(0,gy-120*s,W,136*s);
  const far=H-gy;for(let i=0;i<70;i++){const k=seed(i+.2)**1.5,x=seed(i+.6)*W,y=gy+6*s+k*far*.95,r=(1.5+k*7)*s*.7;if(i%3)E(X,(snow?'#8ea8d6':'#05030f')+'55',x,y,r*2.2,r*.6);else if(snow||fire||deep||dream){E(X,'#0005',x+r*.4,y+r*.4,r*1.2,r*.6);E(X,dream?'#8f6bd6':snow?'#fff':deep?'#40548c':'#7a5a62',x,y,r,r*.65)}else for(let b=-1;b<2;b++){X.strokeStyle=b?'#2f6b57':'#4f9a72';X.lineWidth=Math.max(1.500,r*.35);X.beginPath();X.moveTo(x+b*r*.5,y);X.lineTo(x+b*r*1.1,y-r*2.2);X.stroke()}}
  const f=X.createRadialGradient(W/2,gy+20*s,0,W/2,gy+20*s,W*.5);f.addColorStop(0,mist+'30');f.addColorStop(1,mist+'00');X.fillStyle=f;X.save();X.translate(0,(gy+20*s)*.72);X.scale(1,.28);X.fillRect(0,0,W,H*4);X.restore()}
/* the last step of every picture: fewer colors, like an old game console */
function finish(){if(!detail)return;const d=X.getImageData(0,0,cv.width,cv.height);Pixels.fewerColors(d.data,cv.width,still.x,still.y);X.putImageData(d,0,0)}
function world(){
  if(fall?.air)return shaft();if(climb?.up)return ropeShaft();
  const M=MAPS[S.map],vw=W/z,vh=H/z,k=calm?1:.12;cam.x+=(S.x*T-cam.x)*k;cam.y+=(S.y*T-24-cam.y)*k;
  const lim=(v,s,m)=>s>m?m/2:clamp(v,s/2,m-s/2),snap=v=>detail?Math.round(v*detail)/detail:v,cx=snap(lim(cam.x,vw,M.w*T)-vw/2),cy=snap(lim(cam.y,vh,M.h*T)-vh/2);if(detail){still.x=Math.round(cx*detail);still.y=Math.round(cy*detail)}
  X.fillStyle=M.city?'#3a3753':M.cave?'#0a1024':M.deep?'#111a36':M.room?'#1b1430':M.dark?'#0f2a30':M.snow?'#bccde6':M.fire?'#33222b':'#3f7a50';X.fillRect(0,0,W,H);X.save();X.scale(z,z);if(fall&&shake>.3&&opt('shake'))X.translate((R()-.5)*shake,(R()-.5)*shake);X.translate(-cx,-cy);X.drawImage(ground(S.map),0,0,M.w*T,M.h*T);if(fall?.crack)drawHole(fall);else if(!fall&&World.holeOpen(S))drawHole(oldHole);
  if(M.fire)for(let y=Math.max(0,cy/T|0);y<Math.min(M.h,(cy+vh)/T+1);y++)for(let x=Math.max(0,cx/T|0);x<Math.min(M.w,(cx+vw)/T+1);x++)if(M.g[y][x]=='l'){const s=seed(x*7+y*31),k=((calm?0:now*.45)+s)%1;X.globalAlpha=1-k;E(X,'#ffe88a',x*T+8+s*32,y*T+38-seed(s*5)*26,2+k*7,1+k*4)}X.globalAlpha=1;
  if(M.deep)for(let y=Math.max(0,cy/T|0);y<Math.min(M.h,(cy+vh)/T+1);y++)for(let x=Math.max(0,cx/T|0);x<Math.min(M.w,(cx+vw)/T+1);x++)if(M.g[y][x]=='w'){const s=seed(x*7+y*31),k=((calm?0:now*.3)+s)%1;X.globalAlpha=Math.sin(k*Math.PI)*.8;RR(X,'#c9f8ff',x*T+4+s*22,y*T+6+((s*37+k*14)%36),12+s*8,2.4,1)}X.globalAlpha=1;
  if(S.map=='town')for(let i=0;i<3;i++){const a=now*(.4+i*.1)+i*2,x=19.5*T+Math.cos(a)*(62-i*14),y=13.5*T+Math.sin(a)*(26-i*5);X.save();X.translate(x,y);X.rotate(Math.atan2(Math.cos(a)*.42,-Math.sin(a)));P(X,i==1?'#fff7e6':'#ff8a4c','M-14 -5 L-7 0 Q2 -7 11 0 Q2 7 -7 0 L-14 5Z');X.restore()}
  if(detail&&S.map=='town')for(let i=0;i<9;i++){const a=(calm?0:now*.5)+i*1.9,k=.5+.5*Math.sin(a*2);X.globalAlpha=k*.7;X.fillStyle='#d6f6ff';X.fillRect(19.5*T+Math.cos(i*2.4)*86,13.5*T+Math.sin(i*2.4)*46+Math.sin(a)*3,10+i%3*7,2)}X.globalAlpha=1;
  const q=[],x0=(cx/T|0)-1,x1=(cx+vw)/T+1,y0=(cy/T|0)-1,y1=(cy+vh)/T+3;
  for(let y=Math.max(0,y0);y<Math.min(M.h,y1);y++)for(let x=Math.max(0,x0);x<Math.min(M.w,x1);x++)if(M.g[y][x]=='#'&&!M.room){const v=(x*7+y*13)%6,low=y>0&&M.g[y-1][x]!='#'||y>1&&M.g[y-2][x]!='#';if(M.city){q.push([y+1,()=>low?X.drawImage(sprite('ch'+v,72,54,c=>hedge(c,v)),x*T-12,y*T-4,72,54):X.drawImage(sprite('cb'+v,72,130,c=>highrise(c,v)),x*T-12,y*T-80,72,130)]);continue}if(M.deep){const wide=!low&&(x*5+y*3)%7<3;q.push([y+1,()=>low?X.drawImage(sprite('cf'+v,72,54,c=>caveFloor(c,v)),x*T-12,y*T-4,72,54):wide?X.drawImage(sprite('cp'+v%2,150,130,c=>cavePillar(c,v)),x*T-51,y*T-80,150,130):X.drawImage(sprite('cw'+v,72,130,c=>caveWall(c,v)),x*T-12,y*T-80,72,130)]);continue}if(M.fire){const wide=[0,1,2].every(j=>[-1,0,1,2].every(i=>'#l'.includes(M.g[y-j]?.[x+i]??'#')))&&(x*5+y*3)%7<3,tree=v%3==1;q.push([y+1,()=>wide?X.drawImage(sprite('fv'+v%2,170,150,c=>volcano(c,v)),x*T-61-v*2,y*T-100-v*7,170+v*4,150+v*7):low?X.drawImage(sprite('fs'+v,72,54,c=>slag(c,v)),x*T-12,y*T-4,72,54):X.drawImage(sprite((tree?'ft':'fk')+v%2,72,130,c=>(tree?burntTree:spikes)(c,v)),x*T-12,y*T-80,72,130)]);continue}if(M.snow){q.push([y+1,()=>low?X.drawImage(sprite('sd'+v,72,54,c=>drift(c,v)),x*T-12,y*T-4,72,54):(x*5+y*3)%7<3?X.drawImage(sprite('sm'+v%2,150,130,c=>mountain(c,v)),x*T-51-v*2,y*T-80-v*7,150+v*4,130+v*7):X.drawImage(sprite('sp'+v%2,72,130,c=>pine(c,v)),x*T-12,y*T-80,72,130)]);continue}q.push([y+1,()=>low?X.drawImage(sprite('u'+v+!!M.dark,72,54,c=>bush(c,v,M.dark)),x*T-12,y*T-4,72,54):X.drawImage(sprite('b'+v+!!M.dark,72,130,c=>bamboo(c,v,M.dark)),x*T-12,y*T-80,72,130)])}
  for(const o of things)q.push([o.y,()=>{X.save();X.translate(o.x*T,o.y*T);if(o.s)X.scale(o.s,o.s);if(o.npc){const{jump=0,...move}=Welcome.move(o,now);X.save();if(jump&&!calm)X.translate(0,-Math.abs(Math.sin((now-o.hello.at)*7))*13*jump);person(X,{...o.npc,...move,...(jump&&{wave:jump})},Math.abs(S.x-o.x)<2.5&&Math.abs(S.y-o.y)<2.5||jump||Welcome.strength(o,now)?(S.x<o.x?2:3):0);X.restore();Quests.mark(S,o.id)&&questMark(X,Quests.mark(S,o.id))}else{if(o.glow?.())glow(X,0,-30,110,o.gc||'#ffb35c77');if(o.big){const behind=World.hides(o,S)&&o.id!='gate'&&o.id!='pass';o.alpha??=1;o.alpha+=((behind?o.clear||.55:1)-o.alpha)*.2;X.globalAlpha=o.alpha}o.big||o.solid?solid(X,o.big?BUILDING:MONSTER,k=>o.draw(k),true,o):o.draw(X)}X.restore()}]);
  for(const f of foes)q.push([f.y,()=>paintFoe(f)]);
  if(M.city){q.push([4.900,drawTrain]);for(const one of traffic)q.push([CITY.lanes[one.lane].y,()=>drawCar(one)])}
  if(S.mochi){const p=trail[0],b=moving&&!calm?Math.abs(Math.sin(now*12))*4:0;q.push([p.y-.01,()=>fall?.wake?paintCat(p.x*T,p.y*T,1,true):tumble(p.x,p.y,()=>paintCat(p.x*T,p.y*T-b,1,p.x<=S.x))])}
  q.push([S.y,()=>tumble(S.x,S.y,()=>paint(X,{art:'hero',running:running()},S.x*T,S.y*T,.95,dir,moving))]);
  const mates=Online.friends().filter(f=>f.map==S.map);for(const f of mates){q.push([f.y,()=>{X.save();X.translate(f.x*T,f.y*T);X.scale(.95,.95);person(X,{...Look.toPerson(f.look),running:f.running},f.dir,f.moving?now:0);X.restore()}]);if(f.mochi)q.push([f.y-.01,()=>paintCat(f.x*T+(f.dir==2?34:-34),f.y*T,1,f.dir!=2)])}
  q.sort((a,b)=>a[0]-b[0]);for(const o of q)o[1]();for(const f of mates){nameTag(`${f.name}, level ${f.lv}${f.fighting?' (fighting)':''}`,f.x*T,f.y*T-98);if(f.talked<GREETING_TIME)bubble(greetingText(f.hello.id),f.x*T,f.y*T-120)}const host=!busy&&hello();if(host)bubble(host.hello.says,host.x*T,host.y*T-(Quests.mark(S,host.id)?132:104)*(host.s||1));if(greeting&&now-greeting.at<GREETING_TIME)bubble(greetingText(greeting.id),S.x*T,S.y*T-120);if(opt('tag')&&!fall&&!climb)nameTag(Names.tag(S,Titles.name(S)),S.x*T,S.y*T-98);X.restore();
  if(detail&&!M.room&&!M.dark&&!M.deep)skyLight(M,cx,cy);
  if(M.deep)darkness(M,cx,cy,vw,vh);
  else if(M.dark){const px=(S.x*T-cx)*z,py=(S.y*T-24-cy)*z,g=X.createRadialGradient(px,py,90*z,px,py,470*z);g.addColorStop(0,'#0b142600');g.addColorStop(.6,'#0b1426a0');g.addColorStop(1,'#0b1426e6');X.fillStyle=g;X.fillRect(0,0,W,H);glow(X,px,py,190*z,'#ffcf8a22')}
  else{X.fillStyle=M.city?'#0e0a4a70':M.snow?'#3a5fa012':M.fire?'#ff5a1f12':'#6b3fa01c';X.fillRect(0,0,W,H)}
  if(M.city)cityLights(cx,cy);
  if(!M.room)M.snow?drawSnow(X):M.fire?drawEmbers(X):M.deep?drawSpores(X):drawPetals(X,M.dark?'#a57fe899':'#ead9ff');
  if(climb?.white){X.globalAlpha=climb.white;X.fillStyle='#fff8e8';X.fillRect(0,0,W,H);X.globalAlpha=1}
  if(climb?.dark){X.globalAlpha=climb.dark;X.fillStyle='#02030a';X.fillRect(0,0,W,H);X.globalAlpha=1}
  if(fall?.wake>.45){X.globalAlpha=(fall.wake-.45)/.55;X.fillStyle='#02030a';X.fillRect(0,0,W,H);X.globalAlpha=1}}

/* sky, moon and hills shared by title and battle */
function sky(gy,c1,c2,c3){const g=X.createLinearGradient(0,0,0,gy);g.addColorStop(0,c1);g.addColorStop(1,c2);X.fillStyle=g;X.fillRect(0,0,W,H);const r=Math.min(W,H)*.2,mx=W*.5,my=gy*.5;glow(X,mx,my,r*2.4,'#ffe9d055');E(X,'#fff0d6',mx,my,r);E(X,'#f3dcc0',mx+r*.3,my-r*.2,r*.2);E(X,'#f3dcc0',mx-r*.35,my+r*.3,r*.14);
  for(let k=0;k<2;k++){X.fillStyle=c3[k];X.beginPath();X.moveTo(0,H);for(let i=0;i<=12;i++){const x=W*i/12,y=gy-(k?20:60)-Math.abs(Math.sin(i*1.7+k*2))*(k?50:100);X.lineTo(x,y)}X.lineTo(W,H);X.fill()}}
const row=(gy,s,dark,gap)=>{for(let i=0;i*34*s<W+80;i++){const x=i*34*s-30,m=(x+36*s)/W;if(m>gap&&m<1-gap)continue;X.drawImage(sprite('b'+i%6+dark,72,130,c=>bamboo(c,i%6,dark)),x,gy-126*s,72*s,130*s)}};
function strands(n,len){for(let i=0;i<n;i++){const x=(i+.5)*W/n+Math.sin(now*.8+i)*4,l=len*(.45+seed(i+2)*.75)*(.55+Math.abs(i/n-.5));X.drawImage(sprite('st'+i%5,28,200,c=>{for(let j=0;j<190;j+=6){const q=j/190;for(let k=-1;k<2;k++)E(c,['#7a4fc4','#9a72dc','#bd9cf3','#e9dbff'][Math.min(3,q*3.4+seed(i*9+j+k)*.8|0)],14+k*6*(1-q)+seed(j+k)*3-1.5,6+j,5.4*(1-q*.7))}}),x-16,-8,32,l)}}
function titleScreen(){const gy=H*.8,s=clamp(H/420,.9,2);sky(gy,'#3b2470','#e58ca8',['#8a5a9e','#5b3d7f']);row(gy+14,s*1.5,true,.2);P2('#2b1f4a',gy);X.save();X.translate(W*(W>700?.74:.8),gy+12);const t=s*1.25;X.scale(t,t);X.drawImage(sprite('wis',330,300,q=>{q.translate(165,278);wisteria(q,1.55)}),-165*.7,-278*.7,330*.7,300*.7);X.restore();X.save();X.translate(W*(W>700?.3:.27),gy+8);X.scale(1.3,1.3);torii(X,s*.85);X.restore();paint(X,{art:'hero'},W*.5,gy+30,s*1.5,3,0);strands(Math.ceil(W/30),H*.34);drawPetals(X)}
const P2=(col,gy)=>{X.fillStyle=col;X.beginPath();X.moveTo(0,gy+10);X.quadraticCurveTo(W/2,gy-26,W,gy+10);X.lineTo(W,H);X.lineTo(0,H);X.fill()};
/* copies of the hero. The ones standing lower are nearer, so they are drawn in front */
function drawClones(front,hx,ex,y,s){CLONES.forEach(({home},i)=>{if(home[1]>0!=front)return;const p=Clones.place(i,B.hx);X.save();X.translate(hx+(ex-hx)*p.x,y+p.y*s*.8);if(p.flip)X.scale(-1,1);
  ghost(0,0,s*1.1*(.6+.4*B.clones),{swing:B.hx?Math.round((B.swing??0)*4)/4:null},B.clones*.6,true);X.restore()})}
/* sword cuts: a bright curved blade shape that sweeps across the monster */
function drawCuts(x,y,s,dt){B.cuts=Cuts.update(B.cuts,dt);for(const cut of B.cuts){if(cut.time<cut.wait)continue;const p=Cuts.progress(cut),ease=v=>1-(1-clamp(v,0,1))**3,a=-1+2*ease((p-.35)/.65),b=-1+2*ease(p/.45),len=46*s*cut.size;
  const blade=(w,col)=>{X.fillStyle=col;X.beginPath();for(let i=0;i<=28;i++){const k=i<=14?i/14:(28-i)/14,u=a+(b-a)*k,side=i<=14?-1:.35;X.lineTo(u*len,-len*.3*(1-u*u)+side*w*Math.sin(k*Math.PI))}X.fill()};
  X.save();X.translate(x,y);if(cut.fire&&b>a){const cos=Math.cos(cut.angle),sin=Math.sin(cut.angle);blaze(X,cut.fire,Array.from({length:9},(_,i)=>{const u=a+(b-a)*(i+.5)/9,px=u*len,py=-len*.3*(1-u*u);return[px*cos-py*sin,px*sin+py*cos]}),26*s*cut.size**.5*Math.sin(p*Math.PI))}X.rotate(cut.angle);blade(12*s*cut.size**.5,'#1b143088');blade(9*s*cut.size**.5,cut.color);blade(4.5*s*cut.size**.5,'#fff');X.restore()}}
function drawSwirl(x,y,s){const {v,col}=B.swirl;if(v>=1){B.swirl=null;return}X.save();X.globalAlpha=Math.min(1,v*5,(1-v)*3);for(let i=0;i<34;i++){const a=i*2.4+v*11,h=(i/34+v*.6)%1,r=(20+h*34)*s;X.save();X.translate(x+Math.cos(a)*r,y-h*105*s+Math.sin(a)*r*.28);X.rotate(a);E(X,i%3?col:'#fff',0,0,4.2*s*.8,2.2*s*.8);X.restore()}X.restore()}
function snowScene(gy,s,boss){sky(gy,boss?'#22305c':'#4f78bd',boss?'#7f9fd2':'#cfe2f8',boss?['#6f8abb','#8aa3cf']:['#a9bfe0','#c3d4ec']);
  /* a row of tall mountains far away, mist, and smaller ones in front. Drawn at their real size, so the pixels all match */
  const u=dpr/(detail||2),peak=(name,i,mid,w,h)=>{w=Math.round(w);h=Math.round(h);X.drawImage(sprite(`${name}${i}_${w}_${h}_${u}`,w*u,h*u,c=>{c.scale(w*u/150,h*u/130);mountain(c,i)}),mid-w/2,gy+10-h,w,h)};
  for(let i=0;i<4;i++)peak('far',i,W*(i+.5)/4+(seed(i+4)-.5)*W*.05,W*.34,gy*(.6+seed(i+2)*.16));
  const g=X.createLinearGradient(0,gy*.4,0,gy);g.addColorStop(0,'#dfeafa00');g.addColorStop(1,'#dfeafacc');X.fillStyle=g;X.fillRect(0,gy*.4,W,gy*.6);
  for(let i=0;i<5;i++)peak('near',i,W*i/4,W*.23,gy*(.3+seed(i+9)*.1));
  for(let i=0;i*30*s<W+80;i++){const x=i*30*s-30,m=(x+36*s)/W;if(m>.2&&m<.8)continue;X.drawImage(sprite('sp'+i%2,72,130,c=>pine(c,i)),x,gy-116*s*.9,72*s*.9,130*s*.9)}P2(boss?'#c3d3ec':'#eef4fd',gy)}
/* sparks, the timing ring and the numbers that float up */
function battleEffects(pos,s,boss,dt){
  B.fx=B.fx.filter(p=>(p.t-=dt)>0);for(const p of B.fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;const b=pos[p.who];E(X,p.col,b[0]+p.x*s*.6,b[1]+p.y*s*.8,3.4*s*Math.min(1,p.t*2),2.2*s*Math.min(1,p.t*2))}
  if(B.ring){const {who,v}=B.ring,b=pos[who],y=b[1]-(boss&&who=='foe'?62:36)*s,r=26*s,attack=who=='foe',grade=attack?Timing.attack(v):Timing.block(v);
    const circle=(size,w,col)=>{X.lineWidth=w;X.strokeStyle=col;X.beginPath();X.arc(b[0],y,Math.max(2,r*size),0,TAU);X.stroke()};
    if(attack){const{inside,outside}=Timing.circles();circle((inside+outside)/2,r*(outside-inside),'#1b143077');for(const c of[inside,outside]){circle(c,6,'#1b1430');circle(c,3,'#9cf0a8')}}
    circle(1,8,'#1b1430');circle(1,4,'#fff');if(!B.dark)circle(Timing.size(v),6,['#ff6b57','#9cf0a8','#ffe14d'][grade])}
  B.pops=B.pops.filter(p=>(p.t+=dt)<1.1);for(const p of B.pops){const b=pos[p.who];ink(p.txt,b[0],b[1]-(boss&&p.who=='foe'?110:78)*s-p.t*40,{size:(p.big?34:25)+s*3,color:p.col,edge:6,alpha:clamp(2.2-p.t*2,0,1),font:'"Kaisei Decol",serif'})}X.globalAlpha=1}
/* ---------- training scenes ---------- */
function dojoWall(gy,s,k){X.fillStyle=k.wall;X.fillRect(0,0,W,gy+4);const w=74*s,h=100*s,n=Math.ceil(W/w/2)+1;for(let i=-n;i<=n;i++)if(i)screen(X,k,W/2+i*w-w*.43,gy-6*s,w*.86,h);scroll(X,W/2,gy-14*s,s*1.05);
  X.fillStyle=k.beam;X.fillRect(0,gy-118*s,W,9*s);X.fillRect(0,gy-7*s,W,8*s);X.fillStyle=k.floor;X.fillRect(0,gy,W,H-gy);X.strokeStyle=k.line;X.lineWidth=2;for(let i=-12;i<=12;i++){X.beginPath();X.moveTo(W/2+i*W*.09,gy);X.lineTo(W/2+i*W*.2,H);X.stroke()}}
const orbs=(x,y,s,front)=>{for(let i=0;i<B.reps;i++){const a=(calm?0:now*1.6)+i*TAU/DOJO.reps;if(Math.sin(a)>0!=front)continue;const ox=x+Math.cos(a)*48*s,oy=y-34*s+Math.sin(a)*15*s;glow(X,ox,oy,20*s,'#5fb0ffcc');E(X,'#e8f6ff',ox,oy,5*s)}};
const TRAIN_ART={
  atk:{hero:.33,foe:.64,draw(p,s){X.save();X.translate(...p.foe);X.rotate(calm?0:Math.sin(now*30)*.16*B.ff);if(B.ff>.5)X.filter='brightness(1.5)';paint(X,{art:'dummy'},0,0,s*1.25);X.restore();trainee(p.hero[0]+B.hx*(p.foe[0]-p.hero[0])*.62,p.hero[1],s);drawCuts(p.foe[0],p.foe[1]-36*s,s,B.dt)}},
  def:{hero:.3,foe:.74,master:1,draw(p,s){trainee(...p.hero,s);if(B.guard){X.strokeStyle='#7cc8ffcc';X.lineWidth=4;X.beginPath();X.arc(p.hero[0],p.hero[1]-34*s,44*s,0,TAU);X.stroke()}
    const v=B.ring?Math.max(0,B.ring.v):-B.away;if(B.ring||B.away>0&&B.away<1){const x=p.hero[0]+20*s+(p.foe[0]-p.hero[0]-40*s)*Math.abs(v),y=p.hero[1]-38*s-Math.sin(Math.abs(v)*Math.PI)*(v<0?70:26)*s;X.save();X.translate(x,y);X.scale(s,s);X.rotate(now*9);E(X,'#c98f4a',0,0,8);E(X,'#e0ad68',-2,-2,4);L(X,'#7a4a2a',1.5,'M-7 2 Q0 6 7 2');X.restore()}}},
  maxmp:{hero:.5,foe:.5,draw(p,s){const[x,y]=p.hero,up=(8+B.reps*4+(calm?0:Math.sin(now*2)*3))*s;X.save();X.translate(x,y);X.scale(s,s);cushion(X);X.restore();glow(X,x,y-34*s-up,(55+B.reps*9)*s,'#5fb0ff88');orbs(x,y-up,s,false);trainee(x,y-up,s,0);orbs(x,y-up,s,true)}},
  maxhp:{hero:.45,foe:.45,draw(p,s){const[x,y]=p.hero,l=Math.min(1,Dojo.sink(B.lift,now-B.liftAt));B.shown+=(l-B.shown)*.3;const k=B.shown,bx=x+(1-k)*62*s,by=y-(k*84+Math.sin(k*Math.PI)*12)*s,shiver=k>.1&&!calm?Math.sin(now*40)*s*.8:0;const holding=k>.05;trainee(x,y,s,k>.7?0:3,holding);
    X.save();X.translate(bx+shiver,by);X.scale(s*1.1,s*1.1);boulder(X);X.restore();
    if(holding)for(const side of[-1,1]){const ax=x+side*14*s,ay=y-50*s,hx=bx+shiver+side*(k>.6?22:14)*s,hy=by-(k>.6?3:9)*s;X.lineCap='round';X.strokeStyle=armColor(HERO);X.lineWidth=8*s;X.beginPath();X.moveTo(ax,ay);X.lineTo(ax+(hx-ax)*.8,ay+(hy-ay)*.8);X.stroke();E(X,HERO.skin,hx,hy,4.2*s)}}}};
const trainee=(x,y,s,d=3,lifting)=>{X.save();if(B.hf>.3)X.filter='brightness(1.8)';paint(X,{art:'hero',lifting,swing:B.hx?B.swing??0:null},x,y,s*1.15,d,B.hx?now:0);X.restore()};
function trainScreen(dt){const panel=$('fight').offsetHeight+16,gy=(H-panel)*.86,s=clamp(Math.min(W/250,gy/170),1,3.2),M=MAPS[S.map],art=TRAIN_ART[B.drill],pos={hero:[W*art.hero,gy+22],foe:[W*art.foe,gy+22]};B.dt=dt;
  X.save();if(shake>.3&&opt('shake'))X.translate((R()-.5)*shake*2,(R()-.5)*shake*2);dojoWall(gy,s,WOOD[M.theme]);
  X.save();X.translate(art.master?pos.foe[0]:W*.86,(art.master?gy+22:gy+8)-Math.sin(Math.min(1,B.cheer)*Math.PI)*14*s);const ms=s*(art.master?1.15:.95);X.scale(ms,ms);person(X,M.master,2);X.restore();
  art.draw(pos,s);battleEffects(pos,s,false,dt);const dy=W<700?196:44;for(let i=0;i<DOJO.reps;i++){const x=W/2+(i-2)*34;E(X,'#1b1430',x,dy,14);E(X,i<B.reps?'#ffd98a':'#4b3f6e',x,dy,10)}X.restore()}
function fireScene(gy,s,boss){sky(gy,boss?'#2a0a12':'#4a1a26',boss?'#d9431f':'#e8803c',boss?['#a83a26','#8a2a22']:['#c96a48','#b3553c']);
  for(let i=0;i<4;i++){const k=(.75+seed(i+4)*.5)*s,w=170*k*.95;X.drawImage(sprite('fv'+i%2,170,150,c=>volcano(c,i)),W*(i+.5)/4-w/2,gy-140*k,w,150*k)}
  X.fillStyle='#ff6a1f';X.fillRect(0,gy-15*s,W,24*s);for(let i=0;i<14;i++){const x=((seed(i)+(calm?0:now*.015*(1+i%3)))%1.1-.05)*W;E(X,'#ffc14d',x,gy-(12-seed(i+5)*12)*s,22*s,2.6*s)}
  for(let i=0;i*34*s<W+80;i++){const x=i*34*s-30,m=(x+36*s)/W;if(m>.16&&m<.84)continue;X.drawImage(sprite('fk'+i%2,72,130,c=>spikes(c,i)),x,gy-112*s*.8,72*s*.8,130*s*.8)}P2(boss?'#2b1a22':'#46323a',gy)}
/* a cave full of glowing water. Far away, waterfalls come out of the dark */
function deepScene(gy,s,boss){const g=X.createLinearGradient(0,0,0,gy);g.addColorStop(0,boss?'#05030f':'#070d22');g.addColorStop(1,boss?'#2a1a58':'#1d3f6e');X.fillStyle=g;X.fillRect(0,0,W,H);
  for(let i=0;i<80;i++){X.globalAlpha=calm?.6:.35+.6*Math.abs(Math.sin(now*(.4+seed(i))+i));E(X,i%3?'#d6f8ff':'#c9b0ff',seed(i+.3)*W,seed(i+.8)*gy*.66,1+i%3*.6)}X.globalAlpha=1;
  X.fillStyle=boss?'#120c2a':'#122046';X.beginPath();X.moveTo(0,0);for(let i=0;i<=16;i++){const x=W*i/16;X.lineTo(x,gy*(.05+seed(i+20)*.2)*(1.4-Math.abs(i/8-1)*.2));X.lineTo(x+W/32,gy*.04)}X.lineTo(W,0);X.fill();
  for(const[x,w]of[[.17,40],[.5,30],[.84,44]]){glow(X,W*x,gy*.6,130*s,boss?'#8a6fe044':'#4fc8ff44');X.fillStyle=boss?'#5a45b8':'#2f8fd0';X.fillRect(W*x-w*s/2,gy*.12,w*s,gy*.9);for(let i=0;i<8;i++){const k=((calm?0:now*(.5+i%3*.12))+seed(i+x*9))%1;X.fillStyle=boss?'#c9b0ffaa':'#c9f8ffaa';X.fillRect(W*x-w*s/2+4+i*(w*s-8)/8,gy*(.12+k*.8),2.5*s,22*s)}}
  X.fillStyle=boss?'#33287a':'#1b86c9';X.fillRect(0,gy-16*s,W,26*s);for(let i=0;i<16;i++){const x=((seed(i)+(calm?0:now*.01*(1+i%3)))%1.1-.05)*W;E(X,boss?'#b79bff':'#8fe9ff',x,gy-(13-seed(i+5)*13)*s,20*s,1.8*s)}
  P2(boss?'#17112f':'#1a2b4c',gy);for(const[x,k,a,b]of[[.04,2.4],[.1,1.5,'#ff9be0','#a8479a'],[.93,2.6,'#8fe9ff','#2f6fd0'],[.87,1.4]]){glow(X,W*x,gy-20*s,70*s,(a||'#4ff0dc')+'66');X.save();X.translate(W*x,gy+10*s);X.scale(s,s);mushroom(X,0,0,k,a,b);X.restore()}}
function dreamScene(gy,s){const g=X.createLinearGradient(0,0,0,gy);g.addColorStop(0,'#150a33');g.addColorStop(.6,'#4a2a8a');g.addColorStop(1,'#c07ad0');X.fillStyle=g;X.fillRect(0,0,W,H);
  for(let i=0;i<70;i++)E(X,'#fff',seed(i)*W,seed(i+90)*gy*.8,.8+seed(i+40)*1.6*(calm?1:.6+.4*Math.sin(now*2+i)));
  X.strokeStyle='#e9dbff';for(let i=0;i<6;i++){const k=((calm?0:now*.08)+i/6)%1;X.globalAlpha=(1-k)*.35;X.lineWidth=5*s*k+1;X.beginPath();X.ellipse(W/2,gy*.52,k*W*.6,k*gy*.55,0,0,TAU);X.stroke()}X.globalAlpha=1;
  P2('#2a1657',gy);for(let i=0;i<9;i++)E(X,'#d9b8ff33',((seed(i+7)+(calm?0:now*.012*(1+i%3)))%1.3-.15)*W,gy+8+seed(i+3)*50,130*s*.6,16*s*.6)}
/* lava rain: three spots to stand on. The glowing ones get hit */
function drawRain(hx,y,s,gap){const{wave,v}=B.dodge;for(const lane of[0,1,2]){const x=hx+(lane-1)*gap,hot=wave.includes(lane);X.globalAlpha=hot?.35+v*.5:.3;E(X,hot?'#ff3b1f':'#9cf0a8',x,y,gap*.4,9*s);X.globalAlpha=1}}
function drawRocks(hx,y,s,gap){const{wave,v}=B.dodge;for(const lane of wave){const x=hx+(lane-1)*gap+(1-v)*40*s,ry=y-(1-v)*(y+60*s)-12*s;glow(X,x,ry,34*s,'#ff7a2fcc');P2D(x,ry,s)}}
const P2D=(x,y,s)=>{X.save();X.translate(x,y);X.scale(s,s);P(X,'#ff6b2a','M-13 -6 Q-4 -40 6 -58 Q8 -34 14 -6Z');P(X,'#ffd34d','M-7 -6 Q0 -28 4 -40 Q6 -22 8 -6Z');X.rotate(calm?0:now*5);P(X,'#3a262f','M-14 -4 L-6 -14 L8 -12 L15 0 L8 13 L-7 12Z');L(X,'#ff7a2f',2.5,'M-6 -8 L0 0 L-4 7 M6 -6 L4 3');X.restore()};
const iceBlock=(x,y,s)=>{X.save();X.translate(x,y);X.scale(s,s);X.globalAlpha=.62;P(X,'#a9e4ff','M-32 4 L-36 -44 L-20 -82 L16 -86 L34 -52 L33 4Z');X.globalAlpha=.8;P(X,'#e6f8ff','M-20 -82 L16 -86 L6 -62 L-14 -58Z M-32 -2 L-28 -42 L-22 -42 L-24 -2Z');L(X,'#fff',2.5,'M12 -50 L22 -28 M4 -30 L10 -14');X.restore()};
/* ---------- a small cutscene before every skill. B.film says which skill, and k goes from 0 to 1 ---------- */
const FILM_SOUNDS={petal(){[784,988,1175].forEach((f,i)=>note(f,i*.12,.5,'triangle',.06))},breeze(){SFX.heal()},clones(){[0,.25,.5].forEach(t=>note(300,t,.25,'sine',.1,90))},storm(){note(220,0,1.500,'sine',.09,660)},frost(){[1568,1319,1760].forEach((f,i)=>note(f,i*.16,.6,'sine',.05))},flame(){note(70,0,1.600,'sawtooth',.13,38);note(110,.4,1,'square',.05,50)},bolt(){[0,.45,.8].forEach(t=>{note(1800,t,.12,'sawtooth',.04,120);note(60,t+.05,.5,'square',.09,30)})},phoenix(){[523,659,784,1047,1319].forEach((f,i)=>note(f,i*.16,.7,'triangle',.07))}};
async function skillFilm(jutsu){
  if(!opt('films'))return;
  B.film={jutsu,k:0};document.body.classList.add('film');FILM_SOUNDS[jutsu.film.id]();let over=false;
  const skipped=wait(250).then(()=>over||onPress()); // the key that picked the skill does not skip it
  await Promise.race([tween(B.film,'k',1,jutsu.film.time*1000),skipped]);over=true;press=null;B.film=null;document.body.classList.remove('film')}
const heroFilm=(x,y,s,more={})=>{const mode=Modes.active(B.form);X.save();X.translate(x,y);paint(X,{art:'hero',mode,aura:!!mode,wide:1,...more},0,0,s,3,more.flying==null?0:1);X.restore()};
/* a see-through copy of you. It is drawn once and then used again, because drawing five ninjas for every picture is slow */
const ghost=(x,y,s,more,alpha,blurry)=>{const{side,up,down}=WIDE,mode=Modes.active(B.form),all=B.ghosts,key=JSON.stringify([more,blurry,mode?.name]);if(!all[key]){const k=blurry?GHOST_BLUR:X.getTransform().a*s,g=all[key]=canvas(Math.ceil(side*2*k),Math.ceil((up+down)*k)),c=g.getContext('2d');c.setTransform(k,0,0,k,side*k,up*k);paint(c,{art:'hero',mode,aura:!!mode,wide:1,...more},0,0,1,3,more.flying==null?0:1)}
  X.save();X.globalAlpha*=alpha;X.imageSmoothingEnabled=true;X.drawImage(all[key],x-side*s,y-up*s,side*2*s,(up+down)*s);X.restore()};
const GHOST_BLUR=.55;                           // a blurry copy is a tiny picture made big again. Smaller is blurrier
const rays=(x,y,col,n=22)=>{X.save();X.translate(x,y);X.fillStyle=col;const far=Math.hypot(W,H);for(let i=0;i<n;i++){const a=i*TAU/n+seed(i)*.2,w=.03+seed(i+5)*.045,near=far*(.2+.12*seed(i+(calm?0:Math.floor(now*9))));X.beginPath();X.moveTo(Math.cos(a)*near,Math.sin(a)*near);X.lineTo(Math.cos(a-w)*far,Math.sin(a-w)*far);X.lineTo(Math.cos(a+w)*far,Math.sin(a+w)*far);X.fill()}X.restore()};
/* petals, snow or sparks that fly around in circles */
const whirl=(n,x,y,wide,high,cols,size,speed=1)=>{for(let i=0;i<n;i++){const h=seed(i),a=i*2.4+(calm?0:now*speed*(2+seed(i+4))),r=.35+.65*h;X.save();X.translate(x+Math.cos(a)*wide*r,y-high*(h-.5)+Math.sin(a)*wide*.22*r);X.rotate(a*1.700);E(X,cols[i%cols.length],0,0,size*(.7+seed(i+8)*.7),size*.5);X.restore()}};
const zigzag=(x1,y1,x2,y2,w,step)=>{const spots=Array.from({length:9},(_,i)=>{const u=i/8,off=i%8?(seed(i*3+step)-.5)*(w*11):0;return[mix(x1,x2,u)+off,mix(y1,y2,u)+off*.25]});X.lineJoin='miter';X.lineCap='round';for(const[c,k]of[['#7a5fe0',2.600],['#ffe14d',1.300],['#fff',.5]]){X.strokeStyle=c;X.lineWidth=w*k;X.beginPath();for(const spot of spots)X.lineTo(...spot);X.stroke()}};
/* a long dragon of fire. grown is how much of it you can see */
function fireDragon(gy,s,grown){
  const t=calm?0:now*3,at=u=>[W*(-.1+.86*u),gy*(.5+.27*Math.sin(u*7.500-t))],last=grown;
  for(const[col,k]of[['#8f1608',1.250],['#ff5a14',1],['#ffb52e',.62]])for(let i=0;i<=46*last;i++){const u=i/46,[x,y]=at(u);E(X,col,x,y,(9+17*Math.sin(Math.min(1,u*1.150+.1)*Math.PI*.8))*s*k)}
  for(let i=2;i<=46*last;i+=3){const u=i/46,[x,y]=at(u),[a,b]=at(u+.02),turn=Math.atan2(b-y,a-x);X.save();X.translate(x,y);X.rotate(turn);X.scale(s,s);P(X,'#ffe26a','M-7 -19 L-3 -36 L7 -19Z');X.restore()}
  const[x,y]=at(last),[a,b]=at(last-.02);X.save();X.translate(x,y);X.rotate(Math.atan2(y-b,x-a)*.6);X.scale(s*1.900,s*1.900);glow(X,10,0,60,'#ffb52e99');
  P(X,'#8f1608','M-8 -13 L-40 -34 L-20 -6Z M-2 -15 L-26 -42 L-13 -9Z');P(X,'#ffe26a','M-9 -13 L-34 -29 L-19 -8Z');P(X,'#8f1608','M-22 -14 Q-6 -26 12 -17 L36 -11 L39 -1 L16 4 L30 10 L12 19 L-14 17 L-26 4Z');P(X,'#ff6a1f','M-20 -12 Q-6 -23 11 -14.500 L34 -9 L36 -2.500 L10 1 L-6 3 L-22 3Z');P(X,'#ff8a2e','M-18 5 L0 6 L25 9.500 L11 16.500 L-12 15Z');P(X,'#fff','M33 -2 L30 5 L27 -1Z M24 -1 L21 6 L18 0Z M20 8.500 L17 2.500 L14 8Z');P(X,'#fff2a0','M-2 -13 L10 -10 L1 -6Z');E(X,'#2a0502',4,-9.500,1.500,2);E(X,'#8f1608',31,-7.500,1.600,1.200);L(X,'#ffe26a',1.800,'M32 -6 Q46 -14 52 -4 M30 -4 Q42 4 50 8');X.restore()}
/* a giant bird of fire with open wings */
function fireBird(x,y,s,open){
  const beat=calm?0:Math.sin(now*6)*.16;X.save();X.translate(x,y);X.scale(s,s);glow(X,0,-6,115*open+1,'#ffb52eaa');
  for(const[i,turn]of[-.5,-.25,0,.25,.5].entries())feather(X,0,24,Math.PI/2+turn+(calm?0:Math.sin(now*4+i)*.06),66-Math.abs(turn)*30,11,'#d9341a','#ff9a2e');
  for(const side of[-1,1]){X.save();X.scale(side,1);X.rotate((1-open)*.9-beat);X.scale(.3+.7*open,1);for(const[n,long,edge,fill]of[[9,96,'#c4260f','#ff6a1f'],[7,64,'#ff6a1f','#ffb52e'],[5,38,'#ffb52e','#fff2a0']])for(let i=n-1;i>=0;i--){const u=i/(n-1);feather(X,14+30*(1-u),-14-10*(1-u),-1.050+u*1.500,long*(1-u*.35),11,edge,fill)}X.restore()}
  P(X,'#c4260f','M-15 -14 Q-17 26 0 40 Q17 26 15 -14 Q9 -34 5 -44 L-7 -44 Q-9 -34 -15 -14Z');P(X,'#ffb52e','M-10 -10 Q-11 20 0 31 Q11 20 10 -10 Q5 -26 0 -34 Q-6 -26 -10 -10Z');E(X,'#c4260f',0,-48,12,11);E(X,'#ff8a2e',0,-48,9.500,8.500);P(X,'#ffe26a','M9 -51 L24 -45 L9 -42Z');P(X,'#fff2a0','M-4 -56 L-14 -78 L0 -62 L2 -82 L6 -60 L16 -72 L8 -53Z');E(X,'#2a0502',4,-49.500,2,2.400);E(X,'#fff',4.800,-50.300,.8);X.restore()}
/* colors: dark and bright background, rays. draw gets the place where you stand and how far the cutscene is */
const FILMS={
  petal:{dark:'#4a1238',light:'#c9417f',ray:'#ffd9ea55',draw(k,{x,y,s,gy}){
    const open=part(k,.05,.5);X.save();X.translate(x,y-42*s);X.rotate(calm?0:now*.35);for(const[n,long,edge,fill]of[[10,92,'#d9417f','#ff8fc0'],[8,62,'#ff8fc0','#ffc4dc'],[6,36,'#ffc4dc','#fff0f6']])for(let i=0;i<n;i++)feather(X,0,0,i*TAU/n+n,long*s*open+4,24*s*open+4,edge,fill);X.restore();
    whirl(34,x,y-40*s,W*.42,gy*.9,['#ff8fc0','#ffd9ea','#fff'],5*s);const cut=part(k,.55,.72);heroFilm(x+cut*26*s,y,s*1.500,{swing:cut||.05});if(cut)slash(x+66*s,y-42*s,s,k,'#ff8fc0')}},
  breeze:{dark:'#0f3d33',light:'#3fae7a',ray:'#d9ffe655',draw(k,{x,y,s,gy}){
    glow(X,x,y-40*s,130*s*part(k,.05,.5)+1,'#d9ffb0bb');for(let i=0;i<4;i++){const u=((calm?.5:now*.7)+i/4)%1;X.globalAlpha=(1-u)*part(k,.05,.3);X.strokeStyle='#d6ffc9';X.lineWidth=3.500*s;X.beginPath();X.ellipse(x,y-u*105*s,(52-u*14)*s,13*s,0,0,TAU);X.stroke()}X.globalAlpha=1;
    heroFilm(x,y-(calm?0:Math.sin(now*3)*3*s)-8*s*part(k,.2,.6),s*1.500,{cheer:part(k,.25,.5)});whirl(26,x,y-45*s,W*.36,gy*.85,['#9cf0a8','#4fae6b','#eaffd0'],6*s,.6);for(let i=0;i<9;i++){const u=((calm?.5:now*.6)+seed(i))%1,px=x+(seed(i+3)-.5)*150*s,py=y-u*125*s;X.globalAlpha=Math.min(1,u*5,(1-u)*3)*part(k,.2,.4);RR(X,'#eaffd0',px-6*s,py-2*s,12*s,4*s,s);RR(X,'#eaffd0',px-2*s,py-6*s,4*s,12*s,s)}X.globalAlpha=1}},
  clones:{dark:'#120e24',light:'#5a4a94',ray:'#c9b0ff33',draw(k,{x,y,s}){
    for(const[i,{film:[dx,dy,size]}]of CLONES.entries()){const from=.12+i*.11,out=1-(1-part(k,from,from+.14))**2;if(out>0){ghost(x+dx*s*out,y+dy*s*out,s*size,{swing:.05},.6*out,true);const puff=part(k,from+.05,from+.4);if(puff<1)for(let j=0;j<7;j++){X.globalAlpha=(1-puff)*.8;E(X,j%2?'#c9c4d8':'#9a90b8',x+dx*s+Math.cos(j)*puff*34*s,y+(dy-34)*s+Math.sin(j*2)*puff*30*s,(16-puff*7)*s)}X.globalAlpha=1}}
    heroFilm(x,y,s*1.500,{swing:part(k,.62,.78)||.05})}},
  storm:{dark:'#1d1040',light:'#7a4fc4',ray:'#e9dbff44',draw(k,{x,y,s,gy}){
    strands(Math.ceil(W/34),gy*.42*part(k,0,.3));const up=part(k,.1,.55),cx=x+W*.3;for(let i=0;i<15;i++){const u=i/14;if(u>up)break;const r=(12+u*u*92)*s,sway=calm?0:Math.sin(now*4+u*5)*12*s*u;X.globalAlpha=.75;X.strokeStyle=['#7a4fc4','#bd9cf3','#e9dbff'][i%3];X.lineWidth=(6+u*6)*s;X.beginPath();X.ellipse(cx+sway,y-u*gy*.92,r,r*.24,0,(calm?0:now*9)+i,(calm?0:now*9)+i+4.600);X.stroke()}X.globalAlpha=1;
    whirl(60,cx,y-gy*.45,W*.26*up,gy*.95,['#bd9cf3','#e9dbff','#9a72dc','#fff'],5.500*s,2.200);heroFilm(x-W*.04,y,s*1.500,{swing:part(k,.55,.72)||.05})}},
  frost:{dark:'#0b2550',light:'#4f9fe0',ray:'#ffffff44',draw(k,{x,y,s,gy}){
    const bite=part(k,.45,.62),near=bite*bite,cx=x+W*.32;heroFilm(x-W*.03,y,s*1.500,{swing:part(k,.5,.66)||.05});for(let i=-3;i<=3;i++){const long=(72-Math.abs(i)*13)*part(k,.08,.4);for(const down of[0,1]){X.save();X.translate(cx+i*21*s,down?y+14*s-near*gy*.05:gy*.02+near*gy*.13);X.scale(s*1.150,s*1.150);crystal(X,0,0,(down?0:Math.PI)+i*(down?.07:-.07),Math.max(6,long),9);X.restore()}}
    if(bite>=1)impact(cx,gy*.5,s*1.500,(k-.62)*2,'#8fdcff');for(let i=0;i<46;i++){const u=(seed(i)+(calm?0:now*(.25+seed(i+2)*.3)))%1;E(X,'#fff',((seed(i+6)+u*.4)%1)*W,u*gy*1.100,(1.500+seed(i+4)*2.500)*s)}}},
  flame:{dark:'#3a0a08',light:'#d9431f',ray:'#ffe26a44',draw(k,{x,y,s,gy}){
    fireDragon(gy,s,mix(.05,1,part(k,.08,.72)));heroFilm(x-W*.05,y,s*1.500,{swing:part(k,.5,.66)||.05});for(let i=0;i<36;i++){const u=(seed(i)+(calm?0:now*(.4+seed(i+2)*.5)))%1;X.globalAlpha=1-u;E(X,i%2?'#ffb52e':'#ff5a14',seed(i+6)*W+Math.sin(u*8+i)*14*s,y-u*gy,(2+seed(i+4)*3)*s*(1-u*.5))}X.globalAlpha=1}},
  bolt:{dark:'#120f33',light:'#5f4fb8',ray:'#ffe14d44',draw(k,{x,y,s,gy}){
    for(let i=0;i<9;i++)E(X,i%2?'#1a1540':'#2a2360',(i+.5)/9*W+(calm?0:Math.sin(now+i)*8*s),gy*.05,62*s,26*s);const room=W-x-52*s,spots=[[0,0],[room*.36,-gy*.3],[room*.66,-gy*.02],[room,-gy*.2]],leg=Math.min(3,Math.floor(k/.21)),fresh=1-part(k-leg*.21,0,.16);
    for(let i=0;i<=leg;i++){const[dx,dy]=spots[i];if(i<leg){ghost(x+dx,y+dy,s*1.250,{flying:.6},.3+.12*i);zigzag(x+dx,y+dy-35*s,x+spots[i+1][0],y+spots[i+1][1]-35*s,3.500*s,i*7)}}
    const[dx,dy]=spots[leg];zigzag(x+dx+(seed(leg)-.5)*70*s,0,x+dx,y+dy,(2+5*fresh)*s,leg*11);glow(X,x+dx,y+dy-30*s,(50+60*fresh)*s,'#ffe14d88');heroFilm(x+dx,y+dy,s*1.400,{flying:.8,swing:.8})}},
  phoenix:{dark:'#3a0d12',light:'#e0561f',ray:'#fff2a055',draw(k,{x,y,s,gy}){
    const up=part(k,.05,.5),e=up*up*(3-2*up);fireBird(x+W*.1,mix(gy*1.500,gy*.5,e),s*1.350,part(k,.25,.6));whirl(44,x+W*.1,gy*.5,W*.46,gy,['#ffb52e','#ff5a14','#fff2a0'],4*s,1.200);heroFilm(x+W*.1,y-22*s*e,s*1.350,{flying:.05,swing:part(k,.6,.74)||.05})}}};
/* a bright cut in the shape of a moon */
const slash=(x,y,s,k,col)=>{X.save();X.globalAlpha=1-part(k,.8,.98);X.translate(x,y);X.rotate(-.5);const r=80*s*part(k,.55,.75);for(const[c,w]of[[col,1],['#fff',.55]]){X.fillStyle=c;X.beginPath();X.arc(0,0,r,-1.300,1.300);X.quadraticCurveTo(r*(1.750-.45*w),0,r*Math.cos(1.300),-r*Math.sin(1.300));X.fill()}X.restore()};
function skillScreen(gy,s){
  const{jutsu,k}=B.film,{id,shout}=jutsu.film,{dark,light,ray,draw}=FILMS[id],big=Math.min(s*1.150,gy/115),slide=1-(1-part(k,0,.16))**3,x=W*mix(-.2,.3,slide),y=gy*1.010,g=X.createLinearGradient(0,0,W,gy);g.addColorStop(0,dark);g.addColorStop(.55,light);g.addColorStop(1,dark);X.fillStyle=g;X.fillRect(-30,-30,W+60,H+60);
  rays(W*.45,gy*.5,ray);X.save();if(k>.55&&!calm&&opt('shake')){const q=(1-part(k,.55,.8))*5*s;X.translate(Math.sin(now*61)*q,Math.cos(now*53)*q)}draw(k,{x,y,s:big,gy});X.restore();
  const bar=gy*.085*slide;X.fillStyle='#07050f';X.fillRect(0,0,W,bar);X.fillRect(0,gy*1.080-bar*.3,W,H);const come=1-(1-part(k,.1,.3))**3,size=Math.min(62,W*.085),nx=mix(W*1.500,W*.68,come);ink(jutsu.n,nx,gy*.3,{size,color:'#fff',edge:size*.16});ink(shout,nx,gy*.3+size*.75,{size:size*.42,color:'#ffe9a0',edge:size*.09,alpha:part(k,.24,.36)});veil('#ffffff',.85*part(k,.92,1));veil(dark,1-part(k,0,.1))}

function battleScreen(dt){const panel=$('fight').offsetHeight+16,gy=(H-panel)*.86,s=clamp(Math.min(W/250,gy/170),1,3.2),boss=B.f.boss;if(B.film)return skillScreen(gy,s);
  X.save();if(shake>.3&&opt('shake')){X.translate((R()-.5)*shake*2,(R()-.5)*shake*2)}
  if(B.f.dream)dreamScene(gy,s);else if(S.map=='snow')snowScene(gy,s,boss);else if(S.map=='volcano')fireScene(gy,s,boss);else if(S.map=='deep')deepScene(gy,s,boss);else{sky(gy,boss?'#3d0f2a':'#14264a',boss?'#e0563c':'#4f8f93',boss?['#7a2740','#4d1830']:['#2f6470','#1e474f']);row(gy+4,s*.9,true,.24);P2(boss?'#3a1b2c':'#1d3f3c',gy);strands(Math.ceil(W/34),gy*.3);}
  if(detail){stage(gy,s);corners(.5)}
  const air=Modes.active(B.form)?.air;if(air)trueGround(air,gy,s,B.air);
  const hx=W*.25-(1-B.in)*W*.4,ex=W*.75+(1-B.in)*W*.4,gapx=(ex-hx)*.62,pos={hero:[hx+B.hx*gapx,gy+22],foe:[ex-B.ex*gapx,gy+22]};
  const gap=W*.15;if(B.dodge){B.dodge.x+=(B.dodge.lane-1-B.dodge.x)*.3;drawRain(hx,gy+24,s,gap);pos.hero[0]+=B.dodge.x*gap}
  if(B.jut>0)glow(X,...pos.hero,150*s*B.jut,'#b48cf2aa');
  const es=s*(boss?.8:1.15);X.save();X.globalAlpha=1-B.die;if(B.ff>.3)X.filter='brightness(2)';if(B.wind)glow(X,pos.foe[0],pos.foe[1]-40*s,90*s,'#ff5a3c99');X.translate(pos.foe[0],pos.foe[1]);if(/ninja|lady|samurai|knight/.test(B.f.art)||boss)X.scale(-1,1);if(B.spin&&!calm)X.scale(Math.cos(now*13),1);const w=B.wind&&!calm?Math.sin(now*40)*2:0;paint(X,{...B.f,mad:1},w,0,es,3,0);X.restore();
  B.helpers.forEach((h,i)=>{X.save();X.translate(hx+[38,-40,72][i]*s+h.go*(ex-hx)*.45,gy+22-14*s);X.scale(s*.85,s*.85);person(X,h.person,3,h.go?now:0);X.restore()});
  if(B.clones)drawClones(false,hx,ex,gy+22,s);
  X.save();if(B.hf>.3)X.filter='brightness(2)';paint(X,{art:'hero',mode:Modes.active(B.form),aura:!!Modes.active(B.form),running:1,swing:B.hx?B.swing??0:null},pos.hero[0],pos.hero[1],s*1.15,3,B.hx?now:0);X.restore();
  if(B.clones)drawClones(true,hx,ex,gy+22,s);
  drawCuts(pos.foe[0],pos.foe[1]-(boss?62:36)*s,s*(boss?1.35:1),dt);if(B.swirl)drawSwirl(...pos[B.swirl.who],s);
  if(B.frozen)iceBlock(...pos.hero,s);if(B.dodge)drawRocks(hx,gy+22,s,gap);if(S.mochi&&!B.dodge)paintCat(hx-38*s+B.cx*(ex-hx),gy+30-Math.sin(B.cx*Math.PI)*50*s,s*1.15,true);
  if(B.guard){X.strokeStyle='#7cc8ffcc';X.lineWidth=4;X.beginPath();X.arc(pos.hero[0],pos.hero[1]-34*s,44*s,0,TAU);X.stroke()}
  if(B.dark){X.globalAlpha=B.dark*.93;X.fillStyle='#02030a';X.fillRect(-20,-20,W+40,H+40);for(const[x,y]of[[-34,-84],[34,-90],[-28,-38],[30,-42],[-12,-112],[12,-112],[-14,-22],[14,-20]]){X.globalAlpha=B.dark;E(X,'#ff9bb8',ex+x*es,gy+22+y*es,6*es,4*es);E(X,'#02030a',ex+x*es,gy+22+y*es,2*es,3*es)}X.globalAlpha=1}
  battleEffects(pos,s,boss,dt);X.globalAlpha=1;if(air)trueAir(air,gy,s,B.air);X.restore();S.map=='snow'?drawSnow(X):S.map=='volcano'?drawEmbers(X):S.map=='deep'?drawSpores(X):drawPetals(X,'#c8abf7aa');if(B.f.dream&&B.in<1){X.globalAlpha=1-B.in;X.fillStyle='#efe2ff';X.fillRect(0,0,W,H);X.globalAlpha=1}}

/* ---------- main loop ---------- */
let last=0;
function frame(t){requestAnimationFrame(frame);const dt=paused?0:Math.min(.05,(t-last)/1000||0);last=t;now+=dt;shake*=.88;
  for(let i=jobs.length-1;i>=0;i--){const j=jobs[i];j.t+=dt;const k=Math.min(1,j.t/j.d);j.o[j.k]=j.a+(j.b-j.a)*k;if(k>=1){jobs.splice(i,1);j.r()}}
  if(mode=='walk'&&!busy&&!paused)walk(dt);
  preview?.();goOnline(dt);
  Y.setTransform(1,0,0,1,0,0);Y.globalAlpha=1;Y.clearRect(0,0,$('ink').width,$('ink').height);
  X.setTransform(dpr,0,0,dpr,0,0);X.imageSmoothingEnabled=!detail;if(mode!='walk')still.x=still.y=0;if(mode=='title')titleScreen();else if(movie)finaleScreen();else if(mode=='battle'&&B)B.drill?trainScreen(dt):battleScreen(dt);else world();finish();music()}

/* ---------- my ninja: the look screen on the main menu ---------- */
let preview=null;
const headshot=(l,body)=>{const e=document.createElement('canvas');const k=detail?1:2;e.width=e.height=56*k;const c=e.getContext('2d');c.scale(k,k);if(body){c.translate(28,60);c.scale(1.05,1.05)}else{c.translate(28,83);c.scale(.88,.88)}person(c,Look.toPerson(l));if(detail)sculpted(c);return e};
function lookScreen(){
  const el=$('look'),c=$('mirror').getContext('2d'),tabs=[...new Set(Object.values(LOOKS).map(p=>p.tab))];let tab=tabs[0];
  const button=(par,key,name,on,f)=>{const b=document.createElement('button');b.dataset.k=key;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',on);b.onclick=()=>{wake();SFX.ok();f()};par.append(b);return b};
  const draw=focus=>{$('looktabs').innerHTML=$('choices').innerHTML='';
    for(const t of tabs)button($('looktabs'),t,t,t==tab,()=>{tab=t;draw(t)}).textContent=t;
    for(const[part,{name,choices}]of Object.entries(LOOKS)){if(LOOKS[part].tab!=tab)continue;
      const title=document.createElement('p'),row=document.createElement('div');title.textContent=`${name}: ${choices.find(o=>o.id==look[part]).name}`;$('choices').append(title,row);
      for(const o of choices){const b=button(row,part+'-'+o.id,o.name,look[part]==o.id,()=>{setLook(Look.pick(look,part,o.id));draw(part+'-'+o.id)});
        if(o.color)b.style.background=o.color;else if(o.color=='')b.textContent='None';else{b.className='head';b.append(headshot({...look,[part]:o.id},part=='clothes'))}}}
    el.querySelector(`[data-k="${focus}"]`)?.focus({preventScroll:true})};
  const mk=detail?.75:2;c.canvas.width=170*mk;c.canvas.height=210*mk;
  preview=()=>{const t=calm?0:now/1.5|0;c.setTransform(mk,0,0,mk,0,0);c.clearRect(0,0,170,210);c.translate(85,192);c.scale(1.9,1.9);person(c,HERO,[0,3,1,2][t%4],calm?0:now%60*.7);if(detail)sculpted(c)};
  closePanel=()=>{closePanel=menuEl=preview=null;el.hidden=true;$('ninja').focus()};
  $('random').onclick=()=>{wake();SFX.perfect();setLook(Look.random());draw('');$('random').focus()};$('lookdone').onclick=()=>{SFX.ok();closePanel()};
  el.hidden=false;menuEl=el;draw(tab)}
$('ninja').onclick=()=>{wake();lookScreen()};
/* Name in the main menu */
const typedNames=()=>Names.read({name:$('myname').value,called:$('mycall').value});
const drawNaming=()=>{const you=Names.you(typedNames());$('namesay').textContent=you?`Villagers will say: "Hi, ${you}!"`:'Villagers will call you "ninja".'};
function nameScreen(){const el=$('naming');$('myname').value=names.name;$('mycall').value=names.called;$('netname').textContent=`In multiplayer, your friends see your safe name instead: ${Friends.nickname(mine.name)}.`;drawNaming();closePanel=()=>{closePanel=menuEl=null;el.hidden=true;$('called').focus()};el.hidden=false;menuEl=el;$('myname').focus()}
$('called').onclick=()=>{wake();nameScreen()};$('nameform').oninput=drawNaming;$('nameoff').onclick=()=>{SFX.ok();closePanel()};
$('nameform').onsubmit=e=>{e.preventDefault();SFX.perfect();setNames(typedNames());mainMenu(load());closePanel()};

/* ---------- account: log in, and keep your ninja there ---------- */
const ACCOUNT_KEY='wisteria-blade-account',SAVE_WAIT=8000;let saveTimer=0;
const ninjaHere=()=>{const s=mode=='title'||oldTab?load():S;return s?{save:JSON.parse(JSON.stringify(s)),look}:null};
const saveNow=()=>{clearTimeout(saveTimer);saveTimer=0;const here=ninjaHere();return here?Cloud.save(here):Promise.resolve()};
function saveSoon(){if(!saveTimer&&Cloud.status().state=='in')saveTimer=setTimeout(saveNow,SAVE_WAIT)}
addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer)saveNow()});
/* the ninja from your account takes over. Only on the main menu, never in the middle of a game */
function useNinja(entry){if(!entry)return;try{localStorage.setItem(own(KEY),JSON.stringify(entry.save))}catch{}setLook(entry.look);if(Names.you(entry.save))setNames(entry.save);mainMenu(Hero.fromSave(entry.save))}
/* yes or no, remembered on this computer. online: the player pressed "Also save online" */
const flag=key=>{let on=(()=>{try{return localStorage.getItem(key)=='yes'}catch{return false}})();return{get on(){return on},set on(yes){on=yes;try{yes?localStorage.setItem(key,'yes'):localStorage.removeItem(key)}catch{}}}};
const login=flag('wisteria-blade-login'),online=flag('wisteria-blade-online');
/* the name you logged in with. The logins in config.js share the guest ninja, so for them player stays '' */
const NAME_KEY='wisteria-blade-name';const loginName=()=>{try{return player||localStorage.getItem(NAME_KEY)||''}catch{return player}};
const logIn=(name,own)=>{login.on=true;try{localStorage.setItem(NAME_KEY,name)}catch{}playAs(own?name:'')},logOut=()=>{login.on=online.on=false;try{localStorage.removeItem(NAME_KEY)}catch{}playAs('')};
const PLAYERS_KEY='wisteria-blade-players';let accountView='login',sureOf='';   // 'login', 'new', 'card' or 'move'
const loadPlayers=()=>{try{return Players.read(JSON.parse(localStorage.getItem(PLAYERS_KEY)))}catch{return[]}};
const showAccount=view=>{accountView=view;drawAccount();focusAccount()};
/* changes whose ninja is on the main menu */
const playAs=name=>{player=name;try{name?localStorage.setItem(PLAYER_KEY,name):localStorage.removeItem(PLAYER_KEY)}catch{}setLook(Look.clean(loadLook()));loadNames();mainMenu(load())};
async function createAccount(){const players=loadPlayers(),name=$('newname').value,wrong=Players.problem(name,players);if(wrong){$('accsay').textContent=wrong;$('newname').focus();return}
  $('create').disabled=true;try{const password=Players.newPassword(),made=await Players.create(name,password);localStorage.setItem(PLAYERS_KEY,JSON.stringify([...players,made]));
    $('cardname').textContent=made.name;$('cardpass').textContent=password;$('newname').value='';logIn(made.name,true);SFX.level();showAccount('card')}
  catch{$('accsay').textContent='This browser cannot save new accounts.'}finally{$('create').disabled=false}}
/* ninja codes: move your ninja, and the account it belongs to */
const ninjaCode=()=>{const here=ninjaHere();return here?Transfer.pack({...here,player:loadPlayers().find(p=>p.name==player)}):''};
async function copyCode(){const code=ninjaCode();if(!code){$('accsay').textContent='You have no ninja yet. Start a new game first!';return}
  try{await navigator.clipboard.writeText(code);$('accsay').textContent='Copied! Now open the game on the other website and press "I have a code" in Account.'}
  catch{showAccount('move');$('code').value=code;$('code').select();$('accsay').textContent='Copying did not work here. This is your code: copy it yourself.'}}
const CODE_HELP={start:'That is not a ninja code. A ninja code starts with NINJA1. Press "Copy my ninja code" in the other game, and paste it here.',end:'The end of this code is missing. Copy it again and paste all of it.',
  older:'Your ninja is in a place that this game does not know yet, because this is an older version. Update this website first, reload the page, and try again.',broken:'This code is damaged. Press "Copy my ninja code" in the other game and try again.'};
function useCode(){const code=$('code').value,got=Transfer.unpack(code),tell=text=>{$('accsay').textContent=text};if(!got)return tell(CODE_HELP[Transfer.problem(code)]);
  const players=loadPlayers(),name=got.player?got.player.name:player,same=players.find(p=>p.name==name);
  if(got.player&&(same?same.hash!=got.player.hash:Players.problem(name,[])))return tell(`Another account here is already called ${name}, so this one cannot move in.`);
  const before=player;player=name;const old=load();player=before;
  if(old&&sureOf!=code){sureOf=code;return tell(`This replaces the ninja that is here: ${Account.describe({save:old})}. Press the button again if you are sure.`)}
  if(got.player){try{if(!same)localStorage.setItem(PLAYERS_KEY,JSON.stringify([...players,got.player]))}catch{return tell('This browser cannot save accounts.')}logIn(name,true)}
  useNinja(got);if(!player)Cloud.played();sureOf='';$('code').value='';SFX.level();showAccount('login');tell(`Welcome back! ${Account.describe(got)}.`)}
function drawAccount(){const{state,problem,waiting}=Cloud.status(),here=ninjaHere(),choosing=login.on&&state=='choose';
  const name=loginName();$('acchi').textContent=name?`Hi, ${name}! You are logged in.`:'You are logged in!';$('accguest').textContent=here?`You are playing as a guest. Your ninja (${Account.describe(here)}) is saved in this browser, even without logging in.`:'You are playing as a guest. Your ninja will be saved in this browser, even without logging in.';
  $('accsmall').textContent=!login.on?'Playing as guest':{working:'One moment...',choose:'Choose your ninja',stopped:'Needs your help'}[state]||(name?`Logged in as ${name}`:'Logged in');
  const card=login.on&&accountView=='card',names=loadPlayers().map(p=>p.name);const moving=accountView=='move';$('accout').hidden=login.on||accountView!='login';$('accnew').hidden=login.on||accountView!='new';$('acccard').hidden=!card;$('accin').hidden=!login.on||choosing||card||moving;$('accmove').hidden=!moving;$('accshare').hidden=accountView!='login'||choosing;$('names').hidden=!names.length;$('names').textContent='Players on this computer: '+names.join(', ');$('accask').hidden=!choosing;$('savenow').disabled=state=='working';
  if(login.on){$('accface').replaceChildren(headshot(look));$('accnote').textContent=here?Account.describe(here):'You have no ninja yet. Start a new game!';$('goonline').hidden=state=='in'||!!player;$('goonline').disabled=state=='working';$('goonline').textContent=state=='stopped'?'Connect again':'Also save online';
    $('accwhere').textContent=state=='in'?'Your ninja is saved on this computer and online.':state=='alone'?'Saving online needs a Claude account. Your ninja is still saved on this computer.':'Your ninja is saved on this computer.'}
  if(choosing){$('herenote').textContent=here?Account.describe(here):'';$('therenote').textContent=Account.describe(waiting)}
  $('accsay').textContent=login.on?problem||(state=='working'?'Talking to your account...':''):'';
  if(login.on&&problem&&mode!='title'&&!$('toast').textContent.startsWith(problem))toast(problem)}
const focusAccount=()=>{if(menuEl==$('account'))$(accountView=='move'?'code':!login.on?accountView=='new'?'newname':'user':accountView=='card'?'cardcopy':Cloud.status().state=='choose'?'keephere':'accdone').focus()};
async function goOnlineSave(){const entry=await Cloud.login(ninjaHere());if(mode=='title')useNinja(entry);else if(entry)Cloud.skip();else if(Cloud.status().state=='choose')toast('You have two different ninjas. Go to the main menu and pick one in Account.');online.on=Cloud.status().state!='alone';drawAccount();focusAccount()}
function accountScreen(){const el=$('account');drawAccount();closePanel=()=>{closePanel=menuEl=null;el.hidden=true;accountView='login';sureOf=$('code').value='';$('cardpass').textContent='';$('acc').focus()};el.hidden=false;menuEl=el;focusAccount()}
$('acc').onclick=()=>{wake();SFX.ok();accountScreen()};$('accdone').onclick=()=>{SFX.ok();closePanel()};$('accout').onsubmit=async e=>{e.preventDefault();wake();const name=$('user').value,password=$('pass').value,shared=Login.check(name,password);$('pass').value='';$('login').disabled=true;
  const mine=shared?'':await Players.check(loadPlayers(),name,password).catch(()=>'');$('login').disabled=false;if(!shared&&!mine){$('accsay').textContent='That username or password is not right. Try again!';$('pass').focus();return}logIn(mine||Players.tidy(name),!!mine);SFX.level();drawAccount();focusAccount();
  if(shared&&ninjaHere())$('accsay').textContent='This is the same ninja you had as a guest, so nothing is lost and nothing changes.'};
$('savenow').onclick=async()=>{await saveNow();const{state,problem}=Cloud.status();if(state!='in'||!problem){SFX.heal();$('accsay').textContent='Saved!'}};$('goonline').onclick=()=>{wake();goOnlineSave()};
$('signup').onclick=()=>{SFX.ok();showAccount('new')};$('newback').onclick=()=>{SFX.ok();showAccount('login')};$('accnew').onsubmit=e=>{e.preventDefault();wake();createAccount()};
$('copycode').onclick=()=>{SFX.ok();copyCode()};$('havecode').onclick=()=>{SFX.ok();showAccount('move')};$('moveback').onclick=()=>{SFX.ok();sureOf=$('code').value='';showAccount('login')};$('accmove').onsubmit=e=>{e.preventDefault();wake();useCode()};
$('cardok').onclick=()=>{SFX.ok();$('cardpass').textContent='';showAccount('login')};
$('cardcopy').onclick=async()=>{try{await navigator.clipboard.writeText(`Wisteria Blade\nUsername: ${$('cardname').textContent}\nPassword: ${$('cardpass').textContent}`);$('accsay').textContent='Copied! Now paste it into your notes.'}catch{$('accsay').textContent='Copying did not work here. Write it down instead!'}};
$('logout').onclick=async()=>{await saveNow();logOut();Cloud.logout();$('accsay').textContent='You are logged out. Your ninja is still on this computer.';$('user').focus()};
for(const which of['here','there'])$('keep'+which).onclick=async()=>{useNinja(await Cloud.choose(which,ninjaHere()));drawAccount();focusAccount()};
Cloud.start({saved:(()=>{try{return JSON.parse(localStorage.getItem(ACCOUNT_KEY))}catch{return null}})(),onKeep:mark=>{try{localStorage.setItem(ACCOUNT_KEY,JSON.stringify(mark))}catch{}},onChange:drawAccount});

/* ---------- multiplayer: the menu, your card for other players, and greetings ---------- */
const GREETING_TIME=4,SEND_EVERY=.1,SERVER_KEY='wisteria-blade-server';
const greetingText=id=>GREETINGS.find(g=>g.id==id).text;
const loadServer=()=>{let saved;try{saved=JSON.parse(localStorage.getItem(SERVER_KEY))}catch{}return{id:Server.clean(saved?.id)||Server.newId(),name:Friends.nickname(saved?.name)?saved.name:Friends.newName()}};
const mine=loadServer(),keepServer=()=>{try{localStorage.setItem(SERVER_KEY,JSON.stringify(mine))}catch{}};keepServer();
let greeting=null,sendIn=0;
function goOnline(dt){Online.step(dt);if(S&&shownOn!=mode+S.map){shownOn=mode+S.map;drawOnline()}if((sendIn-=dt)>0)return;sendIn=SEND_EVERY;const away=mode=='title'||!S,hero=away?{lv:S?.lv||1,map:'',x:0,y:0,mochi:0}:S;
  Online.send(Friends.card(hero,{look,name:mine.name,dir,moving:!away&&moving,running:running(),fighting:mode=='battle',hello:greeting&&{id:greeting.id,n:greeting.n}}))}
const sayHi=()=>mode=='walk'&&Online.status().state=='on'&&scene(async()=>{const g=GREETINGS[await talk([['Say something','Everybody on your server can see it.']],[...GREETINGS.map(g=>({n:g.text})),{n:'Nothing'}])];if(g){greeting={id:g.id,n:(greeting?.n||0)+1,at:now};SFX.ok()}});
$('hi').onclick=()=>{$('hi').blur();sayHi()};
const where=f=>f.fighting?`fighting in ${MAP_NAMES[f.map]||'a secret place'}`:f.map?`in ${MAP_NAMES[f.map]}`:'in the main menu';
let told='',shownOn='';
function drawOnline(){const{id,state,problem,players}=Online.status(),on=state=='on',many=`${players} player${players==1?'':'s'}`;
  $('myid').textContent=on?`Server ${id}, ${many}`:`Your server ID: ${mine.id}`;$('net').hidden=!on;const away=S&&mode!='title'?Friends.elsewhere(Online.friends(),S.map):'';$('net').textContent=`${id}, ${many}`+(away?`. ${away}`:'');if(problem&&mode!='title'&&problem!=told)toast(problem);told=problem;$('hi').hidden=!(on&&mode=='walk'&&!busy);
  $('nick').textContent=Friends.nickname(mine.name);$('sid').textContent=mine.id;$('offline').hidden=on;$('connected').hidden=!on;$('host').disabled=$('join').disabled=state=='joining';$('roomid').textContent=id;
  $('count').textContent=players>1?`${many} here right now:`:'You are the only one here. Your friend needs to be signed in to Claude and invited in the Share menu.';
  $('players').replaceChildren(...(on?[`${Friends.nickname(mine.name)} (you)`,...Online.friends().map(f=>`${f.name}, level ${f.lv}, ${where(f)}`)]:[]).map(text=>Object.assign(document.createElement('li'),{textContent:text})));
  if(problem||state=='joining'||on)$('netsay').textContent=problem||(on?'':`Connecting to ${id}...`)}
async function joinServer(id){wake();if(await Online.join(id)){SFX.level();if(menuEl==$('online'))$('leave').focus()}else SFX.miss()}
const copyId=async id=>{try{await navigator.clipboard.writeText(id);$('netsay').textContent='Copied!'}catch{$('netsay').textContent=`Your browser said no. Write it down: ${id}`}};
function onlineScreen(){const el=$('online');$('netsay').textContent='';drawOnline();closePanel=()=>{closePanel=menuEl=null;el.hidden=true;$('multi').focus()};el.hidden=false;menuEl=el;$(Online.status().state=='on'?'leave':'host').focus()}
$('multi').onclick=()=>{wake();SFX.ok();onlineScreen()};$('netdone').onclick=()=>{SFX.ok();closePanel()};
$('newnick').onclick=()=>{mine.name=Friends.newName();keepServer();SFX.ok();drawOnline()};
$('host').onclick=()=>joinServer(mine.id);$('leave').onclick=()=>{Online.leave();$('netsay').textContent='You left the server.';$('host').focus()};
$('copy').onclick=()=>copyId(mine.id);$('copy2').onclick=()=>copyId(Online.status().id);
$('joinform').onsubmit=e=>{e.preventDefault();const id=Server.clean($('fid').value);if(id)joinServer(id);else{SFX.miss();$('netsay').textContent='That is not a server ID. It looks like WOLF-4821.'}};
Online.onChange(drawOnline);drawOnline();

/* ---------- titles and settings ---------- */
let toastJob=0;
const toast=text=>{$('toast').textContent=text;$('toast').hidden=false;SFX.level();const job=++toastJob;setTimeout(()=>{if(job==toastJob)$('toast').hidden=true},5000)};
const celebrate=()=>{const got=Titles.update(S);if(!got.length)return;toast(got.length>1?`${got.length} new titles! Pick one in Settings.`:`New title: ${got[0].name}! Wear it in Settings.`)};
const canQuit=()=>mode=='walk'&&!busy;
const quit=()=>{closePanel();save();saveNow();mode='title';$('title').hidden=false;$('hud').hidden=$('goal').hidden=$('bag').hidden=$('tip').hidden=$('pad').hidden=$('act').hidden=$('run').hidden=true;mainMenu(S)};
/* opens over anything, even a fight. The game waits, and the menu you had open comes back afterwards */
function openSettings(){
  if(closePanel)return;const el=$('settings'),menuBefore=menuEl,focusBefore=document.activeElement;paused=true;$('toast').hidden=true;for(const k in keys)keys[k]=0;
  const tabs=[...new Set(Object.values(SETTINGS).map(s=>s.tab)),...(mode=='title'?[]:['Titles'])];let tab=tabs[0];
  const button=(par,key,text,on,f)=>{const b=document.createElement('button');b.dataset.k=key;b.textContent=text;b.setAttribute('aria-pressed',on);b.onclick=()=>{wake();f();SFX.ok()};par.append(b);return b};
  const rows={
    list(box){for(const[part,{tab:t,name,choices}]of Object.entries(SETTINGS)){if(t!=tab)continue;const p=document.createElement('p'),row=document.createElement('div');p.textContent=name;row.className='pick';box.append(p,row);
      for(const o of choices)button(row,part+'-'+o.id,o.name,settings[part]==o.id,()=>{setSettings(Settings.pick(settings,part,o.id));draw(part+'-'+o.id)})}},
    titles(box){const p=document.createElement('p'),row=document.createElement('div');p.textContent=`You have ${S.titles.length} of ${TITLES.length} titles.`;row.className='titles';box.append(p,row);
      for(const t of TITLES){const has=S.titles.includes(t.id),b=button(row,'title-'+t.id,has?t.name:'???',S.title==t.id,()=>{Titles.wear(S,t.id);hud();draw('title-'+t.id)}),how=document.createElement('small');how.textContent=t.how;b.append(how);b.disabled=!has}}};
  const draw=focus=>{const top=$('options').scrollTop;$('settabs').innerHTML=$('options').innerHTML='';for(const t of tabs)button($('settabs'),t,t,t==tab,()=>{tab=t;draw(t)});rows[tab=='Titles'?'titles':'list']($('options'));$('options').scrollTop=top;el.querySelector(`[data-k="${focus}"]`)?.focus({preventScroll:true})};
  closePanel=()=>{closePanel=null;paused=false;el.hidden=true;menuEl=menuBefore;if(mode!='title'&&!menuBefore)document.activeElement.blur();else if(focusBefore?.isConnected&&focusBefore!=document.body)focusBefore.focus();else if(menuBefore)btns()[0]?.focus();if(mode=='walk'&&!busy)save()};
  $('setdone').onclick=()=>{SFX.ok();closePanel()};$('quit').hidden=!canQuit();$('quit').onclick=quit;el.hidden=false;menuEl=el;draw(tab)}
function begin(s){oldTab=false;S=Object.assign(s,names);mode='walk';$('title').hidden=true;$('hud').hidden=$('goal').hidden=false;enter(S.map,S.x,S.y);show()}
const intro=()=>{begin(Hero.create());scene(()=>talk([['Wisteria Blade',touch?'Move with the stick on the left, and tap Run to go faster. The red button talks to people and opens things. Your inventory is at the top.':'Move with the arrow keys or WASD, and hold Shift to run. Press Space to talk and open things. Press B for your inventory.']]))};
/* the main menu, with Continue if there is a saved game */
let sure;const mainMenu=saved=>{$('calledsmall').textContent=names.name||names.called||'Pick one';$('cont').hidden=!saved;$('new').className=saved?'':'main';$('new').textContent='New game';sure=!saved;$('cont').onclick=()=>{wake();begin(load()||saved)}};mainMenu(load());
$('new').onclick=()=>{wake();if(!sure){sure=true;$('new').textContent='Erase save and start?';return}intro()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({s:mode=='title'?null:S,net:Online.status().id}));const boot=d=>{if(d?.s&&mode=='title')begin(Hero.fromSave(d.s));if(Server.clean(d?.net))joinServer(d.net)};if(hot?.ready)hot.ready(boot);else boot(hot?.data);
drawAccount();if(login.on&&online.on)goOnlineSave();
requestAnimationFrame(frame);
}
