// Labs: Telling Time and Money practice games (preview, Kevin 2026-11-30).
// Played on this screen: the whole class calls out answers while the teacher taps, or one student plays.
// Nothing is saved except the teacher's last picks (localStorage "tt-practice").
//   Telling Time: "What Time Is It?" (read the clock, pick 1 of 4) and "Set the Clock" (drag the hands).
//   Money:        "Count the Money" (add it up, pick 1 of 4) and "Make the Amount" (tap coins to pay).
// Five levels each. Helpers (minute numbers on the clock, coin names, a running total) can be turned off.
// Art: tools/practice-art.js. Styles: assets/practice.css (.pg-*).
(function () {
  var TT = window.TT, h = TT.h, Art = window.PracticeArt;
  if (!TT.labs || !Art) return;
  TT.labs.tab({ id: 'practice', title: 'Time and Money', order: 3, mount: mountPractice });

  var TIME_LV = [
    { step: 60, name: 'Hours', eg: '3:00' },
    { step: 30, name: 'Half Hours', eg: '3:30' },
    { step: 15, name: 'Quarter Hours', eg: '3:15' },
    { step: 5, name: '5 Minutes', eg: '3:25' },
    { step: 1, name: 'Any Minute', eg: '3:27' }
  ];
  var MONEY_LV = [
    { name: 'Pennies and Nickels', eg: 'Up to 30¢', kinds: ['nickel', 'penny'], max: 30, most: 6 },
    { name: 'Add Dimes', eg: 'Up to 60¢', kinds: ['dime', 'nickel', 'penny'], max: 60, most: 7 },
    { name: 'Add Quarters', eg: 'Up to 99¢', kinds: ['quarter', 'dime', 'nickel', 'penny'], max: 99, most: 7 },
    { name: 'Dollars and Coins', eg: 'Up to $5', kinds: ['one', 'quarter', 'dime', 'nickel', 'penny'], max: 500, most: 8, bill: true },
    { name: 'Bigger Bills', eg: 'Up to $20', kinds: ['ten', 'five', 'one', 'quarter', 'dime', 'nickel', 'penny'], max: 2000, most: 8, bill: true }
  ];
  var GAMES = {
    time: { title: 'Telling Time', color: 'var(--violet)', modes: [['read', 'What Time Is It?', 'Read the clock and pick the time.'], ['set', 'Set the Clock', 'Move the hands to match the time.']], levels: TIME_LV,
      help: 'Minute numbers around the clock' },
    money: { title: 'Money', color: 'var(--emerald)', modes: [['count', 'Count the Money', 'Add it up and pick the total.'], ['make', 'Make the Amount', 'Tap coins and bills to pay the price.']], levels: MONEY_LV,
      help: 'Coin names and a running total' }
  };
  var CHEERS = ['Yes!', 'Nice!', 'You got it!', 'Super!', 'Way to go!', 'Awesome!', 'Great job!', 'Right on!'];
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function sound(n) { if (TT.fx) TT.fx.sound(n); }

  // ---------- Questions ----------
  function timeQ(lv, last) {
    var step = TIME_LV[lv].step, t;
    do { t = rnd(12) * 60 + (step === 60 ? 0 : rnd(60 / step) * step); } while (t === last);
    return t;
  }
  function timeChoices(t, lv) {
    var step = TIME_LV[lv].step, hh = Math.floor(t / 60), mm = t % 60, out = [t];
    var ideas = [t + 60, t - 60];                                   // the hour off by one
    if (mm) ideas.push(hh * 60 + (60 - mm) % 60);                   // the minutes mirrored (3:15 vs 3:45)
    if (mm % 5 === 0 && mm) ideas.push(((mm / 5) % 12) * 60 + (hh || 12) * 5 % 60);   // the hands mixed up
    if (step < 60) ideas.push(t + step, t - step);
    ideas = TT.shuffle(ideas);
    for (var k = 2; ideas.length < 12; k++) ideas.push(t + k * Math.max(step, 5), t - k * 60);
    ideas.forEach(function (x) {
      x = ((x % 720) + 720) % 720;
      if (out.length < 4 && out.indexOf(x) < 0 && (x % 60) % Math.min(step, 60) === 0) out.push(x);
    });
    while (out.length < 4) { var y = timeQ(lv, -1); if (out.indexOf(y) < 0) out.push(y); }
    return TT.shuffle(out);
  }
  function moneyQ(lv, last) {
    var L = MONEY_LV[lv];
    for (var tries = 0; tries < 400; tries++) {
      var n = 2 + rnd(L.most - 1), items = [], sum = 0;
      for (var i = 0; i < n; i++) { var k = pick(L.kinds); items.push(k); sum += Art.MONEY[k].v; }
      if (sum > L.max || sum === last) continue;
      var bills = items.filter(function (k) { return !Art.MONEY[k].coin; }).length;
      if (L.bill && (!bills || bills === items.length)) continue;
      if (lv === 2 && items.indexOf('quarter') < 0) continue;       // the quarter level always has a quarter
      items.sort(function (a, b) { return Art.MONEY[b].v - Art.MONEY[a].v; });
      return { items: items, total: sum };
    }
    return { items: ['dime', 'penny'], total: 11 };
  }
  function moneyChoices(q, lv) {
    var L = MONEY_LV[lv], out = [q.total], vals = L.kinds.map(function (k) { return Art.MONEY[k].v; });
    var ideas = [q.items.length];                                   // counted the coins, not their worth
    vals.forEach(function (v) { ideas.push(q.total + v, q.total - v); });
    ideas.push(q.total + 10, q.total - 10, q.total + 5, q.total - 5);
    TT.shuffle(ideas).forEach(function (x) { if (out.length < 4 && x > 0 && out.indexOf(x) < 0) out.push(x); });
    for (var k = 2; out.length < 4; k++) if (out.indexOf(q.total + k) < 0) out.push(q.total + k);
    return TT.shuffle(out);
  }
  // The fewest coins and bills that make an amount (shown when a student needs help).
  function fewest(c, kinds) {
    var out = [];
    Art.ORDER.forEach(function (k) { if (kinds.indexOf(k) < 0) return; var v = Art.MONEY[k].v; while (c >= v) { out.push(k); c -= v; } });
    return out;
  }
  function listMoney(items) {
    var count = {};
    items.forEach(function (k) { count[k] = (count[k] || 0) + 1; });
    return Art.ORDER.filter(function (k) { return count[k]; }).map(function (k) { var M = Art.MONEY[k]; return count[k] + ' ' + (count[k] > 1 ? M.many : M.name); }).join(', ');
  }

  // ---------- The tab ----------
  function mountPractice(box) {
    var pickState = { game: 'time', time: { mode: 'read', lv: 1, help: true }, money: { mode: 'count', lv: 0, help: true }, len: 10 };
    try { var saved = JSON.parse(localStorage.getItem('tt-practice') || 'null'); if (saved && GAMES[saved.game]) pickState = Object.assign(pickState, saved); } catch (e) {}
    function remember() { try { localStorage.setItem('tt-practice', JSON.stringify(pickState)); } catch (e) {} }
    var run = null, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function stop() { timers.forEach(clearTimeout); timers = []; run = null; }

    // ===== Setup =====
    function setup() {
      stop(); box.textContent = '';
      var g = GAMES[pickState.game], p = pickState[pickState.game];
      function chip(text, on, fn, sub) {
        return h('button', { type: 'button', class: 'lab-chip pg-chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: fn }, text, sub ? h('small', { text: sub }) : null);
      }
      function field(label, el) { return h('div', { class: 'lab-field pg-field' }, h('span', { class: 'eyebrow', text: label }), el); }
      var games = h('div', { class: 'pg-games' }, Object.keys(GAMES).map(function (id) {
        var G = GAMES[id];
        return h('button', { type: 'button', class: 'pg-game' + (pickState.game === id ? ' on' : ''), style: '--mc:' + G.color, 'aria-pressed': pickState.game === id ? 'true' : 'false',
          onclick: function () { pickState.game = id; remember(); setup(); } },
          h('span', { class: 'pg-game-art' }, id === 'time' ? miniClock() : miniCoins()),
          h('span', { class: 'pg-game-t' }, h('b', { text: G.title }), h('span', { text: id === 'time' ? 'Read clocks and set the hands, from hours to any minute.' : 'Count coins and bills, then make amounts to pay.' })));
      }));
      var modes = h('div', { class: 'lab-modes pg-modes' }, g.modes.map(function (m) {
        return h('button', { type: 'button', class: 'lab-mode' + (p.mode === m[0] ? ' on' : ''), style: '--mc:' + g.color, onclick: function () { p.mode = m[0]; remember(); setup(); } },
          h('b', { text: m[1] }), h('span', { text: m[2] }));
      }));
      var levels = h('div', { class: 'lab-choice' }, g.levels.map(function (L, i) {
        return chip((i + 1) + '. ' + L.name, p.lv === i, function () { p.lv = i; remember(); setup(); }, L.eg);
      }));
      var helps = h('div', { class: 'lab-choice' },
        chip('Helpers On', p.help, function () { p.help = true; remember(); setup(); }, g.help),
        chip('Helpers Off', !p.help, function () { p.help = false; remember(); setup(); }, 'For a challenge'));
      var lens = h('div', { class: 'lab-choice' }, [5, 10, 15, 20].map(function (n) {
        return chip(n + ' Questions', pickState.len === n, function () { pickState.len = n; remember(); setup(); });
      }));
      box.append(h('div', { class: 'panel lab-panel pg-setup' },
        h('div', { class: 'lab-panel-head' }, h('div', null, h('h2', { text: 'Telling Time and Money' }),
          h('p', { class: 'muted', text: 'Practice games for the board. The class calls out answers and you tap, or one student plays at a time. Nothing is saved.' })),
          h('span', { class: 'pg-preview', text: 'Preview' })),
        games, field('Game', modes), field('Level', levels), field('Helpers', helps), field('Round Length', lens),
        h('div', { class: 'row pg-go' }, TT.button('Start ' + g.title, { icon: 'play', kind: 'primary big', onclick: start }))));
    }

    // ===== The game stage =====
    function start() {
      stop(); box.textContent = '';
      var game = pickState.game, p = pickState[game], G = GAMES[game];
      var mode = G.modes.filter(function (m) { return m[0] === p.mode; })[0] || G.modes[0];
      run = { game: game, mode: mode[0], lv: p.lv, help: p.help, len: pickState.len, n: 0, right: 0, streak: 0, best: 0, marks: [], last: -1, lock: false, tries: 0 };
      var r = run;

      var buddy = TT.mascot ? TT.mascot({ mood: 'wave' }) : h('span');
      var bubble = h('div', { class: 'pg-bubble', 'aria-live': 'polite' });
      var dots = h('div', { class: 'pg-dots', 'aria-hidden': 'true' });
      for (var i = 0; i < r.len; i++) dots.append(h('i'));
      var scoreN = h('b', { text: '0' });
      var streakN = h('b', { text: '0' });
      var streak = h('div', { class: 'pg-streak' }, h('span', { class: 'pg-flame', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.2-4 2.5-5 .1 1.8.9 3 2 3.5C11 8.5 11 5 12 2z"/></svg>' }), streakN, h('span', { class: 'pg-streak-t', text: 'in a row' }));
      var score = h('div', { class: 'pg-score', 'aria-label': 'Correct answers' }, h('span', { class: 'pg-star', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>' }), scoreN);
      var ask = h('h3', { class: 'pg-ask' });
      var show = h('div', { class: 'pg-show' });
      var answer = h('div', { class: 'pg-answer' });
      var main = h('div', { class: 'pg-main' }, h('div', { class: 'pg-top' }, dots, streak, score), ask, show, answer);
      var stage = h('div', { class: 'pg g-' + game }, h('div', { class: 'pg-glow a', 'aria-hidden': 'true' }), h('div', { class: 'pg-glow b', 'aria-hidden': 'true' }),
        h('div', { class: 'pg-buddy' }, bubble, buddy), main);
      var wrap = h('div', { class: 'pg-wrap' }, stage,
        h('div', { class: 'row center pg-under' },
          TT.canFullscreen ? TT.button('Full Screen', { icon: 'expand', kind: 'small', onclick: function () { TT.toggleFullscreen(wrap); } }) : null,
          TT.button('Stop the Game', { kind: 'small', onclick: function () { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); setup(); } })));
      box.append(wrap);

      var sayT = 0;
      function say(text, mood, ms) {
        bubble.textContent = text; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop', 'on');
        if (mood && buddy.mood) buddy.mood(mood, ms || 1600);
        clearTimeout(sayT); sayT = setTimeout(function () { bubble.classList.remove('on'); }, ms || 1600);
      }
      function bump(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
      function paintTop() {
        scoreN.textContent = String(r.right); streakN.textContent = String(r.streak);
        streak.classList.toggle('hot', r.streak >= 3);
        [].forEach.call(dots.children, function (d, i) { d.className = r.marks[i] || (i === r.n ? 'now' : ''); });
      }
      function burst(node) {
        if (still) return;
        for (var i = 0; i < 10; i++) {
          var b = h('i', { class: 'fd-burst cf cf-' + (i % 8) });
          b.style.setProperty('--a', (i * 36) + 'deg'); node.append(b);
          later(function (x) { x.remove(); }.bind(null, b), 900);
        }
      }
      function got() {
        if (!run) return;
        r.right++; r.streak++; r.best = Math.max(r.best, r.streak); r.marks[r.n] = 'good';
        sound('good'); paintTop(); bump(score, 'hit'); bump(show, 'good');
        if (r.streak === 3 || r.streak === 5 || r.streak === 10) { bump(streak, 'big'); burst(streak); say(r.streak + ' in a Row!', r.streak >= 5 ? 'party' : 'cheer', 1600); }
        else say(pick(CHEERS), 'cheer', 1200);
        later(next, 1300);
      }
      function missed(text) {
        if (!run) return;
        r.streak = 0; r.marks[r.n] = 'miss'; sound('bad'); paintTop(); bump(show, 'bad');
        say(text, 'think', 2400);
        later(next, 2600);
      }
      function next() {
        if (!run) return;
        if (r.marks[r.n]) r.n++;
        if (r.n >= r.len) return finish();
        r.lock = false; r.tries = 0; paintTop();
        show.textContent = ''; answer.textContent = ''; bump(show, 'in');
        if (r.game === 'time') { if (r.mode === 'read') readClock(); else setClock(); }
        else { if (r.mode === 'count') countMoney(); else makeMoney(); }
      }
      function choiceButtons(values, right, label, onPick) {
        var grid = h('div', { class: 'pg-choices' });
        values.forEach(function (v, i) {
          grid.append(h('button', { type: 'button', class: 'pg-choice c' + i, 'data-v': String(v), 'aria-label': (i + 1) + ': ' + label(v),
            onclick: function () {
              if (r.lock) return; r.lock = true;
              var ok = v === right;
              this.classList.add(ok ? 'right' : 'wrong');
              if (!ok) grid.querySelector('[data-v="' + right + '"]').classList.add('right');
              grid.classList.add('done');
              if (ok) got(); else onPick(v);
            } }, h('span', { class: 'pg-key', text: String(i + 1) }), h('b', { text: label(v) })));
        });
        r.choose = function (i) { var b = grid.children[i]; if (b) b.click(); };
        return grid;
      }

      // --- Telling Time: What Time Is It? ---
      function readClock() {
        var t = timeQ(r.lv, r.last); r.last = t;
        var clock = Art.clock({ helpers: r.help }); clock.set(t);
        ask.textContent = 'What Time Is It?';
        show.append(clock.el, r.help ? legend() : null);
        answer.append(choiceButtons(timeChoices(t, r.lv), t, Art.timeText, function () {
          missed('It’s ' + Art.timeText(t) + '. ' + hint(t));
        }));
        if (r.n === 0) say('What time does the clock say?', 'point', 2000);
      }
      function hint(t) {
        var mm = t % 60, hh = Math.floor(t / 60) || 12;
        if (!mm) return 'The long hand is on the 12.';
        if (mm === 30) return 'Half past ' + hh + '.';
        if (mm === 15) return 'Quarter past ' + hh + '.';
        if (mm === 45) return 'Quarter to ' + (hh % 12 + 1) + '.';
        return 'The short hand shows ' + hh + '.';
      }
      function legend() {
        return h('div', { class: 'pg-legend' },
          h('span', { class: 'pg-leg hour' }, h('i'), 'Short Hand: Hour'),
          h('span', { class: 'pg-leg minute' }, h('i'), 'Long Hand: Minutes'));
      }

      // --- Telling Time: Set the Clock ---
      function setClock() {
        var t = timeQ(r.lv, r.last), step = TIME_LV[r.lv].step; r.last = t;
        var clock = Art.clock({ helpers: r.help }); clock.set(0); clock.drag(true, step === 60 ? 5 : step);
        var digital = h('div', { class: 'pg-digital', text: Art.timeText(t) });
        ask.textContent = 'Set the Clock To';
        var nudge = step >= 15 ? step : 5;
        function by(d) { if (r.lock) return; clock.set(clock.get() + d, true); sound('tap'); }
        show.append(h('div', { class: 'pg-set' }, digital, clock.el), r.help ? legend() : null);
        answer.append(h('div', { class: 'pg-set-ctl' },
          h('button', { type: 'button', class: 'pg-nudge', 'aria-label': 'Back ' + nudge + ' minutes', onclick: function () { by(-nudge); } }, h('span', { html: arrow(true) }), h('small', { text: nudge === 60 ? '1 Hour' : nudge + ' Min' })),
          h('button', { type: 'button', class: 'pg-check', onclick: check }, h('span', { html: tick() }), 'Check'),
          h('button', { type: 'button', class: 'pg-nudge', 'aria-label': 'Forward ' + nudge + ' minutes', onclick: function () { by(nudge); } }, h('span', { html: arrow(false) }), h('small', { text: nudge === 60 ? '1 Hour' : nudge + ' Min' }))));
        r.nudge = by.bind(null, nudge); r.back = by.bind(null, -nudge);
        function check() {
          if (r.lock) return;
          if (clock.get() === t) { r.lock = true; digital.classList.add('right'); return got(); }
          r.tries++; sound('bad'); bump(show, 'bad');
          if (r.tries < 2) {
            var off = clock.get() % 60 === t % 60 ? 'The long hand is right. Check the short hand!' : 'Look at the long hand again.';
            say('Almost! ' + off, 'think', 2200); return;
          }
          r.lock = true; clock.drag(false); clock.set(t, true);
          missed('Here is ' + Art.timeText(t) + '. ' + hint(t));
        }
        r.check = check;
        if (r.n === 0) say('Drag the hands, or use the arrows!', 'point', 2400);
      }

      // --- Money: Count the Money ---
      function countMoney() {
        var q = moneyQ(r.lv, r.last); r.last = q.total;
        ask.textContent = 'How Much Money?';
        var pile = h('div', { class: 'pg-pile' });
        q.items.forEach(function (k, i) { var m = Art.money(k, { label: r.help }); m.style.animationDelay = (i * 60) + 'ms'; pile.append(m); });
        show.append(pile);
        answer.append(choiceButtons(moneyChoices(q, r.lv), q.total, Art.cents, function () {
          missed('It’s ' + Art.cents(q.total) + '. Start with the biggest and count up!');
        }));
        if (r.n === 0) say('Count from the biggest one!', 'point', 2000);
      }

      // --- Money: Make the Amount ---
      function makeMoney() {
        var q = moneyQ(r.lv, r.last), L = MONEY_LV[r.lv]; r.last = q.total;
        var target = q.total, inTray = [], fresh = -1;
        ask.textContent = 'Make This Amount';
        var tag = h('div', { class: 'pg-tag-price' }, h('span', { class: 'pg-hole', 'aria-hidden': 'true' }), h('b', { text: Art.cents(target) }));
        var tray = h('div', { class: 'pg-tray', 'aria-label': 'Your money' });
        var sum = h('div', { class: 'pg-sum' });
        function paintTray() {
          tray.textContent = '';
          if (!inTray.length) tray.append(h('span', { class: 'pg-tray-empty', text: 'Tap money below to add it here' }));
          inTray.forEach(function (k, i) {
            var m = Art.money(k, { label: false });
            tray.append(h('button', { type: 'button', class: 'pg-in' + (i === fresh ? ' new' : ''), 'aria-label': 'Take back the ' + Art.MONEY[k].name, onclick: function () { if (r.lock) return; inTray.splice(i, 1); fresh = -1; sound('tap'); paintTray(); } }, m));
          });
          var total = inTray.reduce(function (s, k) { return s + Art.MONEY[k].v; }, 0);
          sum.textContent = r.help ? 'You Have ' + Art.cents(total) : '';
          sum.hidden = !r.help;
        }
        var bank = h('div', { class: 'pg-bank' }, L.kinds.map(function (k) {
          return h('button', { type: 'button', class: 'pg-add', 'aria-label': 'Add a ' + Art.MONEY[k].name, onclick: function () {
            if (r.lock || inTray.length >= 24) return; inTray.push(k); inTray.sort(function (a, b) { return Art.MONEY[b].v - Art.MONEY[a].v; }); fresh = inTray.lastIndexOf(k);
            sound('coin'); paintTray();
          } }, Art.money(k, { label: r.help }));
        }));
        show.append(h('div', { class: 'pg-make' }, tag, h('div', { class: 'pg-tray-box' }, tray, sum)));
        answer.append(bank, h('div', { class: 'pg-make-ctl' },
          h('button', { type: 'button', class: 'pg-clear', onclick: function () { if (r.lock) return; inTray = []; fresh = -1; sound('tap'); paintTray(); } }, 'Start Over'),
          h('button', { type: 'button', class: 'pg-check', onclick: check }, h('span', { html: tick() }), 'Check')));
        paintTray();
        function check() {
          if (r.lock || !inTray.length) return;
          var total = inTray.reduce(function (s, k) { return s + Art.MONEY[k].v; }, 0);
          if (total === target) { r.lock = true; tag.classList.add('right'); return got(); }
          r.tries++; sound('bad'); bump(show, 'bad');
          if (r.tries < 2) { say((total < target ? 'Almost! You need a little more.' : 'Oops, that’s too much. Take some back.'), 'think', 2200); return; }
          r.lock = true; fresh = -1; inTray = fewest(target, L.kinds); paintTray(); tray.classList.add('shown');
          missed('One way: ' + listMoney(inTray) + '.');
        }
        r.check = check;
        if (r.n === 0) say('Tap the money to pay!', 'point', 2000);
      }

      // --- The end ---
      function finish() {
        var right = r.right, len = r.len, best = r.best;
        stop(); stage.classList.add('over');
        var ratio = right / len;
        var msg = ratio === 1 ? 'Perfect score!' : ratio >= 0.8 ? 'Super work!' : ratio >= 0.5 ? 'Good practice! Play again to get even more.' : 'Great try! Practice makes it easier.';
        var stars = h('div', { class: 'pg-stars' });
        for (var i = 0; i < 3; i++) stars.append(h('span', { class: 'pg-bigstar' + (ratio >= [0.3, 0.6, 0.9][i] ? ' on' : ''), style: 'animation-delay:' + (i * 0.18) + 's',
          html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>' }));
        main.textContent = '';
        main.append(h('div', { class: 'pg-done' }, h('span', { class: 'eyebrow', text: 'All Done!' }), stars,
          h('div', { class: 'pg-final' }, h('b', { text: right + ' of ' + len }), h('span', { text: 'correct' })),
          h('p', { class: 'pg-note', text: msg + (best >= 3 ? ' Best streak: ' + best + ' in a row.' : '') }),
          h('div', { class: 'row center' }, TT.button('Play Again', { icon: 'play', kind: 'primary big', onclick: start }),
            TT.button('Change the Game', { kind: 'big', onclick: function () { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); setup(); } }))));
        if (buddy.mood) buddy.mood(ratio >= 0.8 ? 'party' : 'cheer', 2600);
        if (ratio >= 0.8 && TT.celebrate) TT.celebrate(stage); else if (TT.chime) TT.chime();
      }

      next();
      later(function () { if (buddy.mood) buddy.mood('idle'); }, 2200);
    }

    function onKey(e) {
      if (!run || !box.isConnected || box.offsetParent === null && !document.fullscreenElement) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (/^[1-4]$/.test(e.key) && run.choose) { e.preventDefault(); run.choose(+e.key - 1); }
      else if (e.key === 'Enter' && run.check && run.mode !== 'read' && run.mode !== 'count') { e.preventDefault(); run.check(); }
      else if (e.key === 'ArrowRight' && run.nudge) { e.preventDefault(); run.nudge(); }
      else if (e.key === 'ArrowLeft' && run.back) { e.preventDefault(); run.back(); }
    }
    document.addEventListener('keydown', onKey);
    setup();
    return { hide: function () { stop(); document.removeEventListener('keydown', onKey); } };
  }

  // ---------- Little drawings ----------
  function miniClock() { var c = Art.clock({}); c.set(3 * 60 + 30); return c.el; }
  function miniCoins() {
    return h('span', { class: 'pg-mini-coins' }, Art.money('quarter', { label: false }), Art.money('dime', { label: false }), Art.money('penny', { label: false }));
  }
  function arrow(back) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (back ? '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>' : '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>') + '</svg>';
  }
  function tick() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'; }
})();
