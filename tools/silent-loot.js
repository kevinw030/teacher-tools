// Loot for the Math Labyrinth (tools/silent.js). Kevin, 2026-12-09 picked three "more fun" ideas:
//  1. Room surprises behind some doors: a Rescue Key (one player who is out comes back; if nobody is out,
//     everyone still in gets a Magic Totem), a Secret Shortcut
//     (skip the next gate) or a Gem Pile (+2 gems for everyone still in).
//  2. A Boss Door before the Treasure Vault: a two-step problem guarded by a big friendly stone golem.
//  3. A gem in every room. Every player still in (on devices: who got it right) collects it; the player
//     cards show each total and the winners screen has a podium for the most gems.
// TT.silentLoot = { gem(color), color(i), plan(G), boss(op, lv), guardian(), surprise(kind), podium(list, opts) }
(function () {
  var TT = window.TT, h = TT.h, F = window.Fluency;
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  // One gem color per room look (Torch Hall, Crystal Cave, Mushroom Grotto, Frozen Hall, Lava Bridge, Jungle Temple).
  var COLORS = ['#FF4D6D', '#4DA3FF', '#2FD27A', '#B07BFF', '#FFB020', '#2FD6D0'];
  function gem(c) {
    c = c || COLORS[0];
    return '<svg class="lt-gem" viewBox="0 0 24 22" aria-hidden="true"><path d="M6 2h12l5 6-11 13L1 8z" fill="' + c + '" stroke="#1B1740" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M1 8h22M9 2 7 8l5 13 5-13-2-6" fill="none" stroke="#1B1740" stroke-width="1.1" stroke-linejoin="round" opacity=".55"/>' +
      '<path d="M7.5 4 6 7.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/></svg>';
  }
  // Which rooms hide a surprise: about one in four, never the first room, the boss room or the room before it.
  function plan(G) {
    var spots = [];
    for (var k = 1; k <= G - 3; k++) spots.push(k);
    spots = TT.shuffle(spots).slice(0, Math.max(2, Math.round(G / 4))).sort(function (a, b) { return a - b; });
    var kinds = TT.shuffle(['key', 'shortcut', 'gems', 'key', 'gems']), out = {};
    spots.forEach(function (k, i) {
      var kind = kinds[i % kinds.length];
      // A shortcut never skips the boss door.
      if (kind === 'shortcut' && k + 1 > G - 2) kind = 'gems';
      out[k] = kind;
    });
    return out;
  }
  // The boss problem: a fact plus one more step, e.g. "(6 × 7) + 5". Answers stay whole numbers 0-999.
  function boss(op, lv) {
    var o = op === 'mix' ? ['add', 'sub', 'mul', 'div'][rnd(0, 3)] : op;
    var f = F.fact(o, Math.max(2, lv)), c = rnd(2, lv >= 3 ? 12 : 9);
    var minus = f.a - c >= 0 && Math.random() < 0.45;
    return { q: '(' + f.q + ') ' + (minus ? '−' : '+') + ' ' + c, a: minus ? f.a - c : f.a + c, boss: true };
  }
  // A big friendly stone golem who guards the boss door (drawn once, not a pattern).
  function guardian() {
    return '<svg class="lt-golem" viewBox="0 0 220 260" aria-hidden="true">' +
      '<ellipse cx="110" cy="250" rx="92" ry="10" fill="#000" opacity=".3"/>' +
      '<path d="M40 150c-26 10-34 52-20 74 10 14 30 10 34-6l10-50z" fill="#7C7396" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M180 150c26 10 34 52 20 74-10 14-30 10-34-6l-10-50z" fill="#7C7396" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M52 248l4-44h40l2 44zM122 248l2-44h40l4 44z" fill="#6A6284" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M44 120c0-44 30-66 66-66s66 22 66 66v74c0 18-12 26-30 26H74c-18 0-30-8-30-26z" fill="#9C93B8" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M70 150c10 8 26 12 40 12s30-4 40-12" fill="none" stroke="#1B1740" stroke-width="5" stroke-linecap="round" opacity=".35"/>' +
      '<circle cx="110" cy="182" r="15" fill="#5BE0FF" stroke="#1B1740" stroke-width="5" class="lt-core"/>' +
      '<path d="M70 66 54 30l30 22M150 66l16-36-30 22" fill="#B7AFD0" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M64 106c10-10 26-12 36-4M120 102c10-8 26-6 36 4" fill="none" stroke="#1B1740" stroke-width="7" stroke-linecap="round"/>' +
      '<ellipse cx="84" cy="118" rx="11" ry="9" fill="#FFE27A" stroke="#1B1740" stroke-width="4" class="lt-eye"/><ellipse cx="136" cy="118" rx="11" ry="9" fill="#FFE27A" stroke="#1B1740" stroke-width="4" class="lt-eye"/>' +
      '<path d="M92 138q18 10 36 0" fill="none" stroke="#1B1740" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M146 76c8 6 12 14 12 22M60 170l10 6" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/></svg>';
  }
  var SURPRISE = {
    key: { title: 'Rescue Key!', art: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="20" cy="32" r="13" fill="#FFC233" stroke="#1B1740" stroke-width="4"/><circle cx="20" cy="32" r="5" fill="#2A2050"/><path d="M33 32h26v10M50 32v8" fill="none" stroke="#1B1740" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 32h26v10M50 32v8" fill="none" stroke="#FFC233" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    shortcut: { title: 'Secret Shortcut!', art: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M30 58V26" stroke="#1B1740" stroke-width="10" stroke-linecap="round"/><path d="M30 58V26" stroke="#B9824A" stroke-width="5" stroke-linecap="round"/><path d="M8 10h38l10 9-10 9H8z" fill="#5BE0A6" stroke="#1B1740" stroke-width="4" stroke-linejoin="round"/><path d="M18 19h20m-6-5 6 5-6 5" fill="none" stroke="#1B1740" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    gems: { title: 'Gem Pile!', art: '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(4 26) scale(1.3)">' + gem('#4DA3FF').replace(/<\/?svg[^>]*>/g, '') + '</g><g transform="translate(30 30) scale(1.3)">' + gem('#2FD27A').replace(/<\/?svg[^>]*>/g, '') + '</g><g transform="translate(16 6) scale(1.5)">' + gem('#FF4D6D').replace(/<\/?svg[^>]*>/g, '') + '</g></svg>' }
  };
  function surprise(kind) { return SURPRISE[kind] || SURPRISE.gems; }
  // The winners podium. list: [{ n: name, av: animal index or null, gems }], highest first. Shows 2nd, 1st, 3rd.
  function podium(list) {
    var LB = window.Lobby, top = list.slice(0, 3), order = [1, 0, 2];
    // Players who tie share a place.
    var place = [], p = 0;
    list.forEach(function (x, i) { if (i && x.gems < list[i - 1].gems) p = i; place.push(p + 1); });
    var steps = h('div', { class: 'lt-podium' }, order.filter(function (i) { return top[i]; }).map(function (i) {
      var x = top[i], av = LB && LB.avatar && x.av != null ? LB.avatar(x.av) : null, pl = place[i];
      return h('div', { class: 'lt-step p' + pl + ' s' + (i + 1), style: av ? '--c:' + av.c : null },
        h('div', { class: 'lt-who' },
          av ? h('img', { src: '/assets/animals/' + av.k + '.webp', alt: '', draggable: 'false' }) : null,
          h('span', { class: 'lt-name', text: x.n }),
          h('span', { class: 'lt-count', html: gem(COLORS[i % COLORS.length]) + '<b>' + x.gems + '</b>' })),
        h('div', { class: 'lt-block' }, h('span', { text: pl === 1 ? '1st' : pl === 2 ? '2nd' : '3rd' })));
    }));
    var rest = list.slice(3);
    return h('div', { class: 'lt-podium-box' },
      h('h3', { class: 'lt-podium-t', html: gem('#FF4D6D') + '<span>Most Gems</span>' }),
      steps,
      rest.length ? h('div', { class: 'lt-rest' }, rest.map(function (x, j) {
        return h('span', { class: 'lt-rest-p' }, h('b', { text: (place[j + 3]) + '.' }), h('span', { text: x.n }), h('span', { class: 'lt-rest-g', html: gem('#4DA3FF') + x.gems }));
      })) : null);
  }
  // Kevin (2026-12-09): a Magic Totem saves a player from going out once.
  function totem() {
    return '<svg class="lt-totem" viewBox="0 0 20 26" aria-hidden="true"><path d="M3 4.500 10 1l7 3.500" fill="#FFC233" stroke="#1B1740" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<rect x="4" y="4" width="12" height="9" rx="2.200" fill="#2FD27A" stroke="#1B1740" stroke-width="1.4"/><circle cx="7.600" cy="8" r="1.300" fill="#1B1740"/><circle cx="12.400" cy="8" r="1.300" fill="#1B1740"/><path d="M8 10.800h4" stroke="#1B1740" stroke-width="1.200" stroke-linecap="round"/>' +
      '<rect x="4.600" y="13" width="10.800" height="8" rx="2" fill="#B07BFF" stroke="#1B1740" stroke-width="1.4"/><path d="M7 16.200l1.500 1.500L10 16.200l1.500 1.500 1.500-1.500" fill="none" stroke="#fff" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M5.500 21h9l1.500 3.500H4z" fill="#C8742F" stroke="#1B1740" stroke-width="1.4" stroke-linejoin="round"/><path d="M1 8.500 4 7.500M19 8.500 16 7.500" stroke="#FFC233" stroke-width="1.600" stroke-linecap="round"/></svg>';
  }
  TT.silentLoot = { totem: totem, gem: gem, color: function (i) { return COLORS[i % COLORS.length]; }, plan: plan, boss: boss, guardian: guardian, surprise: surprise, podium: podium };
})();
