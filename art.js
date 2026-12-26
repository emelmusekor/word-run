/* 낱말 달리기 — 직접 그린 그림(캔버스) */
(function(){
'use strict';
const A = {};
const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';
A.FONT = FONT;
const TAU = Math.PI*2;
function rr(c,x,y,w,h,r){ r=Math.min(r,w/2,h/2); c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
A.rr = rr;
function circ(c,x,y,r,fill){ c.beginPath(); c.arc(x,y,r,0,TAU); if(fill){ c.fillStyle=fill; c.fill(); } }
function ell(c,x,y,rx,ry,fill){ c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); if(fill){ c.fillStyle=fill; c.fill(); } }
A.circ=circ; A.ell=ell;

/* ---------- 글자 맞춤 ---------- */
const fitCache = new Map();
A.fit = function(c, text, w, h, max, bold){
  const key = text+'|'+(w>>2)+'|'+(h>>2)+'|'+(max|0);
  let r = fitCache.get(key); if(r) return r;
  const words = String(text).split(' ');
  for(let size=Math.max(8,Math.floor(isFinite(max)?max:20)); size>=8; size-=2){
    c.font = (bold===false?'':'bold ')+size+'px '+FONT;
    const lines=[]; let cur='';
    for(const wd of words){ const t = cur?cur+' '+wd:wd; if(c.measureText(t).width<=w || !cur) cur=t; else { lines.push(cur); cur=wd; } }
    if(cur) lines.push(cur);
    const ok = lines.length*size*1.16<=h && lines.every(l=>c.measureText(l).width<=w+1);
    if(ok || size<=9){ r={lines,size,ok}; break; }
  }
  if(!r) return {lines:[String(text)],size:8};
  if(fitCache.size>600) fitCache.clear(); fitCache.set(key,r); return r;
};
A.text = function(c, text, x, y, w, h, max, color, stroke){
  if(!text) return; const f=A.fit(c,text,w,h,max); c.font='bold '+f.size+'px '+FONT; c.textAlign='center'; c.textBaseline='middle';
  const lh=f.size*1.16, y0=y-(f.lines.length-1)*lh/2;
  f.lines.forEach((l,i)=>{ if(stroke){ c.lineWidth=Math.max(2,f.size*.14); c.strokeStyle=stroke; c.lineJoin='round'; c.strokeText(l,x,y0+i*lh); } c.fillStyle=color||'#1d2a55'; c.fillText(l,x,y0+i*lh); });
};

/* ---------- 구간(배경) 설정 ---------- */
A.THEME = {
  forest:{sky:['#7fd0ff','#eafcff'], side:'#5cc24d', road:'#ecd09a', edge:'#c59a5e', dash:'rgba(255,255,255,.75)', far:'hills', hill:'#8fdc8f', hill2:'#6cc86b', deco:'tree'},
  river: {sky:['#92dcff','#f1ffff'], side:'#3aa9e8', road:'#d29a62', edge:'#8d5c35', dash:'rgba(255,240,200,.6)', far:'hills', hill:'#8fdc8f', hill2:'#58b36b', deco:'reed', planks:true},
  snow:  {sky:['#bcdcff','#ffffff'], side:'#f2f9ff', road:'#dde8f5', edge:'#a9c4e2', dash:'rgba(120,160,210,.55)', far:'snowhills', hill:'#ffffff', hill2:'#dcebfa', deco:'pine', snow:true},
  night: {sky:['#0b1648','#33307c'], side:'#164a45', road:'#3d4278', edge:'#262b5a', dash:'rgba(210,220,255,.55)', far:'nighthills', hill:'#1b2a66', hill2:'#142052', deco:'darktree', fly:true, dark:true},
  dock:  {sky:['#0a1033','#26337c'], side:'#1f2f6b', road:'#4a5da6', edge:'#2a3a82', dash:'rgba(150,230,255,.75)', far:'window', deco:'pylon', space:true},
  aster: {sky:['#0b0732','#412071'], side:'#241a52', road:'#6a56b4', edge:'#3b2d80', dash:'rgba(255,200,255,.6)', far:'belt', deco:'rock', space:true},
  moon:  {sky:['#020311','#171a3c'], side:'#aeb4c6', road:'#8e94ad', edge:'#666c88', dash:'rgba(255,255,255,.55)', far:'earth', deco:'crater', space:true},
  hole:  {sky:['#12002a','#5d1070'], side:'#1b0a35', road:'#4b2c82', edge:'#ff4fd0', dash:'rgba(255,170,240,.7)', far:'vortex', deco:'neon', space:true, dark:true}
};
const STARS=[]; for(let i=0;i<70;i++) STARS.push([Math.random(),Math.random(),Math.random()*1.6+.4,Math.random()*TAU]);

A.bg = function(c, geo, zone, t, dist){
  const {W,H,hy,cx,U}=geo, T=A.THEME[zone];
  let g=c.createLinearGradient(0,0,0,hy+20); g.addColorStop(0,T.sky[0]); g.addColorStop(1,T.sky[1]); c.fillStyle=g; c.fillRect(0,0,W,hy+24);
  if(T.space || T.dark){ c.fillStyle='#fff'; STARS.forEach(s=>{ c.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.3+s[3])); c.fillRect(s[0]*W,s[1]*hy,s[2],s[2]); }); c.globalAlpha=1; }
  const par = (dist*0.9)%W;
  if(T.far==='hills'||T.far==='snowhills'||T.far==='nighthills'){
    if(T.far==='nighthills'){ circ(c,W*.78,hy*.38,hy*.14,'#fffbe0'); circ(c,W*.78+hy*.05,hy*.34,hy*.12,'#0e1a52'); }
    else if(T.far==='hills'){ circ(c,W*.18,hy*.34,hy*.13,'#fff3a3'); c.fillStyle='rgba(255,255,255,.9)'; [[.4,.3],[.72,.22],[.9,.42]].forEach(p=>{ const x=((p[0]*W - dist*.15)%(W+200)+W+200)%(W+200)-100, y=hy*p[1]; ell(c,x,y,hy*.2,hy*.07); ell(c,x+hy*.12,y-hy*.05,hy*.13,hy*.07); ell(c,x-hy*.12,y+hy*.01,hy*.11,hy*.05); }); }
    [[T.hill2,.6,.5,.9],[T.hill,.45,.9,1.5]].forEach(h=>{ c.fillStyle=h[0]; c.beginPath(); c.moveTo(0,hy+2); for(let x=0;x<=W+20;x+=20){ c.lineTo(x, hy - hy*h[1]*.5*(0.55+0.45*Math.sin(x/(W*.11*h[3])+h[2]*3 - dist*.004))); } c.lineTo(W,hy+2); c.closePath(); c.fill(); });
  } else if(T.far==='window'){
    c.fillStyle='rgba(120,160,255,.18)'; const ww=W/4; for(let i=0;i<4;i++){ rr(c,i*ww+ww*.08,hy*.12,ww*.84,hy*.8,16); c.fill(); }
    circ(c,W*.72,hy*.45,hy*.22,'#ff9a5c'); circ(c,W*.72-hy*.06,hy*.4,hy*.18,'#ffc08a'); c.strokeStyle='rgba(255,230,200,.7)'; c.lineWidth=3; c.beginPath(); c.ellipse(W*.72,hy*.45,hy*.38,hy*.07,-.3,0,TAU); c.stroke();
    c.fillStyle='rgba(20,30,90,.55)'; for(let i=1;i<4;i++) c.fillRect(i*ww-4,0,8,hy);
  } else if(T.far==='belt'){
    for(let i=0;i<8;i++){ const x=((i*W/7 - dist*.5)%(W+100)+W+100)%(W+100)-50, y=hy*(.25+.5*((i*37)%10)/10), r=hy*(.05+.05*((i*13)%5)/5); circ(c,x,y,r,'#7c6aa8'); circ(c,x-r*.3,y-r*.2,r*.3,'#9887c4'); }
    circ(c,W*.2,hy*.4,hy*.2,'#58c5d8'); c.strokeStyle='rgba(255,255,255,.5)'; c.lineWidth=4; c.beginPath(); c.ellipse(W*.2,hy*.4,hy*.34,hy*.07,.4,0,TAU); c.stroke();
  } else if(T.far==='earth'){
    circ(c,W*.74,hy*.4,hy*.28,'#3d7fe0'); c.fillStyle='#4fbf68'; ell(c,W*.7,hy*.34,hy*.1,hy*.06); ell(c,W*.8,hy*.5,hy*.08,hy*.09); c.fillStyle='rgba(255,255,255,.7)'; ell(c,W*.76,hy*.28,hy*.1,hy*.03);
    c.fillStyle='#9aa0b8'; c.beginPath(); c.moveTo(0,hy+2); for(let x=0;x<=W+20;x+=20) c.lineTo(x,hy-hy*.12*(0.5+0.5*Math.sin(x/(W*.08)+2))); c.lineTo(W,hy+2); c.fill();
  } else if(T.far==='vortex'){
    const vx=W*.5, vy=hy*.62; for(let i=0;i<7;i++){ c.strokeStyle='rgba('+(255-i*20)+','+(90+i*10)+',255,'+(.5-i*.05)+')'; c.lineWidth=5; c.beginPath(); c.ellipse(vx,vy,hy*(.2+i*.1),hy*(.05+i*.03),(t*.4+i*.5)%TAU,0,TAU); c.stroke(); }
    circ(c,vx,vy,hy*.16,'#000');
  }
  c.fillStyle=T.side; c.fillRect(0,hy,W,H-hy);
  if(zone==='river'){ c.fillStyle='rgba(255,255,255,.35)'; for(let i=0;i<26;i++){ const d=((i*7.3 - dist*.8)%60+60)%60, p=1/(1+d*.075), y=hy+(geo.gy-hy)*p, side=i%2?1:-1; ell(c,cx+side*(1.9+((i*5)%7)*.3)*U*p, y, 26*p+2, 4*p+1); } }
  if(zone==='snow'){ c.fillStyle='rgba(180,205,235,.35)'; c.fillRect(0,hy,W,3); }
  /* 길 */
  const bw = y => 1.55*U*(y-hy)/(geo.gy-hy);
  c.fillStyle=T.edge; c.beginPath(); c.moveTo(cx-bw(H)-12,H); c.lineTo(cx-bw(hy+1)-2,hy+1); c.lineTo(cx+bw(hy+1)+2,hy+1); c.lineTo(cx+bw(H)+12,H); c.fill();
  c.fillStyle=T.road; c.beginPath(); c.moveTo(cx-bw(H),H); c.lineTo(cx,hy); c.lineTo(cx+bw(H),H); c.fill();
  g=c.createLinearGradient(0,hy,0,hy+(H-hy)*.35); g.addColorStop(0,'rgba('+(T.dark?'20,20,60':'255,255,255')+',.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.beginPath(); c.moveTo(cx-bw(H),H); c.lineTo(cx,hy); c.lineTo(cx+bw(H),H); c.fill();
  /* 칸 나누는 점선(달리는 느낌) + 판자 */
  const ph = d => 1/(1+d*.075), yy = d => hy+(geo.gy-hy)*ph(d);
  for(let k=0;k<22;k++){ const d0=k*4-(dist%4), d1=d0+1.6; if(d0<-3) continue; const p0=ph(Math.max(d0,-3)), p1=ph(d1), y0=yy(Math.max(d0,-3)), y1=yy(d1);
    c.fillStyle=T.dash; [-.5,.5].forEach(o=>{ const x0=cx+o*U*p0, x1=cx+o*U*p1, w0=U*.035*p0+1, w1=U*.035*p1+1; c.beginPath(); c.moveTo(x0-w0,y0); c.lineTo(x0+w0,y0); c.lineTo(x1+w1,y1); c.lineTo(x1-w1,y1); c.fill(); });
    if(T.planks && k%2===0){ c.fillStyle='rgba(80,40,10,.25)'; const x0=cx-1.5*U*p0, x1=cx+1.5*U*p0; c.fillRect(x0,y0-2*p0-1,x1-x0,2*p0+1.5); } }
  if(T.dark || T.fly){ /* 반딧불 */ c.fillStyle='rgba(255,255,160,.9)'; for(let i=0;i<14;i++){ const x=((i*91+t*14*(1+i%3))%W), y=hy+((i*53+Math.sin(t+i)*20)%(H-hy)); circ(c,x,y,2+i%3); } }
};
/* 길가 장식: d 거리, side -1/1 */
A.deco = function(c, geo, zone, d, side, seed, t){
  if(d<-4) return; d=Math.max(d,-4);
  const T=A.THEME[zone], p=1/(1+d*.075), y=geo.hy+(geo.gy-geo.hy)*p, x=geo.cx+side*(2.15+(seed%3)*.35)*geo.U*p, s=geo.U*p;
  switch(T.deco){
    case 'tree': c.fillStyle='#8a5a2c'; c.fillRect(x-s*.06,y-s*.5,s*.12,s*.5); circ(c,x,y-s*.75,s*.34,'#2f9e44'); circ(c,x-s*.2,y-s*.55,s*.24,'#37b24d'); circ(c,x+s*.22,y-s*.58,s*.22,'#40c057'); break;
    case 'reed': c.strokeStyle='#4c9a3f'; c.lineWidth=Math.max(1,s*.04); for(let i=-1;i<=1;i++){ c.beginPath(); c.moveTo(x+i*s*.1,y); c.lineTo(x+i*s*.14,y-s*.6); c.stroke(); circ(c,x+i*s*.14,y-s*.62,s*.05,'#7a4a22'); } break;
    case 'pine': c.fillStyle='#6b4a2a'; c.fillRect(x-s*.05,y-s*.3,s*.1,s*.3); [[.3,.4],[.55,.32],[.78,.24]].forEach((q,i)=>{ c.fillStyle='#2f8f6a'; c.beginPath(); c.moveTo(x-s*q[1],y-s*(q[0]-.05)); c.lineTo(x,y-s*(q[0]+.4)); c.lineTo(x+s*q[1],y-s*(q[0]-.05)); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.moveTo(x-s*q[1]*.55,y-s*(q[0]+.14)); c.lineTo(x,y-s*(q[0]+.4)); c.lineTo(x+s*q[1]*.55,y-s*(q[0]+.14)); c.fill(); }); break;
    case 'darktree': c.fillStyle='#10132e'; c.fillRect(x-s*.05,y-s*.5,s*.1,s*.5); circ(c,x,y-s*.75,s*.32,'#1a2a55'); circ(c,x-s*.2,y-s*.55,s*.22,'#1f3566'); circ(c,x,y-s*.6+Math.sin(t*3+seed)*s*.03,s*.04,'#fff7a0'); break;
    case 'pylon': c.fillStyle='#8da2ff'; c.fillRect(x-s*.05,y-s*.9,s*.1,s*.9); c.fillStyle='#e0ecff'; rr(c,x-s*.18,y-s*.98,s*.36,s*.14,s*.05); c.fill(); circ(c,x,y-s*.91,s*.05,(Math.floor(t*2+seed)%2)?'#6ef0ff':'#ffe66e'); break;
    case 'rock': circ(c,x,y-s*.3,s*.28,'#8a74c0'); circ(c,x-s*.08,y-s*.38,s*.1,'#a392d6'); circ(c,x+s*.12,y-s*.25,s*.07,'#6a55a0'); break;
    case 'crater': ell(c,x,y-s*.05,s*.34,s*.1,'#7a7f98'); ell(c,x,y-s*.06,s*.22,s*.06,'#5f6480'); c.fillStyle='#c9cddc'; c.fillRect(x-s*.03,y-s*.5,s*.06,s*.45); c.fillStyle='#ff6b6b'; c.beginPath(); c.moveTo(x+s*.03,y-s*.5); c.lineTo(x+s*.22,y-s*.42); c.lineTo(x+s*.03,y-s*.34); c.fill(); break;
    case 'neon': c.strokeStyle=(seed%2)?'#ff4fd0':'#58e3ff'; c.lineWidth=Math.max(1.5,s*.06); c.beginPath(); c.moveTo(x,y); c.lineTo(x,y-s*.8); c.stroke(); c.beginPath(); c.arc(x,y-s*.85,s*.14,0,TAU); c.stroke(); break;
  }
};

/* ---------- 달리는 친구 ---------- */
A.CHARS = {
  4:[{n:'토끼',col:'#fff7fb',in:'#ffc0d6',ear:'rabbit',tail:'pom',cost:0},{n:'여우',col:'#ff9a3d',in:'#fff0d6',ear:'point',tail:'fox',cost:45},{n:'곰돌이',col:'#b9825a',in:'#e9cba6',ear:'round',tail:'pom',cost:70},{n:'다람쥐',col:'#c98a46',in:'#f7e0b5',ear:'tuft',tail:'squirrel',cost:100},{n:'아기 사슴',col:'#d9a766',in:'#fff0d3',ear:'antler',tail:'pom',cost:140}],
  6:[{n:'우주 고양이',col:'#9ea9ff',in:'#e0e5ff',ear:'point',tail:'cat',cost:0},{n:'외계인',col:'#7ddf86',in:'#d6ffd9',ear:'antenna',tail:'none',cost:45},{n:'로봇',col:'#c7d0dc',in:'#eef2f8',ear:'robot',tail:'none',cost:70},{n:'우주 강아지',col:'#f2c58e',in:'#fff0da',ear:'floppy',tail:'cat',cost:100},{n:'달토끼',col:'#f5f6ff',in:'#c9cdf5',ear:'rabbit',tail:'pom',cost:140}]
};
A.HATS = {
  4:[{n:'맨머리',id:'',cost:0},{n:'도토리 모자',id:'acorn',cost:30},{n:'꽃 왕관',id:'flower',cost:45},{n:'리본',id:'ribbon',cost:60},{n:'밀짚모자',id:'straw',cost:80}],
  6:[{n:'맨머리',id:'',cost:0},{n:'별 안테나',id:'star',cost:30},{n:'헤드라이트',id:'lamp',cost:45},{n:'금빛 왕관',id:'crown',cost:60},{n:'통신 헤드셋',id:'headset',cost:80}]
};
A.RIDES = {
  4:[{n:'맨발 달리기',id:'',cost:0},{n:'잎사귀 보드',id:'leaf',cost:80},{n:'통나무 썰매',id:'log',cost:110},{n:'도토리 수레',id:'cart',cost:150}],
  6:[{n:'맨발 달리기',id:'',cost:0},{n:'호버보드',id:'hover',cost:80},{n:'로켓 부츠',id:'rocket',cost:110},{n:'미니 UFO',id:'ufo',cost:150}]
};
function ear(c,type,x,y,r,col,inn){
  switch(type){
    case 'rabbit': [-1,1].forEach(s=>{ c.save(); c.translate(x+s*r*.45,y-r*.75); c.rotate(s*.12); ell(c,0,-r*.55,r*.2,r*.62,col); ell(c,0,-r*.5,r*.1,r*.45,inn); c.restore(); }); break;
    case 'point': [-1,1].forEach(s=>{ c.fillStyle=col; c.beginPath(); c.moveTo(x+s*r*.82,y-r*.45); c.lineTo(x+s*r*.5,y-r*1.28); c.lineTo(x+s*r*.12,y-r*.8); c.fill(); c.fillStyle=inn; c.beginPath(); c.moveTo(x+s*r*.66,y-r*.62); c.lineTo(x+s*r*.5,y-r*1.0); c.lineTo(x+s*r*.3,y-r*.76); c.fill(); }); break;
    case 'round': [-1,1].forEach(s=>{ circ(c,x+s*r*.68,y-r*.72,r*.28,col); circ(c,x+s*r*.68,y-r*.72,r*.15,inn); }); break;
    case 'tuft': [-1,1].forEach(s=>{ c.fillStyle=col; c.beginPath(); c.moveTo(x+s*r*.7,y-r*.55); c.lineTo(x+s*r*.62,y-r*1.15); c.lineTo(x+s*r*.28,y-r*.8); c.fill(); c.fillStyle='#5a3414'; c.fillRect(x+s*r*.62-2,y-r*1.2,4,r*.12); }); break;
    case 'antler': [-1,1].forEach(s=>{ c.strokeStyle='#8a5a2c'; c.lineWidth=Math.max(2,r*.1); c.lineCap='round'; c.beginPath(); c.moveTo(x+s*r*.4,y-r*.85); c.lineTo(x+s*r*.6,y-r*1.4); c.moveTo(x+s*r*.52,y-r*1.15); c.lineTo(x+s*r*.9,y-r*1.25); c.stroke(); }); [-1,1].forEach(s=>ell(c,x+s*r*.85,y-r*.4,r*.2,r*.14,col)); break;
    case 'antenna': [-1,1].forEach(s=>{ c.strokeStyle='#4aa860'; c.lineWidth=Math.max(2,r*.08); c.beginPath(); c.moveTo(x+s*r*.3,y-r*.85); c.lineTo(x+s*r*.55,y-r*1.3); c.stroke(); circ(c,x+s*r*.55,y-r*1.32,r*.13,'#ff6bd0'); }); break;
    case 'robot': c.fillStyle='#8893a6'; c.fillRect(x-r*.04,y-r*1.25,r*.08,r*.45); circ(c,x,y-r*1.28,r*.12,'#ff5a5a'); [-1,1].forEach(s=>{ c.fillStyle='#9aa5b8'; c.fillRect(x+s*r*.92-r*.07,y-r*.3,r*.14,r*.3); }); break;
    case 'floppy': [-1,1].forEach(s=>{ c.save(); c.translate(x+s*r*.85,y-r*.4); c.rotate(s*.5); ell(c,0,0,r*.22,r*.42,'#c58a52'); c.restore(); }); break;
  }
}
function hat(c,id,x,y,r){
  switch(id){
    case 'acorn': ell(c,x,y-r*.62,r*.62,r*.34,'#8a5a2c'); c.fillStyle='#a87a42'; for(let i=-2;i<=2;i++) c.fillRect(x+i*r*.2-1,y-r*.9,2,r*.3); c.fillStyle='#6b4420'; c.fillRect(x-r*.05,y-r*1.1,r*.1,r*.22); break;
    case 'flower': for(let i=-2;i<=2;i++){ const fx=x+i*r*.3, fy=y-r*.72+Math.abs(i)*r*.08; [0,1,2,3,4].forEach(k=>circ(c,fx+Math.cos(k*1.256)*r*.1,fy+Math.sin(k*1.256)*r*.1,r*.08,i%2?'#ff7aa8':'#ffd24a')); circ(c,fx,fy,r*.06,'#fff'); } break;
    case 'ribbon': circ(c,x,y-r*.82,r*.1,'#ff5a8a'); c.fillStyle='#ff5a8a'; [-1,1].forEach(s=>{ c.beginPath(); c.moveTo(x,y-r*.82); c.lineTo(x+s*r*.38,y-r*1.02); c.lineTo(x+s*r*.38,y-r*.62); c.fill(); }); break;
    case 'straw': ell(c,x,y-r*.62,r*.95,r*.26,'#f0cf79'); ell(c,x,y-r*.8,r*.5,r*.3,'#f7dd92'); c.fillStyle='#e0554c'; c.fillRect(x-r*.5,y-r*.78,r*1.0,r*.1); break;
    case 'star': c.strokeStyle='#ffd400'; c.lineWidth=Math.max(2,r*.08); c.beginPath(); c.moveTo(x,y-r*.9); c.lineTo(x,y-r*1.25); c.stroke(); c.fillStyle='#ffd400'; c.beginPath(); for(let i=0;i<10;i++){ const rad=i%2?r*.11:r*.26, a=-Math.PI/2+i*Math.PI/5; c.lineTo(x+Math.cos(a)*rad,y-r*1.4+Math.sin(a)*rad); } c.fill(); break;
    case 'lamp': rr(c,x-r*.22,y-r*.98,r*.44,r*.22,r*.06); c.fillStyle='#ffd23f'; c.fill(); circ(c,x,y-r*.87,r*.1,'#fffbd0'); break;
    case 'crown': c.fillStyle='#ffc933'; c.beginPath(); c.moveTo(x-r*.5,y-r*.7); c.lineTo(x-r*.5,y-r*1.15); c.lineTo(x-r*.25,y-r*.92); c.lineTo(x,y-r*1.25); c.lineTo(x+r*.25,y-r*.92); c.lineTo(x+r*.5,y-r*1.15); c.lineTo(x+r*.5,y-r*.7); c.fill(); circ(c,x,y-r*.85,r*.07,'#ff4f8a'); break;
    case 'headset': c.strokeStyle='#394a7a'; c.lineWidth=Math.max(2,r*.1); c.beginPath(); c.arc(x,y-r*.1,r*.95,Math.PI*1.1,Math.PI*1.9); c.stroke(); [-1,1].forEach(s=>{ rr(c,x+s*r*.93-r*.1,y-r*.3,r*.2,r*.38,r*.08); c.fillStyle='#4f6fff'; c.fill(); }); break;
  }
}
/* st: {g, ch, hat, ride, t, jy(0..1), blink, shield, magnet, lean} — x,y 는 발이 닿는 곳, s 는 크기 */
A.runner = function(c, x, y, s, st){
  const ch = A.CHARS[st.g][st.ch]||A.CHARS[st.g][0], rideId=(A.RIDES[st.g][st.ride]||{}).id||'', hatId=(A.HATS[st.g][st.hat]||{}).id||'';
  const jy = (st.jy||0)*s*1.05, bob = rideId?0:Math.abs(Math.sin(st.t*13))*s*.06*(st.jy>0?0:1);
  c.save(); if(st.blink && Math.floor(st.t*14)%2) c.globalAlpha=.4;
  if(!st.ghost) ell(c,x,y,s*.5*(1-st.jy*.3),s*.12*(1-st.jy*.3),'rgba(0,0,0,.28)');
  const by = y-jy-bob;
  const r = s*.42;
  /* 탈것 */
  if(rideId==='leaf'){ c.fillStyle='#46b85a'; c.beginPath(); c.ellipse(x,by-s*.04,s*.62,s*.16,0,0,TAU); c.fill(); c.strokeStyle='#2c8a3e'; c.lineWidth=2; c.beginPath(); c.moveTo(x-s*.55,by-s*.04); c.lineTo(x+s*.55,by-s*.04); c.stroke(); }
  else if(rideId==='log'){ rr(c,x-s*.6,by-s*.16,s*1.2,s*.2,s*.1); c.fillStyle='#a8703a'; c.fill(); ell(c,x+s*.6,by-s*.06,s*.06,s*.1,'#d8a468'); c.strokeStyle='#6b4420'; c.lineWidth=3; c.beginPath(); c.moveTo(x-s*.55,by+s*.06); c.quadraticCurveTo(x-s*.8,by+s*.08,x-s*.75,by-s*.06); c.stroke(); }
  else if(rideId==='cart'){ rr(c,x-s*.5,by-s*.34,s,s*.26,s*.06); c.fillStyle='#b87a3e'; c.fill(); circ(c,x-s*.32,by-s*.04,s*.12,'#6b4420'); circ(c,x+s*.32,by-s*.04,s*.12,'#6b4420'); }
  else if(rideId==='hover'){ rr(c,x-s*.62,by-s*.12,s*1.24,s*.14,s*.07); c.fillStyle='#38e0ff'; c.fill(); ell(c,x,by+s*.14,s*.45,s*.06,'rgba(80,240,255,.45)'); }
  else if(rideId==='ufo'){ ell(c,x,by-s*.08,s*.62,s*.16,'#b8c4e8'); ell(c,x,by-s*.2,s*.32,s*.2,'rgba(150,240,255,.8)'); [-1,0,1].forEach(k=>circ(c,x+k*s*.32,by-s*.08,s*.04,'#ffe14a')); }
  else if(rideId==='rocket'){ [-1,1].forEach(k=>{ rr(c,x+k*s*.22-s*.1,by-s*.16,s*.2,s*.2,s*.05); c.fillStyle='#ff6b6b'; c.fill(); c.fillStyle='#ffd23f'; c.beginPath(); c.moveTo(x+k*s*.22-s*.07,by+s*.04); c.lineTo(x+k*s*.22,by+s*(.26+.1*Math.sin(st.t*40))); c.lineTo(x+k*s*.22+s*.07,by+s*.04); c.fill(); }); }
  /* 발 */
  if(!rideId || rideId==='rocket'){ const ph=Math.sin(st.t*13); [-1,1].forEach(k=>{ const fy = by - s*.04 - Math.max(0,k*ph)*s*(st.jy>0?0:.14); ell(c,x+k*s*.22,fy,s*.13,s*.09,ch.in||'#fff'); }); }
  const cy = by - s*.55;   /* 몸 중심 */
  /* 꼬리 */
  if(ch.tail==='fox'){ c.save(); c.translate(x+r*.7,cy+r*.4); c.rotate(.5+Math.sin(st.t*10)*.15); ell(c,0,0,r*.28,r*.62,ch.col); ell(c,0,r*.45,r*.2,r*.22,'#fff'); c.restore(); }
  else if(ch.tail==='squirrel'){ c.save(); c.translate(x+r*.7,cy+r*.2); c.rotate(.35+Math.sin(st.t*10)*.1); ell(c,0,-r*.3,r*.34,r*.78,ch.col); ell(c,0,-r*.3,r*.2,r*.58,ch.in); c.restore(); }
  else if(ch.tail==='cat'){ c.strokeStyle=ch.col; c.lineWidth=r*.2; c.lineCap='round'; c.beginPath(); c.moveTo(x+r*.7,cy+r*.5); c.quadraticCurveTo(x+r*1.3,cy+r*.2+Math.sin(st.t*10)*r*.2,x+r*1.05,cy-r*.45); c.stroke(); }
  else if(ch.tail==='pom'){ circ(c,x+r*.55,cy+r*.62,r*.2,ch.in==='#ffc0d6'?'#fff':ch.in); }
  /* 우주 배낭 / 망토 */
  if(st.g===6 && ch.ear!=='robot'){ rr(c,x-r*.55,cy-r*.1,r*1.1,r*.95,r*.2); c.fillStyle='#e8edff'; c.fill(); }
  else if(st.g===6){ rr(c,x-r*.55,cy-r*.1,r*1.1,r*.95,r*.2); c.fillStyle='#7c8aa6'; c.fill(); }
  if(st.g===6){ [-1,1].forEach(k=>{ c.fillStyle='#ffb02e'; c.beginPath(); c.moveTo(x+k*r*.3-r*.12,cy+r*.85); c.lineTo(x+k*r*.3,cy+r*(1.15+.25*Math.sin(st.t*35+k))); c.lineTo(x+k*r*.3+r*.12,cy+r*.85); c.fill(); }); }
  else { c.fillStyle='#e0554c'; c.beginPath(); c.moveTo(x-r*.45,cy+r*.3); c.quadraticCurveTo(x+Math.sin(st.t*9)*r*.2,cy+r*1.15,x+r*.45,cy+r*.3); c.fill(); }
  /* 몸 + 머리 (뒷모습) */
  const hr=r*.95, hy2=cy-r*.5, sw=Math.sin(st.t*13)*r*.18*(st.jy>0?0:1);
  ell(c,x,cy+r*.5,r*.68,r*.6,ch.col); c.fillStyle='rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(x,cy+r*.5,r*.68,r*.6,0,0,TAU); c.fill();
  [-1,1].forEach(k=>circ(c,x+k*r*.74,cy+r*.35+k*sw,r*.2,ch.col));
  if(ch.ear==='robot'){ c.fillStyle='#e9eef7'; rr(c,x-r*.34,cy+r*.2,r*.68,r*.5,r*.1); c.fill(); circ(c,x,cy+r*.45,r*.09,'#ff5a5a'); }
  ear(c,ch.ear,x,hy2-hr*.25,hr*1.05,ch.col,ch.in);
  if(ch.ear==='robot'){ c.fillStyle='#aab4c6'; rr(c,x-hr*.95,hy2-hr*.8,hr*1.9,hr*1.6,hr*.3); c.fill(); c.fillStyle='#8f9bb0'; rr(c,x-hr*.6,hy2-hr*.45,hr*1.2,hr*.9,hr*.2); c.fill(); }
  else { circ(c,x,hy2,hr,ch.col); c.fillStyle='rgba(0,0,0,.07)'; c.beginPath(); c.arc(x,hy2+hr*.15,hr*.8,0,Math.PI); c.fill(); circ(c,x,hy2-hr*.15,hr*.32,'rgba(255,255,255,.18)'); }
  if(st.g===6){ c.fillStyle='rgba(180,235,255,.28)'; c.strokeStyle='rgba(255,255,255,.75)'; c.lineWidth=2.5; c.beginPath(); c.arc(x,hy2,hr*1.25,0,TAU); c.fill(); c.stroke(); c.fillStyle='rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x-hr*.6,hy2-hr*.7,hr*.18,hr*.08,-.6,0,TAU); c.fill(); }
  hat(c,hatId,x,hy2+hr*.15,hr*(st.g===6?1.12:1));
  /* 방패·자석 */
  if(st.shield){ c.strokeStyle='rgba(120,200,255,.9)'; c.lineWidth=4; c.fillStyle='rgba(120,200,255,.22)'; c.beginPath(); c.arc(x,cy+r*.1,r*1.55+Math.sin(st.t*8)*3,0,TAU); c.fill(); c.stroke(); }
  if(st.magnet){ c.strokeStyle='rgba(255,90,120,.8)'; c.lineWidth=3; for(let i=0;i<2;i++){ c.beginPath(); c.arc(x,cy,r*(1.8+((st.t*1.6+i*.5)%1)*1.1),0,TAU); c.globalAlpha=1-((st.t*1.6+i*.5)%1); c.stroke(); } c.globalAlpha=1; }
  c.restore();
};

/* ---------- 문(표지판) ---------- */
const LCOL = [['#ff8a3d','#ffe3cc'],['#3d8bff','#d9e8ff'],['#35c26b','#d8f7e4']];
A.LCOL = LCOL;
A.gate = function(c, x, y, s, lane, lab, st, labels){
  /* s: 칸 폭(px), y: 바닥 */
  const col = LCOL[lane], w=s*.86, h=w*.62, top=y-s*.52-h, z=Math.max(1,s*.04);
  c.fillStyle='rgba(0,0,0,.2)'; ell(c,x,y,w*.5,s*.05);
  if(lab.wall){ rr(c,x-w*.5,y-s*.62,w,s*.62,s*.06); c.fillStyle='#7d8294'; c.fill(); c.strokeStyle='#4b4f60'; c.lineWidth=z; c.stroke(); c.strokeStyle='#5d6173'; for(let i=1;i<3;i++){ c.beginPath(); c.moveTo(x-w*.5,y-s*.62*i/3); c.lineTo(x+w*.5,y-s*.62*i/3); c.stroke(); } if(labels!==false) A.text(c,'✋',x,y-s*.3,w*.6,s*.4,s*.3); return; }
  c.fillStyle='#5b4636'; c.fillRect(x-w*.46-z,top+h*.6,z*2,y-top-h*.6); c.fillRect(x+w*.46-z,top+h*.6,z*2,y-top-h*.6);
  let fill=col[1], bord=col[0];
  if(st===1){ fill='#c8ffd6'; bord='#12b24a'; } else if(st===2){ fill='#ffd0d0'; bord='#e03a3a'; } else if(st===3){ fill='#e7e9f0'; bord='#9aa0b4'; }
  rr(c,x-w/2,top,w,h,Math.min(14,w*.12)); c.fillStyle=fill; c.fill(); c.lineWidth=Math.max(2,w*.04); c.strokeStyle=bord; c.stroke();
  c.fillStyle=bord; rr(c,x-w/2,top,w,h*.12,Math.min(14,w*.12)); c.fill();
  if(labels===false || w<26) return;
  const hasE = !!lab.e, hasT = !!lab.t, put=(b,h2,max,y2)=>{ if(A.fit(c,lab.t,b,h2,max).ok) A.text(c,lab.t,x,y2,b,h2,max,'#1d2a55'); }; /* 멀어서 글자가 판 밖으로 넘칠 만큼 작으면 쓰지 않는다 */
  if(hasE && hasT){ A.text(c,lab.e,x,top+h*.34,w*.8,h*.5,h*.46,'#222'); put(w*.9,h*.36,h*.3,top+h*.76); }
  else if(hasE) A.text(c,lab.e,x,top+h*.58,w*.8,h*.78,h*.72,'#222');
  else put(w*.9,h*.74,h*.5,top+h*.58);
};

/* ---------- 장애물·코인·아이템 ---------- */
A.obst = function(c, kind, x, y, s, g, zone, hit){
  const w=s*.8;
  c.fillStyle='rgba(0,0,0,.22)'; ell(c,x,y,w*.5,s*.05);
  if(g===4){
    const snow = zone==='snow', river = zone==='river';
    if(kind==='hurdle'){ rr(c,x-w*.5,y-s*.3,w,s*.2,s*.08); c.fillStyle= snow?'#e6f2ff':'#a9733a'; c.fill(); c.lineWidth=Math.max(1.5,s*.03); c.strokeStyle=snow?'#9fbfe3':'#6b4420'; c.stroke(); c.fillStyle=snow?'#9fbfe3':'#6b4420'; c.fillRect(x-w*.42,y-s*.12,s*.07,s*.12); c.fillRect(x+w*.42-s*.07,y-s*.12,s*.07,s*.12); }
    else { if(river){ circ(c,x,y-s*.28,s*.3,'#8f9bad'); circ(c,x-s*.1,y-s*.36,s*.1,'#aeb8c8'); ell(c,x,y-s*.03,s*.34,s*.07,'rgba(255,255,255,.5)'); } else if(snow){ circ(c,x,y-s*.22,s*.26,'#fff'); circ(c,x,y-s*.58,s*.18,'#fff'); c.fillStyle='#ff8a3d'; c.fillRect(x-1,y-s*.6,s*.14,s*.05); circ(c,x-s*.05,y-s*.62,s*.02,'#222'); circ(c,x+s*.05,y-s*.62,s*.02,'#222'); c.strokeStyle='#9fbfe3'; c.lineWidth=2; c.beginPath(); c.arc(x,y-s*.22,s*.26,0,TAU); c.stroke(); } else { c.fillStyle='#8a5a2c'; rr(c,x-s*.26,y-s*.48,s*.52,s*.48,s*.06); c.fill(); ell(c,x,y-s*.48,s*.26,s*.08,'#d8a468'); c.strokeStyle='#d8a468'; c.lineWidth=2; c.beginPath(); c.arc(x,y-s*.48,s*.13,0,TAU); c.stroke(); } }
  } else {
    if(kind==='hurdle'){ c.fillStyle='#5a6a9a'; c.fillRect(x-w*.5-s*.03,y-s*.34,s*.06,s*.34); c.fillRect(x+w*.5-s*.03,y-s*.34,s*.06,s*.34); const gl=.6+.4*Math.sin(performance.now()/90); c.strokeStyle='rgba(255,70,110,'+gl+')'; c.lineWidth=Math.max(3,s*.07); c.beginPath(); c.moveTo(x-w*.5,y-s*.2); c.lineTo(x+w*.5,y-s*.2); c.stroke(); c.strokeStyle='rgba(255,200,210,.9)'; c.lineWidth=Math.max(1,s*.02); c.stroke(); }
    else { if(zone==='dock'){ rr(c,x-s*.3,y-s*.55,s*.6,s*.55,s*.05); c.fillStyle='#d6a24a'; c.fill(); c.strokeStyle='#8a5f1a'; c.lineWidth=Math.max(2,s*.03); c.stroke(); c.beginPath(); c.moveTo(x-s*.3,y-s*.55); c.lineTo(x+s*.3,y); c.moveTo(x+s*.3,y-s*.55); c.lineTo(x-s*.3,y); c.stroke(); } else { circ(c,x,y-s*.3,s*.32,zone==='moon'?'#9aa0b8':'#8a74c0'); circ(c,x-s*.1,y-s*.4,s*.09,'rgba(0,0,0,.18)'); circ(c,x+s*.1,y-s*.2,s*.07,'rgba(0,0,0,.18)'); } }
  }
};
A.coin = function(c, x, y, r, t, gold){
  const sx = Math.abs(Math.cos(t*4+x*.01))*.7+.3;
  c.save(); c.translate(x,y); c.scale(sx,1); circ(c,0,0,r,gold?'#fff06a':'#ffcf2e'); c.lineWidth=Math.max(1.5,r*.18); c.strokeStyle='#e69a00'; c.stroke(); circ(c,0,0,r*.55,null); c.strokeStyle='rgba(230,154,0,.6)'; c.lineWidth=Math.max(1,r*.12); c.stroke(); c.restore();
};
A.item = function(c, kind, x, y, r, t){
  const bob = Math.sin(t*5)*r*.12; y+=bob;
  circ(c,x,y,r*1.25,'rgba(255,255,255,.9)'); c.lineWidth=Math.max(2,r*.12);
  if(kind==='magnet'){ c.strokeStyle='#ff4f6a'; c.lineWidth=r*.42; c.lineCap='butt'; c.beginPath(); c.arc(x,y+r*.1,r*.5,Math.PI,0); c.lineTo(x+r*.5,y+r*.6); c.moveTo(x-r*.5,y+r*.1); c.lineTo(x-r*.5,y+r*.6); c.stroke(); c.strokeStyle='#e9eef7'; c.beginPath(); c.moveTo(x-r*.5,y+r*.45); c.lineTo(x-r*.5,y+r*.7); c.moveTo(x+r*.5,y+r*.45); c.lineTo(x+r*.5,y+r*.7); c.stroke(); }
  else if(kind==='shield'){ c.fillStyle='#3d8bff'; c.beginPath(); c.moveTo(x,y-r*.8); c.quadraticCurveTo(x+r*.9,y-r*.6,x+r*.7,y+r*.2); c.quadraticCurveTo(x+r*.4,y+r*.7,x,y+r*.95); c.quadraticCurveTo(x-r*.4,y+r*.7,x-r*.7,y+r*.2); c.quadraticCurveTo(x-r*.9,y-r*.6,x,y-r*.8); c.fill(); c.strokeStyle='#fff'; c.lineWidth=r*.14; c.beginPath(); c.moveTo(x-r*.28,y+r*.05); c.lineTo(x-r*.05,y+r*.3); c.lineTo(x+r*.35,y-r*.25); c.stroke(); }
  else if(kind==='slow'){ circ(c,x,y,r*.78,'#7ad7ff'); c.strokeStyle='#fff'; c.lineWidth=r*.16; c.beginPath(); c.moveTo(x,y-r*.5); c.lineTo(x,y); c.lineTo(x+r*.35,y+r*.2); c.stroke(); }
  else { c.fillStyle='#ff4f6a'; c.beginPath(); c.moveTo(x,y+r*.8); c.bezierCurveTo(x-r*1.2,y-r*.1,x-r*.5,y-r*.95,x,y-r*.35); c.bezierCurveTo(x+r*.5,y-r*.95,x+r*1.2,y-r*.1,x,y+r*.8); c.fill(); }
};
A.gold = function(c, x, y, r, t, e){
  y += Math.sin(t*4)*r*.15; circ(c,x,y,r*1.5,'rgba(255,240,130,.35)'); c.fillStyle='#ffd400'; c.beginPath();
  for(let i=0;i<10;i++){ const rad=i%2?r*.7:r*1.3, a=-Math.PI/2+i*Math.PI/5+t*.8; c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad); } c.closePath(); c.fill(); c.strokeStyle='#e69a00'; c.lineWidth=Math.max(2,r*.12); c.stroke();
  if(e) A.text(c,e,x,y,r*1.2,r*1.2,r*1.1,'#222');
};

/* ---------- 보스 ---------- */
A.boss = function(c, type, x, y, s, t, hurt, hpf){
  const sh = hurt>0 ? Math.sin(t*60)*s*.04 : 0; x+=sh; const bob=Math.sin(t*3)*s*.04; y+=bob;
  c.save(); if(hurt>0) c.globalAlpha=.75+.25*Math.sin(t*50);
  if(type==='bear'){ circ(c,x,y-s*.3,s*.5,'#fff'); circ(c,x,y-s*.88,s*.36,'#fff'); [-1,1].forEach(k=>circ(c,x+k*s*.3,y-s*1.18,s*.12,'#dde8f5')); circ(c,x-s*.12,y-s*.92,s*.05,'#222'); circ(c,x+s*.12,y-s*.92,s*.05,'#222'); ell(c,x,y-s*.8,s*.12,s*.08,'#8a5a3a'); c.strokeStyle='#e03a3a'; c.lineWidth=s*.05; c.beginPath(); c.moveTo(x-s*.2,y-s*.62); c.lineTo(x+s*.2,y-s*.62); c.stroke(); c.fillStyle='#8a5a2c'; c.fillRect(x-s*.28,y-s*1.3,s*.56,s*.08); c.fillRect(x-s*.18,y-s*1.5,s*.36,s*.22); }
  else if(type==='king'){ ell(c,x,y-s*.45,s*.52,s*.62,'#b9783a'); ell(c,x,y-s*.98,s*.58,s*.3,'#7a4a20'); c.fillStyle='#ffc933'; c.beginPath(); c.moveTo(x-s*.4,y-s*1.15); c.lineTo(x-s*.4,y-s*1.5); c.lineTo(x-s*.2,y-s*1.3); c.lineTo(x,y-s*1.6); c.lineTo(x+s*.2,y-s*1.3); c.lineTo(x+s*.4,y-s*1.5); c.lineTo(x+s*.4,y-s*1.15); c.fill(); circ(c,x-s*.18,y-s*.62,s*.07,'#fff'); circ(c,x+s*.18,y-s*.62,s*.07,'#fff'); circ(c,x-s*.16,y-s*.6,s*.035,'#222'); circ(c,x+s*.2,y-s*.6,s*.035,'#222'); c.strokeStyle='#4a2a10'; c.lineWidth=s*.05; c.beginPath(); c.moveTo(x-s*.3,y-s*.78); c.lineTo(x-s*.08,y-s*.7); c.moveTo(x+s*.3,y-s*.78); c.lineTo(x+s*.08,y-s*.7); c.stroke(); c.beginPath(); c.arc(x,y-s*.3,s*.2,.2,Math.PI-.2); c.stroke(); }
  else if(type==='robot'){ rr(c,x-s*.45,y-s*.8,s*.9,s*.8,s*.1); c.fillStyle='#8893b0'; c.fill(); rr(c,x-s*.5,y-s*1.5,s,s*.7,s*.12); c.fillStyle='#aab4d0'; c.fill(); c.fillStyle='#222a44'; c.fillRect(x-s*.5,y-s*1.5,s,s*.2); circ(c,x-s*.18,y-s*1.1,s*.1,'#ff5a5a'); circ(c,x+s*.18,y-s*1.1,s*.1,'#ff5a5a'); c.fillStyle='#222a44'; c.fillRect(x-s*.25,y-s*.92,s*.5,s*.07); c.fillStyle='#e8e8f0'; c.fillRect(x-s*.5,y-s*1.5,s*.14,s*.14); c.fillStyle='#222'; c.fillRect(x-s*.6,y-s*1.38,s*1.2,s*.1); c.fillRect(x-s*.04,y-s*1.8,s*.08,s*.3); circ(c,x,y-s*1.82,s*.1,'#ffd23f'); }
  else { for(let i=0;i<6;i++){ c.strokeStyle='rgba('+(255-i*25)+','+(60+i*25)+',255,.8)'; c.lineWidth=s*.07; c.beginPath(); c.ellipse(x,y-s*.7,s*(.35+i*.14),s*(.12+i*.05),(t*.9+i*.6)%TAU,0,TAU); c.stroke(); } circ(c,x,y-s*.7,s*.35,'#05000f'); circ(c,x-s*.12,y-s*.72,s*.07,'#ff4fd0'); circ(c,x+s*.12,y-s*.72,s*.07,'#ff4fd0'); c.strokeStyle='#ff4fd0'; c.lineWidth=s*.04; c.beginPath(); c.arc(x,y-s*.6,s*.12,.2,Math.PI-.2); c.stroke(); }
  c.restore();
};

/* ---------- 스티커 ---------- */
A.sticker = function(c, x, y, r, g, u, z, state){ /* state: 0 잠김, 1 얻음, 2 황금 */
  c.save(); c.translate(x,y);
  if(state===0){ circ(c,0,0,r,'#cfd5e6'); c.fillStyle='#9aa3bd'; c.font='bold '+(r*.9)+'px '+FONT; c.textAlign='center'; c.textBaseline='middle'; c.fillText('?',0,r*.05); c.restore(); return; }
  const hue=(u*47+z*19)%360, base='hsl('+hue+',70%,62%)', dark='hsl('+hue+',60%,38%)';
  circ(c,0,0,r,state===2?'#ffe14a':'#fff'); circ(c,0,0,r*.86,base);
  if(g===4){ const ears=['rabbit','point','round','tuft'][z%4]; ear(c,ears,0,r*.08,r*.62,'#fff7ee','#ffc0d6'); circ(c,0,r*.1,r*.5,'#fff7ee'); circ(c,-r*.18,r*.04,r*.06,'#222'); circ(c,r*.18,r*.04,r*.06,'#222'); ell(c,0,r*.2,r*.07,r*.05,dark); c.strokeStyle=dark; c.lineWidth=Math.max(1,r*.05); c.beginPath(); c.arc(0,r*.2,r*.12,.2,Math.PI-.2); c.stroke(); if(z>=1) hat(c,['','acorn','flower','ribbon'][z],0,r*.05,r*.62); }
  else { circ(c,0,0,r*.5,'hsl('+hue+',80%,78%)'); c.fillStyle='hsl('+hue+',70%,48%)'; c.beginPath(); c.arc(0,0,r*.5,Math.PI*.15,Math.PI*.85); c.fill(); if(z%2===0){ c.strokeStyle='#fff'; c.lineWidth=Math.max(2,r*.1); c.beginPath(); c.ellipse(0,0,r*.8,r*.2,-.4,0,TAU); c.stroke(); } if(z>=1){ circ(c,r*.5,-r*.45,r*.14,'#fff'); } if(z>=2){ circ(c,-r*.25,-r*.2,r*.08,'rgba(0,0,0,.2)'); circ(c,r*.15,r*.2,r*.1,'rgba(0,0,0,.2)'); } if(z>=3){ c.fillStyle='#ffd400'; c.beginPath(); for(let i=0;i<10;i++){ const rad=i%2?r*.07:r*.16, a=-Math.PI/2+i*Math.PI/5; c.lineTo(-r*.55+Math.cos(a)*rad,-r*.55+Math.sin(a)*rad); } c.fill(); } }
  if(state===2){ c.fillStyle='#ffb300'; c.beginPath(); for(let i=0;i<10;i++){ const rad=i%2?r*.1:r*.24, a=-Math.PI/2+i*Math.PI/5; c.lineTo(r*.62+Math.cos(a)*rad,-r*.62+Math.sin(a)*rad); } c.fill(); }
  c.restore();
};
/* 하트 (DOM 용 SVG 문자열) */
A.heartSVG = on => '<svg viewBox="0 0 32 30" width="30" height="28"><path d="M16 28C5 20 1 14 1 9a7.5 7.5 0 0 1 15-2 7.5 7.5 0 0 1 15 2c0 5-4 11-15 19z" fill="'+(on?'#ff4f6a':'rgba(255,255,255,.28)')+'" stroke="'+(on?'#b81f3c':'rgba(255,255,255,.5)')+'" stroke-width="2"/></svg>';
window.ART = A;
})();
