/* 낱말 달리기 — 문제 만들기 (content.js 의 낱말·문장·묻고 답하기만 쓰고, 철자·어순 조각 같은 파생만 만든다) */
(function(root){
'use strict';
const C = root.ENG_CONTENT;
const rnd = n => Math.floor(Math.random()*n);
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
const pick = a => a[rnd(a.length)];
const units = g => C['g'+g];
const norm = s => s.toLowerCase().replace(/[.,?!]/g,'');
const koTok = s => s.replace(/\(.*?\)/g,'').split(/[,\s.?!]+/).map(x=>x.trim()).filter(Boolean);

/* ---------- 낱말 비교 ---------- */
function wconf(a,b){
  const x=a.en.toLowerCase(), y=b.en.toLowerCase();
  if(x===y) return true;
  if(x.indexOf(y)>=0 || y.indexOf(x)>=0) return true;
  if(a.ko===b.ko || a.ko.indexOf(b.ko)>=0 || b.ko.indexOf(a.ko)>=0) return true;
  const t=koTok(a.ko), u=koTok(b.ko);
  if(t.some(z=>u.indexOf(z)>=0)) return true;
  if(a.emoji && a.emoji===b.emoji) return true;
  return false;
}
function wpool(g,us){ const r=[]; us.forEach(n=>units(g)[n-1].words.forEach(w=>r.push(Object.assign({u:n},w)))); return r; }
const ALLU = [1,2,3,4,5,6,7,8,9,10,11,12];
const ALLWORDS = {}; [4,6].forEach(g=>{ ALLWORDS[g]=new Set(wpool(g,ALLU).map(w=>w.en.toLowerCase())); });

/* 문장 속에서 대문자로 쓰는 낱말(고유명사)·I 만 대문자로 보여 준다 */
const PROPER = new Set();
[4,6].forEach(g=>units(g).forEach(u=>{
  u.sentences.map(s=>s.en).concat(u.qa.map(x=>x.q), u.qa.map(x=>x.a)).forEach(t=>{
    const parts=t.split(' '); parts.forEach((tk,i)=>{ if(i>0 && !/[.?!]$/.test(parts[i-1]) && /^[A-Z]/.test(tk) && !/^I($|')/.test(tk)) PROPER.add(norm(tk)); });
  });
  u.words.forEach(w=>w.en.split(' ').forEach(tk=>{ if(/^[A-Z]/.test(tk)) PROPER.add(norm(tk)); }));
}));
[...PROPER].forEach(w=>{ if(w.length===1) PROPER.delete(w); }); /* A·B 같은 한 글자(Line A)는 고유명사가 아님 */
const stripP = t => t.replace(/[.,?!]+$/,'');
function disp(t){
  t=stripP(t); const n=t.toLowerCase();
  if(/^i($|')/.test(n)) return 'I'+t.slice(1);
  if(PROPER.has(n)) return t.charAt(0).toUpperCase()+t.slice(1);
  return n;
}
/* 빈칸 보기 점검: 같은 학년 글에서 앞말·뒷말이 하나라도 같은 낱말은 그 자리에 들어갈 수 있으니 보기로 쓰지 않는다 */
const CTX = {};
function ctxOf(g){
  if(CTX[g]) return CTX[g]; const m={};
  const add=(w,k)=>{ (m[w]||(m[w]=new Set())).add(k); };
  const lines=[]; units(g).forEach(u=>{ u.sentences.forEach(s=>lines.push(s.en)); u.qa.forEach(x=>{ lines.push(x.q); lines.push(x.a); }); });
  lines.forEach(t=>{ t.split(/(?<=[.?!])\s+/).forEach(sn=>{ const tk=sn.split(' ').map(disp); tk.forEach((w,i)=>{ add(w,'P:'+(i?tk[i-1]:'^')); add(w,'N:'+(i<tk.length-1?tk[i+1]:'$')); }); }); });
  return CTX[g]=m;
}
const CLS = {}; [
  'in on at off from with of for to about behind between under over up down by into front next near',
  'what where when who why how which',
  'am is are be was were do does can will would should',
  "i you he she we it they my your his her our their this that these those",
  "i'm you're he's she's it's that's what's how's i'd we're they're let's",
  'the a an some many any no every'
].forEach((l,i)=>l.split(' ').forEach(w=>{ (CLS[w]||(CLS[w]=[])).push(i); }));
const sameCls = (a,b) => { const x=CLS[a], y=CLS[b]; return !!(x&&y&&x.some(k=>y.indexOf(k)>=0)); };
const fitsAlso = (g,a,b) => { const A=ctxOf(g)[a], B=ctxOf(g)[b]; if(!A||!B) return false; for(const k of A) if(B.has(k)) return true; return false; };
const isCap = t => /^[A-Z]/.test(t);
const sameCap = (cor, arr) => { const m=arr.filter(x=>isCap(x)===isCap(cor)); return m.length>=2 ? m : arr; };
const capFirst = s => s.charAt(0).toUpperCase()+s.slice(1);
const endP = s => (/[.?!]$/.exec(s)||[''])[0];

/* ---------- 재료 뽑기 ---------- */
function takeFrom(c, tag, list){
  const used = c.used[tag] || (c.used[tag]=new Set());
  let cand = list.filter(x=>!used.has(x._k));
  if(!cand.length){ used.clear(); cand = list; }
  if(!cand.length) return null;
  const x = pick(cand); used.add(x._k); return x;
}
function words(c, filt){ return wpool(c.g,c.us).filter(filt||(()=>true)).map(w=>{ w._k=w.en; return w; }); }
function sents(c, filt){
  const r=[]; c.us.forEach(n=>units(c.g)[n-1].sentences.forEach(s=>{ const o=Object.assign({u:n},s); o._k=s.en; if(!filt||filt(o)) r.push(o); }));
  return r;
}
function qas(c){
  const r=[]; c.us.forEach(n=>units(c.g)[n-1].qa.forEach(x=>{ const o=Object.assign({u:n},x); o._k=x.q+'|'+x.a; r.push(o); })); return r;
}
/* 정답만 대문자(요일·달)이거나 정답만 소문자이면 모양으로 맞히니, 보기 하나는 같은 꼴로 둔다 */
function distWords(c, w, n, need){
  const r=distWords0(c,w,n,need); if(!r || n<2 || r.some(x=>isCap(x.en)===isCap(w.en))) return r;
  const a=distWords0(c,w,1,x=>isCap(x.en)===isCap(w.en)&&(!need||need(x)));
  if(a && r.slice(1).every(y=>!wconf(a[0],y))) r[0]=a[0];
  return r;
}
function distWords0(c, w, n, need){
  const ok = x => !wconf(x,w) && (!need || need(x));
  const sets = [wpool(c.g,c.us), wpool(c.g,ALLU)];
  for(const pool of sets){
    const out=[];
    for(const x of shuffle(pool)){ if(ok(x) && out.every(y=>!wconf(x,y))) out.push(x); if(out.length===n) return out; }
  }
  return null;
}
const lane3 = (cor, d1, d2) => shuffle([Object.assign({ok:true},cor), Object.assign({ok:false},d1), Object.assign({ok:false},d2)]);
const hasEmo = w => !!w.emoji;
const spellOK = (w,lo,hi) => /^[A-Za-z]+$/.test(w.en) && w.en.length>=lo && w.en.length<=hi;

const CONF = {a:'eo',e:'ai',i:'ey',o:'au',u:'o',b:'dp',d:'bp',p:'bq',q:'pg',m:'n',n:'m',c:'sk',k:'c',s:'cz',g:'jq',j:'g',l:'i',t:'f',f:'t',v:'w',w:'v',y:'i',h:'n',r:'n',x:'z',z:'s'};
function letterOpts(word, i){
  const L=word.charAt(i), lo=L.toLowerCase(), up = (i===0 && L!==lo);
  const out=[], add = ch => { if(ch!==lo && out.indexOf(ch)<0 && out.length<2) out.push(ch); };
  shuffle((CONF[lo]||'').split('')).slice(0,1).forEach(add);
  shuffle(word.toLowerCase().split('')).forEach(add);
  shuffle('abcdefghijklmnopqrstuvwxyz'.split('')).forEach(add);
  return {cor:L, dis: out.map(ch=> up?ch.toUpperCase():ch)};
}
function fakes(w){
  const s=w.toLowerCase(), cap = w.charAt(0)!==s.charAt(0), out=[], vow='aeiou', seen=new Set([s]);
  const ops = [
    () => { const i=1+rnd(s.length-1); if(i+1>=s.length) return null; return s.slice(0,i)+s.charAt(i+1)+s.charAt(i)+s.slice(i+2); },
    () => { const idx=[]; for(let i=1;i<s.length;i++) if(vow.indexOf(s.charAt(i))>=0) idx.push(i); if(!idx.length) return null; const i=pick(idx); return s.slice(0,i)+pick(vow.split('').filter(v=>v!==s.charAt(i)))+s.slice(i+1); },
    () => { const i=1+rnd(s.length-1); return s.slice(0,i)+s.charAt(i)+s.slice(i); },
    () => { if(s.length<4) return null; const i=1+rnd(s.length-1); return s.slice(0,i)+s.slice(i+1); },
    () => { const i=1+rnd(s.length-1); const ch=s.charAt(i); const m=CONF[ch]; if(!m) return null; return s.slice(0,i)+m.charAt(0)+s.slice(i+1); }
  ];
  for(let t=0;t<60 && out.length<2;t++){
    let v=null; try{ v=pick(ops)(); }catch(e){ v=null; }
    if(!v || seen.has(v) || ALLWORDS[4].has(v) || ALLWORDS[6].has(v)) continue;
    seen.add(v); out.push(cap ? v.charAt(0).toUpperCase()+v.slice(1) : v);
  }
  return out.length===2 ? out : null;
}
function tokensOf(s){ return s.en.split(' '); }
function permute(dt){
  for(let t=0;t<30;t++){
    const a=dt.slice(); const i=rnd(a.length), j=rnd(a.length);
    if(i===j || a[i]===a[j]) continue;
    const x=a[i]; a[i]=a[j]; a[j]=x; return a;
  }
  return null;
}
function sentFromTokens(dt, p){ const a=dt.slice(); a[0]=capFirst(a[0]); return a.join(' ')+p; }

/* ---------- 문제 만들기 ---------- */
const G = {};
const Q = (o) => o;
G.listen = c => { const w=takeFrom(c,'listen',words(c)); if(!w) return null; const d=distWords(c,w,2); if(!d) return null;
  return Q({kind:'listen', key:'w:'+w.en, unit:w.u, say:w.en, ko:w.ko, head:{listen:true}, waves:[{lanes:lane3({t:w.en},{t:d[0].en},{t:d[1].en})}]}); };
G.mean = c => { const w=takeFrom(c,'mean',words(c)); if(!w) return null; const d=distWords(c,w,2); if(!d) return null;
  return Q({kind:'mean', key:'w:'+w.en, unit:w.u, head:{big:w.ko}, waves:[{lanes:lane3({t:w.en},{t:d[0].en},{t:d[1].en})}]}); };
G.pic = c => { const w=takeFrom(c,'pic',words(c,hasEmo)); if(!w) return null; const d=distWords(c,w,2); if(!d) return null;
  return Q({kind:'pic', key:'w:'+w.en, unit:w.u, head:{emoji:w.emoji}, waves:[{lanes:lane3({t:w.en},{t:d[0].en},{t:d[1].en})}]}); };
G.picgate = c => { const w=takeFrom(c,'picgate',words(c,hasEmo)); if(!w) return null; const d=distWords(c,w,2,hasEmo); if(!d) return null;
  return Q({kind:'picgate', key:'w:'+w.en, unit:w.u, say:w.en, head:{big:w.en}, waves:[{lanes:lane3({t:'',e:w.emoji},{t:'',e:d[0].emoji},{t:'',e:d[1].emoji})}]}); };
G.first = c => { const w=takeFrom(c,'first',words(c,x=>/^[A-Za-z]/.test(x.en))); if(!w) return null; const d=distWords(c,w,2,x=>/^[A-Za-z]/.test(x.en)&&x.en.charAt(0).toLowerCase()!==w.en.charAt(0).toLowerCase()); if(!d) return null;
  if(d[0].en.charAt(0).toLowerCase()===d[1].en.charAt(0).toLowerCase()) return null;
  const up = w.en.charAt(0)!==w.en.charAt(0).toLowerCase(), f = ch => up?ch.toUpperCase():ch.toLowerCase();
  return Q({kind:'first', key:'w:'+w.en, unit:w.u, say:w.en, head:{emoji:w.emoji||'', sub:w.ko, big:'_'+w.en.slice(1)}, waves:[{lanes:lane3({t:f(w.en.charAt(0))},{t:f(d[0].en.charAt(0))},{t:f(d[1].en.charAt(0))})}]}); };
G.spell = c => {
  const lo = c.g===6?5:3, hi = c.g===6?10:7; let w=takeFrom(c,'spell',words(c,x=>spellOK(x,lo,hi)));
  if(!w) w=takeFrom(c,'spell2',words(c,x=>spellOK(x,3,10))); if(!w) return null;
  const pieces=w.en.split(''), waves=pieces.map((_,i)=>{ const o=letterOpts(w.en,i); return {lanes:lane3({t:o.cor},{t:o.dis[0]},{t:o.dis[1]})}; });
  return Q({kind:'spell', key:'w:'+w.en, unit:w.u, say:w.en, head:{emoji:w.emoji||'', sub:w.ko}, pieces, join:'', done:w.en, waves}); };
G.miss = c => {
  let w=takeFrom(c,'miss',words(c,x=>spellOK(x,3,7))); if(!w) w=takeFrom(c,'miss2',words(c,x=>spellOK(x,3,10))); if(!w) return null;
  const i = 1+rnd(w.en.length-1), o=letterOpts(w.en,i), shown=w.en.split('').map((ch,k)=>k===i?'_':ch).join(' ');
  return Q({kind:'miss', key:'w:'+w.en, unit:w.u, say:w.en, head:{emoji:w.emoji||'', sub:w.ko, big:shown}, waves:[{lanes:lane3({t:o.cor},{t:o.dis[0]},{t:o.dis[1]})}]}); };
G.fake = c => { const w=takeFrom(c,'fake',words(c,x=>spellOK(x,3,9)&&hasEmo(x))) || takeFrom(c,'fake2',words(c,x=>spellOK(x,3,9))); if(!w) return null; const f=fakes(w.en); if(!f) return null;
  return Q({kind:'fake', key:'w:'+w.en, unit:w.u, say:w.en, head:{emoji:w.emoji||'', sub:w.ko}, waves:[{lanes:lane3({t:w.en},{t:f[0]},{t:f[1]})}]}); };
G.trap = c => { const w=takeFrom(c,'trap',words(c,x=>spellOK(x,4,12))); if(!w) return null; const f=fakes(w.en); if(!f) return null;
  return Q({kind:'trap', key:'w:'+w.en, unit:w.u, head:{big:w.ko}, waves:[{lanes:lane3({t:w.en},{t:f[0]},{t:f[1]})}]}); };
G.sentlisten = c => { const s=takeFrom(c,'sl',sents(c)); if(!s) return null;
  const ds=shuffle(units(c.g).reduce((a,u)=>a.concat(u.sentences),[]).filter(x=>norm(x.en)!==norm(s.en) && x.ko!==s.ko));
  const lenOk = ds.filter(x=>Math.abs(tokensOf(x).length-tokensOf(s).length)<=2), src=(lenOk.length>=2?lenOk:ds).slice().sort((a,b)=>(endP(b.en)===endP(s.en))-(endP(a.en)===endP(s.en))), out=[];
  for(const x of src){ if(out.every(y=>norm(y.en)!==norm(x.en))) out.push(x); if(out.length===2) break; }
  if(out.length<2) return null;
  return Q({kind:'sentlisten', key:'s:'+s.en, unit:s.u, say:s.en, ko:s.ko, head:{listen:true}, waves:[{lanes:lane3({t:s.en},{t:out[0].en},{t:out[1].en})}]}); };
G.order = c => { const lo=2, hi = c.g===6?8:4; let s=takeFrom(c,'ord',sents(c,x=>{ const n=tokensOf(x).length; return n>=lo&&n<=hi; })); if(!s) s=takeFrom(c,'ord2',sents(c,x=>tokensOf(x).length<=9)); if(!s) return null;
  const tk=tokensOf(s), dt=tk.map(disp), p=endP(s.en), others=[];
  units(c.g).forEach(u=>u.sentences.forEach(x=>tokensOf(x).forEach(t=>others.push(disp(t)))));
  const waves=dt.map((t,i)=>{
    const rem = shuffle(dt.slice(i+1).filter(x=>x!==t&&isCap(x)===isCap(t))), pool = shuffle(sameCap(t,others.filter(x=>x!==t))), dis=[];
    if(rem.length && Math.random()<.6) dis.push(rem[0]);
    for(const x of pool){ if(dis.length>=2) break; if(dis.indexOf(x)<0) dis.push(x); }
    return {lanes:lane3({t:t},{t:dis[0]},{t:dis[1]})};
  });
  return Q({kind:'order', key:'s:'+s.en, unit:s.u, say:s.en, head:{sub:s.ko}, pieces:dt, join:' ', done:s.en, endp:p, waves}); };
G.orderL = c => { const q=G.order(c); if(!q) return null; q.kind='orderL'; q.ko=q.head.sub; q.head={listen:true}; return q; };
G.blank = c => { const s=takeFrom(c,'bl',sents(c,x=>tokensOf(x).length>=3)); if(!s) return null;
  const tk=tokensOf(s), dt=tk.map(disp), idx=[]; dt.forEach((t,i)=>{ if(t.length>=3 && !/^i'/.test(t)) idx.push(i); }); if(!idx.length) return null;
  const i=pick(idx), cor=dt[i], all=[]; units(c.g).forEach(u=>u.sentences.forEach(x=>{ tokensOf(x).forEach(t=>all.push(disp(t))); }));
  const exist = new Set(units(c.g).reduce((a,u)=>a.concat(u.sentences.map(x=>norm(x.en))),[]));
  const dis=[]; for(const x of shuffle(sameCap(cor,all))){ if(x===cor || dis.indexOf(x)>=0 || x.length<2 || fitsAlso(c.g,cor,x) || sameCls(cor,x)) continue;
    const t2=dt.slice(); t2[i]=x; if(exist.has(norm(sentFromTokens(t2,''))) || dt.indexOf(x)>=0) continue; dis.push(x); if(dis.length===2) break; }
  if(dis.length<2) return null;
  const shown = tk.map((t,k)=> k===i ? '____'+endP(t) : t).join(' ');
  return Q({kind:'blank', key:'s:'+s.en, unit:s.u, head:{big:shown, sub:s.ko}, waves:[{lanes:lane3({t:cor},{t:dis[0]},{t:dis[1]})}]}); };
G.wrongsent = c => { const s=takeFrom(c,'ws',sents(c,x=>{ const n=tokensOf(x).length; return n>=3&&n<=8; })); if(!s) return null;
  const dt=tokensOf(s).map(disp), p=endP(s.en), seen=new Set([norm(s.en)]), out=[];
  for(let t=0;t<30 && out.length<2;t++){ const a=permute(dt); if(!a) continue; if(/^(are|is|am|can|do|does|would|will|may|shall)$/.test(dt[0].toLowerCase()) && a[0]!==dt[0] && a[0]===dt[1]) continue; const str=sentFromTokens(a,p); if(seen.has(norm(str)) || root.ENGR && root.ENGR.alsoOK(s.en,str)) continue; seen.add(norm(str)); out.push(str); }
  if(out.length<2) return null;
  return Q({kind:'wrongsent', key:'s:'+s.en, unit:s.u, say:null, head:{big:s.ko}, waves:[{lanes:lane3({t:s.en},{t:out[0]},{t:out[1]})}]}); };
/* 다른 물음의 대답이라도 이 물음에 맞을 수 있으면 오답 보기로 쓰지 않는다 (물음 꼴, 그 물음에 맞는 대답 꼴) */
var QA_CLASH = [
  [/^How (are|about) you\b/i, /^(I'm (great|fine|good|okay|sad|happy|angry)\b|Not |No, I'm not|Yes, I am)/i],
  [/^How('s| is) your\b/i, /^It's (sweet|salty|sour|spicy|delicious|good|great)\b/i],
  [/^(Are|Is|Can|Do|Does|Would|Will|May|Let's)\b/i, /^(Yes|No|Sure|Sorry|Sounds|Okay|Not |I'm (great|fine|good|okay|sad|happy|angry)\b)/i],
  [/^Do you know anything about\b/i, /^It's (sweet|salty|delicious)\b/i],
  [/\bWhere is\b|^Where's\b/i, /^It's (on|in|under|behind|next to|near|by) (the|front)\b/i],
  [/^How can I get\b/i, /^(Take |It's in front)/i],
  [/^(What can we do|How about)\b/i, /^(How about|We should)\b/i],
  [/^When is\b/i, /^It's on\b/i],
  [/^How often\b/i, /^((One|Two|Three|Four|Five|Six) times|Once|Twice|Every)\b/i],
  [/^Why are you (?!happy)/i, /^Because (?!I won)/i],
  [/^(What|Where) are you going\b/i, /^I'm going to\b/i],
  [/How much is it\?$/i, /\bwon\.$/i],
  [/^(Who is (he|she)|What does (he|she) do)\b/i, /^(He|She)'s (a|an|my)\b/i]
];
function qaClash(q, a) {
  if (/What do you think\?$/i.test(q) && /^I (don't )?think\b/i.test(a)) return !(/\bshe's\b/i.test(a) !== /\bshe's\b/i.test(q) && !/^I think so/i.test(a));
  return QA_CLASH.some(function (r) { return r[0].test(q) && r[1].test(a); });
}
function qaDis(c, x){
  const bad = new Set(); units(c.g).forEach(u=>u.qa.forEach(y=>{ if(norm(y.q)===norm(x.q)) bad.add(norm(y.a)); }));
  const pool=[]; const lists=[units(c.g)[x.u-1].qa, units(c.g).reduce((a,u)=>a.concat(u.qa),[])];
  const out=[]; for(const l of lists){ for(const y of shuffle(l)){ if(bad.has(norm(y.a)) || qaClash(x.q,y.a) || out.some(z=>norm(z)===norm(y.a))) continue; out.push(y.a); if(out.length===2) break; } if(out.length===2) break; }
  if(out.length<2) return null;
  /* 대답이 물음꼴(How about ...?)이면 오답 하나도 물음꼴로 */
  if(/\?$/.test(x.a) && !out.some(a=>/\?$/.test(a))){ const qs=[]; units(c.g).forEach(u=>u.qa.forEach(y=>{ if(/\?$/.test(y.q) && norm(y.q)!==norm(x.q) && !qaClash(x.q,y.q)) qs.push(y.q); })); if(qs.length) out[0]=pick(qs); }
  return out;
}
G.qa = c => { const x=takeFrom(c,'qa',qas(c)); if(!x) return null; const d=qaDis(c,x); if(!d) return null;
  return Q({kind:'qa', key:'q:'+x.q+'|'+x.a, unit:x.u, say:x.q, head:{big:x.q}, waves:[{lanes:lane3({t:x.a},{t:d[0]},{t:d[1]})}]}); };
G.qarev = c => { const x=takeFrom(c,'qr',qas(c)); if(!x) return null;
  const bad=new Set(); units(c.g).forEach(u=>u.qa.forEach(y=>{ if(norm(y.a)===norm(x.a)) bad.add(norm(y.q)); }));
  const qs=[]; units(c.g).forEach(u=>u.qa.forEach(y=>{ if(!bad.has(norm(y.q)) && !qaClash(y.q,x.a) && qs.indexOf(y.q)<0) qs.push(y.q); }));
  let out=shuffle(qs).slice(0,2); if(out.length<2) return null;
  if(!out.some(z=>endP(z)===endP(x.q))){ const z=qs.find(z=>endP(z)===endP(x.q)); if(z) out[0]=z; }
  return Q({kind:'qarev', key:'q:'+x.q+'|'+x.a, unit:x.u, say:x.a, head:{big:x.a}, waves:[{lanes:lane3({t:x.q},{t:out[0]},{t:out[1]})}]}); };
function tfLanes(yes){ const a=[{t:'O',ok:yes},{wall:true,ok:false},{t:'X',ok:!yes}]; return Math.random()<.5 ? a : [a[2],a[1],a[0]]; }
G.tf = c => { const w=takeFrom(c,'tf',words(c)); if(!w) return null; const d=distWords(c,w,1); if(!d) return null; const yes=Math.random()<.5;
  const useE = hasEmo(w) && hasEmo(d[0]);
  const head = useE ? {emoji: yes?w.emoji:d[0].emoji, big:w.en} : {big:w.en, sub:'= '+(yes?w.ko:d[0].ko)};
  return Q({kind:'tf', key:'w:'+w.en, unit:w.u, say:w.en, head, waves:[{lanes:tfLanes(yes)}]}); };
G.tfqa = c => { const x=takeFrom(c,'tq',qas(c)); if(!x) return null; const d=qaDis(c,x); if(!d) return null; const yes=Math.random()<.5;
  return Q({kind:'tfqa', key:'q:'+x.q+'|'+x.a, unit:x.u, say:x.q, head:{big:x.q, sub:'→ '+(yes?x.a:d[0])}, waves:[{lanes:tfLanes(yes)}]}); };
const FALL = {pic:'mean',picgate:'listen',first:'mean',spell:'mean',miss:'mean',fake:'mean',trap:'mean',sentlisten:'listen',order:'sentlisten',orderL:'sentlisten',blank:'mean',wrongsent:'sentlisten',qa:'mean',qarev:'qa',tf:'mean',tfqa:'qa',listen:'mean',mean:null};
function make(c, kind){
  let k=kind, q=null;
  for(let n=0;n<6 && k;n++){ try{ q=G[k](c); }catch(e){ q=null; } if(q) break; k=FALL[k]; }
  return q;
}

/* ---------- 판 설계 ---------- */
const BASE = {4:{v:8.2, gap:34}, 6:{v:9.4, gap:33}};
const ZONES = {
  4:[{id:'forest', name:'아침 숲길'},{id:'river', name:'시냇물 마을'},{id:'snow', name:'눈 덮인 고개'},{id:'night', name:'반딧불 밤길'}],
  6:[{id:'dock', name:'도킹 복도'},{id:'aster', name:'소행성 지대'},{id:'moon', name:'달 표면'},{id:'hole', name:'블랙홀 가장자리'}]
};
const R = (id,name,hint,kinds,o) => Object.assign({id,name,hint,kinds,waves:26,mix:false,sp:1}, o||{});
const ROUNDS = {
 4:[
  R('listen','듣고 길 고르기','들은 낱말 문으로!',['listen']),
  R('pic','그림 보고 문 열기','그림에 맞는 낱말!',['pic']),
  R('picgate','이름표 맞는 그림 찾기','낱말에 맞는 그림!',['picgate']),
  R('bonus','도토리 보너스 길','도토리를 모아요!',[],{bonus:true,waves:22}),
  R('first','첫 글자 문','첫 글자를 골라요!',['first']),
  R('mean','뜻 맞는 징검다리','뜻에 맞는 낱말!',['mean']),
  R('spell','글자 주워 철자 만들기','글자를 순서대로!',['spell'],{waves:28}),
  R('fake','가짜 낱말 피하기','진짜 철자만 통과!',['fake']),
  R('sentlisten','짧은 문장 듣고 고르기','들은 문장 문으로!',['sentlisten']),
  R('order','낱말 주워 문장 만들기','낱말을 순서대로!',['order'],{waves:26}),
  R('tf','맞아? 아니야?','O 일까 X 일까?',['tf']),
  R('boss1','눈사람 곰 대장','곰 대장을 물리쳐요!',['listen','pic','mean','picgate'],{mix:true,boss:'bear',waves:22}),
  R('miss','빠진 글자 채우기','빠진 글자를 골라요!',['miss']),
  R('review','지난 단원 섞어 달리기','앞에서 배운 낱말!',['pic','listen','mean','picgate'],{mix:true,review:true,waves:28}),
  R('speed','반딧불 스피드','빠르게 달려요!',['listen','pic','picgate','first','mean','tf'],{mix:true,sp:1.22,waves:30}),
  R('boss2','도토리 대마왕','대마왕을 물리쳐요!',['spell','order','fake','miss','listen','pic'],{mix:true,boss:'king',waves:26})
 ],
 6:[
  R('mean','뜻 보고 도킹','뜻에 맞는 낱말!',['mean']),
  R('listen','듣고 암호 고르기','들은 낱말 문으로!',['listen']),
  R('qa','질문 표지판, 대답 문','질문에 맞는 대답!',['qa']),
  R('bonus','코인 소행성대','코인을 모아요!',[],{bonus:true,waves:22}),
  R('blank','빈칸 채우기','빈칸에 맞는 낱말!',['blank']),
  R('order','낱말 주워 문장 완성','낱말을 순서대로!',['order'],{waves:28}),
  R('trap','철자 함정 피하기','진짜 철자만 통과!',['trap']),
  R('wrongsent','틀린 어순 피하기','바른 문장 문으로!',['wrongsent']),
  R('qarev','대답 보고 질문 찾기','대답에 맞는 질문!',['qarev']),
  R('boss1','해적 로봇','해적 로봇을 물리쳐요!',['qa','blank','mean','wrongsent'],{mix:true,boss:'robot',waves:22}),
  R('spellL','긴 낱말 철자 달리기','글자를 순서대로!',['spell'],{waves:30}),
  R('tfqa','맞는 대답일까?','O 일까 X 일까?',['tfqa']),
  R('orderL','듣고 문장 완성','듣고 순서대로!',['orderL'],{waves:28}),
  R('review','지난 단원 섞기','앞에서 배운 표현!',['mean','listen','qa','blank'],{mix:true,review:true,waves:28}),
  R('speed','번개 스피드','번개처럼 달려요!',['qa','blank','mean','listen','trap','tfqa'],{mix:true,sp:1.12,waves:32}),
  R('boss2','블랙홀 대왕','대왕을 물리쳐요!',['qa','blank','order','wrongsent','trap','qarev'],{mix:true,boss:'hole',waves:28})
 ]
};
[4,6].forEach(g=>ROUNDS[g].forEach(r=>{ r.waves=Math.round(r.waves*(g===4?1.5:1.75)); }));
const ENDLESS = {4:['listen','pic','picgate','first','mean','spell','fake','sentlisten','order','tf','miss'], 6:['mean','listen','qa','blank','order','trap','wrongsent','qarev','spell','tfqa']};

function ctxFor(g,u,review){ const us = review && u>1 ? ALLU.slice(0,u) : [u]; return {g:g,u:u,us:us,used:{}}; }
function buildRound(g,u,spec){
  const c=ctxFor(g,u,spec.review), qs=[]; let n=0, i=0, guard=0;
  while(n<spec.waves && guard++<300){
    const kind = spec.mix ? pick(spec.kinds) : spec.kinds[i++%spec.kinds.length];
    const q = make(c, kind); if(!q) continue;
    if(qs.length && qs[qs.length-1].key===q.key) continue;
    qs.push(q); n+=q.waves.length;
  }
  return qs;
}
function endlessBatch(g,u,state){
  const c = state.ctx || (state.ctx=ctxFor(g,u,true)), qs=[]; let n=0, guard=0;
  while(n<10 && guard++<60){ const q=make(c, pick(ENDLESS[g])); if(q){ qs.push(q); n+=q.waves.length; } }
  return qs;
}
/* 모든 문제 점검(시험용) */
function checkQ(q){
  const errs=[];
  if(!q || !q.waves || !q.waves.length) return ['빈 문제'];
  q.waves.forEach((w,i)=>{
    const ok = w.lanes.filter(l=>l.ok).length; if(w.lanes.length!==3) errs.push('칸 수');
    if(ok!==1) errs.push('정답 수 '+ok);
    const labs = w.lanes.filter(l=>!l.wall).map(l=>(l.t||'')+'|'+(l.e||'')); if(new Set(labs).size!==labs.length) errs.push('보기 겹침 '+labs.join(','));
    w.lanes.forEach(l=>{ if(!l.wall && !l.t && !l.e) errs.push('빈 보기'); });
  });
  if(q.pieces){
    const cor=q.waves.map(w=>w.lanes.find(l=>l.ok).t);
    if(JSON.stringify(cor)!==JSON.stringify(q.pieces)) errs.push('조각 불일치');
    const joined=q.pieces.join(q.join);
    if(q.join===''){ if(joined!==q.done) errs.push('철자 '+joined+'/'+q.done); }
    else { const full=capFirst(joined)+(q.endp||''); if(norm(full)!==norm(q.done)) errs.push('어순 '+full+'/'+q.done); }
  }
  return errs;
}
const total = (g,u) => { const U=units(g)[u-1]; return U.words.length+U.sentences.length+U.qa.length; };
const allKeys = (g,u) => { const U=units(g)[u-1]; return U.words.map(w=>'w:'+w.en).concat(U.sentences.map(s=>'s:'+s.en), U.qa.map(x=>'q:'+x.q+'|'+x.a)); };

root.QG = {units, ROUNDS, ZONES, BASE, ENDLESS, buildRound, endlessBatch, checkQ, make, total, allKeys, G, ctxFor, capFirst, ALLU};
if(typeof module!=='undefined') module.exports = root.QG;
})(typeof window!=='undefined' ? window : globalThis);
