/* 영어 게임 공통 규칙 — 보기에 맞는 답이 둘 생기지 않게, 다른 어순도 맞으면 받아 주게. (content.js 다음에 불러요)
   ENGR.group(q)          질문 묶음 이름. 같은 묶음이면 서로의 대답이 맞을 수 있어요.
   ENGR.fits(q, a)        a 가 q 의 대답이 될 수 있으면 true → 오답 보기로 쓰지 않아요.
   ENGR.alsoOK(orig, t)   orig 의 낱말을 섞은 t 도 바른 문장이면 true → '틀린 문장'으로 쓰지 않아요.
   ENGR.orders(orig)      낱말 놓기에서 받아 줄 어순들 [{t:[원래 조각…], d:[보여 줄 글자…]}] (첫째가 원래 어순)
   ENGR.vague(en)         그림만 보고는 뜻을 알기 어려운 낱말이면 true
   ENGR.near(a, b)        그림이 서로 헷갈리는 낱말 짝이면 true
   ENGR.proper(w)         문장 가운데서도 대문자로 쓰는 말(요일·이름 등)이면 true
   ENGR.koSame(a, b)      우리말 뜻이 거의 같으면 true (둘을 한 문제의 보기로 쓰지 않아요)
   ENGR.extra(texts, cps, max)  글자 수만큼 더 줄 초
   ENGR.hear(u, onSilent, onSound)  읽어 주기가 시작되지 않으면 onSilent */
(function (root) {
'use strict';
function norm(s) { return String(s).toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/ +/g, ' ').trim(); }
function core(t) { return String(t).replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''); }

/* ---------- 질문과 대답 ---------- */
var GROUPS = [
  [/what do you think$/, 'think'], [/how much/, 'much'],
  [/^(how are you|how about you|are you (okay|happy|angry|sad))/, 'feel'], [/^nice to meet/, 'meet'],
  [/^(who is|what s this|what (do|does) (you|he|she) do)|doing$/, 'who'], [/^is this your/, 'bag'],
  [/^where is my/, 'where'], [/^can you help/, 'help'], [/^can you/, 'can'], [/^let s/, 'lets'], [/^what day/, 'day'], [/^what time/, 'time'],
  [/^do you want/, 'want'], [/^what (grade|club)/, 'school'], [/^(what would you like|how s your)/, 'food'], [/^what s wrong/, 'ill'],
  [/^when is/, 'when'], [/^(what can we do|how about)/, 'eco'], [/^(do you know|would you like to try)/, 'know'], [/^how often/, 'often'],
  [/^why are/, 'why'], [/^(what are you going to do|where are you going)/, 'plan'], [/^which is/, 'comp'], [/^i m bigger/, 'door'],
  [/^(how can i get|where is the)/, 'dir']
];
var MIX = { ill: ['why', 'feel'], why: ['ill', 'feel'], feel: ['ill', 'why'], know: ['food'], food: ['know'], eco: ['think'], think: ['eco'], where: ['dir'], dir: ['where'] };
var GM = {}, FM = {}; // 한 번 따져 본 것은 적어 둬요
function group(q) { return GM[q] || (GM[q] = group0(q)); }
function group0(q) { var s = norm(q); for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][0].test(s)) return GROUPS[i][1]; return 'q:' + s; }
function askYN(q) { return /^(are|is|do|does|can|would|will|let s|how about (?!you$))/.test(norm(q)); }
function sayYN(a) { return /^(yes|no|sure|sorry|sounds good|i think so|i don t think so)\b/.test(norm(a)); }
var ANS = null;
function ansMap() { if (ANS) return ANS; ANS = {}; var C = root.ENG_CONTENT || {}; Object.keys(C).forEach(function (g) { C[g].forEach(function (U) { U.qa.forEach(function (x) { var k = norm(x.a), o = ANS[k] || (ANS[k] = {}); o[group(x.q)] = 1; }); }); }); return ANS; }
function fits(q, a) { var k = q + '|' + a; return k in FM ? FM[k] : (FM[k] = fits0(q, a)); }
function fits0(q, a) {
  if (askYN(q) && sayYN(a)) return true;
  var g = group(q), o = ansMap()[norm(a)] || {}, mix = MIX[g] || [];
  return Object.keys(o).some(function (k) { return k === g || mix.indexOf(k) >= 0; });
}

/* ---------- 어순 ---------- */
var AUX = /^(is|are|am|can|will|should|do|would)$/, TIME = /^(.*) (every day|once a week|twice a week|twice a month|three times a day|four times a week|for breakfast|last night|tomorrow|this weekend|with warm water|on [a-z]+ [0-9]+[a-z]*|at playing tuho)$/;
var MORE = {
  'take this with warm water': ['take warm water with this'], 'go to bed early': ['go early to bed', 'early go to bed'], 'go straight one block': ['go one block straight'],
  'because my friend moved to a new city': ['because a friend moved to my new city', 'because my new friend moved to a city', 'because a new friend moved to my city'],
  'because my sister broke my robot': ['because my robot broke my sister'], 'because i stayed up late last night': ['because last night i stayed up late', 'because late last night i stayed up', 'because i stayed up last night late'],
  'now i can dance': ['can i dance now', 'now can i dance'], 'i live in seoul korea': ['i live in korea seoul'], 'not so good': ['so not good'], 'nice to meet you too': ['too nice to meet you'], 'it s a traditional korean cookie': ['it s a korean traditional cookie'],
  'it lives only in new zealand': ['it only lives in new zealand', 'only it lives in new zealand', 'it lives in new zealand only', 'it lives in only new zealand', 'in new zealand it only lives', 'only in new zealand it lives', 'in new zealand only it lives'],
  'how about turning off the water': ['how about turning the water off'], 'how about turning off the lights': ['how about turning the lights off']
};
var ALT = {}, REAL = null;
function alts(orig) {
  var o = norm(orig); if (ALT[o]) return ALT[o]; var S = {}, add = function (x) { S[x] = 1; }, t = o.split(' '), i, m; add(o); (MORE[o] || []).forEach(add);
  var wh = /^(what|who|where|when|why|which|how)$/.test(t[0]);
  if (AUX.test(t[0])) { add([t[1], t[0]].concat(t.slice(2)).join(' ')); }
  if (!wh) for (i = 1; i < t.length; i++) if (AUX.test(t[i])) { add([t[i]].concat(t.slice(0, i), t.slice(i + 1)).join(' ')); }
  if ((m = /^(.+) (is|are) (.+)$/.exec(o))) add(m[3] + ' ' + m[2] + ' ' + m[1]);
  if ((m = TIME.exec(o))) { add(m[2] + ' ' + m[1]); if ((i = / is$/.exec(m[1]))) add(m[2] + ' is ' + m[1].replace(/ is$/, '')); }
  if ((m = /^i think (.+)$/.exec(o))) add(m[1] + ' i think');
  if ((m = /^(.*?)([a-z]+) (and|but) ([a-z]+)$/.exec(o))) add(m[1] + m[4] + ' ' + m[3] + ' ' + m[2]);
  if ((m = /^(.*between )(the .+) and (the .+)$/.exec(o))) add(m[1] + m[3] + ' and ' + m[2]);
  if ((m = /^(take .+) and (get off .+)$/.exec(o))) add(m[2] + ' and ' + m[1]);
  return (ALT[o] = S);
}
var FREE = /(^(please|now|yes|no|oh|sorry)\b|\b(please|too)$)/;
var COMP = /^(is )?(i m|you|the \w+|line [ab]|my basket|yours)( is)? \w+er than (i m|you|the \w+|line [ab]|my basket|yours)$/;
function alsoOK(orig, text) {
  var o = norm(orig), t = norm(text); if (alts(orig)[t] || COMP.test(t)) return true;
  if (!REAL) { REAL = {}; var C = root.ENG_CONTENT || {}; Object.keys(C).forEach(function (g) { C[g].forEach(function (U) { U.sentences.forEach(function (s) { REAL[norm(s.en)] = 1; }); U.qa.forEach(function (x) { REAL[norm(x.q)] = 1; REAL[norm(x.a)] = 1; }); }); }); }
  if (REAL[t]) return true;
  var f = FREE.exec(o); if (f) { var cut = function (s) { return s.replace(new RegExp('\\b' + f[1] + '\\b'), ' ').replace(/ +/g, ' ').trim(); }; if (cut(o) === cut(t)) return true; }
  return false;
}
/* 낱말 놓기에서 받아 줄 다른 어순 (우리말 뜻이 같은 것만) */
var KEEP = {
  'how about turning off the water': 'how about turning the water off', 'how about turning off the lights': 'how about turning the lights off',
  'it lives only in new zealand': 'it only lives in new zealand', 'it s a traditional korean cookie': 'it s a korean traditional cookie',
  'now i can dance': 'i can dance now', 'now i m full': 'i m full now', 'go straight one block': 'go one block straight',
  'i brush my teeth three times a day': 'three times a day i brush my teeth', 'i clean my room twice a week': 'twice a week i clean my room',
  'i eat breakfast every day': 'every day i eat breakfast', 'i exercise four times a week': 'four times a week i exercise',
  'because i stayed up late last night': 'because last night i stayed up late', 'how about recycling cans and bottles': 'how about recycling bottles and cans',
  'it s sweet and soft': 'it s soft and sweet', 'it s between the restaurant and the flower shop': 'it s between the flower shop and the restaurant'
};
function orders(orig) {
  var tk = Array.isArray(orig) ? orig.slice() : String(orig).split(' '), out = [{ t: tk, d: tk.slice() }], alt = KEEP[norm(tk.join(' '))]; if (!alt) return out;
  var left = tk.slice(), seq = [], rest = alt;
  while (rest) { var hit = -1; for (var i = 0; i < left.length; i++) { var n = norm(left[i]); if (rest === n || rest.indexOf(n + ' ') === 0) { hit = i; rest = rest.slice(n.length).trim(); break; } } if (hit < 0) return out; seq.push(left.splice(hit, 1)[0]); }
  if (left.length) return out;
  var end = (/[.?!]+$/.exec(tk[tk.length - 1]) || [''])[0], d = seq.map(function (x) { var c = core(x); return x === tk[0] && !/^I($|')/.test(c) ? c.charAt(0).toLowerCase() + c.slice(1) : c; });
  d[0] = d[0].charAt(0).toUpperCase() + d[0].slice(1); d[d.length - 1] += end; out.push({ t: seq, d: d }); return out;
}

/* ---------- 그림 ---------- */
var VAGUE = {}; ('great,good,morning,afternoon,evening,breakfast,dinner,cook,cooking,doll,read,reading,hairpin,sweater,farmer,runny nose,stomachache,headache,cold,stairs,paper,upset,walk,drawing,painting,bigger,faster,heavier,stronger,taller,longer,cheap,expensive,easy,difficult,fun,boring,okay,play,energy,recycle,can,idea,stay home,science project,school market,field trip,birthday party,music festival,Sports Day,math quiz,baseball game,brush,wash,clean,exercise,won').split(',').forEach(function (w) { VAGUE[w] = 1; });
var NEAR = [['morning', 'afternoon', 'evening', 'night', 'sun', 'cloud', 'city', 'sea'], ['great', 'good', 'happy', 'fun', 'hungry', 'easy', 'delicious'], ['sad', 'angry', 'upset', 'worried', 'tired', 'sleepy', 'bad', 'boring', 'difficult', 'cold', 'fever', 'headache', 'stomachache', 'runny nose', 'sick'],
  ['breakfast', 'lunch', 'dinner', 'cook', 'cooking', 'noodles', 'chicken', 'pizza', 'cake', 'delicious'], ['book', 'read', 'reading', 'notebook', 'paper', 'library'], ['picture', 'drawing', 'painting', 'painter'], ['dance', 'dancing', 'singer'],
  ['friend', 'teacher', 'girl', 'mom', 'grandma', 'grandpa'], ['jacket', 'sweater', 'shirt', 'scarf'], ['hat', 'cap'], ['bag', 'basket', 'school market'], ['watch', 'clock', 'time'], ['ball', 'soccer', 'baseball', 'baseball game', 'basketball', 'badminton'],
  ['bike', 'ride', 'riding'], ['run', 'exercise', 'walk', 'Sports Day', 'faster'], ['game', 'playing', 'play', 'TV', 'watching', 'computer'], ['music', 'guitar', 'violin', 'music festival', 'singer', 'drum'], ['school', 'class', 'teacher', 'library'],
  ['swim', 'sea', 'water', 'fish'], ['cup', 'can', 'bottle', 'milk', 'orange juice', 'lemon juice', 'water'], ['light', 'idea', 'energy'], ['bus', 'field trip', 'car', 'train', 'subway'], ['cake', 'birthday party', 'chocolate cake'], ['doctor', 'nurse', 'hospital', 'scientist', 'science project'],
  ['dog', 'puppy', 'tiger', 'lion', 'pig'], ['brush', 'wash', 'clean', 'teeth', 'toothache'], ['stay home', 'hanok', 'school'], ['lemon', 'lemon juice', 'yellow'], ['ruler', 'longer', 'pencil'], ['farmer', 'cook', 'pilot', 'scientist', 'doctor', 'singer']];
function vague(en) { return !!VAGUE[en]; }
function near(a, b) { return a === b || NEAR.some(function (s) { return s.indexOf(a) >= 0 && s.indexOf(b) >= 0; }); }

/* ---------- 낱말·뜻 ---------- */
var CAPS = null;
function proper(w) {
  if (!CAPS) { CAPS = {}; var C = root.ENG_CONTENT || {}; Object.keys(C).forEach(function (g) { C[g].forEach(function (U) { U.words.forEach(function (x) { if (/^[A-Z][a-z]+$/.test(x.en)) CAPS[x.en] = 1; }); U.sentences.concat(U.qa.map(function (x) { return { en: x.q }; }), U.qa.map(function (x) { return { en: x.a }; })).forEach(function (s) { var t = s.en.split(' '); t.forEach(function (x, i) { var c = core(x); if (i > 0 && !/[.?!]$/.test(t[i - 1]) && /^[A-Z][a-z]+$/.test(c)) CAPS[c] = 1; }); }); }); }); }
  return !!CAPS[core(w)];
}
function koSame(a, b) { var f = function (s) { return String(s).replace(/\(.*?\)/g, '').split(/[,\s.?!·~]+/).filter(Boolean); }, x = f(a), y = f(b); return x.every(function (t) { return y.indexOf(t) >= 0; }) || y.every(function (t) { return x.indexOf(t) >= 0; }); }

/* ---------- 읽는 시간·소리 ---------- */
function extra(texts, cps, max) { var n = 0; [].concat(texts).forEach(function (t) { t = String(t || ''); if (/[A-Za-z]{2}/.test(t)) n += t.length; }); return Math.min(max || 9, n / (cps || 18)); }
function hear(u, onSilent, onSound) {
  var ok = false, t = setTimeout(function () { if (!ok && onSilent) onSilent(); }, 3000);
  u.addEventListener('start', function () { ok = true; clearTimeout(t); if (onSound) onSound(); });
  return function () { clearTimeout(t); };
}
root.ENGR = { norm: norm, core: core, group: group, askYN: askYN, sayYN: sayYN, fits: fits, alsoOK: alsoOK, orders: orders, vague: vague, near: near, proper: proper, koSame: koSame, extra: extra, hear: hear };
})(typeof window !== 'undefined' ? window : globalThis);
