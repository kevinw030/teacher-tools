// Silent Math Labyrinth on a student's own device (the /join page). Kevin, 2026-12-07: "allow students to
// join the game with a class code like the other games". The teacher's screen (tools/silent.js) runs the
// game and sends 'silent' { id, phase: 'wait' | 'q' | 'reveal' | 'done', qid, q, a (on reveal), out: [ids],
// got: [ids it has an answer from], gate, gates, champs: [ids] (on done) }.
// This screen shows one big problem and a big number pad; the answer goes back as 'sans' { id, g, qid, v }.
// Built for the youngest players: nothing to tap but numbers, Erase and Lock In. Nothing is saved.
(function () {
  var TT = window.TT = window.TT || {};
  var cx = null, cur = null, view = '', typed = '', sent = null, sendT = 0;

  function valid(m) {
    return m && typeof m.id === 'string' && ['wait', 'q', 'reveal', 'done'].indexOf(m.phase) >= 0 && (m.phase !== 'q' || typeof m.q === 'string');
  }
  function isOut() { return !!(cur && Array.isArray(cur.out) && cur.out.indexOf(cx.me.id) >= 0); }
  function on(m, ctx) {
    cx = ctx;
    if (!valid(m)) return;
    var newQ = !cur || cur.qid !== m.qid || cur.id !== m.id;
    cur = m;
    if (newQ) { typed = ''; if (!sent || sent.qid !== m.qid || sent.g !== m.id) { sent = null; clearTimeout(sendT); } }
    if (sent && Array.isArray(m.got) && m.got.indexOf(cx.me.id) >= 0 && !sent.ok) { sent.ok = true; clearTimeout(sendT); }
    if (m.phase === 'wait') return paint('wait', paintWait);
    if (m.phase === 'done') return paint('done', paintDone);
    if (isOut()) return paint('out', paintOut);
    if (m.phase === 'reveal') return paint('reveal', paintReveal);
    if (sent) return paint('sent' + (sent.ok ? 1 : 0), paintSent);
    paint('ask', paintAsk);
  }
  function paint(v, fn) { var k = v + ':' + (cur && cur.id) + ':' + (cur && cur.qid) + ':' + myGems() + ':' + myTot() + ':' + (wasSaved() ? 1 : 0); if (k === view) return; view = k; fn(); }
  function card(cls, kids) {
    cx.root.textContent = '';
    cx.root.className = 'join-main is-ticket is-silent';
    var c = cx.h('div', { class: 'join-card js-card ' + cls });
    kids.forEach(function (k) { if (k) c.append(k); });
    cx.root.append(c);
    return c;
  }
  function mascot(mood) {
    var m = TT.mascot ? TT.mascot({ mood: mood }) : null;
    if (m && mood !== 'think') setTimeout(function () { m.mood('idle'); }, 2600);
    return m ? cx.h('div', { class: 'join-mascot small', 'aria-hidden': 'true' }, m) : null;
  }
  var SHH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c3-4 6-5 9-3 3-2 6-1 9 3-3 4-6 5-9 5s-6-1-9-5z"/><path d="M3 12h18"/><path d="M2 2l20 20" stroke-width="2.6"/></svg>';
  function shh(text) { var h = cx.h; if (cur && cur.mode === 'standard') return null; return h('p', { class: 'js-shh' }, h('span', { html: SHH }), h('span', { text: text || 'No talking!' })); }
  // Kevin (2026-12-09): every room has a gem; each player sees their own total.
  function myGems() { var g = cur && cur.gems && cx && cx.me ? cur.gems[cx.me.id] : 0; return typeof g === 'number' && g >= 0 && g < 1000 ? Math.floor(g) : 0; }
  function myTot() { var g = cur && cur.tot && cx && cx.me ? cur.tot[cx.me.id] : 0; return typeof g === 'number' && g >= 0 && g < 100 ? Math.floor(g) : 0; }
  function wasSaved() { return !!(cur && Array.isArray(cur.saved) && cx && cx.me && cur.saved.indexOf(cx.me.id) >= 0); }
  var TOTEM = '<svg viewBox="0 0 20 26" aria-hidden="true"><path d="M3 4.5 10 1l7 3.5" fill="#FFC233" stroke="#1B1740" stroke-width="1.4" stroke-linejoin="round"/><rect x="4" y="4" width="12" height="9" rx="2.2" fill="#2FD27A" stroke="#1B1740" stroke-width="1.4"/><circle cx="7.6" cy="8" r="1.3" fill="#1B1740"/><circle cx="12.4" cy="8" r="1.3" fill="#1B1740"/><rect x="4.6" y="13" width="10.8" height="8" rx="2" fill="#B07BFF" stroke="#1B1740" stroke-width="1.4"/><path d="M5.5 21h9l1.5 3.5H4z" fill="#C8742F" stroke="#1B1740" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  var GEM = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M6 2h12l5 6-11 13L1 8z" fill="#FF4D6D" stroke="#1B1740" stroke-width="1.6" stroke-linejoin="round"/><path d="M1 8h22M9 2 7 8l5 13 5-13-2-6" fill="none" stroke="#1B1740" stroke-width="1.1" opacity=".55"/></svg>';
  function gateTag() {
    if (!cur || !cur.gates) return null;
    var h = cx.h;
    return h('div', { class: 'js-tags' },
      h('p', { class: 'join-call-n jt-tag' + (cur.boss ? ' js-boss' : ''), text: cur.boss ? 'Boss Door!' : 'Gate ' + Math.min(cur.gate + 1, cur.gates) + ' of ' + cur.gates }),
      h('p', { class: 'join-call-n jt-tag js-gems', html: GEM + '<b>' + myGems() + '</b>' }),
      cur.tot && (myTot() || cur.tot[cx.me.id] === 0) ? h('p', { class: 'join-call-n jt-tag js-gems js-tot', html: TOTEM + '<b>' + myTot() + '</b>' }) : null);
  }

  function paintWait() {
    var h = cx.h;
    card('js-wait', [mascot('think'), cx.who(),
      h('h1', { text: 'You’re In!' }),
      h('p', { class: 'join-lead', text: cur.mode === 'standard' ? 'Math Labyrinth' : 'Silent Math Labyrinth' }),
      shh('Remember: no talking!'),
      h('div', { class: 'join-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('p', { class: 'join-help', text: 'Wait for your teacher to start.' })]);
  }
  function paintAsk() {
    var h = cx.h;
    var ans = h('div', { class: 'js-ans empty', text: '?' });
    var lock = h('button', { type: 'button', class: 'btn primary big js-lock', disabled: true, onclick: function () { press('ok'); } }, 'Lock In');
    function show() { ans.textContent = typed || '?'; ans.classList.toggle('empty', !typed); lock.disabled = !typed; }
    var pad = h('div', { class: 'js-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map(function (k) {
      return h('button', { type: 'button', class: 'js-key' + (k === 'del' ? ' del' : ''), 'aria-label': k === 'del' ? 'Erase' : k, onclick: function () { press(k); } }, k === 'del' ? 'Erase' : k);
    }));
    function press(k) {
      if (!cur || cur.phase !== 'q' || sent) return;
      if (k === 'del') typed = typed.slice(0, -1);
      else if (k === 'ok') { if (!typed) return; sent = { g: cur.id, qid: cur.qid, v: +typed, ok: false }; send(0); paint('sent0', paintSent); return; }
      else if (typed.length < 3) typed += k;
      cx.beep(520, 0.04, 'sine', 0.025);
      show();
    }
    current = press;
    card('js-ask', [cx.who(), gateTag(),
      h('div', { class: 'js-q' }, h('span', { text: cur.q }), h('span', { class: 'js-eq', text: '=' }), ans),
      pad, lock, shh()]);
  }
  var current = null;
  function send(n) {
    clearTimeout(sendT);
    if (!sent || sent.ok || !cx.conn) return;
    cx.conn.send('sans', { id: cx.me.id, g: sent.g, qid: sent.qid, v: sent.v });
    if (n < 8) sendT = setTimeout(function () { send(n + 1); }, 2000);
  }
  function paintSent() {
    var h = cx.h;
    card('js-sent', [mascot('think'), cx.who(), gateTag(),
      h('h1', { text: 'Locked In!' }),
      h('div', { class: 'js-mine' }, h('span', { text: 'Your Answer' }), h('b', { text: String(sent.v) })),
      sent.ok ? null : h('p', { class: 'jf-sent wait' }, h('span', { class: 'join-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), 'Sending…'),
      shh('Shh… wait for the gate to open.')]);
  }
  function paintReveal() {
    var h = cx.h, mine = sent && sent.qid === cur.qid ? sent.v : null, right = mine === cur.a, saved = !right && wasSaved();
    if (saved) {
      // Kevin (2026-12-09): students must see that the answer was wrong AND that their totem saved them.
      var left = myTot();
      card('js-reveal js-saved', [gateTag(),
        h('div', { class: 'js-wrong' }, h('span', { class: 'js-x', 'aria-hidden': 'true', text: '✕' }), h('span', { text: mine == null ? 'No Answer This Time' : 'Oops! That Was Wrong' })),
        h('div', { class: 'js-q small' }, h('span', { text: cur.q }), h('span', { class: 'js-eq', text: '=' }), h('b', { class: 'js-right', text: String(cur.a) })),
        h('div', { class: 'js-totem-big', html: TOTEM }),
        h('h1', { text: 'Your Magic Totem Saved You!' }),
        h('p', { class: 'js-keep', text: 'You are still in. Keep playing!' }),
        h('p', { class: 'js-left', html: TOTEM + '<span>' + (left === 0 ? 'No Magic Totems left' : left === 1 ? '1 Magic Totem left' : left + ' Magic Totems left') + '</span>' })]);
      cx.beep(660, 0.18, 'triangle', 0.07); return;
    }
    card('js-reveal ' + (right ? 'good' : 'bad'), [mascot(right ? 'cheer' : 'think'), gateTag(),
      h('div', { class: 'js-q small' }, h('span', { text: cur.q }), h('span', { class: 'js-eq', text: '=' }), h('b', { class: 'js-right', text: String(cur.a) })),
      h('h1', { text: right ? 'You Got It!' : 'Still In!' }),
      h('p', { class: 'join-lead', text: right ? (cur.mode === 'standard' ? 'The gate is open!' : 'The gate is open. Stay silent!') : 'Your teacher is checking.' }),
      shh()]);
    if (right) cx.beep(784, 0.18, 'triangle', 0.07);
  }
  function paintOut() {
    var h = cx.h;
    card('js-out', [mascot('think'), cx.who(),
      h('div', { class: 'js-out-stamp', text: 'Out' }),
      h('h1', { text: 'You’re Out This Time' }),
      cur && cur.a != null && cur.phase === 'reveal' ? h('p', { class: 'join-lead', text: 'The answer was ' + cur.a + '.' }) : null,
      h('p', { class: 'join-lead', text: cur.mode === 'standard' ? 'Cheer on your class!' : 'Stay silent and cheer on your class with a thumbs up!' })]);
  }
  function paintDone() {
    var h = cx.h, champ = Array.isArray(cur.champs) && cur.champs.indexOf(cx.me.id) >= 0;
    var place = Array.isArray(cur.top) ? cur.top.indexOf(cx.me.id) : -1, g = myGems();
    if (place >= 0) champ = true;
    card('js-done', [mascot(champ ? 'cheer' : 'wave'), cx.who(),
      h('h1', { text: place >= 0 ? ['1st', '2nd', '3rd'][place] + ' Place for Gems!' : champ ? (cur.mode === 'standard' ? 'Champion!' : 'Silent Champion!') : 'Game Over' }),
      h('div', { class: 'js-mine js-gem-total' }, h('span', { text: 'Your Gems' }), h('b', { html: GEM + g })),
      h('p', { class: 'join-lead', text: champ ? (cur.escaped ? 'You made it to the treasure!' : 'You were one of the last ones standing!') : 'Great try! Stay here for the next game.' })]);
    if (champ) { if (cx.cheer) cx.cheer(); if (TT.confetti) TT.confetti(document.body); }
  }

  document.addEventListener('keydown', function (e) {
    if (!current || !cur || cur.phase !== 'q' || sent || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); current(e.key); }
    else if (e.key === 'Enter') { e.preventDefault(); current('ok'); }
    else if (e.key === 'Backspace') { e.preventDefault(); current('del'); }
  });

  window.JoinSilent = { on: on, stop: function () { clearTimeout(sendT); cur = null; sent = null; typed = ''; view = ''; current = null; }, active: function () { return !!cur; } };
})();
