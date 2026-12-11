// Setup and entrance art for the Math Labyrinth (tools/silent.js). Kevin, 2026-12-11:
//  - the setup screen's left side is a stone archway with torchlight, a glowing door preview and the mascot
//    peeking out with a lantern, so it feels like a game before anyone taps Enter;
//  - picture tiles for the choices (TT.silentArt.icon);
//  - a grand entrance: the torches light, the doors creak open, then 3-2-1.
// Everything is drawn once (no repeated icon patterns, Kevin's style rule).
// TT.silentArt = { arch(opts) -> { el, lightAll(), light(i), open(), ajar() }, lantern(), icon(name, n), entrance(box, opts) }
(function () {
  var TT = window.TT, h = TT.h;
  function sound(n) { if (TT.fx && TT.fx.sound) TT.fx.sound(n); }

  // Hand-placed wall stones (x, y, w, h) so the wall looks built, not tiled.
  var STONES = [[30, 60, 190, 96], [250, 40, 150, 84], [60, 200, 140, 92], [230, 180, 210, 100], [20, 340, 170, 104], [210, 330, 120, 86],
    [40, 500, 150, 96], [60, 650, 200, 104], [250, 610, 140, 90], [1220, 50, 220, 92], [1460, 70, 130, 96], [1190, 190, 150, 98],
    [1370, 210, 200, 90], [1420, 360, 160, 104], [1250, 380, 140, 86], [1390, 520, 190, 96], [1330, 660, 150, 100], [1180, 700, 120, 90],
    [470, 60, 180, 70], [950, 50, 210, 78], [700, 40, 200, 62]];
  function wallSvg() {
    var s = '<svg class="ax-wall" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
      '<linearGradient id="axw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B2F66"/><stop offset="1" stop-color="#241B47"/></linearGradient>' +
      '<linearGradient id="axf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A3C7C"/><stop offset="1" stop-color="#1C1438"/></linearGradient>' +
      '<linearGradient id="axs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C7FB8"/><stop offset="1" stop-color="#5E5290"/></linearGradient></defs>' +
      '<rect width="1600" height="1000" fill="url(#axw)"/>';
    STONES.forEach(function (st, i) { s += '<rect x="' + st[0] + '" y="' + st[1] + '" width="' + st[2] + '" height="' + st[3] + '" rx="18" fill="#000" opacity="' + (0.1 + (i % 3) * 0.04) + '"/>'; });
    s += '<rect y="880" width="1600" height="120" fill="url(#axf)"/><path d="M0 880h1600" stroke="#1B1740" stroke-width="8"/>';
    // Pillars and the stone arch around the doorway (opening x 540-1060, arch center 800,470, radius 260).
    s += '<rect x="460" y="460" width="84" height="424" rx="10" fill="url(#axs)" stroke="#1B1740" stroke-width="8"/>' +
      '<rect x="1056" y="460" width="84" height="424" rx="10" fill="url(#axs)" stroke="#1B1740" stroke-width="8"/>';
    var n = 9, r1 = 262, r2 = 340;
    for (var k = 0; k < n; k++) {
      var a1 = Math.PI - k * Math.PI / n, a2 = Math.PI - (k + 1) * Math.PI / n, g = 0.012;
      var p = [[r2, a1 - g], [r2, a2 + g], [r1, a2 + g], [r1, a1 - g]].map(function (q) { return (800 + q[0] * Math.cos(q[1])).toFixed(1) + ',' + (470 - q[0] * Math.sin(q[1])).toFixed(1); });
      s += '<polygon points="' + p.join(' ') + '" fill="' + (k === 4 ? '#FFC233' : k % 2 ? '#7E71AE' : '#8C7FB8') + '" stroke="#1B1740" stroke-width="7" stroke-linejoin="round"/>';
    }
    // The dark doorway behind the doors
    s += '<path d="M540 880V470a260 260 0 0 1 520 0v410z" fill="#120C26"/>';
    // Steps in front
    s += '<path d="M500 880h600l30 40H470z" fill="#6A5E9A" stroke="#1B1740" stroke-width="7" stroke-linejoin="round"/><path d="M470 920h660l26 40H444z" fill="#5A4E88" stroke="#1B1740" stroke-width="7" stroke-linejoin="round"/>';
    return s + '</svg>';
  }
  function torch(side) {
    return h('div', { class: 'ax-torch ' + side },
      h('i', { class: 'ax-tglow' }),
      h('div', { class: 'ax-flame', html: '<svg viewBox="-40 -120 80 120" aria-hidden="true"><path d="M0 -110c30 30 40 60 26 86-8 16-44 16-52 0-14-26-4-56 26-86z" fill="#FF8A3D"/><path d="M0 -66c14 16 18 32 10 44-6 8-14 8-20 0-8-12-4-28 10-44z" fill="#FFF2B0"/></svg>' }),
      h('div', { class: 'ax-stick', html: '<svg viewBox="-34 -14 68 96" aria-hidden="true"><path d="M-22 0h44l-12 70h-20z" fill="#4A3A2A" stroke="#1B1740" stroke-width="6" stroke-linejoin="round"/><rect x="-30" y="-10" width="60" height="16" rx="6" fill="#6A5A48" stroke="#1B1740" stroke-width="6"/></svg>' }));
  }
  function lantern() {
    return '<svg class="ax-lantern-svg" viewBox="0 0 60 92" aria-hidden="true"><path d="M30 2a9 9 0 0 1 9 9" fill="none" stroke="#1B1740" stroke-width="4" stroke-linecap="round"/><path d="M21 11a9 9 0 0 1 9-9" fill="none" stroke="#1B1740" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M14 22h32l-4-8H18z" fill="#C8742F" stroke="#1B1740" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="12" y="22" width="36" height="48" rx="8" fill="#FFE9A8" stroke="#1B1740" stroke-width="4"/>' +
      '<path class="ax-lflame" d="M30 34c7 8 9 15 5 21-2 3-8 3-10 0-4-6-2-13 5-21z" fill="#FF8A3D"/><path d="M30 44c3 4 4 7 2 10h-4c-2-3-1-6 2-10z" fill="#FFF8D6"/>' +
      '<path d="M12 70h36l-3 9H15z" fill="#C8742F" stroke="#1B1740" stroke-width="4" stroke-linejoin="round"/><path d="M20 22v48M40 22v48" stroke="#1B1740" stroke-width="3" opacity=".35"/></svg>';
  }
  // opts: { lit: true|false, peek: true (mascot with lantern), open: false|'ajar' }
  function arch(opts) {
    opts = opts || {};
    var light = h('div', { class: 'ax-light' });
    var door = h('div', { class: 'ax-door' + (opts.open === 'ajar' ? ' ajar' : '') }, light,
      h('div', { class: 'ax-half l' }, h('i', { class: 'ax-band a' }), h('i', { class: 'ax-band b' }), h('i', { class: 'ax-ring' })),
      h('div', { class: 'ax-half r' }, h('i', { class: 'ax-band a' }), h('i', { class: 'ax-band b' }), h('i', { class: 'ax-ring' })));
    var t1 = torch('l'), t2 = torch('r');
    var el = h('div', { class: 'ax' + (opts.lit ? ' lit' : '') }, h('div', { class: 'ax-bg', html: wallSvg() }), door, t1, t2);
    if (opts.lit) { t1.classList.add('on'); t2.classList.add('on'); }
    if (opts.peek && TT.mascot) {
      // Kevin (2026-12-11): he really holds the lantern. The point pose is mirrored so his raised hand faces
      // the door, and the lantern hangs from that hand (its handle sits behind his fist), swinging from there.
      var m = TT.mascot({ plain: true, still: true, mood: 'point' });   // plain: no hat or gifts on this one
      el.append(h('div', { class: 'ax-peek' }, h('i', { class: 'ax-lglow' }), h('div', { class: 'ax-lantern', html: lantern() }), h('div', { class: 'ax-peek-buddy' }, m)));
    }
    var center = h('div', { class: 'ax-center', 'aria-live': 'polite' });
    el.append(center);
    return {
      el: el, door: door, center: center,
      light: function (i) { (i ? t2 : t1).classList.add('on'); el.classList.add('lit'); sound('torch'); },
      open: function () { door.classList.remove('ajar'); door.classList.add('open'); sound('creak'); }
    };
  }
  // The grand entrance (Kevin, 2026-12-11): torches light, doors creak open, then 3-2-1, then go().
  // a: an arch from arch({ lit: false }). opts.go runs after the 3-2-1. Returns { stop }.
  function entrance(a, opts) {
    var steps = [
      [150, function () { a.light(0); }],
      [650, function () { a.light(1); }],
      [1250, function () { a.open(); }],
      [2500, function () { count(3); }],
      [3400, function () { count(2); }],
      [4300, function () { count(1); }],
      [5200, function () { if (opts.go) opts.go(); }]
    ];
    var ts = steps.map(function (s) { return setTimeout(s[1], s[0]); });
    function count(n) {
      a.center.textContent = '';
      var b = h('b', { class: 'ax-count', text: String(n) }); a.center.append(b); sound('tap');
    }
    return { stop: function () { ts.forEach(clearTimeout); } };
  }

  // Picture tile icons (24 x 24, stroke = currentColor).
  function svg(p, vb) { return '<svg viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var DOOR = '<path d="M5 21V10a5 5 0 0 1 10 0v11z"/><path d="M3 21h14"/><circle cx="12.5" cy="15" r=".8" fill="currentColor"/>';
  function doors(n) {
    var out = '';
    for (var i = 0; i < n; i++) out += '<g transform="translate(' + (i * 11 - 2.5) + ' 0) scale(.7)"><path d="M5 30V14a7 7 0 0 1 14 0v16z" fill="#FFC233" stroke="#1B1740" stroke-width="2.4"/><circle cx="16" cy="22" r="1.3" fill="#1B1740"/></g>';
    return '<svg viewBox="0 3 ' + (n * 11 + 1) + ' 20" aria-hidden="true">' + out + '</svg>';
  }
  function stars(n) {
    var out = '', sp = 8;
    for (var i = 0; i < 3; i++) {
      var x = 4 + i * sp;
      out += '<path transform="translate(' + x + ' 12)" d="M0 -4.6l1.4 2.9 3.2.4-2.3 2.2.6 3.2L0 2.5l-2.9 1.6.6-3.2-2.3-2.2 3.2-.4z" fill="' + (i < n ? '#FFC233' : '#E4E0F2') + '" stroke="#1B1740" stroke-width="1.1" stroke-linejoin="round"/>';
    }
    return '<svg class="ic-stars" viewBox="-1 6 30 12" aria-hidden="true">' + out + '</svg>';
  }
  function hourglass(n) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12M6 22h12" stroke="#1B1740" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M7 2c0 6 10 6 10 10S7 16 7 22h10c0-6-10-6-10-10s10-4 10-10z" fill="#E9F3FF" stroke="#1B1740" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M9 5h6c0 2-3 3-3 4-0-1-3-2-3-4zM8.6 20.4c.6-2.4 3.4-3.4 3.4-5 0 1.6 2.8 2.6 3.4 5z" fill="#FFC233"/></svg>';
  }
  var ICONS = {
    list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>'),
    pencil: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/><path d="M4 20l4-1"/>'),
    tablet: svg('<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'),
    people: svg('<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6"/><path d="M13.5 14.6c.9-.7 1.9-1.1 3-1.1 2.200 0 4 1.700 4.500 5.500"/>'),
    climb: svg('<path d="M3 20h5v-5h5v-5h5V5h3"/><path d="M14 3h4v4"/>'),
    flat: svg('<path d="M3 15h18"/><path d="M17 11l4 4-4 4"/>'),
    noTimer: svg('<path d="M8 13V5.500a1.500 1.500 0 0 1 3 0V12"/><path d="M11 11.500v-8a1.500 1.500 0 0 1 3 0v8"/><path d="M14 11.500V5a1.500 1.500 0 0 1 3 0v8"/><path d="M17 9.500a1.500 1.500 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-6.300-3.900L3.500 15.600a1.500 1.500 0 0 1 2.600-1.500L8 16.500"/>'),
    silent: svg('<path d="M3 12c3-4 6-5 9-3 3-2 6-1 9 3-3 4-6 5-9 5s-6-1-9-5z"/><path d="M3 12h18"/><path d="M2 2l20 20" stroke-width="2.600"/>'),
    talk: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.500h8M8 12.500h5"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    micOff: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/><path d="M3 3l18 18" stroke-width="2.600"/>'),
    none: svg('<circle cx="12" cy="12" r="8"/><path d="M6.500 6.500l11 11"/>')
  };
  function icon(name, n) {
    if (name === 'doors') return doors(n);
    if (name === 'stars') return stars(n);
    if (name === 'hourglass') return hourglass(n);
    if (name === 'totems') {
      var L = TT.silentLoot; if (!L || !n) return ICONS.none;
      var one = L.totem().replace(/<\/?svg[^>]*>/g, ''), out = '';
      for (var i = 0; i < n; i++) out += '<g transform="translate(' + (i * 14 - (n - 1) * 7 + 10) + ' 2) scale(1)">' + one + '</g>';
      return '<svg viewBox="-2 0 44 28" aria-hidden="true"><g transform="translate(0 0)">' + out + '</g></svg>';
    }
    return ICONS[name] || '';
  }
  TT.silentArt = { arch: arch, lantern: lantern, icon: icon, entrance: entrance };
})();
