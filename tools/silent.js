// Silent Math Labyrinth (Kevin, 2026-12-07): a whole-class silent game for the math block.
// Each locked gate in a big maze is a math problem; students answer without a sound (fingers or whiteboards),
// the teacher reveals the answer (the gate opens) and taps anyone who talked or got it wrong. Reach the treasure to win.
// Players come from the saved class list (TT.roster) or "No Names" mode just counts players.
// Problems come from the Fact Fluency fact maker (assets/fluency-core.js), so the levels match.
// Optional Shh Meter listens with the microphone and flashes "I Hear Talking!"; it never puts anyone out.
// Styles: assets/silent.css. Settings saved in tt:silent-math.
(function () {
  var TT = window.TT, h = TT.h, F = window.Fluency;
  var KEY = 'silent-math';
  // Kevin (2026-12-11): dungeon names for the three levels. The saved values stay 1, 2, 3 (Fact Fluency's Starter, On Level, Challenge).
  var LVN = ['Explorer', 'Adventurer', 'Hero'];
  var THINK = [[0, 'No Timer'], [5, '5 Sec'], [10, '10 Sec'], [15, '15 Sec'], [20, '20 Sec']];
  var SENS = [['low', 'Only Loud Talking'], ['mid', 'Normal'], ['high', 'Even Whispers']];
  function svg(p, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2.2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    lips: svg('<path d="M3 12c3-4 6-5 9-3 3-2 6-1 9 3-3 4-6 5-9 5s-6-1-9-5z"/><path d="M3 12h18"/><path d="M2 2l20 20" stroke-width="2.6"/>'),
    ear: svg('<path d="M6 8.5a6 6 0 0 1 12 0c0 3.500-3 4.500-3 7.500a3 3 0 0 1-6 0"/><path d="M9.500 8.500a2.500 2.500 0 0 1 5 0c0 1.500-1.500 2-1.500 3"/><path d="M2 2l20 20" stroke-width="2.6"/>'),
    hand: svg('<path d="M8 13V5.500a1.500 1.500 0 0 1 3 0V12"/><path d="M11 11.500v-8a1.500 1.500 0 0 1 3 0v8"/><path d="M14 11.500V5a1.500 1.500 0 0 1 3 0v8"/><path d="M17 9.500a1.500 1.500 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-6.300-3.900L3.500 15.600a1.500 1.500 0 0 1 2.600-1.500L8 16.500"/>'),
    shh: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M9 16c1 .8 2 1 3 1s2-.2 3-1"/>'),
    eye: svg('<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    next: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    crown: svg('<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>'),
    back: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>')
  };
  var CHEST = '<svg viewBox="-12 -12 24 22" aria-hidden="true"><circle r="10" cy="-1" fill="#FFE27A" opacity=".55"/><rect x="-8" y="-2" width="16" height="10" rx="1.6" fill="#C8742F" stroke="#1B1740" stroke-width="1.2"/>' +
    '<path d="M-8 -2v-2.600a8 5 0 0 1 16 0V-2z" fill="#E8964A" stroke="#1B1740" stroke-width="1.2"/><path d="M-8 2h16" stroke="#FFC233" stroke-width="1.4"/><rect x="-1.800" y="-3" width="3.600" height="4.400" rx=".8" fill="#FFC233" stroke="#1B1740" stroke-width="1"/></svg>';
  function sound(n) { if (TT.fx && TT.fx.sound) TT.fx.sound(n); }

  function mount(el) {
    var set = Object.assign({ op: 'mul', lv: 2, think: 10, climb: true, gates: 12, who: 'class', typed: '', meter: true, sens: 'mid', mode: 'silent', totems: 1 }, TT.load(KEY, {}) || {});
    // Mic sensitivity 1 (only loud talking) to 10 (even whispers). Older saves used three words.
    if (!(set.sensN >= 1 && set.sensN <= 10)) set.sensN = { low: 3, mid: 5, high: 8 }[set.sens] || 5;
    // Kevin (2026-12-09): Standard Mode is the same game with no sound bar and nothing moving back for noise.
    function silent() { return set.mode !== 'standard'; }
    function meterOn() { return silent() && set.meter; }
    function limit() { return -18 - set.sensN * 3; }
    if (!F || !F.okOp(set.op)) set.op = 'mul';
    function keep() { TT.save(KEY, set); }
    var LT = TT.silentLoot;
    function totOf(k) { return game && game.tot ? game.tot[k] || 0 : 0; }
    // Kevin (2026-12-09): Magic Totems. A player with a totem who would go out loses the totem instead.
    function useTotem(k) {
      if (!totOf(k)) return false;
      game.tot[k]--; game.saved.push(k); sound('chime');
      ui.saveAt = ui.saveAt || {}; ui.saveAt[k] = Date.now();
      return true;
    }
    function gemsOf(k) { return game && game.gems ? game.gems[k] || 0 : 0; }
    var stage = h('div', { class: 'ar-stage sm-stage' }, h('div', { class: 'ar-scene', 'aria-hidden': 'true' }, h('i', { class: 'a' }), h('i', { class: 'b' }), h('i', { class: 'c' })));
    var body = h('div', { class: 'sm-body' });
    stage.append(body);
    el.append(stage);
    var game = null, timer = 0, meter = null;
    // ----- Student devices (Kevin, 2026-12-07): students join at /join with a class code, like Bingo and
    // Exit Tickets (assets/bingo-live.js). This screen is the "server": it sends 'silent' with the problem,
    // students send 'sans' with their answer, and a wrong (or missing) answer puts that card out on Reveal.
    var B = window.Bingo, LB = window.Lobby;
    var lastPick = null, previews = {}, entering = null;
    var lastDone = null, conn = null, code = '', people = [], liveStatus = 'trying', onPeopleChange = null;
    function canLive() { return !!(B && B.connect && B.liveReady && B.liveReady() && LB); }
    function live() { return set.who === 'devices' && canLive(); }
    function nameOf(k) { return game && game.info && game.info[k] ? game.info[k].n : k; }
    function avOf(k, i) { return game && game.info && game.info[k] ? game.info[k].av : game.pets[i % 50]; }
    function goLive() {
      if (conn) return;
      code = B.makeCode(); people = []; liveStatus = 'trying';
      conn = B.connect({
        code: code, me: 'host-' + code, meta: { host: true },
        on: { hello: function () { sendState(); }, sans: onAns },
        onPeople: function (list) {
          people = list.filter(function (p) { return !p.host; }).map(function (p) { return { id: String(p.id).slice(0, 40), av: p.av | 0, n: LB.safeName(p.name, p.av) }; });
          // A student who joins after the game started gets a card too.
          if (game && game.info && game.playing) people.forEach(function (p) {
            if (!game.info[p.id]) { game.info[p.id] = { n: p.n, av: p.av }; game.names.push(p.id); game.tot[p.id] = +set.totems || 0; if (ui.players) { paintPlayers(); paintTop(); } }
          });
          if (onPeopleChange) onPeopleChange();
        },
        onStatus: function (st) { liveStatus = st; if (onPeopleChange) onPeopleChange(); },
        onLive: function () { sendState(); }
      });
    }
    function endLive() {
      if (!conn) return;
      conn.send('end', {}); var c = conn; setTimeout(function () { c.close(); }, 600);
      conn = null; code = ''; people = [];
    }
    window.addEventListener('pagehide', function () { endLive(); });
    function sendState() {
      if (!conn) return;
      if (!game && lastDone) { conn.send('silent', lastDone); return; }
      var m = { id: code, phase: 'wait', out: [], got: [], mode: set.mode };
      if (game && game.done) { m.phase = 'done'; m.champs = game.champs || []; m.escaped = !!game.escaped; m.out = game.out.slice(); }
      else if (game && game.playing && game.fact) {
        m.phase = game.shown ? 'reveal' : 'q'; m.qid = game.qid; m.q = game.fact.q; m.out = game.out.slice();
        m.got = Object.keys(game.ans || {}); m.gate = game.gate; m.gates = game.gates; m.gems = game.gems || {}; m.tot = game.tot || {}; m.saved = game.saved || []; m.boss = !!game.fact.boss;
        if (game.shown) m.a = game.fact.a;
      }
      conn.send('silent', m);
    }
    function onAns(m) {
      if (!game || !game.playing || game.shown || !m || typeof m.id !== 'string' || m.g !== code || m.qid !== game.qid) return;
      if (game.names.indexOf(m.id) < 0 || game.out.indexOf(m.id) >= 0) return;
      if (typeof m.v !== 'number' || m.v % 1 || m.v < 0 || m.v > 999) return;
      if (!(m.id in game.ans)) { game.ans[m.id] = m.v; sound('tap'); paintPlayers(); }
      sendState();
    }

    function pills(list, cur, pick) {
      return h('div', { class: 'sm-pills', role: 'radiogroup' }, list.map(function (o) {
        var b = h('button', { type: 'button', class: 'sm-pill' + (String(o[0]) === String(cur) ? ' on' : ''), role: 'radio', 'aria-checked': String(String(o[0]) === String(cur)) },
          h('b', { text: o[1] }), o[2] ? h('small', { text: o[2] }) : null);
        b.onclick = function () { pick(o[0]); };
        return b;
      }));
    }
    function clear() { if (entering) { entering.stop(); entering = null; } onPeopleChange = null; clearInterval(timer); timer = 0; body.textContent = ''; stage.className = 'ar-stage sm-stage'; }

    // ---------- Setup ----------
    function setup() {
      stopMeter(); clear(); game = null; endLive();
      stage.classList.add('sm-setup');
      var lists = TT.roster.lists();
      var classPick = h('select', { class: 'sm-select', 'aria-label': 'Class list' }, lists.map(function (l) {
        var o = h('option', { value: l.id, text: l.name + (l.count ? ' (' + l.count + ')' : '') }); if (l.id === TT.roster.activeId()) o.selected = true; return o;
      }));
      classPick.onchange = function () { TT.roster.select(classPick.value); setup(); };
      var present = TT.roster.present();
      var countIn = h('input', { type: 'number', min: '2', max: '40', value: String(set.count || 24), class: 'sm-count', 'aria-label': 'How many players' });
      countIn.onchange = function () { set.count = Math.max(2, Math.min(40, parseInt(countIn.value, 10) || 24)); countIn.value = set.count; keep(); };
      var typed = h('textarea', { class: 'sm-typed', rows: '5', placeholder: 'One name per line', 'aria-label': 'Player names' });
      typed.value = set.typed || '';
      typed.oninput = function () { set.typed = typed.value.slice(0, 2000); keep(); };
      var who = set.who === 'class'
        ? h('div', { class: 'sm-who' }, classPick, h('p', { class: 'sm-note' + (TT.roster.isSample() ? ' warn' : ''),
            text: TT.roster.isSample() ? 'This is a sample list. Add your class on the Name Picker page, or pick Type Names.' : present.length + ' students here today. Each one gets a player card.' }))
        : set.who === 'typed'
        ? h('div', { class: 'sm-who' }, typed, h('p', { class: 'sm-note', text: 'Type each player’s name. Each one gets a player card.' }))
        : set.who === 'devices'
        ? h('div', { class: 'sm-who' }, h('p', { class: 'sm-note', text: 'Students join at edsidekick.com/join with a class code and answer on their own device. A wrong answer puts them out automatically. You can still tap a card for talking.' }))
        : h('div', { class: 'sm-who' }, h('label', { class: 'sm-count-row' }, h('span', { text: 'How Many Players?' }), countIn),
            h('p', { class: 'sm-note', text: 'No names on the screen. Tap Out each time someone is out.' }));
      // Kevin (2026-12-09): "tidy up the game set up screen": four numbered steps, one setting per row.
      // Kevin (2026-12-11): picture tiles with a one-line hint, a dungeon archway on the left and a live map preview.
      function row(label, ctl) {
        return h('div', { class: 'sm-row' }, h('div', { class: 'sm-row-l' }, h('b', { text: label })), h('div', { class: 'sm-row-r' }, ctl));
      }
      function step(n, title, kids) {
        return h('section', { class: 'sm-step' }, h('h3', { class: 'sm-step-t' }, h('span', { class: 'sm-step-n', text: n }), h('span', { text: title })), kids);
      }
      var A = TT.silentArt;
      function ic(name, n) { return A ? A.icon(name, n) : ''; }
      // A row of picture tiles; the picked tile's hint shows under it (and pops when it was just tapped).
      function tiles(key, list, cur, pick) {
        var hint = h('p', { class: 'sm-hint' + (lastPick === key ? ' pop' : '') });
        var box = h('div', { class: 'sm-tiles', role: 'radiogroup' }, list.map(function (o) {
          var on = String(o[0]) === String(cur);
          if (on) hint.textContent = o[3] || '';
          var b = h('button', { type: 'button', class: 'sm-tile' + (on ? ' on' : ''), role: 'radio', 'aria-checked': String(on) },
            h('span', { class: 'sm-tile-ic', html: o[2] }), h('b', { text: o[1] }));
          b.onclick = function () { lastPick = key; pick(o[0]); };
          return b;
        }));
        return h('div', { class: 'sm-tilebox' }, box, hint);
      }
      var OPHINT = { add: 'Adding, like 7 + 5', sub: 'Taking away, like 12 − 4', mul: 'Times facts, like 6 × 7', div: 'Sharing, like 42 ÷ 6', mix: 'A little of everything' };
      var opName = F.opName(set.op), lvName0 = LVN[set.lv - 1] || '';
      var whoText = set.who === 'class' ? present.length + ' players from ' + (TT.roster.lists().filter(function (l) { return l.id === TT.roster.activeId(); })[0] || { name: 'your class' }).name
        : set.who === 'typed' ? typedNames().length + ' typed names' : set.who === 'devices' ? 'Students join on their devices' : (set.count || 24) + ' players, no names';
      var sum = [
        ['Players', whoText],
        ['Math', opName + ', ' + lvName0 + (set.climb ? ' (levels up)' : '')],
        ['Think Time', set.think ? set.think + ' seconds, then it reveals' : 'You reveal each answer'],
        set.who !== 'none' ? ['Magic Totems', set.totems ? set.totems + ' each' : 'None'] : null,
        ['Mode', silent() ? 'Silent' + (set.meter ? ', Shh Meter on' : ', no microphone') : 'Standard (talking is okay)']
      ].filter(Boolean);
      var G0 = +set.gates || 12;
      // The live map preview: the same kind of maze the game uses, with gem spots and the Boss Door.
      if (!previews[G0] && TT.silentMaze) { previews[G0] = TT.silentMaze({ gates: G0, mini: true, gems: true }); previews[G0].mark(G0 - 1, 'boss'); }
      var pv = previews[G0];
      var mapBox = pv ? h('div', { class: 'sm-pmap lv' + set.lv + (lastPick === 'size' || lastPick === 'lv' ? ' pop' : '') },
        h('div', { class: 'sm-pmap-map' }, pv.el),
        h('ul', { class: 'sm-pmap-key' },
          h('li', null, h('i', { class: 'k-door' }), h('span', { text: G0 + ' Doors' })),
          h('li', null, h('i', { class: 'k-gem' }), h('span', { text: G0 + ' Gems' })),
          h('li', null, h('i', { class: 'k-boss' }), h('span', { text: '1 Boss Door' })),
          h('li', null, h('i', { class: 'k-chest' }), h('span', { text: 'Treasure' })),
          h('li', { class: 'k-lv' }, h('span', { text: lvName0 + (set.climb ? ', levels up' : '') })))) : null;
      var arch = A ? A.arch({ lit: true, peek: true, open: 'ajar' }) : null;
      body.append(
        h('div', { class: 'sm-setup-grid' },
          h('div', { class: 'sm-hero' },
            h('span', { class: 'sm-badge', html: (silent() ? IC.lips : IC.hand) + '<span>' + (silent() ? 'A Silent Game' : 'A Math Game') + '</span>' }),
            h('h2', { text: silent() ? 'Silent Math Labyrinth' : 'Math Labyrinth' }),
            arch ? arch.el : null,
            h('div', { class: 'sm-sum' },
              h('h3', { text: 'Your Game' }),
              mapBox,
              h('dl', null, sum.map(function (x) { return h('div', null, h('dt', { text: x[0] }), h('dd', { text: x[1] })); })),
              h('button', { type: 'button', class: 'sm-go', onclick: start, html: IC.lips + '<span>Enter the Labyrinth</span>' }))),
          h('div', { class: 'sm-card sm-steps' },
            step('1', 'Who Is Playing?', [
              tiles('who', [['class', 'Class List', ic('list'), 'Uses your saved class list. Each student gets a card.'], ['typed', 'Type Names', ic('pencil'), 'Type the names for this game.']]
                .concat(canLive() ? [['devices', 'Student Devices', ic('tablet'), 'Students join with a class code and answer on their own device.']] : [])
                .concat([['none', 'No Names', ic('people'), 'Just count players. No names on the screen.']]), set.who, function (v) { set.who = v; keep(); setup(); }),
              who]),
            step('2', 'The Math', [
              row('Math', tiles('op', F.OPS.map(function (o) { return [o[0], o[1], '<span class="sm-op">' + o[2] + '</span>', OPHINT[o[0]]]; }), set.op, function (v) { set.op = v; keep(); setup(); })),
              row('Level', tiles('lv', F.LEVELS.map(function (l, i) { return [+l[0], LVN[i], ic('stars', i + 1), F.HINT[set.op][i]]; }), set.lv, function (v) { set.lv = v; keep(); setup(); })),
              row('Level Up', tiles('climb', [[1, 'On', ic('climb'), 'Problems get harder deeper in the dungeon.'], [0, 'Off', ic('flat'), 'Every problem stays at this level.']], set.climb ? 1 : 0, function (v) { set.climb = !!v; keep(); setup(); }))]),
            step('3', 'The Dungeon', [
              row('Size', tiles('size', [[8, 'Short', ic('doors', 1), '8 doors. A quick game.'], [12, 'Medium', ic('doors', 2), '12 doors. A good fit for most classes.'], [16, 'Long', ic('doors', 3), '16 doors. A big adventure.']], set.gates, function (v) { set.gates = v; keep(); setup(); })),
              row('Think Time', tiles('think', THINK.map(function (t) { return [t[0], t[1], t[0] ? ic('hourglass') : ic('noTimer'), t[0] ? 'Students get ' + t[0] + ' seconds, then the answer shows by itself.' : 'You press Reveal for each answer.']; }), set.think, function (v) { set.think = v; keep(); setup(); })),
              set.who !== 'none' ? row('Magic Totems', tiles('tot', [[0, 'None', ic('totems', 0), 'No saves. A wrong answer means out.'], [1, '1 Each', ic('totems', 1), 'Each student can be saved once.'], [2, '2 Each', ic('totems', 2), 'Each student can be saved two times.'], [3, '3 Each', ic('totems', 3), 'Each student can be saved three times.']], +set.totems || 0, function (v) { set.totems = v; keep(); setup(); })) : null]),
            step('4', 'Sound Rules', [
              row('Mode', tiles('mode', [['silent', 'Silent', ic('silent'), 'No talking. Noise moves the class back a door.'], ['standard', 'Standard', ic('talk'), 'No sound bar. Talking is okay.']], set.mode, function (v) { set.mode = v; keep(); setup(); })),
              silent() ? row('Shh Meter', tiles('meter', [[1, 'On', ic('mic'), 'Listens with the microphone.'], [0, 'Off', ic('micOff'), 'You press We Heard Talking when you hear it.']], set.meter ? 1 : 0, function (v) { set.meter = !!v; keep(); setup(); })) : null,
              meterOn() ? row('Mic Sensitivity', sensRow()) : null]))));
      lastPick = null;
    }
    // Mic sensitivity: a 1 to 10 slider (here and on the sound bar during the game).
    function sensWord(n) { return n <= 3 ? 'Only Loud Talking' : n <= 7 ? 'Normal Talking' : 'Even Whispers'; }
    function sensRow() {
      var out = h('b', { class: 'sm-sens-n', text: String(set.sensN) }), word = h('span', { class: 'sm-sens-word', text: sensWord(set.sensN) });
      var r = h('input', { type: 'range', min: '1', max: '10', step: '1', value: String(set.sensN), class: 'sm-sens-range', 'aria-label': 'Mic sensitivity, 1 to 10' });
      r.oninput = function () { set.sensN = +r.value; out.textContent = r.value; word.textContent = sensWord(set.sensN); keep(); };
      return h('div', { class: 'sm-sens' }, h('span', { class: 'sm-sens-end', text: 'Less' }), r, h('span', { class: 'sm-sens-end', text: 'More' }), out, word);
    }
    function rulesRow(big) {
      if (!silent()) return h('ol', { class: 'sm-rules' + (big ? ' big' : '') },
        h('li', { class: 'r1' }, h('span', { class: 'sm-rule-ic', html: IC.eye }), h('b', { text: 'Read the Problem' })),
        h('li', { class: 'r2' }, h('span', { class: 'sm-rule-ic', html: IC.hand }), h('b', { text: 'Show Your Answer' })),
        h('li', { class: 'r3' }, h('span', { class: 'sm-rule-ic', html: IC.crown }), h('b', { text: 'Open the Gate' })));
      return h('ol', { class: 'sm-rules' + (big ? ' big' : '') },
        h('li', { class: 'r1' }, h('span', { class: 'sm-rule-ic', html: IC.lips }), h('b', { text: 'No Talking' })),
        h('li', { class: 'r2' }, h('span', { class: 'sm-rule-ic', html: IC.ear }), h('b', { text: 'No Sounds' })),
        h('li', { class: 'r3' }, h('span', { class: 'sm-rule-ic', html: IC.hand }), h('b', { text: 'Show Your Answer' })));
    }

    function typedNames() {
      var seen = {};
      return String(set.typed || '').split(/\n|,/).map(function (n) { return n.replace(/\s+/g, ' ').trim().slice(0, 24); })
        .filter(function (n) { if (!n || seen[n.toLowerCase()]) return false; seen[n.toLowerCase()] = 1; return true; }).slice(0, 40);
    }

    // ---------- Start: big rules, then a quiet countdown ----------
    function start() {
      if (set.who === 'devices' && !canLive()) { set.who = 'class'; keep(); }
      if (set.who === 'devices') { lobby(); return; }
      var names = set.who === 'class' ? TT.roster.present() : set.who === 'typed' ? typedNames() : [];
      if (set.who !== 'none' && names.length < 2) { setup(); return; }
      intro(names, null);
    }
    // Waiting room for student devices: the class code, the join steps and a card for everyone who is in.
    function lobby() {
      stopMeter(); game = null; lastDone = null; goLive(); sendState();
      clear(); stage.classList.add('sm-lobby');
      var cards = h('div', { class: 'sm-cards sm-lobby-cards' });
      var count = h('b'), status = h('p', { class: 'sm-note' });
      var go = h('button', { type: 'button', class: 'sm-go', html: IC.lips + '<span>Start the Game</span>' });
      go.onclick = function () {
        if (!people.length) return;
        var info = {}, ids = people.map(function (p) { info[p.id] = { n: p.n, av: p.av }; return p.id; });
        intro(ids, info);
      };
      function paint() {
        cards.textContent = '';
        people.forEach(function (p) {
          var av = LB.avatar(p.av);
          cards.append(h('div', { class: 'sm-card-p in', style: '--c:' + av.c }, h('img', { src: '/assets/animals/' + av.k + '.webp', alt: '' }), h('span', { class: 'sm-card-name', text: p.n })));
        });
        if (!people.length) cards.append(h('p', { class: 'sm-note', text: 'Nobody has joined yet. Students type the code on their device.' }));
        count.textContent = people.length;
        go.disabled = !people.length;
        status.textContent = liveStatus === 'live' ? '' : liveStatus === 'off' ? 'Can’t reach the internet. Trying again…' : 'Connecting…';
      }
      body.append(h('div', { class: 'sm-lobby-grid' },
        h('div', { class: 'sm-lobby-join' }, joinCard(code)),
        h('div', { class: 'sm-card' },
          h('h3', null, 'Players In: ', count),
          status, cards,
          h('div', { class: 'sm-actions' }, go, h('button', { type: 'button', class: 'sm-btn small ghost', html: '<span>Back to Settings</span>', onclick: setup })))));
      onPeopleChange = paint; paint();
    }
    function joinCard(c) {
      var host = location.host.replace(/^www\./, '') || 'edsidekick.com';
      var url = location.origin + '/join?code=' + c;
      var qr = h('div', { class: 'bgo-qr', 'aria-hidden': 'true' });
      function draw() { try { var q = window.qrcode(0, 'M'); q.addData(url); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) {} }
      if (window.qrcode) draw(); else { var sc = document.createElement('script'); sc.src = '/assets/qrcode.js?v=1'; sc.onload = draw; document.head.append(sc); }
      function st(n, label, b, cls) { return h('li', { class: 'bgo-st' + (cls || '') }, h('span', { class: 'bgo-st-n', 'aria-hidden': 'true', text: n }), h('span', { class: 'bgo-st-body' }, h('span', { class: 'bgo-join-step', text: label }), b)); }
      return h('section', { class: 'bgo-join' },
        h('ol', { class: 'bgo-join-text bgo-steps' },
          st('1', 'Open the internet and type', h('span', { class: 'bgo-join-url', text: host + '/join' })),
          st('2', 'Type this code', h('span', { class: 'bgo-code', 'aria-label': 'Class code ' + c.split('').join(' ') }, c.split('').map(function (ch, i) { return h('span', { class: 'bgo-code-ch', style: '--i:' + i, text: ch }); }))),
          st('3', 'Then', h('span', { class: 'bgo-st-go', text: 'Press the big pink Join button!' }), ' bgo-st-3')),
        h('div', { class: 'bgo-qr-box' }, qr, h('div', { class: 'bgo-qr-side' }, h('span', { class: 'bgo-qr-t', text: 'Or scan with a camera' }))));
    }
    function intro(names, info) {
      lastDone = null;
      game = { tot: {}, saved: [], gems: {}, bag: 0, paid: {}, used: {}, names: names, info: info, out: [], count: set.who !== 'none' ? names.length : (set.count || 24), gone: 0, n: 0, fact: null, shown: false, qid: 0, ans: {} };
      if (set.who !== 'none') names.forEach(function (k) { game.tot[k] = +set.totems || 0; });
      game.pets = TT.shuffle(Array.from({ length: 50 }, function (x, i) { return i; }));
      if (game.count < (info ? 1 : 2)) { setup(); return; }
      if (meterOn()) startMeter();
      clear(); stage.classList.add('sm-intro');
      // Kevin (2026-12-11): a grand entrance. The torches light, the doors creak open, then 3-2-1.
      var A = TT.silentArt, arch = A ? A.arch({ lit: false }) : null;
      var ready = h('button', { type: 'button', class: 'sm-go', html: IC.lips + '<span>We’re Ready</span>' });
      var rules = h('div', { class: 'sm-intro-rules' }, h('h2', { text: silent() ? 'The Silent Rules' : 'How to Play' }), rulesRow(false), ready);
      body.append(h('div', { class: 'sm-intro-box' }, arch ? h('div', { class: 'sm-intro-arch' }, arch.el) : null, rules));
      ready.onclick = function () {
        ready.disabled = true; rules.classList.add('going');
        if (!arch) { play(); return; }
        entering = A.entrance(arch, { go: function () { entering = null; if (game && stage.classList.contains('sm-intro')) play(); } });
      };
    }

    // ---------- Play: the labyrinth ----------
    // Kevin (2026-12-07): "make it more engaging" + "a big puzzle labyrinth". Each locked gate on the maze
    // path is one problem. Reveal opens the gate and the mascot walks on. Talking (the button or the
    // Shh Meter) slides him back one gate. Problems get harder deeper in, the last two gates are Sudden
    // Death (half the think time, red stage), and a silent streak counts gates where nobody went out.
    var ui = {};
    var LINES = {
      think: ['Shh… think it, don’t say it!', 'Zip those lips!', 'Show me, don’t tell me!', 'Quiet as a mouse…', 'Brains on, voices off!'],
      show: ['Hold up your answer!', 'Fingers or whiteboards up!', 'Show me, silently!'],
      reveal: ['The gate is open!', 'Unlocked! Did you get it?', 'Click! Who had it right?'],
      out: ['Shh! You’re out!', 'Oops, that’s an out!', 'Zip! Out you go!'],
      streak: ['Silent streak! Amazing!', 'Not a peep! Wow!', 'Super silent class!'],
      back: ['Too loud! Back we go!', 'I heard talking! Back one gate.', 'Shh! The maze heard us!']
    };
    var LINES_STD = {
      think: ['Think it through!', 'You’ve got this!', 'Check your work!', 'Brains on!', 'Take your time…'],
      show: ['Show me your answer!', 'Fingers or whiteboards up!', 'Answers up!'],
      out: ['Oops, that’s an out!', 'Out this time!', 'Good try!'],
      streak: ['Gate streak! Amazing!', 'Nobody out! Wow!', 'Super math class!']
    };
    function any(a) { return a[Math.floor(Math.random() * a.length)]; }
    function say(kind, mood, ms) {
      if (!ui.bubble) return;
      var L = !silent() && LINES_STD[kind] ? LINES_STD[kind] : LINES[kind];
      ui.bubble.textContent = L ? any(L) : kind;
      ui.bubble.classList.remove('in'); void ui.bubble.offsetWidth; ui.bubble.classList.add('in');
      if (ui.mascot && mood) ui.mascot.mood(mood, ms);
    }
    function banner(text, kind) {
      var b = h('div', { class: 'sm-banner ' + (kind || ''), role: 'status' }, h('span', { text: text }));
      ui.mazeBox.append(b); sound(kind === 'sudden' || kind === 'loud' ? 'bad' : 'coin');
      setTimeout(function () { b.classList.add('out'); setTimeout(function () { b.remove(); }, 500); }, 1900);
    }
    function left() { return set.who !== 'none' ? game.names.length - game.out.length : game.count - game.gone; }
    function total() { return set.who !== 'none' ? game.names.length : game.count; }
    function lvName() { return LVN[game.lv - 1]; }
    function play() {
      clear(); stage.classList.add('sm-play');
      var G = +set.gates || 12;
      game.plan = LT ? LT.plan(G) : {};
      game.playing = true; game.gates = G; game.gate = 0; game.lv = set.lv; game.streak = 0; game.best = 0; game.outThis = 0; game.sudden = false; game.busy = true;
      // Kevin (2026-12-09): the class travels through a dungeon, one room per gate; the maze is the mini-map.
      ui.maze = TT.silentMaze({ gates: G, mini: true });
      ui.dg = TT.silentDungeon(); ui.dg.room(0, false); ui.dg.map.append(ui.maze.el);
      // Surprise rooms show a star on the mini-map; the boss gate is red.
      Object.keys(game.plan).forEach(function (k) { ui.maze.mark(+k, 'surprise'); });
      ui.maze.mark(G - 1, 'boss');
      ui.mascot = TT.mascot ? TT.mascot() : null;
      ui.bubble = h('div', { class: 'sm-bubble', 'aria-live': 'polite' });
      if (ui.mascot) ui.dg.hero.append(ui.bubble, ui.mascot);
      ui.gateN = h('b'); ui.streak = h('b'); ui.lvl = h('b');
      ui.standFill = h('span', { class: 'sm-stand-fill' }); ui.standText = h('span', { class: 'sm-stand-text' });
      ui.q = h('div', { class: 'sm-q' }); ui.a = h('div', { class: 'sm-a', 'aria-live': 'polite' });
      // Kevin (2026-12-09): a big, clear countdown. It reveals the answer by itself, then counts 5 seconds
      // of travel to the next door.
      ui.ring = h('div', { class: 'sm-ring' }); ui.ringNum = h('span'); ui.ringLbl = h('small', { class: 'sm-ring-lbl' });
      ui.ring.append(ui.ringNum, ui.ringLbl);
      ui.hear = h('div', { class: 'sm-hear', html: IC.ear + '<span>I Hear Talking!</span>', hidden: true });
      ui.bar = h('span', { class: 'sm-meter-fill' });
      ui.reveal = h('button', { type: 'button', class: 'sm-btn main', html: IC.eye + '<span>Reveal Answer</span>', onclick: reveal });
      ui.next = h('button', { type: 'button', class: 'sm-btn go', html: '<span>Go Through the Door</span>' + IC.next, onclick: nextGate });
      ui.players = h('div', { class: 'sm-players' });
      ui.card = h('div', { class: 'sm-eq' }, ui.q, h('span', { class: 'sm-eqs', text: '=' }), ui.a);
      ui.dg.plaque.append(ui.card);
      ui.dg.el.append(ui.ring, ui.hear);
      ui.mazeBox = ui.dg.el;
      var actions = h('div', { class: 'sm-actions sm-dg-actions' }, ui.reveal, ui.next);
      body.append(
        h('div', { class: 'sm-top' },
          h('div', { class: 'sm-chip' }, h('span', { text: 'Gate' }), ui.gateN),
          h('div', { class: 'sm-chip lv' }, h('span', { text: 'Level' }), ui.lvl),
          h('div', { class: 'sm-chip streak' }, h('span', { text: silent() ? 'Silent Streak' : 'Streak' }), ui.streak),
          h('div', { class: 'sm-chip gems', html: (LT ? LT.gem('#FF4D6D') : '') + '<span>Class Gems</span>' }, ui.bag = h('b', { text: '0' })),
          h('div', { class: 'sm-top-end' },
            silent() ? h('button', { type: 'button', class: 'sm-btn small loud', html: IC.ear + '<span>We Heard Talking</span>', onclick: function () { slideBack(); } }) : null,
            h('button', { type: 'button', class: 'sm-btn small', html: IC.crown + '<span>End and Crown Winners</span>', onclick: function () { finish(false); } }),
            h('button', { type: 'button', class: 'sm-btn small ghost', html: '<span>New Game</span>', onclick: setup }))),
        h('div', { class: 'sm-main' },
          h('div', { class: 'sm-left' }, ui.dg.el, actions,
            meterOn() ? h('div', { class: 'sm-meter' }, h('span', { class: 'sm-meter-ic', html: IC.mic }), h('span', { class: 'sm-meter-label', text: 'Shh Meter' }),
              h('span', { class: 'sm-meter-track' }, ui.bar, h('i', { class: 'sm-meter-line' })), ui.meterMsg = h('span', { class: 'sm-meter-msg', text: 'Allow the microphone' }),
              h('span', { class: 'sm-meter-sens', title: 'Mic sensitivity' },
                h('button', { type: 'button', class: 'sm-sens-btn', 'aria-label': 'Less sensitive', text: '−', onclick: function () { bumpSens(-1); } }),
                ui.sensN = h('b', { text: String(set.sensN) }),
                h('button', { type: 'button', class: 'sm-sens-btn', 'aria-label': 'More sensitive', text: '+', onclick: function () { bumpSens(1); } }))) : null),
          h('div', { class: 'sm-side' }, h('div', { class: 'sm-stand' }, ui.standFill, ui.standText), ui.players)));
      paintPlayers(); paintTop();
      ui.q.textContent = '?'; ui.a.textContent = '?'; ui.a.className = 'sm-a wait'; ui.reveal.hidden = true; ui.next.hidden = true; ui.ring.hidden = true;
      say(silent() ? 'Let’s go! Walk with me, silently.' : 'Let’s explore the dungeon!', 'wave', 1600);
      setTimeout(function () { if (game) ui.maze.walkTo(0, function () { game.busy = false; problem(); }); }, 900);
    }
    function bumpSens(d) { set.sensN = Math.max(1, Math.min(10, set.sensN + d)); keep(); if (ui.sensN) ui.sensN.textContent = set.sensN; }
    function paintTop() {
      ui.gateN.textContent = Math.min(game.gate + 1, ui.maze.gates) + ' of ' + ui.maze.gates;
      ui.streak.textContent = game.streak; ui.lvl.textContent = lvName(); if (ui.bag) ui.bag.textContent = game.bag;
      ui.standFill.style.width = Math.round(left() / total() * 100) + '%';
      ui.standText.textContent = left() + ' of ' + total() + ' Still Standing';
    }
    // A new problem for the gate the mascot is standing at.
    function problem() {
      if (!game) return;
      clearInterval(timer); timer = 0;
      var G = ui.maze.gates, news = '';
      var lv = set.climb ? Math.min(3, set.lv + Math.floor(game.gate * 3 / G)) : set.lv;
      if (lv !== game.lv) { game.lv = lv; news = 'level'; }
      if (!game.sudden && (game.gate >= G - 2 || (total() > 3 && left() <= 3))) { game.sudden = true; stage.classList.add('sm-sudden'); news = 'sudden'; }
      var isBoss = game.gate === G - 1 && LT;
      if (isBoss) news = 'boss';
      game.fact = isBoss ? LT.boss(set.op, game.lv) : F.next(set.op, game.lv, game.fact); game.shown = false; game.outThis = 0; game.heard = false;
      game.qid++; game.ans = {}; game.saved = []; sendState(); if (game.info) paintPlayers();
      paintTop();
      ui.q.textContent = game.fact.q; ui.q.classList.remove('in'); void ui.q.offsetWidth; ui.q.classList.add('in');
      ui.a.textContent = '?'; ui.a.className = 'sm-a wait';
      ui.reveal.hidden = false; ui.next.hidden = true;
      if (news === 'boss') { banner('Boss Door!', 'boss'); say('A guardian! Two steps to beat it!', 'point', 2600); }
      else if (news === 'sudden') { banner('Sudden Death!', 'sudden'); say('Final gates! Every answer counts!', 'point', 2400); }
      else if (news === 'level') { banner('Level Up! ' + lvName(), 'level'); say('Deeper in, harder problems!', 'cheer', 1800); }
      else if (game.streak && game.streak % 3 === 0) say('streak', 'cheer', 1800);
      else say('think', 'think');
      if (!news) sound('whoosh');
      // The boss gets extra think time; other Sudden Death gates get half.
      var t = !set.think ? 0 : isBoss ? Math.round(set.think * 1.5) : game.sudden ? Math.max(3, Math.ceil(set.think / 2)) : set.think;
      ui.ring.hidden = !t;
      if (t) countdown(t, news ? 1200 : 0, 'Answer In', function () { sound('pop'); reveal(); });
    }
    // The big ring: counts down t seconds, then calls done. Shared by the answer reveal and the travel time.
    function countdown(t, wait, label, done) {
      clearInterval(timer);
      var end = Date.now() + t * 1000 + wait, last = -1;
      ui.ring.hidden = false; ui.ringLbl.textContent = label;
      ui.ring.classList.remove('done', 'low', 'travel'); if (label !== 'Answer In') ui.ring.classList.add('travel');
      var tick = function () {
        var ms = Math.min(t * 1000, end - Date.now()), s = Math.max(0, Math.ceil(ms / 1000));
        ui.ringNum.textContent = s; ui.ring.style.setProperty('--p', Math.max(0, ms / (t * 1000)));
        ui.ring.classList.toggle('low', s <= 3);
        if (s !== last && s > 0 && s <= 3) { ui.ring.classList.remove('beat'); void ui.ring.offsetWidth; ui.ring.classList.add('beat'); }
        last = s;
        if (s <= 0) { clearInterval(timer); timer = 0; ui.ring.hidden = true; done(); }
      };
      tick(); timer = setInterval(tick, 200);
    }
    function reveal() {
      if (!game || game.shown || game.busy) return;
      clearInterval(timer); timer = 0; ui.ring.hidden = true;
      game.shown = true; game.busy = true;
      ui.reveal.hidden = true;
      // A short drum-roll wobble, then the answer bursts in and the gate unlocks.
      ui.a.className = 'sm-a wait shake'; sound('tick');
      setTimeout(function () {
        if (!game) return;
        game.busy = false;
        ui.a.textContent = game.fact.a; ui.a.className = 'sm-a in';
        ui.card.classList.remove('burst'); void ui.card.offsetWidth; ui.card.classList.add('burst');
        ui.maze.open(game.gate); ui.dg.open();
        ui.next.hidden = false;
        if (game.info) autoOut();
        var boss = !!game.fact.boss;
        if (boss) { ui.dg.quake(); ui.dg.beatBoss(); banner('Boss Beaten!', 'level'); }
        // This room's gem (the boss drops three). Collected when the class walks through the door.
        if (LT && !game.paid[game.gate]) ui.dg.gem(LT.color(game.gate), boss ? 3 : 1);
        var sur = runSurprise();
        sendState();
        ui.next.querySelector('span').textContent = game.skip ? 'Take the Shortcut' : game.gate + 1 >= ui.maze.gates ? 'Go to the Treasure' : 'Go Through the Door';
        if (!sur && !boss && !game.saved.length) say('reveal', 'cheer', 1600);
        sound('chime');
        // Kevin (2026-12-09): 5 seconds, then the class travels to the next door by itself.
        if (game) countdown(5, sur ? 900 : 0, game.gate + 1 >= ui.maze.gates ? 'Treasure In' : 'Next Door', nextGate);
      }, 900);
    }
    // A surprise behind this door (once per room): Rescue Key, Secret Shortcut or Gem Pile.
    function runSurprise() {
      var kind = game.plan && game.plan[game.gate];
      if (!kind || game.used[game.gate] || !game) return '';
      game.used[game.gate] = true;
      if (kind === 'key') {
        var back = set.who !== 'none' ? game.out.pop() : null;
        if (set.who === 'none' && game.gone > 0) { game.gone--; back = ''; }
        if (back == null && set.who !== 'none') {
          ui.dg.surprise('key'); banner('Magic Totems!', 'surprise');
          game.names.forEach(function (k) { if (game.out.indexOf(k) < 0) game.tot[k] = (game.tot[k] || 0) + 1; });
          say('Nobody is out, so everyone gets a Magic Totem!', 'party', 2600);
          paintPlayers(); sendState(); return kind;
        }
        if (back == null) kind = 'gems';
        else {
          ui.dg.surprise('key'); banner('Rescue Key!', 'surprise');
          say(back ? nameOf(back) + ' is back in!' : 'One player is back in!', 'cheer', 2400);
          paintPlayers(); paintTop(); return kind;
        }
      }
      if (kind === 'shortcut') {
        game.skip = true; ui.dg.surprise('shortcut'); banner('Secret Shortcut!', 'surprise');
        say('A shortcut! We skip the next gate!', 'cheer', 2400); return kind;
      }
      ui.dg.surprise('gems'); banner('Gem Pile! +2', 'surprise');
      award(2, false); say('A pile of gems! +2 for everyone still in!', 'party', 2400);
      return kind;
    }
    // Gems go to everyone still in; on student devices, only to players who got it right.
    function award(n, mustBeRight) {
      game.bag += n;
      if (set.who !== 'none') game.names.forEach(function (k) {
        if (game.out.indexOf(k) >= 0) return;
        if (mustBeRight && game.info && game.ans[k] !== game.fact.a) return;
        game.gems[k] = (game.gems[k] || 0) + n;
      });
      ui.newGems = true; paintPlayers(); paintTop(); sendState();
      var chip = ui.bag && ui.bag.parentNode; if (chip) { chip.classList.remove('up'); void chip.offsetWidth; chip.classList.add('up'); }
    }
    function nextGate() {
      if (!game || game.busy || !game.shown) return;
      clearInterval(timer); timer = 0; ui.ring.hidden = true;
      if (game.outThis === 0 && !game.heard) { game.streak++; game.best = Math.max(game.best, game.streak); } else game.streak = 0;
      if (LT && !game.paid[game.gate]) { game.paid[game.gate] = true; ui.dg.take(); sound('coin'); award(game.fact && game.fact.boss ? 3 : 1, true); }
      if (game.skip) { game.skip = false; game.gate++; ui.maze.open(game.gate); game.paid[game.gate] = true; }
      game.gate++; game.busy = true; ui.next.hidden = true; paintTop();
      sound('whoosh');
      // The mini-map and the dungeon walk together; the next problem waits for both.
      var final = game.gate >= ui.maze.gates, left2 = 2;
      function both() {
        if (--left2 || !game) return;
        game.busy = false;
        if (!final) { problem(); return; }
        ui.dg.openChest(); say('We found the treasure!', 'party', 2400); sound('coin');
        if (TT.confetti) TT.confetti(ui.dg.el);   // Kevin's confetti shapes in the treasure room
        setTimeout(function () { if (game) finish(true); }, 1600);
      }
      ui.q.textContent = '?'; ui.a.textContent = '?'; ui.a.className = 'sm-a wait';
      ui.maze.walkTo(game.gate, both);
      ui.dg.walk(game.gate, final ? 'final' : game.gate === ui.maze.gates - 1 ? 'boss' : false, both);
    }
    // Talking: the mascot slides back to the gate before, and that gate locks again.
    function slideBack(auto) {
      if (!silent()) return;
      if (!game || game.busy || !ui.maze) return;
      if (auto && game.heard) return;          // the Shh Meter moves him back at most once per gate
      game.heard = true; game.streak = 0; game.skip = false;
      stage.classList.add('sm-loud'); setTimeout(function () { stage.classList.remove('sm-loud'); }, 1400);
      if (game.gate === 0) { banner('Too Loud!', 'loud'); say('Shh! Let’s try that again.', 'think', 1800); paintTop(); return; }
      clearInterval(timer); timer = 0;
      game.gate--; ui.maze.lock(game.gate); game.busy = true;
      banner('Too Loud! Back One Gate', 'loud'); say('back', 'think', 1800);
      ui.reveal.hidden = true; ui.next.hidden = true;
      var left2 = 2;
      function both() { if (--left2 || !game) return; game.busy = false; problem(); }
      ui.maze.walkTo(game.gate, both);
      ui.dg.back(game.gate, game.gate === ui.maze.gates - 1 ? 'boss' : false, both);
    }
    // Student devices: everyone still in who answered wrong, or not at all, is out. If nobody got it right,
    // everyone stays in (so a hard problem never ends the game for the whole class).
    function autoOut() {
      var inNow = game.names.filter(function (k) { return game.out.indexOf(k) < 0; });
      var wrong = inNow.filter(function (k) { return game.ans[k] !== game.fact.a; });
      if (!wrong.length) { say('Everyone got it! Amazing!', 'cheer', 1800); return; }
      if (wrong.length === inNow.length) { say('Tricky one! Everyone stays in.', 'think', 2000); return; }
      var saved = wrong.filter(useTotem);
      wrong = wrong.filter(function (k) { return saved.indexOf(k) < 0; });
      wrong.forEach(function (k) { game.out.push(k); });
      game.outThis += wrong.length; if (wrong.length) sound('pop');
      // Kevin (2026-12-09): make a save impossible to miss, on the board and on the student's screen.
      ui.fresh = saved;
      if (saved.length) banner(saved.length === 1 ? 'Magic Totem Saved ' + nameOf(saved[0]) + '!' : saved.length + ' Magic Totems Used!', 'totem');
      if (!wrong.length) say(saved.length === 1 ? nameOf(saved[0]) + ' was wrong, but a Magic Totem saved them!' : saved.length + ' players were wrong, but Magic Totems saved them!', 'cheer', 2600);
      else say((wrong.length === 1 ? nameOf(wrong[0]) + ' is out.' : wrong.length + ' players are out.') + (saved.length ? ' ' + saved.length + ' saved by a totem!' : ''), 'point', 2000);
      paintPlayers(); paintTop(); checkEnd();
    }
    function putOut(btn, n) {
      if (btn.classList.contains('zip')) return;
      btn.classList.add('zip'); sound('pop'); game.outThis++;
      say(n ? n + ' is out. Shh!' : 'out', 'point', 1400);
      setTimeout(function () { if (!game) return; if (n) game.out.push(n); else game.gone++; paintPlayers(); paintTop(); checkEnd(); }, 480);
    }
    function paintPlayers() {
      ui.players.textContent = '';
      if (set.who === 'none') {
        var outBtn = h('button', { type: 'button', class: 'sm-btn out', html: IC.lips + '<span>Someone Is Out</span>' });
        outBtn.onclick = function () { if (left() > 1) putOut(outBtn, ''); };
        ui.players.append(h('div', { class: 'sm-counter' },
          h('span', { class: 'sm-counter-label', text: 'Players Still In' }),
          h('b', { class: 'sm-counter-num', text: String(left()) }),
          h('div', { class: 'sm-counter-row' }, outBtn,
            h('button', { type: 'button', class: 'sm-btn small ghost', html: IC.back + '<span>Undo</span>', onclick: function () { if (game.gone > 0) { game.gone--; paintPlayers(); paintTop(); } } }))));
        return;
      }
      var LB = window.Lobby;
      ui.players.append(
        h('p', { class: 'sm-tip', text: set.totems > 0 ? 'Tap a card to put a player out. A Magic Totem saves them first. Tap an out card to bring them back.' : 'Tap a card to put a player out. Tap again to bring them back.' }),
        h('div', { class: 'sm-cards' + (game.names.length > 16 ? ' many' : '') }, game.names.map(function (n, i) {
          var out = game.out.indexOf(n) >= 0, av = LB && LB.avatar ? LB.avatar(avOf(n, i)) : null, got = game.info && !game.shown && !out && (n in game.ans);
          var wasSaved = !out && game.saved && game.saved.indexOf(n) >= 0;
          var b = h('button', { type: 'button', class: 'sm-card-p' + (out ? ' is-out' : '') + (got ? ' got' : '') + (wasSaved ? ' saved' : '') + (ui.saveFx === n || (ui.fresh && ui.fresh.indexOf(n) >= 0) ? ' just' : ''), style: av ? '--c:' + av.c : null, 'aria-pressed': out ? 'true' : 'false' },
            av ? h('img', { src: '/assets/animals/' + av.k + '.webp', alt: '', draggable: 'false' }) : null,
            h('span', { class: 'sm-card-name', text: nameOf(n) }),
            LT ? h('span', { class: 'sm-card-gems' + (ui.newGems && !out ? ' up' : ''), 'aria-label': gemsOf(n) + ' gems', html: LT.gem(LT.color(i)) + '<b>' + gemsOf(n) + '</b>' }) : null,
            LT && (set.totems > 0 || totOf(n)) ? h('span', { class: 'sm-card-tot' + (totOf(n) ? '' : ' none') + (ui.saveFx === n ? ' used' : ''), 'aria-label': totOf(n) + ' magic totems', html: LT.totem() + '<b>' + totOf(n) + '</b>' }) : null,
            game.info ? h('i', { class: 'sm-got', 'aria-hidden': 'true', text: '✓' }) : null,
            wasSaved && LT ? h('i', { class: 'sm-saved-stamp', html: LT.totem() + '<span>Saved!</span>' }) : null,
            h('i', { class: 'sm-out-stamp', text: 'Out' }));
          b.onclick = function () {
            var at = game.out.indexOf(n);
            if (at >= 0) { game.out.splice(at, 1); game.outThis = Math.max(0, game.outThis - 1); sound('tap'); paintPlayers(); paintTop(); sendState(); return; }
            // A second tap right after a save does nothing, so one tap never turns into an out by accident.
            if (ui.saveAt && Date.now() - (ui.saveAt[n] || 0) < 2000) return;
            if (useTotem(n)) { banner('Magic Totem Saved ' + nameOf(n) + '!', 'totem'); say(nameOf(n) + ' used a Magic Totem and stays in!', 'cheer', 2200); ui.saveFx = n; paintPlayers(); sendState(); return; }
            game.out.push(n); game.outThis++; sound('pop'); say(nameOf(n) + ' is out. Shh!', 'point', 1400); sendState();
            b.classList.add('is-out', 'zap'); b.setAttribute('aria-pressed', 'true'); paintTop(); checkEnd();
          };
          return b;
        })));
      ui.newGems = false; ui.saveFx = null; ui.fresh = null;
    }
    function checkEnd() { if (left() <= 1) setTimeout(function () { finish(false); }, 450); }

    // ---------- Winners ----------
    function finish(reached) {
      if (!game) return;
      stopMeter(); clearInterval(timer); timer = 0;
      if (ui.maze) ui.maze.stop();
      var winners = set.who !== 'none' ? game.names.filter(function (n) { return game.out.indexOf(n) < 0; }) : [];
      var many = left(), gates = Math.min(game.gate, ui.maze ? ui.maze.gates : 0);
      var winNames = winners.map(nameOf);
      // Kevin (2026-12-09): a podium for the most gems. Out players keep the gems they collected.
      var ranked = set.who !== 'none' ? game.names.map(function (k, i) { return { k: k, n: nameOf(k), av: LB && LB.avatar ? avOf(k, i) : null, gems: gemsOf(k), still: game.out.indexOf(k) < 0 }; })
        .sort(function (a, b) { return b.gems - a.gems || b.still - a.still || a.n.localeCompare(b.n); }) : [];
      if (conn) { lastDone = { id: code, mode: set.mode, phase: 'done', champs: game.info ? winners : [], escaped: !!reached, out: game.out.slice(), got: [], gems: game.gems, top: ranked.slice(0, 3).filter(function (x) { return x.gems > 0; }).map(function (x) { return x.k; }) }; conn.send('silent', lastDone); }
      var g = game; game = null;
      clear(); stage.classList.add('sm-win');
      var mascot = TT.mascot ? TT.mascot() : null;
      var title = reached ? 'We Found the Treasure!' : many === 1 ? 'Last One Standing!' : many + (silent() ? ' Silent Champions!' : ' Champions!');
      var pod = LT && ranked.length && ranked[0].gems > 0 ? LT.podium(ranked) : null;
      body.append(h('div', { class: 'sm-win-box' + (pod ? ' has-pod' : '') }, h('div', { class: 'sm-win-main' },
        h('div', { class: 'sm-win-art' }, mascot ? h('div', { class: 'sm-win-buddy' }, mascot) : null, reached ? h('div', { class: 'sm-win-chest', html: CHEST }) : null),
        h('span', { class: 'sm-badge', html: IC.crown + '<span>' + (silent() ? 'Silent ' : '') + (many === 1 ? 'Champion' : 'Champions') + '</span>' }),
        h('h2', { text: title }),
        set.who !== 'none' && winners.length ? h('div', { class: 'sm-winners' + (winners.length > 8 ? ' many' : '') }, winNames.map(function (n) { return h('span', { class: 'sm-winner', text: n }); }))
          : h('p', { class: 'sm-sub', text: many + (many === 1 ? ' player' : ' players') + ' made it without a sound.' }),
        h('div', { class: 'sm-stats' },
          h('span', null, h('b', { text: gates + ' of ' + g.gates }), ' Gates Opened'),
          h('span', null, h('b', { text: String(g.best || 0) }), ' Best Silent Streak'),
          h('span', null, 'Reached ', h('b', { text: LVN[g.lv - 1] })),
          LT ? h('span', { class: 'sm-stat-gems', html: LT.gem('#FF4D6D') }, h('b', { text: String(g.bag || 0) }), ' Class Gems') : null),
        h('div', { class: 'sm-actions' },
          h('button', { type: 'button', class: 'sm-btn main', html: IC.lips + '<span>Play Again</span>', onclick: start }),
          h('button', { type: 'button', class: 'sm-btn ghost', html: '<span>Change Settings</span>', onclick: setup }))), pod));
      if (mascot) mascot.mood('party', 4000);
      TT.celebrate(stage);
    }

    // ---------- Shh Meter ----------
    function startMeter() {
      stopMeter();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      var m = meter = { raf: 0, over: 0, showing: 0 };
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (st) {
        if (meter !== m) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
        m.stream = st; m.ctx = new (window.AudioContext || window.webkitAudioContext)();
        m.an = m.ctx.createAnalyser(); m.an.fftSize = 2048; m.buf = new Float32Array(m.an.fftSize);
        m.ctx.createMediaStreamSource(st).connect(m.an);
        // Kevin (2026-12-11): the bar was jittery. Smooth the level with a quick attack and a slow release
        // (time-based, so it is the same on fast and slow screens), and move the bar with transform.
        var sdb = -70, lv = 0, last = performance.now(), hot = false, msgT = 0;
        (function frame() {
          if (meter !== m) return;
          var now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
          m.an.getFloatTimeDomainData(m.buf);
          var sum = 0; for (var i = 0; i < m.buf.length; i++) sum += m.buf[i] * m.buf[i];
          var db = 20 * Math.log10(Math.sqrt(sum / m.buf.length) || 1e-6), lim = limit();
          sdb += (db - sdb) * (1 - Math.exp(-dt / (db > sdb ? 0.08 : 0.45)));
          var p = Math.max(0, Math.min(1, (sdb + 62) / ((lim + 62) / 0.8)));
          lv += (p - lv) * (1 - Math.exp(-dt / 0.12));
          // Hot turns on past the line and off only 3 dB under it, so it doesn't flicker at the edge.
          if (!hot && sdb > lim) hot = true; else if (hot && sdb < lim - 3) hot = false;
          if (ui.meterMsg && now - msgT > 400) { var w = hot ? 'Too Loud!' : 'Nice and Quiet'; if (ui.meterMsg.textContent !== w) { ui.meterMsg.textContent = w; msgT = now; } }
          if (ui.bar && ui.bar.isConnected) { ui.bar.style.setProperty('--lv', lv.toFixed(3)); var box = ui.bar.closest('.sm-meter'); box.classList.toggle('hot', hot); box.classList.toggle('calm', !hot && lv < 0.55); }
          var nowMs = Date.now();
          if (hot) { if (!m.over) m.over = nowMs; } else m.over = 0;
          if (m.over && nowMs - m.over > 350 && ui.hear && ui.hear.isConnected) {
            if (!m.showing) slideBack(true);
            ui.hear.hidden = false; m.showing = nowMs; stage.classList.add('sm-loud');
          }
          if (m.showing && nowMs - m.showing > 1600) { m.showing = 0; if (ui.hear) ui.hear.hidden = true; stage.classList.remove('sm-loud'); }
          m.raf = requestAnimationFrame(frame);
        })();
      }).catch(function () { if (ui.meterMsg) ui.meterMsg.textContent = 'Microphone is off. Use We Heard Talking.'; });
    }
    function stopMeter() {
      var m = meter; meter = null;
      if (!m) return;
      cancelAnimationFrame(m.raf);
      if (m.stream) m.stream.getTracks().forEach(function (t) { t.stop(); });
      if (m.ctx) m.ctx.close().catch(function () {});
      stage.classList.remove('sm-loud');
    }
    // Leaving the page empties the mount; stop the timer and the microphone when that happens.
    new MutationObserver(function () { if (!stage.isConnected) { stopMeter(); clearInterval(timer); } }).observe(el, { childList: true });

    setup();
    return { stop: function () { endLive(); stopMeter(); clearInterval(timer); if (ui.maze) ui.maze.stop(); game = null; } };
  }

  // Preview in Labs first (Kevin, 2026-12-07: "test it out ... under the labs"). Owner-only like the other tabs.
  if (TT.labs && TT.labs.tab) TT.labs.tab({ id: 'silent', title: 'Silent Labyrinth', order: 5, mount: function (box) {
    var holder = h('div', { class: 'sm-lab' }); box.append(holder);
    var api = mount(holder);
    return { hide: function () { api.stop(); holder.remove(); } };
  } });
})();
