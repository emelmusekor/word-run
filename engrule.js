/* 영어 게임 공통 규칙 — 보기에 맞는 답이 둘 생기지 않게, 다른 어순도 맞으면 받아 주게. (content.js 다음에 불러요)
   ENGR.group(q)          질문 묶음 이름. 같은 묶음이면 서로의 대답이 맞을 수 있어요.
   ENGR.fits(q, a)        a 가 q 의 대답이 될 수 있으면 true → 오답 보기로 쓰지 않아요.
   ENGR.alsoOK(orig, t)   orig 의 낱말을 섞은 t 도 바른 문장이면 true → '틀린 문장'으로 쓰지 않아요.
   ENGR.orders(orig)      낱말 놓기에서 받아 줄 어순들 [{t:[원래 조각…], d:[보여 줄 글자…]}] (첫째가 원래 어순)
   ENGR.vague(en)         그림만 보고는 뜻을 알기 어려운 낱말이면 true
   ENGR.near(a, b)        그림이 서로 헷갈리는 낱말 짝이면 true
   ENGR.proper(w)         문장 가운데서도 대문자로 쓰는 말(요일·이름 등)이면 true
   ENGR.koOf(학년, 영어)   그 말의 우리말 뜻
   ENGR.koSame(a, b)      우리말 뜻이 거의 같으면 true (둘을 한 문제의 보기로 쓰지 않아요)
   ENGR.clash(q, a)       다른 물음의 대답 a 가 q 에도 맞을 수 있으면 true. fits 보다 좁아서 같은 단원의 헷갈리는 오답은 남아요.
   ENGR.marks(정답, 보기들)  끝 부호가 정답과 같은 보기만 돌려줘요. 물음표가 아니면 '.' 과 '!' 는 정답 것으로 맞춰요.
   ENGR.bare(문장)        낱말만(맨 앞 대문자·부호를 뗀 것) → 섞은 뒤 ENGR.dress(문장, 낱말들) 로 다시 적어요
   ENGR.look(a, b)        그림 하나만 보고 a 와 b 둘 다 맞다고 할 수 있으면 true (near 와 달리 직업·운동끼리는 남겨요)
   ENGR.extra(texts, cps, max)  글자 수만큼 더 줄 초
   ENGR.hear(u, onSilent, onSound)  읽어 주기가 시작되지 않으면 onSilent
   ENGR.need(학년, texts, say, max)  다 읽고 고르는 데 필요한 초, ENGR.letters(texts) 영어 글자 수 */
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
/* 섞은 문장 적기: 부호는 원래 자리에 두고 낱말만 바꿔요(부호 자리나 대문자만 보고 바른 문장을 고르지 못하게) */
var PUN = /[.,?!]+$/;
function bare(orig) { var t = String(orig).split(' '); return t.map(function (x, i) { var b = x.replace(PUN, ''); return (i === 0 || /[.?!]$/.test(t[i - 1])) && !/^I($|['’])/.test(b) && !/^[A-Z]{2}/.test(b) && !proper(b) ? b.charAt(0).toLowerCase() + b.slice(1) : b; }); }
function dress(orig, words) { var t = String(orig).split(' '), up = true; return words.map(function (w, i) { var m = (PUN.exec(t[i]) || [''])[0], r = (up ? w.charAt(0).toUpperCase() + w.slice(1) : w) + m; up = /[.?!]/.test(m); return r; }).join(' '); }
function koSame(a, b) { var f = function (s) { return String(s).replace(/\(.*?\)/g, '').split(/[,\s.?!·~]+/).filter(Boolean); }, x = f(a), y = f(b); return x.every(function (t) { return y.indexOf(t) >= 0; }) || y.every(function (t) { return x.indexOf(t) >= 0; }); }

function koOf(g, en) { var r = ''; ((root.ENG_CONTENT || {})['g' + g] || []).some(function (U) { return U.words.concat(U.sentences, U.qa.map(function (x) { return { en: x.q, ko: x.ko[0] }; }), U.qa.map(function (x) { return { en: x.a, ko: x.ko[1] }; })).some(function (x) { if (x.en === en) { r = x.ko; return true; } }); }); return r; }

/* ---------- 오답 보기 고르기 ---------- */
/* [물음 꼴, 그 물음에도 맞을 수 있는 대답 꼴] */
var CLASH = [
  [/^How are you\b/i, /^(I'm (great|fine|good|okay|sad|happy|angry)\b|Not |No, I'm not|Yes, I am)/i],
  [/^How about you\b/i, /^(I|Yes|No|Not|Sure|Sorry|Sounds|Nice)\b/i],
  [/^How('s| is) your\b/i, /^(It's (sweet|salty|sour|spicy|delicious|good|great)|I (don't )?think)\b/i],
  [/^(Are|Is|Can|Do|Does|Would|Will|May|Let's)\b/i, /^(Yes|No|Sure|Sorry|Sounds|Okay|Not |I (don't )?think|I'm (great|fine|good|okay|sad|happy|angry)\b)/i],
  [/^Can you\b/i, /^(I can|Don't worry)/i],
  [/^Do you know anything about\b/i, /^(It's (sweet|salty|delicious|from|a traditional)|It lives)\b/i],
  [/^Would you like to try\b/i, /^(I'd like|I will eat|It's (sweet|salty|delicious|from))\b/i],
  [/\bWhere is\b|^Where's\b/i, /^It's (on|in|under|behind|next to|near|by) (the|front)\b/i],
  [/^(How can I get|Where is the)\b/i, /^(Take (Bus|Subway)|Go straight|It's (in front|behind|between))/i],
  [/^(What can we do|How about(?! you))\b/i, /^(How about|We should|What can we do|Don't worry)\b/i],
  [/^How about(?! you)\b/i, /^(Yes|No|Sure|Sorry|Sounds|Okay|I (don't )?think)\b/i],
  [/^When is\b/i, /^It's on\b/i],
  [/^How often\b/i, /^((One|Two|Three|Four|Five|Six) times|Once|Twice|Every)\b/i],
  [/^How often do you brush\b/i, /^I brush\b/i],
  [/^What's wrong\b/i, /^(I have|Because (?!I won))/i],
  [/^Why are you (?!happy)/i, /^(Because (?!I won)|I have|I'm (?!in\b)|I (exercise|clean|brush|eat|think|don't think)\b)/i],
  [/^Why are you happy\b/i, /^(Because I (won|stayed)|I'm (?!in\b)|I think)/i],
  [/^(What|Where) are you going\b/i, /^I'm going to\b/i],
  [/How much is it\?$/i, /\bwon\.$/i],
  [/^(Who is (he|she)|What does (he|she) do)\b/i, /^(He|She)'s (a|an|my)\b/i],
  [/^(Who is (he|she)|What do(es)? (you|he|she|they) do)\b/i, /^(I'm|He's|She's|They're) \w+ing\b/i],
  [/^(Who is|What's this)\b/i, /^(This is my|(He|She)'s (a|an|my))\b/i],
  [/^I'm bigger than\b/i, /^(Drink|Take this|Don't|Sure|I (don't )?think)/i]
];
function clash(q, a) {
  if (/What do you think\?$/i.test(q) && /^I (don't )?think\b/i.test(a)) return !(/\bshe's\b/i.test(a) !== /\bshe's\b/i.test(q) && !/^I (don't )?think so[.,]?( too\.?)?$/i.test(a));
  return CLASH.some(function (r) { return r[0].test(q) && r[1].test(a); });
}
var TAIL = /([.?!])(\s*\([^)]*\))?$/; // 우리말 뜻은 부호 뒤에 (설명)이 붙기도 해요
function mark(t) { return (TAIL.exec(String(t)) || ['', ''])[1]; }
/* 부호가 같은 것을 앞에 두고, 모자랄 때 쓸 '.'·'!' 는 정답의 부호로 바꿔 뒤에 붙여요. 물음표만 다른 말은 빼요. */
function marks(ans, list) {
  var m = mark(ans), same = [], swap = [];
  list.forEach(function (t) { var n = mark(t); if (n === m) same.push(t); else if (m && n && m !== '?' && n !== '?') swap.push(t.replace(TAIL, m + '$2')); });
  var all = same.concat(swap), cap = Math.max(36, String(ans).length + 5); // 정답보다 훨씬 긴 말은 맨 뒤로(읽을 글이 너무 많아지지 않게)
  return all.filter(function (t) { return t.length <= cap; }).concat(all.filter(function (t) { return t.length > cap; }));
}
/* 그림이 겹쳐 보이는 말: 'a,b,c' 는 서로, 'a>b,c' 는 a 와 b·c 만 */
var LOOK = {}; ["morning,afternoon,evening,night,sun,sky,day,today,cloud", "windy>cloud,afternoon,sky", "sea>morning,swim,fish,water", "great,good,happy,fine,okay,fun,easy,sure", "happy>hungry,delicious",
  "sad,sorry,bad,angry,upset,worried,tired,sick,difficult,boring", "sleepy,tired,night,bed,rest", "friend>meet,girl", "teacher,class,school", "picture,drawing,painting,painter",
  "play,playing>guitar,violin,music,game,soccer,ball,baseball,basketball,badminton,drum", "music>guitar,violin,singer,voice,music festival,drum,dance,dancing", "singer>voice", "ball>soccer,baseball,basketball,baseball game", "ride,riding>bike,car", "girl>dance,dancing,doll", "doll>mom,grandma",
  "book,read,reading,notebook,library,bookstore,paper", "jacket,sweater,shirt", "hat,cap", "lemon,yellow,sour,lemon juice", "tiger,lion", "dog,puppy", "watch,clock,time,o'clock",
  "breakfast,lunch,dinner,cook,cooking,making", "lunch,dinner>pizza,noodles,chicken,hungry,full", "TV,watching,movie", "movie,train>ticket", "train,subway", "sweet,sour,salty,delicious,soft>beef steak,potato pizza,cheese pizza,chicken sandwich,tomato spaghetti,fruit salad,lemon juice,chocolate cake,ice cream,fish and chips,milk,candy,sweets,yakgwa,cookie,kiwi",
  "cold,runny nose,fever,stomachache,headache,toothache,sick", "brush,wash,clean,teeth,room", "teeth,brush>toothache", "doctor,nurse,hospital,sick", "water,sad>runny nose", "water>cup,bottle,milk", "headache,fever>sad,upset,worried,tired,difficult", "cup>bottle,plastic,milk", "bus,field trip,get off", "school market,market,buy", "Sports Day,exercise,faster,run", "birthday party,birthday,party,festival,music festival,cake",
  "light,idea,energy,think", "recycle>plastic,save,bottle,can,paper,earth", "yakgwa>cookie,Korean,traditional", "hanok,stay home,room,rest", "hanok>Korean,traditional", "won>first", "bigger,smaller,faster,slower,heavier,longer,stronger,taller,exercise,ruler", "cheap,expensive,buy", "computer,game"
].forEach(function (l) { var p = l.split('>'), A = p[0].split(','), B = p[1] ? p[1].split(',') : A; A.forEach(function (a) { B.concat(p[1] ? A : []).forEach(function (b) { if (a !== b) LOOK[a + '|' + b] = LOOK[b + '|' + a] = 1; }); }); });
function look(a, b) { return a === b || !!LOOK[a + '|' + b]; }

/* ---------- 읽는 시간·소리 ---------- */
function extra(texts, cps, max) { var n = 0; [].concat(texts).forEach(function (t) { t = String(t || ''); if (/[A-Za-z]{2}/.test(t)) n += t.length; }); return Math.min(max || 9, n / (cps || 18)); }
/* 다 읽고 고르는 데 필요한 초: 4학년은 1초에 5글자, 6학년은 5.5글자로 본다(천천히 읽는 학생). say 는 듣는 말 */
function letters(texts) { var n = 0; [].concat(texts).forEach(function (t) { t = String(t || ''); if (/[A-Za-z]{2}/.test(t)) n += t.length; }); return n; }
function need(g, texts, say, max) { return Math.min(max || 22, (g === 4 ? 2 : 1.6) + letters(texts) / (g === 4 ? 5 : 5.5) + (say ? .6 + String(say).length / 11 : 0)); }
function hear(u, onSilent, onSound) {
  var ok = false, t = setTimeout(function () { if (!ok && onSilent) onSilent(); }, 3000);
  u.addEventListener('start', function () { ok = true; clearTimeout(t); if (onSound) onSound(); });
  u.addEventListener('error', function (e) { if (/cancel|interrupt/.test(e.error || '')) clearTimeout(t); }); // 멈춤·다음 말 때문에 끊긴 것은 소리가 없는 것으로 치지 않아요
  return function () { clearTimeout(t); };
}
root.ENGR = { norm: norm, core: core, group: group, askYN: askYN, sayYN: sayYN, fits: fits, alsoOK: alsoOK, orders: orders, vague: vague, near: near, proper: proper, koSame: koSame, koOf: koOf, extra: extra, letters: letters, need: need, hear: hear, clash: clash, mark: mark, marks: marks, look: look, bare: bare, dress: dress };
})(typeof window !== 'undefined' ? window : globalThis);
