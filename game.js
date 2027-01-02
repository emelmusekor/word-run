/* 낱말 달리기 — 달리기 엔진 (저장·소리·판 진행·그리기) */
(function(){
'use strict';
const QG=window.QG, A=window.ART, C=window.ENG_CONTENT;
const $=s=>document.querySelector(s);
const WR = window.WR = {fails:{}};
window.__err = []; window.onerror = (m,s,l) => { const t=m+' @'+(s||'').split('/').pop()+':'+l; window.__err.push(t); };
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- 저장 ---------- */
const K='word-run:';
const store={ get(k,d){ try{ const v=localStorage.getItem(K+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(K+k,JSON.stringify(v)); }catch(e){} } };
WR.store=store;
let prog={g4:store.get('prog4',{}), g6:store.get('prog6',{})};
const saveProg=g=>store.set('prog'+g, prog['g'+g]);
function up(g,u){ const P=prog['g'+g]; const o=P[u]||(P[u]={stars:[],mast:{},zs:[0,0,0,0],gold:0,endless:0,mirror:0}); while(o.stars.length<16) o.stars.push(0); if(!o.zs) o.zs=[0,0,0,0]; return o; }
const mastCount=(g,u)=>Object.keys(up(g,u).mast).length;
const clearedCount=(g,u)=>up(g,u).stars.filter(x=>x>0).length;
const starSum=(g,u)=>up(g,u).stars.reduce((a,b)=>a+b,0);
const unitDone=(g,u)=>clearedCount(g,u)>=16;
function medal(g,u){ const c=clearedCount(g,u), s=starSum(g,u); if(c>=16&&s>=40) return 3; if(c>=12) return 2; if(c>=5) return 1; return 0; }
let wallet = { coins:store.get('coins',0), own:store.get('own',{g4:{c:[0],h:[0],r:[0]},g6:{c:[0],h:[0],r:[0]}}), eq:store.get('eq',{g4:{c:0,h:0,r:0},g6:{c:0,h:0,r:0}}), upg:store.get('upg',{heart:0,magnet:0,shield:0,slow:0}) };
const saveWallet=()=>{ store.set('coins',wallet.coins); store.set('own',wallet.own); store.set('eq',wallet.eq); store.set('upg',wallet.upg); };
const CFG=WR.cfg={baseh:6,regen:2};
const UPG = [
  {id:'heart', n:'하트', d:'하트가 하나 더', costs:[60,140], val:l=>CFG.baseh+l},
  {id:'magnet', n:'자석', d:'오래 끌어당겨요', costs:[50,100,160], val:l=>6+3*l},
  {id:'shield', n:'방패', d:'더 많이 막아요', costs:[70,150], val:l=>1+l},
  {id:'slow', n:'느리게', d:'오래 느려져요', costs:[50,100,160], val:l=>5+2*l}
];
const upgLv = id => wallet.upg[id]||0;
const upgVal = id => UPG.find(u=>u.id===id).val(upgLv(id));

/* ---------- 오늘의 도전 ---------- */
const DAILY = [
  {id:'coin',n:'코인 100개 모으기',t:100},{id:'combo',n:'연속 정답 7번',t:7},{id:'jump',n:'장애물 8개 뛰어넘기',t:8},
  {id:'star',n:'별 3개로 판 깨기',t:1},{id:'word',n:'새로 익히기 6개',t:6},{id:'item',n:'아이템 3개 줍기',t:3},{id:'gold',n:'황금 낱말 2개',t:2}
];
function dayKey(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function dailyState(){
  let s=store.get('daily',null); const k=dayKey();
  if(!s || s.d!==k){ s={d:k,p:{},done:{}}; store.set('daily',s); }
  return s;
}
function dailyPick(){ const n=new Date(); let seed=n.getFullYear()*372+(n.getMonth()+1)*31+n.getDate(); const a=DAILY.slice(), out=[]; while(out.length<3){ seed=(seed*1103515245+12345)&0x7fffffff; out.push(a.splice(seed%a.length,1)[0]); } return out; }
const dailyDefs = dailyPick();
WR.daily = ()=>{ const s=dailyState(); return dailyDefs.map(d=>({id:d.id,n:d.n,t:d.t,p:Math.min(d.t,s.p[d.id]||0),done:!!s.done[d.id]})); };
function dailyAdd(id,n,max){
  const d=dailyDefs.find(x=>x.id===id); if(!d) return; const s=dailyState(); if(s.done[id]) return;
  s.p[id]=max ? Math.max(s.p[id]||0,n) : (s.p[id]||0)+n;
  if(s.p[id]>=d.t){ s.done[id]=1; wallet.coins+=25; saveWallet(); G.dailyGot=(G.dailyGot||0)+1; toast('오늘의 도전 완료! +25'); }
  store.set('daily',s);
}

/* ---------- 소리 ---------- */
let sndOn=store.get('snd',true), ac=null;
function actx(){ if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } try{ if(ac&&ac.state==='suspended') ac.resume(); }catch(e){} return ac; }
function tone(f,d,type,vol,to,delay){
  if(!sndOn || (G&&G.auto!==null)) return; const a=actx(); if(!a) return;
  try{ const t=a.currentTime+(delay||0), o=a.createOscillator(), g=a.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(vol||.1,t); g.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+d+.02); }catch(e){}
}
const SFX={
  tap(){ tone(660,.06,'triangle',.07); }, coin(){ tone(1175,.06,'square',.035); tone(1568,.09,'square',.035,0,.05); },
  good(k){ const r=[1,1.125,1.25,1.5,1.667,2][Math.max(0,Math.min(5,(k||1)-1))]; tone(523*r,.08,'triangle',.09); tone(784*r,.12,'triangle',.09,0,.07); if(k>=5) tone(1568*r/2,.1,'sine',.04,0,.12); }, bad(){ tone(200,.26,'sawtooth',.09,90); },
  hit(){ tone(140,.2,'square',.1,60); }, jump(){ tone(360,.16,'sine',.08,820); }, item(){ tone(660,.07,'triangle',.09); tone(880,.07,'triangle',.09,0,.07); tone(1320,.12,'triangle',.09,0,.14); },
  gold(){ [880,1175,1568,2093].forEach((f,i)=>tone(f,.12,'triangle',.08,0,i*.07)); }, move(){ tone(300,.04,'sine',.03); },
  win(){ [523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.1,0,i*.11)); }, lose(){ [392,330,262].forEach((f,i)=>tone(f,.26,'sawtooth',.07,0,i*.15)); }, buy(){ tone(784,.1,'triangle',.09); tone(1175,.14,'triangle',.09,0,.08); },
  dash(){ tone(280,.24,'sawtooth',.06,1500); tone(880,.14,'square',.03,1900,.06); }, smash(){ tone(190,.12,'square',.08,70); tone(980,.05,'triangle',.05,0,.02); },
  boom(){ tone(150,.16,'sine',.11,55); tone(1320,.07,'triangle',.05,2200,.01); }, nope(){ tone(210,.07,'sine',.05,170); }
};
WR.SFX=SFX;
let enVoice=null, ttsState='unknown', ttsDead=false, ttsHeard=false;
function pickVoice(){ if(!window.speechSynthesis){ ttsState='none'; return; } const v=speechSynthesis.getVoices(); if(!v.length) return; const en=v.filter(x=>/^en[-_]/i.test(x.lang)); if(!en.length){ ttsState='none'; return; }
  enVoice = en.find(x=>/en[-_]US/i.test(x.lang)&&/(Google|Samantha|Aria|Jenny|Zira|Natural)/i.test(x.name)) || en.find(x=>/en[-_]US/i.test(x.lang)) || en[0]; ttsState='ok'; }
if(window.speechSynthesis){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; setTimeout(pickVoice,1200); } else ttsState='none';
function say(text){ if(!text || !sndOn || ttsState==='none' || (G&&G.auto!==null)) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text.replace(/\bTV\b/g,'T V')); u.lang='en-US'; if(enVoice) u.voice=enVoice; u.rate=G.grade===6?.92:.8; u.pitch=1.05;
  let heard=false; u.onstart=()=>{ heard=true; ttsHeard=true; if(ttsDead){ ttsDead=false; if(WR.refreshPrompt) WR.refreshPrompt(); } };
  clearTimeout(say.t); say.t=setTimeout(()=>{ if(!heard && !ttsHeard && !ttsDead && G.screen==='game' && !G.over && !G.paused){ ttsDead=true; if(WR.refreshPrompt) WR.refreshPrompt(); } },2600);
  speechSynthesis.speak(u); }catch(e){} }
WR.say=say;
/* 소리가 안 나는 기기: 듣기 문제를 글자로 보여 준다 */
WR.listenText=()=> !sndOn || ttsState==='none' || ttsDead || !!store.get('lt',false);
WR.listenAuto=()=> !sndOn || ttsState==='none' || ttsDead; WR.sndOn=()=>sndOn; WR.setSnd=(v,once)=>{ sndOn=v; if(!once) store.set('snd',v); if(!v){ try{speechSynthesis.cancel();}catch(e){} } if(WR.refreshPrompt) WR.refreshPrompt(); };

/* ---------- 판 상태 ---------- */
const G = WR.G = {screen:'title', grade:4, unit:1, ri:0, spec:null, evs:[], dist:0, t:0, over:true, paused:false, auto:null, sim:false, started:false, mirror:false, endless:false};
const cv=$('#cv'), c2=cv.getContext('2d'); let DPR=1, geo={W:800,H:600,hy:220,gy:490,U:240,cx:400};
function resize(){
  const W=window.innerWidth, H=window.innerHeight; DPR=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR); cv.style.width=W+'px'; cv.style.height=H+'px';
  geo={W,H,hy:Math.max(H*.36,215),gy:H*.82,U:Math.min(W*.3,H*.5),cx:W/2};
  const hh=$('#hud'); if(hh) hh.style.setProperty('--hy',geo.hy+'px');
}
window.addEventListener('resize',resize); resize(); WR.resize=resize;
const zoneOf=(g,ri)=>QG.ZONES[g][Math.min(3,Math.floor(ri/4))].id;
const ZIDX={forest:0,river:1,snow:2,night:3,dock:0,aster:1,moon:2,hole:3};

function toast(t){ const b=$('#toast'); if(!b) return; b.textContent=t; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
WR.toast=toast;
function banner(a,b,ms){ const el=$('#banner'); if(!el) return; el.innerHTML='<div class="b1"></div><div class="b2"></div>'; el.children[0].textContent=a; el.children[1].textContent=b||''; el.classList.remove('show','hi'); void el.offsetWidth; el.classList.add('show'); clearTimeout(banner.t); banner.t=setTimeout(()=>el.classList.remove('show'),ms||2200); }

/* ---------- 길(이벤트) 만들기 ---------- */
function pushEv(e){ G.evs.push(e); }
function obsRow(z,center){
  const L=[null,null,null], m=Math.random();
  if(m<.22){ L[0]=L[1]=L[2]='hurdle'; }
  else { const n=m<.72?1:2; shuffle([0,1,2]).slice(0,n).forEach(i=>{ L[i]=Math.random()<.5?'hurdle':'block'; }); }
  if(center && !L[1]){ L[1]=Math.random()<.5?'hurdle':'block'; if(L.every(x=>x==='block')) L[1]='hurdle'; }
  pushEv({type:'obs',z,lanes:L,done:false});
  for(let i=0;i<3;i++) if(!L[i] && Math.random()<.45) pushEv({type:'coin',z:z+(Math.random()<.5?-2:2),lane:i,got:false});
}
function coinLine(z,span){ const l=rnd(3), n=5; for(let i=0;i<n;i++) pushEv({type:'coin',z:z+(i-(n-1)/2)*(span/(n-1)),lane:l,got:false}); }
function giftRow(z){
  pushEv({type:'note',z:z-8,text:'깜짝 선물!',done:false});
  const seq=[0,1,2,1,0,1,2,1,0]; seq.forEach((l,i)=>pushEv({type:'coin',z:z+(i-4)*2,lane:l,got:false}));
}
function filler(z, multi){
  const g=G.grade, S=G.gen, r=Math.random(); S.sinceItem++; S.sinceGift++; S.sinceGw++;
  if(G.spec.boss){ S.sinceHeart=(S.sinceHeart||0)+1; if(S.sinceItem>=6 && (r<.3 || S.sinceHeart>=10)){ S.sinceItem=0; const hk=S.sinceHeart>=10; const kd=hk?'heart':['heart','shield','slow'][rnd(3)]; if(kd==='heart') S.sinceHeart=0; pushEv({type:'item',z,lane:rnd(3),kind:kd,got:false}); } else if(r<.72) obsRow(z); else coinLine(z,11); return; }
  if(S.sinceItem>=5 && r<.3){ S.sinceItem=0; const kinds=['magnet','shield','slow']; if(Math.random()<.12) kinds.push('heart'); pushEv({type:'item',z,lane:rnd(3),kind:kinds[rnd(kinds.length)],got:false}); return; }
  if(!multi && S.sinceGift>=9 && r<.55){ S.sinceGift=0; giftRow(z); return; }
  if(S.gwLeft>0 && S.sinceGw>=6 && r<.5){ S.sinceGw=0; S.gwLeft--; pushEv({type:'gw',z,lane:rnd(3),w:S.gwWords[S.gwLeft%S.gwWords.length],got:false}); return; }
  if(r<.64) obsRow(z); else coinLine(z, multi?8:11);
}
/* 읽을 것이 많은 문제 앞은 장애물 없이, 고르고 달리는 끝 구간에 코인 */
function runCoins(z,w){ G.gen.sinceItem++; G.gen.sinceGift++; for(let i=0;i<3;i++) if(!w.lanes[i].wall) for(let k=0;k<3;k++) pushEv({type:'coin',z:z-9+k*2.2,lane:i,got:false}); }
function addQs(qs, retry){
  const g=G.grade, B=QG.BASE[g];
  const pk1=Math.floor(qs.length/3), pk2=Math.floor(qs.length*2/3), pickOn=!retry && !G.endless && !G.spec.bonus && qs.length>=6;
  qs.forEach((q,qi)=>{
    if(retry){ q.miss=false; q.retry=true; q.waves.forEach(w=>{ if(!w.lanes.some(l=>l.wall)) w.lanes=shuffle(w.lanes); }); }
    const multi=q.waves.length>1, gap = multi ? B.gapM : B.gap;
    const isBig = !!G.spec.boss && !retry && qi%5===4;
    q.waves.forEach((w,si)=>{
      const big = isBig && si===0; if(big){ G.bigN++; pushEv({type:'note',z:G.cursor-20,text:'보스 공격! 정확히!',done:false}); }
      pushEv({type:'wave',z:G.cursor,q,step:si,w,done:false,retry:!!retry,big});
      G.totalWaves++;
      const nx=si===q.waves.length-1?qs[qi+1]:null; if(si===0 && longRead(q)) runCoins(G.cursor,w);
      if(nx && longRead(nx)){} else if(!multi || si<q.waves.length-1 ? (multi?Math.random()<.45:true) : true) filler(G.cursor+gap*.5, multi && si<q.waves.length-1);
      G.cursor+=gap;
    });
    if(pickOn && (qi===pk1 || qi===pk2)){ const pz=G.cursor-gap*.5; G.evs=G.evs.filter(x=>x.type==='wave'||x.type==='note'||Math.abs(x.z-pz)>4); pushEv({type:'note',z:pz-26,text:'하나 골라요!',done:false}); pushEv({type:'pick',z:pz,kinds:shuffle(['heart','shield','coins']),got:false}); }
  });
  G.lastZ=G.cursor;
}
function buildBonus(){
  const n=G.spec.waves, B=QG.BASE[G.grade];
  for(let i=0;i<n;i++){
    const z=G.cursor, r=Math.random(), S=G.gen; S.sinceItem++;
    if(S.gwLeft>0 && i%7===5){ S.gwLeft--; pushEv({type:'gw',z,lane:rnd(3),w:S.gwWords[S.gwLeft%S.gwWords.length],got:false}); }
    else if(S.sinceItem>=5 && r<.35){ S.sinceItem=0; pushEv({type:'item',z,lane:rnd(3),kind:['magnet','shield','slow'][rnd(3)],got:false}); }
    else if(r<.3) giftRow(z+6);
    else if(r<.72) { obsRow(z,true); coinLine(z+9,9); }
    else coinLine(z,10);
    G.cursor+=17;
  }
  G.lastZ=G.cursor; G.totalWaves=1;
}

/* ---------- 판 시작 ---------- */
function startRound(g,u,ri,opts){
  opts=opts||{};
  const P=up(g,u); G.grade=g; G.unit=u; G.ri=ri; G.endless=!!opts.endless; G.mirror=!!opts.mirror;
  const spec = G.endless ? {id:'endless',name:G.mirror?'거울 달리기':'끝없는 달리기',hint:'',kinds:[],waves:0,sp:1,mix:true} : QG.ROUNDS[g][ri];
  G.spec=spec; G.zone = G.endless ? (QG.ZONES[g][rnd(4)].id) : zoneOf(g,ri);
  G.evs=[]; G.dist=0; G.t=0; G.cursor=44; G.bossDmg=0; G.bigN=0; G.bossHit=0; G.bossDown=0; G.totalWaves=0; G.waveDone=0; G.lastZ=0; G.missed=[]; G.retryDone=false; G.missLog=[]; G.redo=0; G.newMast=0;
  const fk=g+'-'+u+'-'+(G.endless?'e':ri), fl=(WR.fails[fk]||0); G.assist = (G.endless||(G.auto!==null&&G.auto!=='mid')) ? 0 : (fl>=3?2:fl>=2?1:0);
  G.maxHearts=CFG.baseh+upgLv('heart')+(G.assist?1:0)+(spec.boss?1:0); G.hearts=G.maxHearts; G.lost=0; G.lostW=0; G.lostO=0; G.coins=0; G.combo=0; G.bestCombo=0; G.jumps=0; G.items=0; G.golds=0; G.hurdleJump=0;
  G.px=1; G.lane=1; G.jt=-1; G.jy=0; G.shieldN=0; G.magnetT=0; G.slowT=0; G.invul=0; G.flash=0; G.shake=0; G.hurt=0; G.parts=[]; G.floats=[]; G.rings=[]; G.pop=0; G.cur=null; G.dash=0; G.dashQ=false; G.dashT=0; G.dashN=0; G.smashN=0; G.curT=0; G.dzV=0; G.zp=0; G.kb=0; G.hitT=0; G.tutB=false; G.tutAt=0;
  G.sinceInput=0; G.nextIdleZ=0; G.idleQ=0; G.idleN=0; G.touchT=0; G.runT=0; G.over=false; G.paused=false; G.started=true; G.win=false; G.endT=0; G.v=0; G.passed=0; G.dailyGot=0; G.speedMul=(spec.sp||1)*(G.assist>=2?.84:G.assist===1?.92:1); G.snd=null;
  G.slowK=(G.endless||G.auto!==null)?1:Math.max(1+.3*G.assist,1+(PACE[g]-1)*.7); if(!G.endless&&G.auto===null) PACE[g]=G.slowK;
  const us = G.endless ? QG.ALLU.slice(0,u) : [u];
  G.gen={sinceItem:2,sinceGift:4,sinceGw:3,gwLeft:spec.bonus?3:(G.endless?0:2),gwWords:shuffle(C['g'+g][u-1].words.filter(w=>w.en.length<14))};
  if(G.endless){ G.estate={}; G.cursor=44; addQs(QG.endlessBatch(g,u,G.estate),false); }
  else if(spec.bonus) buildBonus();
  else { G.qs=QG.buildRound(g,u,spec); addQs(G.qs,false); if(G.totalWaves<22){ G.maxHearts-=2; G.hearts=G.maxHearts; } /* 문이 적은 문장 판은 하트도 적게 */ }
  G.evs.sort((a,b)=>a.z-b.z);
  G.vs=speedNow(); try{ window.CL && CL.begin(); }catch(e){}
  buildHud(); setPrompt(null); refreshHud();
  if(!G.sim){
    const zi=Math.floor(ri/4), first = !G.endless && ri%4===0;
    let h2 = first? QG.ZONES[g][zi].name : spec.hint; if(!G.endless && ri===0 && G.auto===null && !store.get('tut',0)){ store.set('tut',1); h2='좌우로 쓸어서 옮겨요 · 위로 쓸면 점프!'; }
    if(G.assist) h2='하트 하나 더! 조금 천천히 가요';
    banner(G.endless?spec.name:(ri+1)+'. '+spec.name, h2, 3200);
  }
}
WR.startRound=startRound;

/* ---------- 조작 ---------- */
/* 틀릴 때마다 늘어나는 읽기 여유. 켜 둔 동안 학년마다 다음 판으로 이어진다 */
const PACE={4:1,6:1};
const moreK=()=>{ if(G.endless) return; G.slowK=Math.min(2,G.slowK+.35); if(G.auto===null) PACE[G.grade]=G.slowK; };
function touched(){ G.sinceInput=0; G.idleQ=0; G.idleN=0; G.touchT=G.t; }
function setLane(l){ touched(); if(G.dash>0||G.dashQ) return; l=clamp(l,0,2); if(l!==G.lane){ G.lane=l; if(G.cur) G.cur.sel=G.t; SFX.move(); refreshHud(); } }
function moveDir(d){ if(G.over||G.paused||G.auto!==null) return; setLane(G.lane+(G.mirror?-d:d)); }
function jump(){ if(G.over||G.paused||G.auto!==null) return; doJump(); }
function doJump(){ touched(); if(G.jt<0){ G.jt=0; SFX.jump(); } }
/* 돌진: 답을 정했으면 문까지 한 번에. 빨리 정할수록 보너스가 크고, 달리는 동안은 칸을 못 바꾼다 */
let dzK=0; /* +2 를 받을 수 있는 남은 시간(0~1) */
let dashOk=store.get('dashok',0); /* 직접 돌진해 맞힌 횟수(3번까지 셈) — 그때까지 배지에 '한 번 더 톡!' */
/* +2 구간: 읽을 것이 많은 문제(문장 보기)는 더 오래 열어 둔다 */
function dashThr(e){
  if(e.thr===undefined){ const h=e.q.head||{}; let n=((h.big||'')+(h.sub||'')).length+(h.listen&&e.q.say?e.q.say.length:0); e.w.lanes.forEach(l=>{ if(!l.wall) n+=(l.t||'').length; }); e.thr=clamp(.5-(n-20)*.004,.3,.5); }
  return e.thr;
}
function dashTier(){
  dzK=0;
  const e=G.cur; if(!e || e.done || G.over || G.dash>0 || G.dashQ || !G.spec || G.spec.bonus) return 0;
  const d=e.z-G.dist; if(d<5 || e.w.lanes[G.lane].wall || G.t-(G.curT||0)<.35) return 0;
  for(const x of G.evs){ if(x.z>=e.z) break; if(x.type==='pick' && !x.got && x.z>G.dist) return 0; }
  const multi=e.q.waves.length>1, v0=speedNow(), full=Math.max(readSec(e)+RUNIN/v0,QG.BASE[G.grade].gap/v0), f=readSec(e)?1-(G.t-(G.curT||0))/full:d/QG.BASE[G.grade].gap;
  const thr=dashThr(e);
  if(!multi && f>=thr){ dzK=clamp((f-thr)/(1-thr),0,1); return 2; }
  return 1;
}
function tryDash(){ touched(); const t=dashTier(); if(!t) return false; G.dashQ=true; G.dashT=t; refreshHud(); return true; }
function dash(){ if(G.over||G.paused||G.auto!==null) return; if(!tryDash() && G.cur && !G.cur.done && !(G.dash>0||G.dashQ) && G.t-(G.curT||0)>=.35) nope(); }
/* 지금은 돌진할 수 없을 때(고르기 줄 앞·문 바로 앞·막힌 칸): 고른 칸이 살짝 떨린다 */
function nope(){ const ch=document.querySelectorAll('#chips .chip')[G.lane]; if(!ch) return; ch.classList.remove('no'); void ch.offsetWidth; ch.classList.add('no'); SFX.nope(); }
WR.input={moveDir,jump,dash}; WR.dashTier=dashTier;

/* ---------- 현재 문제 안내 ---------- */
function curWave(){ let b=null; for(const e of G.evs){ if(e.type==='wave' && !e.done){ if(!b||e.z<b.z) b=e; } } return b; }
/* 긴 낱말이 글자 가운데에서 줄이 바뀌지 않게 글자 크기를 맞춘다 */
function fitWord(ch,t,px,room){ c2.save(); c2.font='900 20px '+getComputedStyle(ch).fontFamily; const w=Math.max(...t.split(' ').map(x=>c2.measureText(x).width))/20; c2.restore(); return Math.max(11,Math.min(px,Math.floor(room/w))); }
function setPrompt(e,quiet){
  const pr=$('#prompt'), chips=$('#chips'); if(!pr) return;
  if(!e){ pr.classList.add('off'); chips.classList.add('off'); return; }
  pr.classList.remove('off'); chips.classList.remove('off');
  const q=e.q, h=q.head||{};
  let big=h.big||'', sub=h.sub||'';
  if(q.pieces){ const n=e.step, done=q.pieces.slice(0,n); const rest=q.pieces.slice(n).map(()=>'_');
    big = q.join==='' ? done.concat(rest).join(' ') : done.concat(q.pieces.slice(n).map(()=>'____')).join(' '); }
  const lt = !!h.listen && WR.listenText();
  $('#pEmo').textContent = h.emoji||''; $('#pBig').textContent = (h.listen && !q.pieces) ? (lt ? (q.ko||q.say) : '') : big; $('#pSub').textContent = h.listen ? (lt && q.pieces ? (q.ko||q.done) : '') : sub;
  if(lt && !q.pieces) big=q.ko||q.say;
  pr.classList.toggle('listen', !!h.listen && !lt); pr.classList.toggle('hasEmo', !!h.emoji);
  const ns=$('#noSnd'); if(ns){ ns.style.display = (h.listen && !WR.listenAuto()) ? '' : 'none'; ns.textContent = lt ? '소리로 듣기' : '소리가 안 나요'; }
  const bigEl=$('#pBig'), one=!!q.pieces&&q.join==='', wide=big.length>26?20:big.length>16?25:big.length>9?30:36;
  /* 철자 칸은 한 줄에 다 들어가게 */
  const room=Math.min(680,innerWidth*.94)-92-(h.emoji?56:0)-(!h.listen&&sub?Math.min(90,sub.length*17+10):0);
  bigEl.style.whiteSpace=one?'nowrap':''; bigEl.style.fontSize=(one?Math.max(16,Math.min(wide,Math.floor(room/(q.pieces.length*.88)))):wide)+'px';
  $('#say').style.visibility = (q.say||h.listen) ? 'visible':'hidden';
  [0,1,2].forEach(i=>{ const ch=chips.children[i], l=e.w.lanes[i]; ch.className='chip c'+i+(l.wall?' wall':''); ch.innerHTML=''; if(l.wall){ ch.textContent='막힘'; return; }
    if(l.e){ const s=document.createElement('span'); s.className='ce'; s.textContent=l.e; ch.appendChild(s); } if(l.t){ const s=document.createElement('span'); s.className='ct'; s.textContent=l.t; s.style.fontSize = fitWord(ch,l.t,l.t.length>26?15:l.t.length>16?17:l.t.length>9?19:23,(Math.min(innerWidth*.96,760)-16)/3-20-(l.e?38:0))+'px'; ch.appendChild(s); } });
  if(!quiet && (e.step===0 || !G.cur || G.cur.q!==q)){ if(q.say) say(q.say); }
}
function buildHud(){ /* 하트 칸 */ G.hearts_html=''; }
function refreshHud(){
  const hr=$('#hearts'); if(hr){ let h=''; for(let i=0;i<G.maxHearts;i++) h+=A.heartSVG(i<G.hearts); if(hr.dataset.k!==h){ hr.innerHTML=h; hr.dataset.k=h; } }
  const pct = G.endless ? 0 : (G.spec&&G.spec.bonus ? clamp(G.dist/Math.max(1,G.lastZ),0,1) : clamp(G.waveDone/Math.max(1,G.totalWaves),0,1));
  const pb=$('#prog i'); if(pb) pb.style.width=(pct*100)+'%'; $('#prog').classList.toggle('cnt',G.endless); const pt=$('#progTxt'); if(pt) pt.textContent = G.endless ? G.passed+'문제' : '';
  const dzT=dashTier(), dzOn=G.dash>0||G.dashQ; document.querySelectorAll('#chips .chip').forEach((ch,i)=>{ ch.classList.toggle('on',i===G.lane); ch.classList.toggle('go',dzOn&&i===G.lane); const v=(i===G.lane&&dzT>0)?(dashOk<3&&G.auto===null?'한 번 더 톡! ':'')+'⚡+'+dzT:''; if(ch.dataset.dz!==v) ch.dataset.dz=v; if(v) ch.style.setProperty('--dzk',Math.round(dzK*100)+'%'); });
  const cc=$('#coinN'); if(cc) cc.textContent=G.coins;
  const bf=$('#buffs'); if(bf){ let h=''; if(G.magnetT>0) h+='<span class="bf m">자석 '+Math.ceil(G.magnetT)+'</span>'; if(G.slowT>0) h+='<span class="bf s">느리게 '+Math.ceil(G.slowT)+'</span>'; if(G.shieldN>0) h+='<span class="bf d">방패 '+G.shieldN+'</span>'; if(bf.dataset.k!==h){ bf.innerHTML=h; bf.dataset.k=h; } }
}
WR.refreshPrompt=()=>{ if(G.cur) setPrompt(G.cur,true); };
WR.sayCur=()=>{ if(G.cur && G.cur.q.say) say(G.cur.q.say); };
/* 듣기 문제가 나와 있는 동안은 다른 낱말을 읽지 않는다 */
const hearing=()=>!!(G.cur && !G.cur.done && G.cur.q.head && G.cur.q.head.listen && !WR.listenText());
WR.chipTap=i=>{ if(!G.over && !G.paused && G.auto===null){ if(i===G.lane) dash(); else setLane(i); } };

/* ---------- 효과 ---------- */
function floatTxt(text,color,dx){ const stk=G.floats.filter(f=>f.t<.7).length; G.floats.push({x:geo.cx+(G.px-1)*geo.U+(dx||0),y:geo.gy-geo.U*.9+stk*Math.max(26,geo.U*.16),t:0,text,color:color||'#fff'}); }
function burst(x,y,col,n){ for(let i=0;i<n;i++){ const a=Math.random()*6.283, v=60+Math.random()*180; G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,l:.6+Math.random()*.4,t:0,c:col,r:3+Math.random()*4}); } }
function hurt(force){
  if(!force && G.invul>0) return false;
  if(G.shieldN>0){ G.shieldN--; SFX.item(); floatTxt('방패!','#8fd3ff'); G.invul=.6; burst(geo.cx+(G.px-1)*geo.U,geo.gy-geo.U*.3,'#8fd3ff',14); return false; }
  G.hearts--; G.lost++; if(force) G.lostW=(G.lostW||0)+1; else G.lostO=(G.lostO||0)+1; G.combo=0; G.invul=force?.5:1.1; G.flash=.45; G.shake=.35; SFX.hit(); burst(geo.cx+(G.px-1)*geo.U,geo.gy-geo.U*.3,'#ff5a6a',14);
  if(G.hearts<=0){ refreshHud(); finish(false); }
  return true;
}
function addCoins(n){ G.coins+=n; wallet.coins+=n; dailyAdd('coin',n); }

/* ---------- 문 통과 ---------- */
function resolveWave(e){
  const lane=clamp(Math.round(G.px),0,2), pick=e.w.lanes[lane], q=e.q; e.done=true; e.pick=lane; G.waveDone++;
  const dz=G.dash>0?G.dashT:0; G.dash=0; G.dashQ=false; if(G.touchT<(G.curT||0)){ G.idleN++; if(!pick.ok) G.idleQ++; }
  const x=geo.cx+(lane-1)*geo.U;
  if(pick.ok){
    G.combo++; G.bestCombo=Math.max(G.bestCombo,G.combo); SFX.good(G.combo); G.pop=.4; G.rings.push({x:x,y:geo.gy-geo.U*.5,t:0,c:G.combo>=5?'#ffd23a':'#6bff9a'}); const gain=(G.combo>=5?2:1)+dz; addCoins(gain); if(dz){ G.dashN++; G.pop=.55; floatTxt((dz>=2?'⚡⚡+':'⚡+')+gain,dz>=2?'#fff36b':'#7df9ff'); G.rings.push({x:x,y:geo.gy-geo.U*.5,t:-.08,c:'#7df9ff'}); G.zp=1; burst(x,geo.gy-geo.U*.5,'#7df9ff',12); if(!G.sim) SFX.boom(); if(G.auto===null){ G.hitT=.09; G.hitK=.3; if(dashOk<3){ dashOk++; store.set('dashok',dashOk); } } }
    else { floatTxt('+'+gain,'#ffe14a'); if(G.auto===null && !G.sim && !G.tutB && dashOk<3 && !G.endless && store.get('tutd',0)<3 && G.waveDone<G.totalWaves){ G.tutB=true; G.tutAt=G.t+.45; store.set('tutd',store.get('tutd',0)+1); } }
    burst(x,geo.gy-geo.U*.5,'#6bff9a',10);
    G.hurt=.5; dailyAdd('combo',G.combo,true); G.passed++;
    if(G.spec.boss){ G.bossDmg+=e.big?3:1; G.bossHit=e.big?.9:.35; if(e.big){ addCoins(3); floatTxt('반격! +3','#ffd23a',0); G.pop=.6; if(!G.sim) SFX.gold(); } }
    const rg=G.endless?CFG.regen+Math.floor(G.passed/8):CFG.regen; /* 끝없는 판은 갈수록 하트가 드물게 */
    if(G.combo>0 && (G.combo%rg===0 || (G.hearts<=1 && !(G.endless&&G.passed>=20))) && G.hearts>0 && G.hearts<G.maxHearts){ G.hearts++; floatTxt('하트 +1','#ff8aa0',0); SFX.item(); refreshHud(); }
    if(G.combo>0 && G.combo%5===0){ addCoins(3); floatTxt('콤보 '+G.combo+'! +3','#ff9ad5',0); }
  } else {
    moreK();
    q.miss=true; if(q.key && !G.missLog.some(m=>m.k===q.key)) G.missLog.push({k:q.key,u:q.unit||G.unit}); G.combo=0; SFX.bad(); hurt(true);
    if(dz){ /* 틀린 문으로 돌진: 쾅 부딪혀 튕겨 나옴(벌은 평소와 같음) */ G.shake=.6; G.kb=.5; burst(x,geo.gy-geo.U*.5,'#ffffff',14); if(!G.sim) SFX.smash(); if(G.auto===null && !G.over){ G.hitT=.2; G.hitK=.45; } }
    floatTxt(dz&&!e.big?'쾅!':'앗!','#ff7a7a'); if(e.big && !G.over){ hurt(true); floatTxt('쾅! 두 칸!','#ff5a6a',0); } showAnswer(e);
  }
  if(e.step===q.waves.length-1) finishQ(q);
}
function showAnswer(e){
  if(G.sim||G.over) return; const el=$('#fb'); if(!el) return; const c=e.w.lanes.find(l=>l.ok); if(!c) return;
  const q=e.q, t = q.waves.length>1 ? (q.done||c.t) : (c.t||c.e||'');
  const hd=q.head||{}; let ask=(hd.emoji?hd.emoji+' ':'')+(hd.big||hd.sub||(hd.listen?(q.ko||(q.pieces?q.done:'')||''):'')); if(ask.length>26) ask=ask.slice(0,25)+'…'; if(ask===t) ask='';
  el.textContent=''; if(ask){ const a=document.createElement('div'); a.className='fq'; a.textContent=ask; el.appendChild(a); } const b=document.createElement('div'); b.textContent='정답  '+t; el.appendChild(b);
  el.style.fontSize = t.length>24?'17px':'22px'; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function finishQ(q){
  if(!q.miss){
    const P=up(G.grade,q.unit||G.unit);
    if(q.key && !P.mast[q.key]){ P.mast[q.key]=1; G.newMast++; dailyAdd('word',1); }
    if(q.retry){ G.redo++; floatTxt('다시 맞혔어요!','#9dffb5'); }
  } else if(!q.retry && G.missed.indexOf(q)<0 && G.missed.length<4){ G.missed.push(q); }
}

/* ---------- 읽는 시간 ---------- */
/* 문장 보기처럼 읽을 것이 많으면 다 읽을 만큼 천천히 달린다. 칸을 고르거나 시간이 되면 제 속도로 문까지 달린다 */
const RUNIN=13;
const longRead=q=>q.waves.length===1 && QG.needSec(G.grade,q,0)>QG.BASE[G.grade].gap/QG.BASE[G.grade].v+2;
function readSec(e){
  if(e.rt===undefined){ const v=speedNow(), gap=e.q.waves.length>1?QG.BASE[G.grade].gapM:QG.BASE[G.grade].gap; let s=QG.needSec(G.grade,e.q,e.step);
    if(G.spec.id==='speed') s*=.85; if(G.endless) s*=1-.5*clamp(G.dist/2600,0,1); s/=Math.min(1,G.speedMul); s=Math.max(s,Math.min(36,s*G.slowK));
    e.rt = s>gap/v+.2 ? Math.max(.6,s-RUNIN/v+.3) : 0; }
  return e.rt;
}
/* 이 속도보다 빨리 달리지 않는다(읽는 중이 아니면 0) */
function readPace(e){
  if(!e || e.done || G.dash>0 || G.dashQ) return 0;
  if(G.idleQ && (G.idleN>1 || readSec(e)>9)) return 0; /* 한 문제를 그냥 지나친 뒤에는 짧은 문제만 한 번 더 기다린다 */
  const rt=readSec(e), left=rt-(G.t-(G.curT||0)), d=e.z-G.dist;
  if(!rt || (e.sel && G.t-e.sel>.8)) return 0;
  if(e.hold>G.t) return .6;
  if(left<=0 || d<=RUNIN) return 0;
  return Math.max(.6,(d-RUNIN)/left);
}
/* 긴 문제를 손대지 않고 읽는 중에 시간이 다 되었고 선 칸이 틀렸으면, 같은 문제를 조금 더 본다(두 번까지) */
function holdOn(e){
  if(!e || e.done || e.sel || G.endless || G.idleQ || G.touchT>=(G.curT||0)) return;
  const rt=readSec(e), n=e.hn||0; if(rt<7 || n>1 || G.t-(G.curT||0)<rt*(1+.3*n) || e.z-G.dist<4) return;
  if(e.w.lanes[clamp(Math.round(G.px),0,2)].ok) return;
  e.hn=n+1; e.hold=(G.curT||0)+rt*(1.3+.3*n); moreK(); floatTxt('칸을 골라요!','#ffe14a'); if(!G.sim) SFX.move();
}

/* ---------- 매 프레임 ---------- */
function speedNow(){
  const g=G.grade, B=QG.BASE[g]; let prog = G.endless ? Math.min(1.1, G.dist/2600) : clamp(G.dist/Math.max(1,G.lastZ),0,1);
  let v=B.v*G.speedMul*(1+(g===4?.28:.34)*prog); if(G.slowT>0) v*=.66; return v;
}
function update(dt){
  if(G.over){ G.t+=dt; return; }
  /* 돌진 연출: 화면 당김·잔상 세기(dzV), 문을 뚫는 순간의 짧은 멈칫(hitT) */
  G.dzV+=((G.dash>0?1:0)-G.dzV)*Math.min(1,dt*(G.dash>0?12:5)); if(G.zp>0) G.zp-=dt*3.5; if(G.kb>0) G.kb-=dt*2;
  if(G.hitT>0){ G.hitT-=dt; dt*=G.hitK||.3; }
  if(G.tutAt && G.t>=G.tutAt){ G.tutAt=0; banner('고른 칸을 한 번 더 톡!','⚡ 돌진! ↓ 키도 돼요',2800); }
  G.t+=dt; const g=G.grade;
  /* 자동 시험 */
  if(G.auto!==null) autoDrive();
  /* 달리기 */
  if(G.dashQ){ if(!G.cur||G.cur.done) G.dashQ=false; else if(Math.abs(G.lane-G.px)<.3){ G.dashQ=false; G.dash=1; SFX.dash(); burst(geo.cx+(G.px-1)*geo.U,geo.gy-geo.U*.2,'#7df9ff',12); } }
  holdOn(G.cur);
  const rp=readPace(G.cur), vn=speedNow(); G.vs+=((rp?Math.min(vn,rp):vn)-G.vs)*Math.min(1,dt*(rp?7:4)); G.v=G.vs;
  if(G.dash>0){ G.v=Math.max(vn*2.7,22); G.vs=vn; } G.dist+=G.v*dt; G.runT+=dt*clamp(G.v/QG.BASE[g].v,.4,1.2);
  const snow=G.zone==='snow', rate=snow?6.5:10, d=G.lane-G.px; G.px+=Math.sign(d)*Math.min(Math.abs(d),rate*dt);
  if(G.jt>=0){ G.jt+=dt/.7; if(G.jt>=1){ G.jt=-1; G.jy=0; } else G.jy=4*G.jt*(1-G.jt); }
  if(G.invul>0) G.invul-=dt; if(G.flash>0) G.flash-=dt; if(G.shake>0) G.shake-=dt; if(G.hurt>0) G.hurt-=dt; if(G.pop>0) G.pop-=dt;
  if(G.bossHit>0) G.bossHit-=dt; if(G.magnetT>0) G.magnetT-=dt; if(G.slowT>0) G.slowT-=dt;
  if(G.endless) { while(G.cursor<G.dist+170){ addQs(QG.endlessBatch(G.grade,G.unit,G.estate),false); G.evs.sort((a,b)=>a.z-b.z); } if(G.evs.length>500){ const keep=G.dist-12; G.evs=G.evs.filter(e=>e.z>keep||!(e.done||e.got)); } }
  const lane=clamp(Math.round(G.px),0,2);
  for(let i=0;i<G.evs.length;i++){
    const e=G.evs[i], dd=e.z-G.dist;
    if(dd>80) break;
    if(e.type==='wave'){ if(!e.done && dd<=0) resolveWave(e); }
    else if(e.type==='obs'){ if(!e.done && dd<=0){ e.done=true; const o=e.lanes[lane]; if(o){ if(G.dash>0||G.dashQ){ G.smashN++; SFX.smash(); burst(geo.cx+(lane-1)*geo.U,geo.gy-geo.U*.35,'#ffffff',10); burst(geo.cx+(lane-1)*geo.U,geo.gy-geo.U*.35,'#7df9ff',8); } else if(o==='hurdle' && G.jy>.28){ G.hurdleJump++; dailyAdd('jump',1); floatTxt('휙!','#fff'); } else { hurt(false); } } } }
    else if(e.type==='coin'){ if(!e.got){ const pull = G.magnetT>0 && dd<15 && dd>-1; if((dd<=0 && dd>-1.5 && e.lane===lane) || (pull && dd<=3.5)){ e.got=true; SFX.coin(); addCoins(1); burst(geo.cx+(e.lane-1)*geo.U*(1/(1+Math.max(0,dd)*.075)),geo.gy-geo.U*.4,'#ffe14a',4); } } }
    else if(e.type==='item'){ if(!e.got && dd<=0 && dd>-1.5 && e.lane===lane){ e.got=true; pickItem(e.kind); } }
    else if(e.type==='pick'){ if(!e.got && dd<=0){ e.got=true; const k=e.kinds[lane]; if(k==='coins'){ G.items++; dailyAdd('item',1); addCoins(12); SFX.gold(); floatTxt('+12','#ffe14a'); burst(geo.cx+(lane-1)*geo.U,geo.gy-geo.U*.5,'#ffe14a',16); } else { pickItem(k); burst(geo.cx+(lane-1)*geo.U,geo.gy-geo.U*.5,k==='heart'?'#ff8aa0':'#8fd3ff',14); } } }
    else if(e.type==='gw'){ if(!e.got && dd<=0 && dd>-1.5 && e.lane===lane){ e.got=true; G.golds++; dailyAdd('gold',1); addCoins(5); SFX.gold(); banner('황금 낱말!', e.w.en+'  '+e.w.ko, 2400); if(!hearing()) say(e.w.en); burst(geo.cx+(e.lane-1)*geo.U,geo.gy-geo.U*.5,'#fff06a',16); } }
    else if(e.type==='note'){ if(!e.done && dd<=26){ e.done=true; banner(e.text,e.sub||'',e.ms||1600); const bn=$('#banner'); if(bn) bn.classList.toggle('hi',e.text.indexOf('보스')===0); } }
  }
  /* 손을 떼고 있으면 앞에 장애물 */
  if(!rp) G.sinceInput=(G.sinceInput||0)+dt;
  if(G.sinceInput>8 && (G.nextIdleZ||0)<=G.dist){ G.nextIdleZ=G.dist+26; const L=[null,null,null]; L[clamp(Math.round(G.px),0,2)]='block'; pushEv({type:'obs',z:G.dist+16,lanes:L,done:false}); G.evs.sort((a,b)=>a.z-b.z); }
  /* 현재 문제 */
  if(!G.spec.bonus && !G.endless){
    const cw=curWave();
    if(cw!==G.cur && !G.over){ G.cur=cw; G.curT=G.t; setPrompt(cw||null); }
    if(!cw && !G.retryDone && G.dist>G.lastZ-14){ /* 틀린 것 한 번 더 */
      G.retryDone=true; if(G.missed.length){ G.cursor=Math.max(G.cursor,G.dist+40); const m=G.missed.slice(); G.missed=[]; addQs(m,true); G.evs.sort((a,b)=>a.z-b.z); G.retryQs=m.length; if(!G.sim) banner('한 번 더!','틀린 것을 다시!',2000); }
    }
    if(!cw && G.retryDone && G.dist>G.lastZ+4 && !G.over){ if(G.spec.boss && !G.sim && G.auto===null){ if(!G.bossDown){ G.bossDown=.01; burst(geo.cx,geo.gy-geo.U*.5,'#ffd23a',26); burst(geo.cx,geo.gy-geo.U*.3,'#ff9ad5',18); G.shake=.5; banner('쓰러뜨렸어요!','',1500); SFX.win(); } else { G.bossDown+=dt; if(G.bossDown>1.2) finish(true); } } else finish(true); }
  } else if(G.endless){
    const cw=curWave(); if(cw!==G.cur){ G.cur=cw; G.curT=G.t; if(cw) setPrompt(cw); }
  } else { if(G.dist>G.lastZ+4) finish(true); }
  if(G.dist>0 && G.over===false && G.endless===false && G.spec.bonus===undefined){}
  /* 입자·글자 */
  G.parts.forEach(p=>{ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=420*dt; }); G.parts=G.parts.filter(p=>p.t<p.l);
  G.floats.forEach(f=>{ f.t+=dt; }); G.floats=G.floats.filter(f=>f.t<1); G.rings.forEach(r=>{ r.t+=dt; }); G.rings=G.rings.filter(r=>r.t<.45);
  G.hudT=(G.hudT||0)+dt; if(G.hudT>.1){ G.hudT=0; refreshHud(); }
}
function pickItem(kind){
  G.items++; dailyAdd('item',1); SFX.item();
  if(kind==='magnet'){ G.magnetT=upgVal('magnet'); floatTxt('자석!','#ff9aa8'); }
  else if(kind==='shield'){ G.shieldN=upgVal('shield'); floatTxt('방패!','#8fd3ff'); }
  else if(kind==='slow'){ G.slowT=upgVal('slow'); floatTxt('느리게!','#9ce6ff'); }
  else { if(G.hearts<G.maxHearts){ G.hearts++; floatTxt('하트!','#ff8aa0'); } else { addCoins(5); floatTxt('+5','#ffe14a'); } }
  refreshHud();
}

/* ---------- 끝 ---------- */
/* 틀린 말을 결과 화면에서 다시 보게 */
function missList(){
  const r=[]; (G.missLog||[]).forEach(m=>{ if(r.length>=4) return; const U=C['g'+G.grade][m.u-1], k=m.k.slice(2); let o=null;
    if(m.k[0]==='w'){ const w=U.words.find(x=>x.en===k); if(w) o={en:w.en,ko:w.ko,say:w.en}; } else if(m.k[0]==='s'){ const s=U.sentences.find(x=>x.en===k); if(s) o={en:s.en,ko:s.ko,say:s.en}; }
    else { const x=U.qa.find(x=>x.q+'|'+x.a===k); if(x) o={en:x.q+' '+x.a,ko:x.ko.join(' → '),say:x.q+' '+x.a}; }
    if(o) r.push(o); }); return r;
}
WR.missList=missList;
function finish(win){
  if(G.over) return; G.over=true; G.win=win; G.endT=G.t; G.started=false;
  const g=G.grade,u=G.unit,ri=G.ri; let res={win,stars:0,newStick:0,newGold:false,unlock:false,coins:G.coins,newMast:G.newMast,redo:G.redo,dashN:G.dashN,bonusCoins:0,endless:G.endless,passed:G.passed,record:false,best:0,lost:G.lost};
  if(!G.sim){ try{ speechSynthesis.cancel(); }catch(e){} }
  if(G.endless){
    const P=up(g,u), key=G.mirror?'mirror':'endless'; res.best=P[key]||0; if(G.passed>res.best){ res.record=true; P[key]=G.passed; res.best=G.passed; } saveProg(g);
    wallet.coins+=0; saveWallet(); if(!G.sim) (win?SFX.win:SFX.lose)();
    G.result=res; if(WR.onFinish) WR.onFinish(res); return;
  }
  if(win){
    res.stars = G.lost===0?3:(G.lost<=1?2:1);
    const P=up(g,u), old=P.stars[ri]; res.unlock = old===0 && ri<15; if(res.stars>old) P.stars[ri]=res.stars;
    res.bonusCoins=res.stars*6; wallet.coins+=res.bonusCoins;
    if(ri%4===3){ const z=Math.floor(ri/4); if(!P.zs[z]){ P.zs[z]=1; res.newStick=z+1; } }
    if(!P.gold && P.stars.every(s=>s>=2)){ P.gold=1; res.newGold=true; }
    if(res.stars===3) dailyAdd('star',1);
    if(G.auto===null && !G.sim){ /* 판별 돌진 기록 */ const rec=store.get('dashrec',{}), rk=g+'-'+u+'-'+ri, old=rec[rk]||0; res.dashBest=old; res.dashRec=old>0&&G.dashN>old; if(G.dashN>old){ rec[rk]=G.dashN; store.set('dashrec',rec); } }
    if(!G.sim) SFX.win();
  } else { if((G.auto===null||G.auto==='mid') && !G.endless){ const fk=g+'-'+u+'-'+ri; WR.fails[fk]=(WR.fails[fk]||0)+1; } if(!G.sim) SFX.lose(); }
  if(win && (G.auto===null||G.auto==='mid')){ delete WR.fails[g+'-'+u+'-'+ri]; }
  saveProg(g); saveWallet();
  try{ window.CL && CL.round({grade:g,unit:u,round:ri+1,stars:res.stars,done:clearedCount(g,u),starSum:starSum(g,u),learned:mastCount(g,u),total:QG.total(g,u),redo:G.redo}); }catch(e){}
  res.dailyGot=G.dailyGot; G.result=res; if(WR.onFinish) WR.onFinish(res);
}

/* ---------- 자동 시험 ---------- */
function autoDrive(){
  const m=G.auto; if(m==='idle') return; if(m!=='read') touched(); if(G.dash>0||G.dashQ) return;
  let wv=null, ob=null;
  for(const e of G.evs){ const dd=e.z-G.dist; if(dd>50) break; if(e.type==='wave' && !e.done && !wv) wv=e; if(e.type==='obs' && !e.done && !ob && dd>-.3) ob=e; if(wv&&ob) break; }
  if(wv && wv.bad===undefined) wv.bad = (m==='bad') || (m==='mid' && Math.random()<.25) || (m==='mix' && Math.random()<.35) || (m==='once' && G.waveDone===2 && !wv.retry);
  const target = w => { const ok=w.w.lanes.findIndex(l=>l.ok); if(m==='rand'){ if(w.rl===undefined) w.rl=rnd(3); return w.rl; } if(!w.bad) return ok; const bads=[0,1,2].filter(i=>i!==ok&&!w.w.lanes[i].wall); return bads.length?bads[0]:(ok+1)%3; };
  if(m==='read'||m==='guess'){ /* 1초에 CFG.cps 글자를 읽고 고르는 학생 / 읽지 않고 찍는 학생 */
    if(wv && wv===G.cur){ const h=wv.q.head||{}; if(wv.th===undefined){ wv.th=m==='guess'?.5:(wv.step?.4:.9)+Math.random()*.7+ENGR.letters([h.big,h.sub].concat(wv.w.lanes.map(l=>l.wall?'':l.t)))/(CFG.cps||6)+(h.listen&&!wv.step?.6+(wv.q.say||'').length/11:0)+(wv.q.waves.length>1&&wv.step===0?.6:0); wv.bad=m==='guess'?false:Math.random()<.06; if(m==='guess') wv.rl=rnd(3); }
      if(G.t-G.curT>=wv.th){ const t=m==='guess'?wv.rl:target(wv); if(G.lane!==t){ touched(); setLaneA(t); } else if(Math.abs(G.px-G.lane)<.1 && !wv.dt){ wv.dt=1; if(Math.random()<.5) tryDash(); } if(G.dashQ||G.dash>0) return; } }
    if(ob && (!wv || ob.z<wv.z) && ob.z-G.dist<11){ const L=ob.lanes; if(L[G.lane]==='block'){ const c=[0,1,2].filter(i=>L[i]!=='block'); if(c.length){ touched(); G.lane=c[0]; } } if(L[Math.round(G.px)]==='hurdle' && ob.z-G.dist<.32*G.v && ob.z>G.dist) doJump(); }
    return;
  }
  if(wv && wv.dz===undefined) wv.dz = !CFG.nodash && Math.random() < (m==='good'?.6:m==='mid'?.35:.5);
  const dashGo = () => !!wv && wv.dz && G.lane===target(wv) && Math.abs(G.px-G.lane)<.1 && (m!=='mid' || wv.z-G.dist<=(G.grade===6?20:24)) && tryDash();
  if(m==='bad'){ if(wv){ setLaneA(target(wv)); dashGo(); } else if(ob){ const l=[0,1,2].find(i=>ob.lanes[i]==='block'||ob.lanes[i]==='hurdle'); if(l!==undefined) setLaneA(l); } return; }
  if(m==='mid' && ob && ob.ign===undefined) ob.ign = Math.random()<.12;
  if(m==='mid' && ob && ob.ign) ob=null;
  const od = ob ? ob.z-G.dist : 99, wd = wv ? wv.z-G.dist : 99;
  if(ob && od<18 && (od<wd || wd>30)){
    const free=[0,1,2].filter(i=>!ob.lanes[i]), hur=[0,1,2].filter(i=>ob.lanes[i]==='hurdle');
    let want = wv ? target(wv) : G.lane;
    if(ob.lanes[want]==='block'){ const cand=free.length?free:hur; if(cand.length) want=cand.reduce((b,i)=>Math.abs(i-want)<Math.abs(b-want)?i:b, cand[0]); }
    setLaneA(want); if(dashGo()) return;
    if(ob.lanes[Math.round(G.px)]==='hurdle' && od<4.2 && od>.5) doJump();
    return;
  }
  if(wv){ if(m==='mid' && wv.z-G.dist>(G.grade===6?20:24)) return; setLaneA(target(wv)); dashGo(); }
}
function setLaneA(l){ l=clamp(l,0,2); if(l!==G.lane){ G.lane=l; if(G.cur) G.cur.sel=G.t; } }

/* ---------- 그리기 ---------- */
const ps = d => 1/(1+Math.max(d,-.5)*.075);
function draw(){
  const c=c2, {W,H,hy,gy,U,cx}=geo; c.setTransform(DPR,0,0,DPR,0,0);
  const T=A.THEME[G.zone||'forest'];
  c.save(); if(G.shake>0) c.translate((Math.random()-.5)*10*G.shake,(Math.random()-.5)*10*G.shake);
  const dv=G.over?0:(G.dzV||0), zk=G.over?0:dv*.045+Math.max(0,G.zp||0)*.05; if(zk>.001){ c.translate(cx,hy); c.scale(1+zk,1+zk); c.translate(-cx,-hy); }
  A.bg(c,geo,G.zone,G.t,G.dist);
  const bossDraw=()=>{ if(!(G.spec && G.spec.boss)) return; const bs=U*.42, cl=clamp(G.lost/Math.max(1,G.maxHearts),0,1); const bd=G.bossDown, bh=Math.max(0,G.bossHit), bx=cx+Math.sin(G.t*.9)*U*.95, by0=H-bs*.02-cl*bs*.5+bh*bs*.4;
    if(bd>0){ c.save(); const ky=by0-bd*H*.5; c.translate(bx,ky); c.rotate(bd*7); c.translate(-bx,-ky); c.globalAlpha=clamp(1-bd/1.2,0,1); A.boss(c,G.spec.boss,bx,ky,bs*(1+bd*.4),G.t,1,1); c.restore(); } else A.boss(c,G.spec.boss,bx+(bh>0?Math.sin(G.t*60)*5:0),by0,bs,G.t,Math.max(G.hurt,bh),1);
    const frac=bd>0?0:1-clamp(G.bossDmg/Math.max(1,G.totalWaves+2*G.bigN),0,1), bw=Math.min(W*.5,U*1.3), by=H-22; A.rr(c,cx-bw/2,by,bw,14,7); c.fillStyle='rgba(0,0,0,.5)'; c.fill(); A.rr(c,cx-bw/2+2,by+2,Math.max(0,(bw-4)*frac),10,5); c.fillStyle=frac>.3?'#4be07a':'#ff6b6b'; c.fill(); };
  /* 그릴 것 모으기 */
  const list=[]; const base=Math.floor(G.dist/10)*10;
  for(let k=0;k<8;k++){ const dd=k*10-(G.dist%10); [-1,1].forEach(s=>list.push({d:dd+(s>0?2.5:0),f:()=>A.deco(c,geo,G.zone,dd+(s>0?2.5:0),s,Math.floor((G.dist+dd)/10)+(s>0?7:0),G.t)})); }
  const fog = !!T.dark;
  for(const e of G.evs){
    const dd=e.z-G.dist; if(dd>74) break; if(dd<-.5) continue;
    const p=ps(dd), y=hy+(gy-hy)*p, s=U*p;
    if(e.type==='wave') list.push({d:dd,f:()=>{ for(let i=0;i<3;i++){ const l=e.w.lanes[i], x=cx+(i-1)*U*p; let st=0; if(e.done){ st = l.ok?1:(i===e.pick?2:3); } A.gate(c,x,y,s,i,l,st, fog && dd>20 ? false : true); } }});
    else if(e.type==='obs') list.push({d:dd,f:()=>{ for(let i=0;i<3;i++) if(e.lanes[i]) A.obst(c,e.lanes[i],cx+(i-1)*U*p,y,s,G.grade,G.zone); }});
    else if(e.type==='coin'){ if(!e.got) list.push({d:dd,f:()=>{ let x=cx+(e.lane-1)*U*p; if(G.magnetT>0 && dd<15){ const k=1-clamp(dd/15,0,1); x += ((cx+(G.px-1)*U*p)-x)*k; } A.coin(c,x,y-s*.34,Math.max(2,s*.14),G.t); }}); }
    else if(e.type==='item'){ if(!e.got) list.push({d:dd,f:()=>A.item(c,e.kind,cx+(e.lane-1)*U*p,y-s*.42,Math.max(3,s*.2),G.t)}); }
    else if(e.type==='pick'){ if(!e.got) list.push({d:dd,f:()=>{ for(let i=0;i<3;i++){ const x=cx+(i-1)*U*p, k=e.kinds[i], r=Math.max(4,s*.24); if(k==='coins'){ c.fillStyle='rgba(255,255,255,.9)'; c.beginPath(); c.arc(x,y-s*.5,r*1.2,0,6.283); c.fill(); A.coin(c,x-r*.3,y-s*.5+r*.15,r*.62,G.t); A.coin(c,x+r*.3,y-s*.5-r*.1,r*.62,G.t+1); } else A.item(c,k,x,y-s*.5,r,G.t); } }}); }
    else if(e.type==='gw'){ if(!e.got) list.push({d:dd,f:()=>A.gold(c,cx+(e.lane-1)*U*p,y-s*.5,Math.max(4,s*.18),G.t,e.w.emoji||'')}); }
  }
  list.sort((a,b)=>b.d-a.d);
  let drew=false; const sP=U*.46;
  const drawPlayer=()=>{ const px=cx+(G.px-1)*U, kb=G.kb>0&&!G.over?Math.sin(Math.min(1,G.kb/.5)*Math.PI)*sP*.3:0, st={g:G.grade,ch:wallet.eq['g'+G.grade].c,hat:wallet.eq['g'+G.grade].h,ride:wallet.eq['g'+G.grade].r,t:G.over?(G.win?G.runT+(G.t-G.endT)*.4:0):G.runT,jy:G.jy,blink:G.invul>0,shield:G.shieldN>0,magnet:G.magnetT>0};
    if(dv>.2){ const gs=Object.assign({},st,{blink:false,shield:false,magnet:false,ghost:true}); [2,1].forEach(k=>{ c.globalAlpha=(k===1?.34:.17)*dv; A.runner(c,px,gy+sP*.22*k,sP*(1+.07*k),gs); }); c.globalAlpha=1; }
    A.runner(c,px,gy-dv*sP*.1+kb,sP,st); drew=true; };
  for(const it of list){ if(it.d<-.5) continue; c.globalAlpha = it.d<0 ? Math.max(0,1+it.d/.5) : 1; it.f(); }
  c.globalAlpha=1; bossDraw();
  if(dv>.05){ const x=cx+(G.px-1)*U, tg=c.createLinearGradient(0,gy-sP*.5,0,H); tg.addColorStop(0,'rgba(125,249,255,'+(.8*dv).toFixed(2)+')'); tg.addColorStop(1,'rgba(125,249,255,0)'); c.fillStyle=tg; c.beginPath(); c.moveTo(x-sP*.3,gy-sP*.5); c.lineTo(x+sP*.3,gy-sP*.5); c.lineTo(x+sP*.8,H); c.lineTo(x-sP*.8,H); c.closePath(); c.fill();
    c.strokeStyle='rgba(255,255,255,'+(.8*dv).toFixed(2)+')'; c.lineWidth=3; for(let i=0;i<16;i++){ const sd=i%2?1:-1, ph=((G.t*3.4+i*.137)%1), y0=hy+(H-hy)*ph, x0=cx+sd*(W*.12+((i*53)%7)*W*.055)*(.5+ph); c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0+sd*26*ph,y0+70*ph); c.stroke(); } }
  drawPlayer();
  /* 어두운 구간: 앞만 보여요 */
  if(fog){ const g=c.createRadialGradient(cx+(G.px-1)*U,gy-sP*.6,U*.25,cx+(G.px-1)*U,gy-sP*.6,U*1.9); g.addColorStop(0,'rgba(4,6,30,0)'); g.addColorStop(1,'rgba(4,6,30,.55)'); c.fillStyle=g; c.fillRect(0,hy,W,H-hy); }
  if(G.zone==='snow'){ c.fillStyle='rgba(255,255,255,.9)'; for(let i=0;i<46;i++){ const x=((i*127+G.t*30*(1+i%3)+Math.sin(G.t+i)*20)%W+W)%W, y=((i*89+G.t*(90+i%5*25))%H); c.beginPath(); c.arc(x,y,1.5+i%3,0,6.283); c.fill(); } }
  /* 입자·글자 */
  G.parts.forEach(p=>{ c.globalAlpha=1-p.t/p.l; c.fillStyle=p.c; c.beginPath(); c.arc(p.x,p.y,p.r,0,6.283); c.fill(); }); c.globalAlpha=1;
  G.floats.forEach(f=>{ c.globalAlpha=1-f.t*.8; A.text(c,f.text,f.x,f.y-f.t*70,300,60,Math.max(22,U*.1),f.color,'rgba(0,0,0,.55)'); }); c.globalAlpha=1;
  if(G.combo>=5 && !G.over){ const k=Math.min(1,(G.combo-4)/8); c.strokeStyle='rgba(255,230,120,'+(.25+.3*k)+')'; c.lineWidth=2+k*2; for(let i=0;i<10;i++){ const sd=i%2?1:-1, ph=((G.t*1.6+i*.173)%1), y0=hy+(H-hy)*ph, x0=cx+sd*(W*.3+((i*37)%5)*W*.04)*(.6+ph*.8); c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0+sd*18*ph,y0+34*ph); c.stroke(); } }
  (G.rings||[]).forEach(r=>{ if(r.t<0) return; const k=r.t/.45; c.globalAlpha=1-k; c.strokeStyle=r.c; c.lineWidth=6*(1-k)+1; c.beginPath(); c.arc(r.x,r.y,U*(.25+k*.6),0,6.283); c.stroke(); }); c.globalAlpha=1;
  if(G.combo>=3 && !G.over){ const sc=1+Math.max(0,G.pop)*1.1, bx=88, by=H-56; c.save(); c.translate(bx,by); c.scale(sc,sc); const hot=G.combo>=5; A.rr(c,-62,-20,124,40,20); c.fillStyle=hot?'rgba(255,170,30,.95)':'rgba(40,160,90,.92)'; c.fill(); c.lineWidth=3; c.strokeStyle='#fff'; c.stroke(); A.text(c,'연속 '+G.combo,0,0,120,36,20,'#fff','rgba(0,0,0,.35)'); c.restore(); }
  if(G.flash>0){ c.fillStyle='rgba(255,40,60,'+(G.flash*.6)+')'; c.fillRect(0,0,W,H); }
  c.restore();
}
WR.draw=draw;

/* ---------- 반복 ---------- */
let last=0;
function frame(ts){
  requestAnimationFrame(frame);
  if(G.screen!=='game') { last=ts; return; }
  const dt=Math.min(.05,(ts-last)/1000||0); last=ts;
  if(G.auto===null){ if(!G.paused) update(dt); }
  draw();
}
requestAnimationFrame(frame);
/* 자동 시험은 실제 시간(0.033초)으로 */
WR.startAutoLoop = function(fast){
  clearInterval(WR._al); WR._al=setInterval(()=>{ if(G.screen!=='game'||G.paused) return; for(let k=0;k<(fast||1);k++){ try{ update(1/30); }catch(e){ document.title='ERR '+e.message+' @'+(e.stack||'').split('\n')[1]; } } draw();
    if(G.over && !G.reported){ G.reported=true; document.title='END '+(G.win?'win':'lose')+' t='+G.t.toFixed(1)+' hearts='+G.hearts+' waves='+G.waveDone+'/'+G.totalWaves+' coins='+G.coins+' lost='+G.lost; } },33);
};
WR.sim = function(g,u,ri,mode,opts){ /* 화면 없이 끝까지 */
  G.sim=true; G.auto=mode||'good'; startRound(g,u,ri,opts); let n=0; while(!G.over && n++<40000) update(1/30);
  G.sim=false; return {win:G.win,t:G.t,hearts:G.hearts,waves:G.waveDone,total:G.totalWaves,coins:G.coins,lost:G.lost,redo:G.redo,newMast:G.newMast,steps:n};
};
document.addEventListener('visibilitychange',()=>{ if(document.hidden && G.screen==='game' && !G.over && G.auto===null) WR.pause(true); });
WR.pause=function(on){ if(G.over||!G.started) return; G.paused=on; $('#pauseBox').classList.toggle('show',on); if(on){ try{speechSynthesis.cancel();}catch(e){} } else if(hearing()) WR.sayCur(); };

/* ---------- 입력 ---------- */
window.addEventListener('keydown',e=>{
  if(G.screen!=='game') return;
  const k=e.code; if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyA','KeyD','KeyW','KeyS'].indexOf(k)>=0) e.preventDefault();
  if(k==='ArrowLeft'||k==='KeyA') moveDir(-1); else if(k==='ArrowRight'||k==='KeyD') moveDir(1); else if(k==='ArrowUp'||k==='Space'||k==='KeyW') jump(); else if(k==='ArrowDown'||k==='KeyS'){ if(!e.repeat) dash(); }
  else if(k==='Escape'||k==='KeyP') WR.pause(!G.paused);
});
(function(){
  const el=$('#game'); let st=null;
  el.addEventListener('pointerdown',e=>{ if(G.screen!=='game'||G.over||G.paused) return; if(e.target.closest('button')) return; actx(); st={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),moved:false}; try{ el.setPointerCapture(e.pointerId); }catch(_){} });
  el.addEventListener('pointermove',e=>{ if(!st||e.pointerId!==st.id) return; const dx=e.clientX-st.x, dy=e.clientY-st.y;
    if(dy<-48 && Math.abs(dy)>Math.abs(dx)){ jump(); st.moved=true; st.x=e.clientX; st.y=e.clientY; }
    else if(dy>48 && Math.abs(dy)>Math.abs(dx)){ dash(); st.moved=true; st.x=e.clientX; st.y=e.clientY; }
    else if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)){ moveDir(dx>0?1:-1); st.moved=true; st.x=e.clientX; st.y=e.clientY; } });
  const end=e=>{ if(!st||e.pointerId!==st.id) return; const s=st; st=null; if(s.moved) return; const x=e.clientX/geo.W; if(x<.34) moveDir(-1); else if(x>.66) moveDir(1); else jump(); };
  el.addEventListener('pointerup',end); el.addEventListener('pointercancel',()=>{ st=null; });
  /* 화면을 휙 끈 바로 뒤에 누른 단추가 안 눌리던 것 막기 */
  cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
})();

/* ---------- 바깥으로 ---------- */
Object.assign(WR,{up,prog:()=>prog,saveProg,mastCount,clearedCount,starSum,unitDone,medal,wallet:()=>wallet,saveWallet,UPG,upgLv,upgVal,dailyAdd,zoneOf,geo:()=>geo,refreshHud,$,rnd,shuffle,clamp});
})();
