/* 우리 반 기록 (영어 게임 공통) — 처음엔 반 코드 없이 바로 시작(이 기기에만 기록)하고, 시작 화면 구석의 '반 코드' 버튼으로
 * 반에 참여하면 그 뒤로 판을 끝낼 때마다 선생님 화면에 기록이 쌓여요. (2026-12-16: 참여해야만 시작하던 규칙을 바꿈)
 * /play 의 영어 게임들이 같은 파일을 써요. 게임은 <script src="classlink.js" data-game="wc"> 로 불러요.
 * - classlink-config.js 의 endpoint 가 비어 있으면 아무것도 안 해요.
 * - 화면에 보이지 않는 예외: ?solo (선생님 미리보기, 기록 안 함, 버튼도 없음) · ?auto (자동 시험).
 * - 참여 칸에 AAAAA: 반을 떠나 이 기기에서만 해요(classlink_free 에 1, 게임 모두 같이 써요). ?class=ABCDE 로 들어오면 참여 칸을 바로 열어요.
 * - 영어 3D 에서 이미 참여한 기기면 그 반·번호를 그대로 써요(같은 출처의 localStorage).
 * - 서버가 안 열리거나 옛 버전이면 기록을 기기에 쌓아 두었다가 나중에 올려요. 오류는 밖으로 던지지 않아요.
 *
 * 게임 쪽:  CL.ready(function (info) { info.grade 는 4, 6 또는 0(모름) })   // 참여가 끝나면(이미 참여했으면 바로) 불러요
 *           CL.begin()                                              // 판을 시작할 때
 *           CL.round({ unit, round, stars, done, starSum, learned, total, redo })   // 판을 끝냈을 때
 *           CL.back(fn)                                             // 브라우저 '뒤로'를 게임 안에서 처리해요
 *           CL.mount(element)                                       // 시작 화면에 '3번 ○○○ · 바꾸기' 를 넣어요
 */
(function () {
  'use strict';
  var script = document.currentScript, GAME = String((script && script.getAttribute('data-game')) || '').toLowerCase();
  var GID = GAME.toUpperCase();
  var PROFILE_KEY = 'classlink_profile', QUEUE_KEY = 'classlink_q', ACC_KEY = 'classlink_acc';
  var E3D_KEYS = [['english3d_class', 6], ['english3d4_class', 4]];
  var QUEUE_MAX = 300, BATCH = 50, FLUSH_MS = 10000, MAX_BACKOFF_MS = 120000, TIMEOUT_MS = 15000, OLD_WAIT_MS = 300000;
  var QS = ''; try { QS = location.search; } catch (e) {}
  var SOLO = /[?&]solo\b/.test(QS), AUTO = /[?&]auto\b/.test(QS);
  var urlG = 0; try { var mg = /[?&]g=(4|6)\b/.exec(QS); if (mg) urlG = +mg[1]; } catch (e) {}
  var FREE_CODE = 'AAAAA', FREE_KEY = 'classlink_free', FREE = false; // 반 코드 없이 하기
  var DASH_URL = 'https://emelmusekor.github.io/english3d-l1/dashboard.html' + (urlG ? '?g=' + urlG : ''); // 선생님: 반 코드 만들기

  var endpoint = '';
  try { endpoint = String((window.CLASSLINK_CONFIG && window.CLASSLINK_CONFIG.endpoint) || '').trim(); } catch (e) {}
  try { // 시험용: 내 컴퓨터(localhost)에서만 다른 서버 주소를 받아요
    var me = /[?&]clep=([^&]+)/.exec(QS);
    if (me && /^(localhost|127\.0\.0\.1|)$/.test(location.hostname)) endpoint = decodeURIComponent(me[1]);
  } catch (e) {}
  if (endpoint && !/^https?:\/\//i.test(endpoint)) endpoint = '';

  var profile = null, queue = [], sending = false, timer = null, failCount = 0, nextTry = 0, ui = null, note = '';
  var serverOK = false, readyFns = [], active = false, begun = 0, opened = {}, opening = null;

  // ---------------------------------------------------------------- 저장소
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function validProfile(p) { return p && typeof p === 'object' && /^[A-Z0-9]{5}$/.test(String(p.code)) && p.num >= 1 && p.num <= 99 && p.nick; }
  function loadProfile() {
    var own = lsGet(PROFILE_KEY);
    if (validProfile(own) && own.src !== 'e3d') return own;
    // 영어 3D 에서 참여한 기기: 그 반·번호를 따라가요
    var found = null;
    E3D_KEYS.forEach(function (k) {
      var p = lsGet(k[0]);
      if (!validProfile(p) || (found && urlG && found.grade === urlG)) return;
      var c = { code: p.code, num: p.num, nick: String(p.nick), name: String(p.name || ''), grade: k[1], src: 'e3d' };
      if (!found || (urlG && k[1] === urlG)) found = c;
    });
    if (found) {
      if (validProfile(own) && own.code === found.code && own.num === found.num && own.grade) found.grade = own.grade; // 서버가 알려 준 학년을 이어 써요
      return found;
    }
    return validProfile(own) ? own : null;
  }
  function saveProfile() { lsSet(PROFILE_KEY, profile); }
  function saveQueue() {
    if (queue.length > QUEUE_MAX) queue = queue.slice(queue.length - QUEUE_MAX);
    lsSet(QUEUE_KEY, queue.length ? queue : null);
  }
  function setProfile(p) { profile = p; saveProfile(); }

  // ---------------------------------------------------------------- 값 다듬기
  function int(v) { var n = Math.round(Number(v)); return isFinite(n) && n >= 0 ? n : 0; }
  function cleanText(v, max) { return String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); }
  function gradeOf(v) { v = String(v == null ? '' : v).trim(); return v === '4' ? 4 : v === '6' ? 6 : 0; }

  // ---------------------------------------------------------------- 보내기
  function post(body) {
    var ctrl = null, to = null;
    try { ctrl = new AbortController(); to = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, TIMEOUT_MS); } catch (e) {}
    return fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(to); return j && typeof j === 'object' ? j : { ok: false, error: 'server' };
    }, function () { clearTimeout(to); return { ok: false, error: 'network' }; });
  }
  // 서버가 바쁘거나 깨어나는 중일 때 몇 번 더 해요 (반 전체가 한꺼번에 눌러도 흩어지게 무작위를 섞어요)
  function postRetry(body, tries, onWait) {
    var n = 0;
    function go() {
      return post(body).then(function (res) {
        var soft = res && !res.ok && (res.error === 'network' || res.error === 'busy' || res.error === 'server');
        if (soft && ++n < tries) {
          try { if (onWait) onWait(n + 1, tries); } catch (e) {}
          var d = Math.min(9000, 1500 * Math.pow(1.7, n - 1)) + Math.random() * 2000;
          return new Promise(function (ok) { setTimeout(ok, d); }).then(go);
        }
        return res;
      });
    }
    return go();
  }
  function nextBatch() {
    if (!queue.length) return null;
    var h = queue[0], items = [];
    for (var i = 0; i < queue.length && items.length < BATCH; i++) { var q = queue[i]; if (q.c === h.c && q.n === h.n && q.l === h.l) items.push(q); }
    return { items: items, body: { action: 'events', code: h.c, num: h.n, nick: h.k, lesson: h.l, events: items.map(function (q) { return q.e; }) } };
  }
  function removeItems(items) { queue = queue.filter(function (q) { return items.indexOf(q) < 0; }); saveQueue(); }
  function fixName(code, num, name) {
    name = cleanText(name, 12);
    if (!name || !profile || profile.code !== code || profile.num !== num || profile.nick === name) return;
    profile.nick = name; saveProfile(); renderBadge();
  }
  function flush(force) {
    try {
      if (!endpoint || FREE || sending || !queue.length) return;
      if (!force && Date.now() < nextTry) return;
      var b = nextBatch(); if (!b) return;
      sending = true;
      post(b.body).then(function (res) {
        sending = false;
        if (res.ok) { serverOK = true; failCount = 0; nextTry = 0; removeItems(b.items); fixName(b.body.code, b.body.num, res.fixed); if (queue.length) setTimeout(function () { flush(true); }, 300); return; }
        if (res.error === 'bad' && /단원/.test(String(res.msg || ''))) { nextTry = Date.now() + OLD_WAIT_MS; return; } // 서버가 아직 옛 버전: 기록을 지우지 않고 기기에 둬요
        if (res.error === 'noclass' || res.error === 'closed' || res.error === 'bad' || res.error === 'full' || res.error === 'grade') {
          var dead = (res.error === 'bad' || res.error === 'full') ? b.items : queue.filter(function (q) { return q.c === b.body.code; });
          removeItems(dead);
          if (profile && profile.code === b.body.code) {
            if (res.error === 'noclass') leaveClass('반이 없어졌어요. 선생님께 새 반 코드를 받아 다시 참여해 주세요.');
            if (res.error === 'closed') note = '반이 닫혀 있어서 기록은 보내지 않아요.';
          }
          return;
        }
        failCount++; nextTry = Date.now() + Math.min(MAX_BACKOFF_MS, FLUSH_MS * Math.pow(2, failCount - 1));
      });
    } catch (e) { sending = false; }
  }
  function beaconFlush() {
    try {
      if (!endpoint || FREE || !queue.length || !navigator.sendBeacon || !serverOK) return; // 새 서버가 받아 준 적이 있을 때만(옛 서버는 기록을 지우지 않게)
      for (var guard = 0; guard < 6 && queue.length; guard++) {
        var b = nextBatch(); var blob = new Blob([JSON.stringify(b.body)], { type: 'text/plain;charset=UTF-8' });
        if (!navigator.sendBeacon(endpoint, blob)) break;
        removeItems(b.items);
      }
    } catch (e) {}
  }
  function startTimer() { if (timer || !endpoint) return; timer = setInterval(function () { flush(false); }, FLUSH_MS); }

  // ---------------------------------------------------------------- 기록
  function acc(unit) { // 이 단원에서 '지금까지' 다시 맞힌 수·걸린 시간(초) — 기기에 쌓아 두고 서버에는 합계를 보내요
    var all = lsGet(ACC_KEY) || {}, k = profile.code + '|' + profile.num + '|' + GAME + '|' + unit;
    return { all: all, k: k, v: all[k] || { rv: 0, secs: 0 } };
  }
  function send(unit, e) {
    var item = { c: profile.code, n: profile.num, k: profile.nick, l: GID + unit, e: e };
    queue.push(item); saveQueue(); startTimer();
    clearTimeout(send.t); send.t = setTimeout(function () { flush(true); }, e.r ? 1000 : 2500);
  }
  function base(o, unit) {
    return { type: 'round', t: Date.now(), g: GAME, gr: int(o.grade) || (profile && profile.grade) || 0, u: unit,
      stage: Math.min(20, int(o.done)), stars: int(o.starSum), correct: int(o.learned), tries: int(o.total) };
  }
  /** 판을 끝냈을 때. unit 1~12 만 기록해요(섞기 도전 같은 단원 밖 판은 기록하지 않아요). */
  function round(o) {
    try {
      if (!endpoint || !profile || SOLO || !o) return;
      var unit = int(o.unit); if (unit < 1 || unit > 12) return;
      var a = acc(unit), secs = Math.min(3600, begun ? Math.round((Date.now() - begun) / 1000) : 0), redo = int(o.redo);
      a.v.rv += redo; a.v.secs += secs; a.all[a.k] = a.v; lsSet(ACC_KEY, a.all);
      var e = base(o, unit);
      e.r = Math.min(20, int(o.round)); e.s = Math.max(0, Math.min(3, int(o.stars))); e.secs = secs; e.rd = Math.min(999, redo);
      e.best = Math.min(99999, a.v.secs); e.rv = Math.min(9999, a.v.rv);
      send(unit, e);
    } catch (e) {}
  }
  /** 단원을 열었을 때 한 번(선생님 화면에 '들어왔어요'가 보이게). */
  function open(o) {
    try {
      if (!endpoint || !profile || SOLO || !o) return;
      var unit = int(o.unit); if (unit < 1 || unit > 12 || opened[profile.code + profile.num + unit]) return;
      opened[profile.code + profile.num + unit] = 1;
      var e = base(o, unit); e.r = 0; send(unit, e);
    } catch (e) {}
  }

  // ---------------------------------------------------------------- 화면(참여 칸)
  var CSS = [
    '#clGate{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:linear-gradient(160deg,#dff1ff,#fff3d6);font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#1d3557;overflow:auto}',
    '#clGate .clc{width:100%;max-width:440px;min-width:0;margin:auto;background:#fff;border-radius:22px;padding:22px 22px 18px;box-shadow:0 10px 30px rgba(29,53,87,.18);box-sizing:border-box}',
    '#clGate h2{margin:0 0 4px;font-size:26px;text-align:center}',
    '#clGate .cls{margin:0 0 14px;text-align:center;font-size:15px;color:#5c677d}',
    '#clGate .clr{display:flex;gap:10px;flex-wrap:wrap}',
    '#clGate label{display:flex;flex-direction:column;gap:4px;font-size:15px;flex:1 1 100px}',
    '#clGate label.clw{flex:2 1 160px}',
    '#clGate *{box-sizing:border-box}',
    '#clGate label,#clGate input,#clGate button{position:static;min-width:0;max-width:100%;margin:0;transform:none}',
    '#clGate input{font:inherit;font-size:22px;padding:9px 11px;border-radius:12px;border:2px solid #cbd5e1;color:#1d3557;width:100%;box-sizing:border-box;-webkit-user-select:text;user-select:text}',
    '#clGate input:focus{outline:none;border-color:#2a9d8f}',
    '#clGate input.clcd{text-transform:uppercase;letter-spacing:4px}',
    '#clGate .clb{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}',
    '#clGate button{border:0;border-radius:14px;padding:12px 20px;font:inherit;font-size:20px;cursor:pointer;background:#1c7a6e;color:#fff;flex:1 1 auto}',
    '#clGate button.clg{background:#e2e8f0;color:#1d3557}',
    '#clGate button:disabled{opacity:.6;cursor:wait}',
    '#clGate .clm{min-height:1.3em;margin-top:10px;font-size:15px;color:#c92a2a;text-align:center}',
    '#clGate .cla{margin-top:12px;padding:12px;border-radius:14px;background:#fff8e6;border:2px solid #f4d58d;font-size:20px;text-align:center}',
    '#clGate .cla b{color:#1c7a6e}',
    '#clGate .clh{margin-top:8px;font-size:13.5px;color:#5c677d;text-align:center}',
    '#clGate .clf{margin-top:6px;font-size:14.5px;color:#5c677d}',
    '#clGate .clt{display:block;width:fit-content;margin:4px 0 0 auto;padding:10px 0 4px;font-size:14px;color:#56627a;text-decoration:underline}',
    '.clwho{display:inline-flex;gap:6px;align-items:center;font:13px "Malgun Gothic",sans-serif;color:inherit;opacity:.85}',
    '.clwho button{background:none;border:0;padding:10px 6px;margin:-6px 0;min-height:40px;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}',
    '.clwho button.clpill{text-decoration:none;font-size:15px;margin:0;padding:8px 14px;border-radius:20px;background:rgba(255,255,255,.85);color:#1d4a9a}',
    'body.cl-known .gradeRow:not(.tabs),body.cl-known #home>.seg{display:none!important}'
  ].join('\n');

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function josa(word) { var c = String(word).charCodeAt(String(word).length - 1) - 0xAC00; if (c < 0 || c > 11171) return '(으)로'; var j = c % 28; return j === 0 || j === 8 ? '로' : '으로'; }

  function buildGate() {
    if (ui || !document.body) return;
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var gate = el('div'); gate.id = 'clGate'; gate.style.display = 'none';
    var card = el('form', 'clc'); card.setAttribute('autocomplete', 'off'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', '우리 반으로 참여');
    card.appendChild(el('h2', '', '🏫 우리 반으로 참여해요'));
    var sub = el('p', 'cls', '반 코드와 번호를 적어요'); card.appendChild(sub);
    var row = el('div', 'clr');
    function field(label, attrs, cls) {
      var l = el('label', cls || '', label), i = el('input');
      Object.keys(attrs).forEach(function (k) { i.setAttribute(k, attrs[k]); });
      l.appendChild(i); row.appendChild(l); return i;
    }
    var inCode = field('반 코드', { maxlength: '5', placeholder: 'ABCDE', class: 'clcd', autocapitalize: 'characters', spellcheck: 'false', id: 'clCode' });
    var inNum = field('번호', { type: 'number', min: '1', max: '99', inputmode: 'numeric', placeholder: '3', id: 'clNum' });
    var inNick = field('이름', { maxlength: '12', placeholder: '예: 김민수', spellcheck: 'false', id: 'clNick' }, 'clw');
    inNick.parentNode.style.display = 'none';
    card.appendChild(row);
    var btns = el('div', 'clb'), go = el('button', '', '참여'), back = el('button', 'clg', '닫기'); go.type = 'submit'; go.id = 'clGo'; back.type = 'button'; back.id = 'clBack';
    btns.appendChild(back); btns.appendChild(go); card.appendChild(btns);
    var ask = el('div', 'cla'); ask.style.display = 'none'; card.appendChild(ask);
    var msg = el('div', 'clm'); msg.setAttribute('role', 'status'); card.appendChild(msg);
    card.appendChild(el('div', 'clh', '반 코드는 선생님께 받아요.'));
    var teach = el('a', 'clt', '선생님: 반 코드 만들기'); teach.href = DASH_URL; teach.target = '_blank'; teach.rel = 'noopener'; card.appendChild(teach);
    gate.appendChild(card); document.body.appendChild(gate);
    ui = { gate: gate, sub: sub, inCode: inCode, inNum: inNum, inNick: inNick, go: go, ask: ask, msg: msg, step: 0 };
    back.onclick = closeGate;
    gate.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Escape') closeGate(); });
    gate.addEventListener('keyup', function (ev) { ev.stopPropagation(); });
    gate.addEventListener('click', function (ev) { if (ev.target === gate && !go.disabled && !inCode.value && !inNum.value) closeGate(); }); // 적던 것이 있으면 빈 곳을 눌러도 닫지 않아요

    var turn = 0; // 확인을 기다리는 동안 닫거나 다시 적으면 늦게 온 답은 버려요
    ui.cancel = function () { turn++; };
    function reset() { turn++; if (go.disabled) { go.disabled = false; go.textContent = '참여'; } ui.step = 0; inNick.parentNode.style.display = 'none'; ask.style.display = 'none'; msg.textContent = ''; }
    function freeLook() { var f = inCode.value === FREE_CODE; inNum.parentNode.style.display = f ? 'none' : ''; if (!go.disabled) go.textContent = f ? '시작' : '참여'; }
    ui.freeLook = freeLook;
    inCode.addEventListener('input', function () { var v = inCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (v !== inCode.value) inCode.value = v; reset(); freeLook(); });
    inNum.addEventListener('input', reset);
    function needName(hint) { ui.step = 1; inNick.parentNode.style.display = ''; msg.textContent = hint || '이름을 적고 「참여」를 한 번 더 눌러요.'; try { inNick.focus(); } catch (e) {} }

    function enter(code, num, nick, res) { // 참여 끝
      var g = gradeOf(res && res.grade);
      setProfile({ code: code, num: num, nick: (res && res.nick) || nick, name: cleanText(res && res.name, 20), grade: g || (profile && profile.code === code && profile.grade) || 0, src: 'own' });
      FREE = false; lsSet(FREE_KEY, null); opening = null;
      note = ''; go.disabled = false; go.textContent = '참여'; reset(); inNick.value = '';
      activate(); startTimer(); flush(true);
    }
    function startLogin(code, num, nick) {
      var my = ++turn;
      go.disabled = true; go.textContent = '확인 중…'; msg.textContent = ''; ask.style.display = 'none';
      postRetry({ action: 'login', code: code, num: num, nick: nick }, 4, function (k, t) { if (my !== turn) return; go.textContent = '연결 중… (' + k + '/' + t + ')'; msg.textContent = '서버가 바빠요. 자동으로 다시 해 봐요…'; }).then(function (res) {
        if (my !== turn) return;
        go.disabled = false; go.textContent = '참여'; msg.textContent = '';
        if (res.ok) { enter(code, num, nick, res); return; }
        if (res.error === 'network' || res.error === 'busy' || res.error === 'server') { go.textContent = '다시 눌러 참여'; msg.textContent = '연결이 안 돼요. 「다시 눌러 참여」를 눌러 봐요. 계속 안 되면 선생님께 말해요.'; return; }
        if (res.error === 'bad' || res.error === 'pin' || res.error === 'locked') { // 서버가 아직 옛 버전: 일단 참여하고 기록은 기기에 쌓아요
          enter(code, num, nick, { grade: '' }); return;
        }
        msg.textContent = res.msg || '참여하지 못했어요. 반 코드를 다시 확인해 봐요.';
      });
    }
    card.onsubmit = function (ev) {
      try { ev.preventDefault(); } catch (e) {}
      var code = inCode.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), num = parseInt(inNum.value, 10);
      if (code === FREE_CODE) { // 반 코드 없이 바로 시작 (서버에 아무것도 보내지 않아요)
        FREE = true; lsSet(FREE_KEY, 1); lsSet(PROFILE_KEY, null); profile = null; opening = null; note = ''; reset(); inCode.value = ''; freeLook(); activate(); return false;
      }
      if (code.length !== 5) { msg.textContent = '반 코드 5글자를 적어 주세요.'; return false; }
      if (!(num >= 1 && num <= 99)) { msg.textContent = '번호를 1~99 숫자로 적어 주세요.'; return false; }
      if (ui.step === 1) {
        var nick = cleanText(inNick.value, 12);
        if (!nick) { msg.textContent = '이름을 적어 주세요.'; return false; }
        startLogin(code, num, nick); return false;
      }
      var my = ++turn;
      go.disabled = true; go.textContent = '확인 중…'; msg.textContent = ''; ask.style.display = 'none';
      postRetry({ action: 'rosterGet', code: code, num: num }, 3, function () { if (my !== turn) return; msg.textContent = '서버가 바빠요. 자동으로 다시 해 봐요…'; }).then(function (res) {
        if (my !== turn) return;
        go.disabled = false; go.textContent = '참여'; msg.textContent = '';
        if (res.ok && res.nick) {
          ask.textContent = ''; ask.style.display = '';
          var q = el('div'); q.appendChild(el('b', '', num + '번 ' + res.nick)); q.appendChild(document.createTextNode(' 맞아요?')); ask.appendChild(q);
          var bs = el('div', 'clb'), y = el('button', '', '네, 맞아요'), n = el('button', 'clg', '아니에요'); y.type = 'button'; n.type = 'button'; y.id = 'clYes';
          y.onclick = function () { ask.style.display = 'none'; startLogin(code, num, res.nick); };
          n.onclick = function () { ask.style.display = 'none'; msg.textContent = '번호를 다시 확인해 봐요.'; try { inNum.focus(); inNum.select(); } catch (e) {} };
          bs.appendChild(y); bs.appendChild(n); ask.appendChild(bs);
        } else if (res.ok) needName(res.has ? '명단에 없는 번호예요. 번호가 맞으면 이름을 적고 한 번 더 「참여」를 눌러요.' : '');
        else if (res.error === 'bad') needName('');
        else if (res.error === 'network') { go.textContent = '다시 눌러 참여'; msg.textContent = '연결이 안 돼요. 다시 눌러 봐요. 계속 안 되면 선생님께 말해요.'; }
        else msg.textContent = res.msg || '참여하지 못했어요. 반 코드를 다시 확인해 봐요.';
      });
      return false;
    };
    try { var mc = /[?&]class=([A-Za-z0-9]{5})(?:&|$)/.exec(QS); if (mc && !profile) { inCode.value = mc[1].toUpperCase(); opening = { profile: null, free: FREE }; } } catch (e) {}
    renderGate();
  }
  function renderGate() {
    if (!ui) return;
    var show = !!opening && canGate();
    ui.gate.style.display = show ? 'flex' : 'none';
    ui.sub.textContent = note || '반 코드와 번호를 적어요';
    if (show) setTimeout(function () { try { if (!ui.inCode.value) ui.inCode.focus(); else ui.inNum.focus(); } catch (e) {} }, 50);
  }
  function canGate() { return !!endpoint && !SOLO && !AUTO; }
  function gated() { return false; } // 참여 칸이 게임을 막지 않아요(2026-12-16)
  function leaveClass(why) { // 반이 없어졌을 때: 이 기기에서만 하는 쪽으로 돌아가요
    setProfile(null); lsSet(PROFILE_KEY, null); FREE = true; note = why || ''; document.body && document.body.classList.remove('cl-known'); renderGate(); renderBadge();
  }
  function closeGate() { // '닫기': 참여 칸을 열기 전 상태로
    if (!opening) return;
    var o = opening; opening = null;
    if (o.profile) { profile = o.profile; FREE = false; } else { profile = null; FREE = true; }
    if (ui) { ui.cancel(); ui.go.disabled = false; ui.go.textContent = '참여'; }
    activate();
  }

  // ---------------------------------------------------------------- 시작 화면의 '내 반'
  var badges = [];
  function mount(host) {
    try {
      if (!host || !canGate()) return;
      var w = el('span', 'clwho'); w.setAttribute('data-clwho', '1'); host.appendChild(w); badges.push(w); renderBadge(w);
    } catch (e) {}
  }
  function renderBadge(w) {
    badges = badges.filter(function (b) { return b.isConnected; });
    (w ? [w] : badges).forEach(function (b) {
      if (!b || !b.isConnected) return;
      b.textContent = '';
      if (!profile) {
        var f = el('button', 'clpill', '🏫 반 코드'); f.type = 'button'; f.id = 'clOpen'; f.onclick = changeClass; b.appendChild(f);
        return;
      }
      b.appendChild(document.createTextNode('🏫 ' + profile.num + '번 ' + profile.nick + ' · '));
      var c = el('button', '', '바꾸기'); c.type = 'button'; c.onclick = changeClass; b.appendChild(c);
    });
  }
  function changeClass() { // '반 코드'·'바꾸기': 참여 칸을 열어요(닫으면 그대로)
    var keep = profile; opening = { profile: keep, free: FREE };
    if (!ui) buildGate();
    note = keep ? '반 코드와 번호를 다시 적어요' : (note || ''); renderGate();
    if (ui) { ui.inCode.value = keep ? keep.code : ''; ui.inNum.value = ''; ui.msg.textContent = ''; ui.ask.style.display = 'none'; ui.step = 0; ui.inNick.parentNode.style.display = 'none'; ui.freeLook(); }
  }

  // ---------------------------------------------------------------- 브라우저 '뒤로'
  /** 태블릿의 뒤로 가기(쓸기·단추)로 게임이 꺼지지 않게 해요. fn 은 안쪽 화면이면 한 단계 뒤로 가고 true, 첫 화면이면 false 를 돌려줘요. */
  function back(fn) {
    var armed = false;
    try { armed = !!(history.state && history.state.clBack); } catch (e) {}
    document.addEventListener('click', function () { // 누른 뒤에 넣어야 브라우저가 이 칸을 건너뛰지 않아요
      if (armed) return;
      try { history.pushState({ clBack: 1 }, ''); armed = true; } catch (e) {}
    }, true);
    window.addEventListener('popstate', function () {
      if (!armed) return;
      armed = false; var stay = false;
      try { if (opening && ui) { closeGate(); stay = true; } else stay = !!fn(); } catch (e) {}
      if (!stay) { try { history.back(); } catch (e) {} }
    });
  }

  // ---------------------------------------------------------------- 시작
  function info() { return { grade: profile && profile.grade ? profile.grade : 0, joined: !!profile, solo: !gated() }; }
  function activate() {
    active = true;
    try { document.body.classList.toggle('cl-known', !!(profile && profile.grade && (!urlG || urlG === profile.grade))); } catch (e) {}
    renderGate(); renderBadge();
    readyFns.slice().forEach(function (f) { try { f(info()); } catch (e) {} });
  }
  function ready(fn) {
    readyFns.push(fn);
    if (active || !gated()) { try { fn(info()); } catch (e) {} }
  }
  // 반이 아직 있는지·학년이 뭔지 조용히 확인해요
  function quietCheck() {
    var p = profile; if (!p || !endpoint) return;
    postRetry({ action: 'rosterGet', code: p.code, num: p.num }, 3).then(function (res) {
      if (profile !== p) return;
      if (res.ok) {
        var g = gradeOf(res.grade);
        if (res.name) p.name = cleanText(res.name, 20);
        if (g && g !== p.grade) { p.grade = g; saveProfile(); activate(); } else saveProfile();
      } else if (res.error === 'noclass') leaveClass('반이 없어졌어요. 선생님께 새 반 코드를 받아 다시 참여해 주세요.');
      else if (res.error === 'closed') note = '반이 닫혀 있어서 기록은 보내지 않아요.';
    });
  }
  function init() {
    try {
      if (!GAME) return;
      var q = lsGet(QUEUE_KEY);
      queue = Array.isArray(q) ? q.filter(function (x) { return x && x.e && x.c && x.l; }) : [];
      if (!SOLO && !AUTO && endpoint) FREE = lsGet(FREE_KEY) === 1;
      if (!SOLO && endpoint && !FREE) {
        var own = lsGet(PROFILE_KEY);
        profile = (own && own.dismissed) ? null : loadProfile();
      }
      if (!SOLO && !AUTO && endpoint && !profile) FREE = true; // 참여 전: 반 코드 없이 바로 시작(기록은 이 기기에만)
      var go = function () {
        try {
          if (canGate()) buildGate();
          if (profile) { activate(); startTimer(); setTimeout(function () { flush(true); }, 1500); quietCheck(); }
          else if (!gated()) { active = true; readyFns.slice().forEach(function (f) { try { f(info()); } catch (e) {} }); }
          else renderGate();
        } catch (e) {}
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') beaconFlush(); else flush(true); });
      window.addEventListener('pagehide', beaconFlush);
      window.addEventListener('online', function () { flush(true); });
    } catch (e) {}
  }

  window.CL = {
    ready: ready, round: round, open: open, mount: mount, back: back,
    begin: function () { begun = Date.now(); },
    grade: function () { return profile && profile.grade ? profile.grade : 0; },
    joined: function () { return !!profile; },
    gated: gated,
    profile: function () { return profile ? { code: profile.code, num: profile.num, nick: profile.nick } : null; },
    pending: function () { return queue.length; },
    flush: function () { flush(true); }
  };
  init();
})();
