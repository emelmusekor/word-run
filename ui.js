/* 낱말 달리기 — 화면(시작·판 고르기·결과·꾸미기·도감) */
(function(){
'use strict';
const QG=window.QG, A=window.ART, C=window.ENG_CONTENT, WR=window.WR, G=WR.G, $=WR.$, SFX=WR.SFX, store=WR.store;
const q=new URLSearchParams(location.search);
let sel=Object.assign({g:4,u:1},store.get('sel',{})); if(sel.g!==4&&sel.g!==6) sel.g=4; if(!(sel.u>=1&&sel.u<=12)) sel.u=1;
const saveSel=()=>store.set('sel',sel);
const screens=['title','rounds','game','shop','book'];
const STAR='<svg viewBox="0 0 24 24" width="1em" height="1em"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.5 5.7 21.2l1.5-7.1L1.8 9.2 9 8.4z" fill="CLR" stroke="#c98a00" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const star=on=>STAR.replace('CLR',on?'#ffd23f':'#cfd6e6');
const COIN='<i class="coin"></i>';
const SND=on=>'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/>'+(on?'<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>':'<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>')+'</svg>';
const units=g=>C['g'+g];

/* 첫 화면으로 돌아오면 고르던 단원이 목록에 보이게 한다 */
function seeUnit(u){ const g=$('#unitGrid'), b=g.children[u-1]; if(!b||g.scrollHeight<=g.clientHeight+4) return; g.scrollTop+=b.getBoundingClientRect().top-g.getBoundingClientRect().top-(g.clientHeight-b.offsetHeight)/2; }
function show(id){
  screens.forEach(s=>$('#'+s).classList.toggle('show',s===id)); G.screen=id;
  document.body.className='g'+sel.g+' s-'+id;
  if(id!=='game'){ try{speechSynthesis.cancel();}catch(e){} }
  if(id==='game') WR.resize();
  if(id==='title') seeUnit(sel.u);
}
function refreshSnd(){ $('#bSound').innerHTML=SND(WR.sndOn()); $('#pSound').textContent='소리 '+(WR.sndOn()?'켬':'끔'); }
function toggleSnd(){ WR.setSnd(!WR.sndOn()); refreshSnd(); if(WR.sndOn()) SFX.tap(); }

/* ---------- 장면 그리기(시작 화면·꾸미기) ---------- */
function scene(cv,t,opts){
  const r=cv.getBoundingClientRect(); if(r.width<10) return;
  const dpr=Math.min(2,window.devicePixelRatio||1), W=Math.round(r.width), H=Math.round(r.height);
  if(cv.width!==W*dpr||cv.height!==H*dpr){ cv.width=W*dpr; cv.height=H*dpr; }
  const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
  const geo={W,H,hy:H*.42,gy:H*.88,U:Math.min(W*.3,H*.62),cx:W/2};
  const zone = opts.zone || QG.ZONES[sel.g][Math.floor(t/7)%4].id;
  A.bg(c,geo,zone,t,t*9);
  for(let k=0;k<6;k++){ const dd=k*10-((t*9)%10); [-1,1].forEach(s=>A.deco(c,geo,zone,dd+(s>0?2.5:0),s,k+(s>0?7:0),t)); }
  const e=WR.wallet().eq['g'+sel.g], lane=opts.lane==null?1:opts.lane;
  A.runner(c,geo.cx+(lane-1)*geo.U,geo.gy,geo.U*(opts.big||.72),{g:sel.g,ch:opts.ch==null?e.c:opts.ch,hat:opts.hat==null?e.h:opts.hat,ride:opts.ride==null?e.r:opts.ride,t:t,jy:opts.jump?Math.abs(Math.sin(t*2.2))*.9:0,shield:false,magnet:false});
}
let tNow=0; function sceneLoop(ts){ requestAnimationFrame(sceneLoop); tNow=ts/1000;
  if(G.screen==='title') scene($('#hero'),tNow,{jump:false,lane:1+Math.round(Math.sin(tNow*.9))});
  else if(G.screen==='shop' && shopState.cv) scene(shopState.cv,tNow,Object.assign({big:.6,jump:true,zone:QG.ZONES[sel.g][0].id},shopState.prev));
}
requestAnimationFrame(sceneLoop);

/* ---------- 시작 ---------- */
function dailyHtml(){ return WR.daily().map(d=>'<span class="dc'+(d.done?' ok':'')+'">'+d.n+(d.done?' 완료':' '+d.p+'/'+d.t)+'</span>').join(''); }
function renderTitle(){
  document.body.className='g'+sel.g+' s-'+G.screen;
  document.querySelectorAll('#title .gb').forEach(b=>b.classList.toggle('on',+b.dataset.g===sel.g));
  const grid=$('#unitGrid'); grid.innerHTML='';
  units(sel.g).forEach((U,i)=>{
    const u=i+1, m=WR.medal(sel.g,u), b=document.createElement('button'); b.className='uc'+(u===sel.u?' cur':'');
    b.innerHTML='<span class="no">'+u+'</span><b></b><small></small><div class="st">'+star(WR.mastCount(sel.g,u)>0)+' '+WR.mastCount(sel.g,u)+'/'+QG.total(sel.g,u)+'</div>'+(m?'<span class="md">'+['','동','은','금'][m]+'</span>':'');
    b.querySelector('b').textContent=U.title; b.querySelector('small').textContent=U.titleKo;
    b.onclick=()=>{ SFX.tap(); sel.u=u; saveSel(); openRounds(u); };
    grid.appendChild(b);
  });
  $('#dailyChips').innerHTML=dailyHtml();
  $('#tCoin').textContent=WR.wallet().coins;
}
/* ---------- 판 고르기 ---------- */
function openRounds(u){
  sel.u=u; saveSel(); const g=sel.g;
  try{ window.CL && CL.open({grade:g,unit:u,done:WR.clearedCount(g,u),starSum:WR.starSum(g,u),learned:WR.mastCount(g,u),total:QG.total(g,u)}); }catch(e){}
  const U=units(g)[u-1], P=WR.up(g,u);
  $('#rTitle').innerHTML='<span></span><small></small>'; $('#rTitle').children[0].textContent=U.title; $('#rTitle').children[1].textContent=U.titleKo;
  $('#rMast').innerHTML=star(true)+' '+WR.mastCount(g,u)+'/'+QG.total(g,u);
  $('#rCoin').textContent=WR.wallet().coins; $('#rDaily').innerHTML=dailyHtml();
  const grid=$('#rGrid'); grid.innerHTML='';
  QG.ZONES[g].forEach((Z,zi)=>{
    const hw=document.createElement('div'); hw.className='zhw'; const hd=document.createElement('span'); hd.className='zh z-'+Z.id; hd.textContent=Z.name; hw.appendChild(hd); grid.appendChild(hw);
    const row=document.createElement('div'); row.className='zr'; grid.appendChild(row);
    for(let k=0;k<4;k++){
      const ri=zi*4+k, S=QG.ROUNDS[g][ri], open = ri===0 || P.stars[ri-1]>0, st=P.stars[ri];
      const b=document.createElement('button'); b.className='rc'+(open?'':' lock')+(S.boss?' boss':'')+(S.bonus?' bonus':'')+(st>=3?' gold':'');
      b.innerHTML='<span class="no">'+(ri+1)+'</span><b></b><div class="stars">'+[1,2,3].map(n=>star(st>=n)).join('')+'</div>'+(S.boss?'<i class="tag">보스</i>':S.bonus?'<i class="tag">보너스</i>':'');
      b.querySelector('b').textContent=S.name;
      if(open) b.onclick=()=>{ SFX.tap(); play(g,u,ri); }; else b.disabled=true;
      row.appendChild(b);
    }
    const cvs=document.createElement('canvas'); cvs.width=cvs.height=64; cvs.className='zsc'; hw.appendChild(cvs);
    A.sticker(cvs.getContext('2d'),32,32,28,g,u,zi,P.zs[zi]?1:0);
  });
  const ex=document.createElement('div'); ex.className='zr ex'; const done=WR.unitDone(g,u);
  const endBtn=(name,best,mirror)=>{ const b=document.createElement('button'); b.className='rc ex'+(done?'':' lock'); b.innerHTML='<b></b><small></small>'; b.children[0].textContent=name; b.children[1].textContent=done?(best?'기록 '+best+'문제':'아직 도전 전'):'16판을 모두 깨면 열려요'; if(done) b.onclick=()=>{ SFX.tap(); play(g,u,0,{endless:true,mirror}); }; else b.disabled=true; return b; };
  ex.appendChild(endBtn('끝없는 달리기',P.endless,false)); ex.appendChild(endBtn('거울 달리기',P.mirror,true)); grid.appendChild(ex);
  show('rounds');
}
function play(g,u,ri,opts){
  sel.g=g; sel.u=u; saveSel(); G.reported=false; $('#result').classList.remove('show'); $('#pauseBox').classList.remove('show');
  show('game'); WR.startRound(g,u,ri,opts||{}); if(G.auto!==null) WR.startAutoLoop(+q.get('fast')||1);
}
WR.play=play;

/* ---------- 결과 ---------- */
const PRAISE=['잘했어요!','멋져요!','대단해요!','야호!'];
WR.onFinish=function(res){
  if(G.sim) return;
  const g=G.grade,u=G.unit,ri=G.ri, el=$('#resCard'); let h='';
  const stars = n=>'<div class="rst">'+[1,2,3].map(k=>'<span class="rs'+(res.stars>=k?' on':'')+'" style="--d:'+k*.18+'s">'+star(res.stars>=k)+'</span>').join('')+'</div>';
  if(res.endless){
    h='<h2>'+(res.record?'새 기록!':'수고했어요!')+'</h2><div class="big2">'+res.passed+'<small>문제 통과</small></div><p class="rl">'+(res.record?'':'기록 '+res.best+'문제')+'</p>';
    h+='<div class="rbtns"><button class="big" id="rAgain">다시 달리기</button><button class="pill" id="rList">판 고르기</button></div>';
  } else if(res.win){
    h='<h2>'+PRAISE[WR.rnd(PRAISE.length)]+'</h2>'+stars(res)+'<div class="rl">'+COIN+' +'+(res.coins+res.bonusCoins)+'</div>';
    if(G.bestCombo>=3) h+='<div class="rl">최고 연속 '+G.bestCombo+'</div>';
    if(res.dashN>0) h+='<div class="rl'+(res.dashRec?' rec':'')+'">⚡ 돌진 '+res.dashN+'번'+(res.dashRec?' · 새 기록!':(res.dashBest>res.dashN?' <small>기록 '+res.dashBest+'번</small>':''))+'</div>';
    if(res.stars===2) h+='<div class="rl">하트를 안 잃으면 별 3개!</div>'; else if(res.stars===1) h+='<div class="rl">하트를 1개만 잃으면 별 2개!</div>';
    if(res.newMast>0) h+='<div class="rl">'+star(true)+' 새로 익힌 말 '+res.newMast+'</div>';
    if(res.redo>0) h+='<div class="rl">다시 맞힌 것 '+res.redo+'</div>';
    if(res.newStick){ h+='<div class="rl nst"><canvas id="nsc" width="72" height="72"></canvas><span>새 스티커!</span></div>'; }
    if(res.newGold) h+='<div class="rl nst"><canvas id="ngc" width="72" height="72"></canvas><span>황금 스티커!</span></div>';
    if(res.unlock) h+='<div class="rl">다음 판이 열렸어요!</div>';
    if(res.dailyGot) h+='<div class="rl">오늘의 도전 완료!</div>';
    h+='<div class="rbtns">'+(ri<15?'<button class="big" id="rNext">다음 판</button>':'')+'<button class="pill" id="rAgain">다시</button><button class="pill" id="rList">판 고르기</button></div>';
  } else {
    h='<h2>아깝다!</h2><p class="rl">하트가 다 떨어졌어요</p><div class="rl">'+COIN+' +'+res.coins+'</div>';
    h+='<div class="rbtns"><button class="big" id="rAgain">다시 달리기</button><button class="pill" id="rList">판 고르기</button></div>';
  }
  const ml=WR.missList(); if(ml.length) h=h.replace('<div class="rbtns">','<div class="mst">다시 볼 말</div><div class="msl">'+ml.map((m,i)=>'<button data-i="'+i+'">'+SND(true)+'<span><b></b><small></small></span></button>').join('')+'</div><div class="rbtns">');
  el.innerHTML=h; el.scrollTop=0; $('#fb').classList.remove('show'); $('#result').classList.add('show');
  el.querySelectorAll('.msl button').forEach(b=>{ const m=ml[+b.dataset.i]; b.querySelector('b').textContent=m.en; b.querySelector('small').textContent=m.ko; b.onclick=()=>WR.say(m.say); });
  if(res.newStick){ const cv=$('#nsc'); A.sticker(cv.getContext('2d'),36,36,32,g,u,res.newStick-1,1); }
  if(res.newGold){ const cv=$('#ngc'); A.sticker(cv.getContext('2d'),36,36,32,g,u,3,2); }
  const again=$('#rAgain'); if(again) again.onclick=()=>{ SFX.tap(); play(g,u,ri,{endless:res.endless,mirror:G.mirror}); };
  const nx=$('#rNext'); if(nx) nx.onclick=()=>{ SFX.tap(); play(g,u,ri+1); };
  $('#rList').onclick=()=>{ SFX.tap(); openRounds(u); };
  if(WR.dailyRefresh) WR.dailyRefresh();
};

/* ---------- 꾸미기 ---------- */
const shopState={tab:'c',cv:null,prev:{}};
function thumb(draw){ const cv=document.createElement('canvas'); cv.width=cv.height=96; draw(cv.getContext('2d')); return cv; }
function renderShop(){
  const g=sel.g, W=WR.wallet(), own=W.own['g'+g], eq=W.eq['g'+g];
  $('#sCoin').textContent=W.coins;
  document.querySelectorAll('#shop .tabs .gb').forEach(b=>b.classList.toggle('on',b.dataset.t===shopState.tab));
  const body=$('#shopBody'); body.innerHTML=''; shopState.cv=$('#shopCv');
  shopState.prev={};
  const t=shopState.tab;
  if(t==='u'){
    WR.UPG.forEach(u=>{ const lv=WR.upgLv(u.id), max=u.costs.length, row=document.createElement('div'); row.className='srow';
      row.innerHTML='<div class="si"></div><div class="sn"><b>'+u.n+'</b><small>'+u.d+'</small><div class="pips">'+Array.from({length:max},(_,i)=>'<i class="'+(i<lv?'on':'')+'"></i>').join('')+'</div></div>';
      const btn=document.createElement('button'); btn.className='buy';
      if(lv>=max){ btn.textContent='최고!'; btn.disabled=true; } else { const cost=u.costs[lv]; btn.innerHTML=COIN+' '+cost; btn.disabled=W.coins<cost; btn.onclick=()=>{ if(WR.wallet().coins<cost) return; W.coins-=cost; W.upg[u.id]=lv+1; WR.saveWallet(); SFX.buy(); renderShop(); }; }
      row.appendChild(btn); body.appendChild(row);
      const ic=document.createElement('canvas'); ic.width=ic.height=64; const c=ic.getContext('2d'); row.querySelector('.si').appendChild(ic);
      if(u.id==='heart') A.item(c,'heart',32,32,16,0); else A.item(c,u.id,32,32,16,0);
    });
    return;
  }
  const list = t==='c'?A.CHARS[g] : t==='h'?A.HATS[g] : A.RIDES[g], key=t==='c'?'c':t==='h'?'h':'r', ownL=own[key];
  list.forEach((it,i)=>{
    const has=ownL.indexOf(i)>=0, on=eq[key]===i, row=document.createElement('div'); row.className='srow'+(on?' on':'');
    const th=thumb(c=>{ c.fillStyle=g===4?'#d9f5ff':'#2a2f78'; c.fillRect(0,0,96,96); const st={g:g,ch:eq.c,hat:eq.h,ride:eq.r,t:.3,jy:0}; st[key==='c'?'ch':key==='h'?'hat':'ride']=i; A.runner(c,48,86,key==='r'?44:50,st); });
    const si=document.createElement('div'); si.className='si sib'; si.appendChild(th); row.appendChild(si);
    const sn=document.createElement('div'); sn.className='sn'; sn.innerHTML='<b></b>'; sn.children[0].textContent=it.n; row.appendChild(sn);
    const btn=document.createElement('button'); btn.className='buy';
    if(on){ btn.textContent='입는 중'; btn.disabled=true; }
    else if(has){ btn.textContent='입기'; btn.onclick=()=>{ eq[key]=i; WR.saveWallet(); SFX.tap(); renderShop(); }; }
    else { btn.innerHTML=COIN+' '+it.cost; btn.disabled=W.coins<it.cost; btn.onclick=()=>{ if(WR.wallet().coins<it.cost) return; W.coins-=it.cost; ownL.push(i); eq[key]=i; WR.saveWallet(); SFX.buy(); renderShop(); }; }
    row.appendChild(btn);
    row.onmouseenter=()=>{ shopState.prev={[key==='c'?'ch':key==='h'?'hat':'ride']:i}; }; row.onmouseleave=()=>{ shopState.prev={}; };
    body.appendChild(row);
  });
}
function openShop(from){ shopState.from=from; renderShop(); show('shop'); }

/* ---------- 도감 ---------- */
const bookState={tab:'s',u:1};
function renderBook(){
  const g=sel.g; document.querySelectorAll('#book .tabs .gb').forEach(b=>b.classList.toggle('on',b.dataset.t===bookState.tab));
  const body=$('#bookBody'); body.innerHTML='';
  if(bookState.tab==='s'){
    units(g).forEach((U,i)=>{ const u=i+1, P=WR.up(g,u), row=document.createElement('div'); row.className='brow';
      row.innerHTML='<div class="bn"><b>'+u+'</b><span></span></div><div class="bs"></div>'; row.querySelector('span').textContent=U.title;
      const bs=row.querySelector('.bs');
      for(let z=0;z<5;z++){ const cv=document.createElement('canvas'); cv.width=cv.height=64; bs.appendChild(cv); A.sticker(cv.getContext('2d'),32,32,28,g,u,z===4?3:z,z===4?(P.gold?2:0):(P.zs[z]?1:0)); }
      body.appendChild(row); });
  } else {
    const sel2=document.createElement('div'); sel2.className='usel'; units(g).forEach((U,i)=>{ const b=document.createElement('button'); b.className='pill sm'+(bookState.u===i+1?' on':''); b.textContent=i+1; b.onclick=()=>{ bookState.u=i+1; renderBook(); }; sel2.appendChild(b); }); body.appendChild(sel2);
    const U=units(g)[bookState.u-1], P=WR.up(g,bookState.u), box=document.createElement('div'); box.className='wgrid';
    const add=(key,main,sub,emo)=>{ const d=document.createElement('div'); d.className='wc'+(P.mast[key]?' on':''); d.innerHTML=(emo?'<span class="we"></span>':'')+'<b></b><small></small><i>'+star(!!P.mast[key])+'</i>'; if(emo) d.querySelector('.we').textContent=emo; d.querySelector('b').textContent=main; d.querySelector('small').textContent=sub; box.appendChild(d); };
    U.words.forEach(w=>add('w:'+w.en,w.en,w.ko,w.emoji)); U.sentences.forEach(s=>add('s:'+s.en,s.en,s.ko)); U.qa.forEach(x=>add('q:'+x.q+'|'+x.a,x.q+' '+x.a,x.ko.join(' → ')));
    body.appendChild(box);
  }
}

/* ---------- 연결 ---------- */
/* 브라우저·태블릿의 '뒤로': 판에서는 멈춤, 멈춤·결과에서는 판 고르기로, 거기서는 첫 화면으로 */
function goBack(){
  const s=G.screen; if(s==='title') return false;
  if(s==='game'){ if($('#result').classList.contains('show')) $('#rList').click(); else if(G.paused||G.over) $('#pQuit').click(); else WR.pause(true); }
  else $({rounds:'#rBack',shop:'#sBack',book:'#bkBack'}[s]).click();
  return true;
}
document.querySelectorAll('#title .gb').forEach(b=>b.onclick=()=>{ SFX.tap(); sel.g=+b.dataset.g; saveSel(); renderTitle(); });
$('#bSound').onclick=toggleSnd; $('#pSound').onclick=()=>{ toggleSnd(); };
$('#bShop').onclick=()=>{ SFX.tap(); openShop('title'); }; $('#bBook').onclick=()=>{ SFX.tap(); renderBook(); show('book'); bookState.from='title'; };
$('#rBack').onclick=()=>{ SFX.tap(); renderTitle(); show('title'); };
$('#rShop').onclick=()=>{ SFX.tap(); openShop('rounds'); }; $('#rBook').onclick=()=>{ SFX.tap(); bookState.u=sel.u; renderBook(); show('book'); bookState.from='rounds'; };
$('#sBack').onclick=()=>{ SFX.tap(); if(shopState.from==='rounds') openRounds(sel.u); else { renderTitle(); show('title'); } };
$('#bkBack').onclick=()=>{ SFX.tap(); if(bookState.from==='rounds') openRounds(sel.u); else { renderTitle(); show('title'); } };
document.querySelectorAll('#shop .tabs .gb').forEach(b=>b.onclick=()=>{ SFX.tap(); shopState.tab=b.dataset.t; renderShop(); });
document.querySelectorAll('#book .tabs .gb').forEach(b=>b.onclick=()=>{ SFX.tap(); bookState.tab=b.dataset.t; renderBook(); });
$('#bPause').onclick=()=>{ SFX.tap(); WR.pause(true); };
$('#pResume').onclick=()=>{ SFX.tap(); WR.pause(false); };
$('#pQuit').onclick=()=>{ G.paused=false; $('#pauseBox').classList.remove('show'); G.started=false; G.over=true; try{speechSynthesis.cancel();}catch(e){} openRounds(G.unit); };
$('#say').onclick=()=>{ WR.sayCur(); };
$('#noSnd').addEventListener('click',()=>{ WR.store.set('lt',!WR.store.get('lt',false)); WR.refreshPrompt(); if(!WR.store.get('lt',false)) WR.sayCur(); });
$('#prompt').addEventListener('pointerdown',e=>{ e.stopPropagation(); });
document.querySelectorAll('#chips .chip').forEach((b,i)=>b.addEventListener('pointerdown',e=>{ e.stopPropagation(); WR.chipTap(i); }));
$('#chips').addEventListener('pointerup',e=>e.stopPropagation());

/* ---------- 시작 ---------- */
(function init(){
  if(q.get('g')){ const g=+q.get('g'); if(g===4||g===6) sel.g=g; }
  if(q.get('auto')!==null) G.auto=q.get('auto')||'good';
  refreshSnd(); WR.resize();
  if(q.has('mute')) WR.setSnd(false,true);
  renderTitle(); show('title');
  try{ CL.mount($('#clHost')); CL.ready(function(i){ if(i.grade&&!q.get('g')){ sel.g=i.grade; saveSel(); if(G.screen==='title') renderTitle(); } }); }catch(e){}
  try{ CL.back(goBack); }catch(e){}
  window.__wr={WR,G,sel,openRounds,play};
  const u=+q.get('u'); if(u>=1&&u<=12){ sel.u=u; saveSel(); openRounds(u); }
  if(q.get('round')!==null && u>=1){ play(sel.g,u,Math.max(0,Math.min(15,+q.get('round')-1))); }
  if(q.has('endless')&&u>=1) play(sel.g,u,0,{endless:true,mirror:q.has('mirror')});
  if(q.has('selftest')) runSelf(sel.g,u>=1?u:1);
  WR.dailyRefresh=()=>{};
})();

/* ---------- 자동 점검 (?selftest&auto) ---------- */
function runSelf(g,u){
  const out=[]; const t0=performance.now();
  for(let ri=0;ri<16;ri++){
    const a=WR.sim(g,u,ri,'good'); out.push({ri:ri+1,id:QG.ROUNDS[g][ri].id,good:a.win?'win':'LOSE',t:+a.t.toFixed(1),w:a.total,redo:a.redo,lost:a.lost});
    const b=WR.sim(g,u,ri,'bad'); out[ri].bad=b.win?'WIN!':'lose'; out[ri].badT=+b.t.toFixed(1);
    const c=WR.sim(g,u,ri,'idle'); out[ri].idle=c.win?'WIN!':'lose'; out[ri].idleT=+c.t.toFixed(1);
  }
  const e=WR.sim(g,u,0,'good',{endless:true}); out.push({endless:e.win,t:+e.t.toFixed(1),steps:e.steps});
  window.__st=out; const bad=out.filter(r=>r.good==='LOSE'||r.bad==='WIN!'||r.idle==='WIN!').length;
  const sum=out.slice(0,16).reduce((a,r)=>a+r.t,0);
  document.title='ST g'+g+'u'+u+' bad='+bad+' autoSec='+sum.toFixed(0)+' ms='+Math.round(performance.now()-t0);
  show('title');
}
})();
