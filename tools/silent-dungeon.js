// The dungeon view for the Math Labyrinth (tools/silent.js). Kevin, 2026-12-09: "feel like you're going
// through a neat dungeon of sorts with the labyrinth map as a mini-map guide". Each gate is a room: a
// stone corridor drawn in one-point perspective with flickering torches, a big arched door at the end and
// the math problem on a plaque on the door. Reveal swings the door open; walking zooms into the next room.
// Rooms cycle through six looks (no repeated icon patterns; every decoration is drawn once), and the last
// room is the treasure vault.
// var dg = TT.silentDungeon(); box.append(dg.el); dg.hero.append(mascot); dg.map.append(miniMap);
// dg.room(i, kind) shows room i at once (kind: false, 'boss' or 'final'); dg.open(); dg.walk(i, kind, done); dg.back(i, kind, done);
// dg.gem(color, n) / dg.take(); dg.surprise(kind); dg.beatBoss() (tools/silent-loot.js).
(function () {
  var TT = window.TT, h = TT.h;
  var THEMES = [
    { id: 'torch', name: 'Torch Hall', wall: ['#5B4A8E', '#3A2E66'], floor: ['#6E5A9E', '#2E2452'], ceil: '#231B42', glow: '#FFB347', door: ['#B26B3A', '#8A4D26'] },
    { id: 'crystal', name: 'Crystal Cave', wall: ['#2F5E8C', '#1C3A62'], floor: ['#3F7AA8', '#183052'], ceil: '#13244A', glow: '#7CF0FF', door: ['#7A5BC8', '#5A3FA0'] },
    { id: 'mushroom', name: 'Mushroom Grotto', wall: ['#3E6B4A', '#24452F'], floor: ['#4F8A5C', '#1F3A28'], ceil: '#18301F', glow: '#C6FF7A', door: ['#A0663A', '#7A4A26'] },
    { id: 'ice', name: 'Frozen Hall', wall: ['#6FA8D6', '#3D74A8'], floor: ['#A9D6F2', '#4C84B4'], ceil: '#2C5A88', glow: '#E8FBFF', door: ['#5C8FC8', '#3E6CA0'] },
    { id: 'lava', name: 'Lava Bridge', wall: ['#7A3A3A', '#4A1F24'], floor: ['#3A2026', '#1E1014'], ceil: '#2A1216', glow: '#FF7A3D', door: ['#5A4A5E', '#3A2E40'] },
    { id: 'vine', name: 'Jungle Temple', wall: ['#8A7A4A', '#5A4E2C'], floor: ['#6E8A4A', '#34482A'], ceil: '#2A3420', glow: '#FFE27A', door: ['#4F8A6A', '#2F6A4A'] }
  ];
  var BOSS = { id: 'boss', name: 'Boss Door', wall: ['#4A2A5E', '#2A1638'], floor: ['#5A3A6E', '#1E1028'], ceil: '#180C22', glow: '#FF6BD6', door: ['#6A2A3A', '#4A1A28'] };
  var VAULT = { id: 'vault', name: 'Treasure Vault', wall: ['#C8962E', '#8A5E14'], floor: ['#E2B64A', '#8A5E14'], ceil: '#5A3A0A', glow: '#FFF2B0', door: ['#C8962E', '#8A5E14'] };
  TT.DUNGEON_ROOMS = THEMES;

  function rnd(seed) { var x = Math.sin(seed * 999) * 10000; return x - Math.floor(x); }
  // Gate cells are 1600 x 900. The far opening is x 560-1040, y 170-760.
  function roomSvg(t, i) {
    var g = 'dg' + i + t.id;
    var s = '<svg class="dg-room" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
      '<linearGradient id="' + g + 'w" x1="0" x2="1"><stop offset="0" stop-color="' + t.wall[1] + '"/><stop offset="1" stop-color="' + t.wall[0] + '"/></linearGradient>' +
      '<linearGradient id="' + g + 'r" x1="1" x2="0"><stop offset="0" stop-color="' + t.wall[1] + '"/><stop offset="1" stop-color="' + t.wall[0] + '"/></linearGradient>' +
      '<linearGradient id="' + g + 'f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + t.floor[0] + '"/><stop offset="1" stop-color="' + t.floor[1] + '"/></linearGradient>' +
      '<radialGradient id="' + g + 'g"><stop offset="0" stop-color="' + t.glow + '" stop-opacity=".55"/><stop offset="1" stop-color="' + t.glow + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="1600" height="900" fill="' + t.ceil + '"/>' +
      '<polygon points="0,0 1600,0 1040,170 560,170" fill="' + t.ceil + '"/>' +
      '<polygon points="0,0 560,170 560,760 0,900" fill="url(#' + g + 'w)"/>' +
      '<polygon points="1600,0 1040,170 1040,760 1600,900" fill="url(#' + g + 'r)"/>' +
      '<polygon points="0,900 1600,900 1040,760 560,760" fill="url(#' + g + 'f)"/>' +
      // the path down the middle of the floor
      '<polygon points="560,900 1040,900 900,760 700,760" fill="#fff" opacity=".08"/>' +
      // far wall around the door
      '<rect x="560" y="170" width="480" height="590" fill="' + t.wall[1] + '"/>';
    // A few big stones on the walls, each placed once (no repeating pattern).
    for (var k = 0; k < 7; k++) {
      var side = k % 2, x = 40 + rnd(i * 13 + k) * 420, y = 140 + rnd(i * 7 + k * 3) * 520, w = 70 + rnd(k + i) * 70, hh = 40 + rnd(k * 5 + i) * 40;
      if (side) x = 1600 - x - w;
      s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + hh.toFixed(0) + '" rx="14" fill="#000" opacity=".12"/>';
    }
    s += deco(t);
    // Torches on both walls, with a soft glow
    [[250, 470, 1], [1350, 470, -1]].forEach(function (p, n) {
      s += '<circle cx="' + p[0] + '" cy="' + (p[1] - 40) + '" r="210" fill="url(#' + g + 'g)" class="dg-glow' + (n ? ' b' : '') + '"/>' +
        '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><path d="M-22 0h44l-12 70h-20z" fill="#4A3A2A" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/>' +
        '<rect x="-30" y="-10" width="60" height="16" rx="6" fill="#6A5A48" stroke="#1B1740" stroke-width="6"/>' +
        '<g class="dg-flame' + (n ? ' b' : '') + '"><path d="M0 -110c30 30 40 60 26 86-8 16-44 16-52 0-14-26-4-56 26-86z" fill="' + (t.id === 'crystal' || t.id === 'ice' ? '#7CF0FF' : t.id === 'mushroom' ? '#C6FF7A' : '#FF8A3D') + '"/>' +
        '<path d="M0 -66c14 16 18 32 10 44-6 8-14 8-20 0-8-12-4-28 10-44z" fill="#FFF2B0"/></g></g>';
    });
    return s + '</svg>';
  }
  function deco(t) {
    if (t.id === 'crystal') return [[120, 860, 1.4, '#7CF0FF'], [330, 820, .9, '#B89CFF'], [1470, 860, 1.3, '#B89CFF'], [1270, 820, .8, '#7CF0FF']].map(function (c) {
      return '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')" class="dg-shine"><path d="M-40 0l14-120 26-40 26 40 14 120z" fill="' + c[3] + '" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/><path d="M-62 0l8-70 22 70zM40 0l18-80 14 80z" fill="' + c[3] + '" opacity=".75" stroke="#1B1740" stroke-width="5" stroke-linejoin="round"/><path d="M0 -150v140" stroke="#fff" stroke-width="6" opacity=".5"/></g>';
    }).join('');
    if (t.id === 'mushroom') return [[140, 870, 1.3, '#FF6B9A'], [360, 830, .8, '#FFC233'], [1460, 870, 1.2, '#7B8CFF'], [1250, 830, .8, '#FF6B9A']].map(function (c) {
      return '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')" class="dg-shine"><path d="M-14 0v-70h28v70z" fill="#F3E6C8" stroke="#1B1740" stroke-width="6"/><path d="M-70 -66a70 52 0 0 1 140 0z" fill="' + c[3] + '" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/><circle cx="-26" cy="-92" r="10" fill="#fff"/><circle cx="20" cy="-100" r="13" fill="#fff"/></g>';
    }).join('');
    if (t.id === 'ice') {
      var out = '';
      for (var k = 0; k < 9; k++) { var x = 60 + k * 180 + rnd(k) * 40, len = 50 + rnd(k * 3) * 90, y = x < 560 ? x * 170 / 560 : x > 1040 ? (1600 - x) * 170 / 560 : 170; out += '<path d="M' + (x - 18) + ' ' + y + 'l18 ' + len.toFixed(0) + 'l18 -' + len.toFixed(0) + 'z" fill="#E8FBFF" stroke="#1B1740" stroke-width="5" stroke-linejoin="round"/>'; }
      return out;
    }
    if (t.id === 'lava') return '<path d="M560 900l120-140M1040 900l-120-140M300 900l200-80 60-60M1300 900l-200-80-60-60" stroke="#FF7A3D" stroke-width="14" stroke-linecap="round" fill="none" class="dg-lava"/>' +
      '<path d="M560 900l120-140M1040 900l-120-140M300 900l200-80 60-60M1300 900l-200-80-60-60" stroke="#FFE27A" stroke-width="5" stroke-linecap="round" fill="none" class="dg-lava"/>';
    if (t.id === 'vine') return [[90, 1], [420, .7], [1510, 1], [1180, .7]].map(function (v) {
      var y0 = v[0] < 800 ? v[0] * 170 / 560 : (1600 - v[0]) * 170 / 560;
      return '<path d="M' + v[0] + ' ' + y0.toFixed(0) + 'c30 60-30 120 0 180s-30 120 0 ' + (180 * v[1]).toFixed(0) + '" stroke="#3E8A4A" stroke-width="14" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="' + (v[0] + 18) + '" cy="' + (y0 + 90).toFixed(0) + '" rx="22" ry="12" fill="#5CC06A" stroke="#1B1740" stroke-width="4"/><ellipse cx="' + (v[0] - 16) + '" cy="' + (y0 + 230).toFixed(0) + '" rx="22" ry="12" fill="#5CC06A" stroke="#1B1740" stroke-width="4"/>';
    }).join('');
    if (t.id === 'vault') return [[180, 880, 1.6], [1420, 880, 1.6], [400, 820, .9], [1200, 820, .9]].map(function (c) {
      return '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')"><ellipse cx="0" cy="0" rx="90" ry="26" fill="#FFC233" stroke="#1B1740" stroke-width="6"/><ellipse cx="-20" cy="-22" rx="60" ry="22" fill="#FFD25E" stroke="#1B1740" stroke-width="6"/><ellipse cx="10" cy="-44" rx="36" ry="16" fill="#FFE27A" stroke="#1B1740" stroke-width="6"/></g>';
    }).join('');
    if (t.id === 'boss') return [[150, 1], [1450, -1]].map(function (b) {
      return '<g transform="translate(' + b[0] + ' 120)"><path d="M-60 0h120v300l-60-50-60 50z" fill="#C2185B" stroke="#1B1740" stroke-width="8" stroke-linejoin="round"/><path d="M-30 90l30-40 30 40-30 60z" fill="#FFC233" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/><rect x="-74" y="-14" width="148" height="20" rx="8" fill="#3B3550" stroke="#1B1740" stroke-width="6"/></g>';
    }).join('');
    return '<path d="M60 700q60-30 120 0M1420 720q60-30 120 0" stroke="#5CC06A" stroke-width="12" fill="none" stroke-linecap="round" opacity=".6"/>';
  }

  TT.silentDungeon = function () {
    var world = h('div', { class: 'dg-world' });
    var light = h('div', { class: 'dg-light' });
    var left = h('div', { class: 'dg-half l' }, h('i', { class: 'dg-band a' }), h('i', { class: 'dg-band b' }), h('i', { class: 'dg-ring' }));
    var right = h('div', { class: 'dg-half r' }, h('i', { class: 'dg-band a' }), h('i', { class: 'dg-band b' }), h('i', { class: 'dg-ring' }));
    var plaque = h('div', { class: 'dg-plaque' });
    var door = h('div', { class: 'dg-door' }, light, left, right);
    var chest = h('div', { class: 'dg-chest', hidden: true, html: '<svg viewBox="-60 -70 120 100" aria-hidden="true"><ellipse cx="0" cy="24" rx="62" ry="10" fill="#000" opacity=".25"/><rect x="-50" y="-14" width="100" height="40" rx="8" fill="#C8742F" stroke="#1B1740" stroke-width="5"/><path class="dg-lid" d="M-50 -14v-14a50 30 0 0 1 100 0v14z" fill="#E8964A" stroke="#1B1740" stroke-width="5"/><path d="M-50 2h100" stroke="#FFC233" stroke-width="6"/><rect x="-9" y="-20" width="18" height="22" rx="4" fill="#FFC233" stroke="#1B1740" stroke-width="4"/></svg>' });
    var roomBox = h('div', { class: 'dg-roombox' });
    // Kevin (2026-12-09): a guardian at the boss door, a gem in every room and surprises behind some doors.
    var L = TT.silentLoot;
    var golem = h('div', { class: 'dg-golem', hidden: true, html: L ? L.guardian() : '' });
    var gemEl = h('div', { class: 'dg-gem', hidden: true });
    var prize = h('div', { class: 'dg-prize', hidden: true });
    world.append(roomBox, door, chest, gemEl, prize, golem, plaque);
    var hero = h('div', { class: 'dg-hero' });
    var map = h('div', { class: 'dg-map' }, h('span', { class: 'dg-map-t', text: 'Map' }));
    var label = h('div', { class: 'dg-label' });
    var el = h('div', { class: 'dg' }, world, hero, map, label);
    var cur = -1;
    // kind: false (a normal room), 'boss' or 'final' (the vault). true still means the vault.
    function theme(i, kind) { return kind === 'boss' ? BOSS : kind ? VAULT : THEMES[i % THEMES.length]; }
    function room(i, kind) {
      var final = !!kind && kind !== 'boss', t = theme(i, kind);
      cur = i;
      roomBox.innerHTML = roomSvg(t, i);
      el.style.setProperty('--dg-door-a', t.door[0]); el.style.setProperty('--dg-door-b', t.door[1]); el.style.setProperty('--dg-glow', t.glow);
      el.setAttribute('data-room', t.id);
      door.classList.remove('open'); door.hidden = !!final; plaque.hidden = !!final; chest.hidden = !final; chest.classList.remove('open');
      golem.hidden = kind !== 'boss'; golem.className = 'dg-golem';
      gemEl.hidden = true; gemEl.className = 'dg-gem'; prize.hidden = true; prize.className = 'dg-prize';
      label.textContent = final ? 'Treasure Vault' : kind === 'boss' ? 'Room ' + (i + 1) + ': Boss Door' : 'Room ' + (i + 1) + ': ' + t.name;
    }
    function anim(cls, ms, mid, done) {
      el.classList.add(cls);
      setTimeout(function () { if (mid) mid(); el.classList.remove(cls); el.classList.add(cls + '-in'); setTimeout(function () { el.classList.remove(cls + '-in'); if (done) done(); }, 520); }, ms);
    }
    return {
      el: el, hero: hero, map: map, plaque: plaque,
      room: room,
      // The room's gem shows in the open doorway; take() flies it away when the class collects it.
      gem: function (color, n) { if (!L) return; gemEl.innerHTML = L.gem(color) + (n > 1 ? '<b>×' + n + '</b>' : ''); gemEl.hidden = false; gemEl.className = 'dg-gem in'; },
      // Kevin (2026-12-11): gems sparkle as they're collected.
      take: function () {
        if (gemEl.hidden) return;
        for (var k = 0; k < 10; k++) {
          var a = k / 10 * Math.PI * 2, r = 6 + Math.random() * 6;
          var sp = h('i', { class: 'dg-spark', style: 'left:50%;top:76%;--dx:' + (Math.cos(a) * r).toFixed(1) + 'cqw;--dy:' + (Math.sin(a) * r).toFixed(1) + 'cqw;animation-delay:' + (k % 3) * 60 + 'ms' });
          world.append(sp); setTimeout(function (x) { x.remove(); }.bind(null, sp), 1200);
        }
        gemEl.className = 'dg-gem take';
      },
      quake: function () { el.classList.remove('dg-quake'); void el.offsetWidth; el.classList.add('dg-quake'); setTimeout(function () { el.classList.remove('dg-quake'); }, 600); },
      surprise: function (kind) { if (!L) return; var s = L.surprise(kind); prize.innerHTML = s.art; prize.hidden = false; prize.className = 'dg-prize in ' + kind; },
      beatBoss: function () { golem.classList.add('beaten'); },
      open: function () { door.classList.add('open'); },
      openChest: function () { chest.classList.add('open'); },
      walk: function (i, kind, done) { hero.classList.add('walking'); anim('dg-fwd', 1100, function () { room(i, kind); }, function () { hero.classList.remove('walking'); if (done) done(); }); },
      back: function (i, kind, done) { anim('dg-bwd', 700, function () { room(i, kind); }, done); }
    };
  };
})();
