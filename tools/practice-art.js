// Hand-drawn art for the Telling Time and Money practice games (Labs, tools/labs-practice.js).
//   PracticeArt.clock({ helpers })   -> { el, set(totalMinutes, animate), get(), onDrag(fn), drag(on, step) }
//   PracticeArt.money(kind, { label })  -> an element for one coin or bill (kind: penny, nickel, dime, quarter, one, five, ten)
//   PracticeArt.MONEY                  -> the value (in cents) and name of each kind
// Clock times are "total minutes" from 12:00 (0 to 719). Coins are drawn at their real relative sizes.
// Styles: .pg-clock / .pg-coin / .pg-bill in assets/practice.css.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var A = window.PracticeArt = {};

  // ---------- The clock ----------
  // A teaching clock: big numbers, a short coral hour hand and a long blue minute hand. With helpers on,
  // the minute numbers (5, 10, 15 ...) sit around the outside, the way classroom clocks show them.
  A.clock = function (opts) {
    opts = opts || {};
    var C = 120, R = 92;   // center and face radius, in a 240 x 240 box
    var s = '<svg class="pg-clock-svg" viewBox="0 0 240 240" role="img" aria-label="A clock">';
    s += '<circle cx="120" cy="124" r="' + (R + 6) + '" fill="rgba(27,23,64,.18)"/>';
    s += '<circle cx="120" cy="120" r="' + (R + 6) + '" fill="#7B4DEB" stroke="#1B1740" stroke-width="4"/>';
    s += '<circle cx="120" cy="120" r="' + R + '" fill="#fff" stroke="#1B1740" stroke-width="3"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, big = i % 5 === 0, r1 = big ? R - 11 : R - 6;
      s += '<line x1="' + f(C + Math.sin(a) * r1) + '" y1="' + f(C - Math.cos(a) * r1) + '" x2="' + f(C + Math.sin(a) * (R - 2)) + '" y2="' + f(C - Math.cos(a) * (R - 2)) +
        '" stroke="' + (big ? '#1B1740' : '#9A97B8') + '" stroke-width="' + (big ? 3.2 : 1.6) + '" stroke-linecap="round"/>';
    }
    for (var n = 1; n <= 12; n++) {
      var b = n * 30 * Math.PI / 180;
      s += '<text x="' + f(C + Math.sin(b) * (R - 27)) + '" y="' + f(C - Math.cos(b) * (R - 27) + 8.5) + '" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="900" font-size="24" fill="#1B1740">' + n + '</text>';
    }
    // Minute numbers outside the rim (helpers).
    s += '<g class="pg-mins">';
    for (var m = 0; m < 12; m++) {
      var c = m * 30 * Math.PI / 180, x = C + Math.sin(c) * (R + 18), y = C - Math.cos(c) * (R + 18);
      s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="10.5" fill="#E3F4FF" stroke="#0B9BD8" stroke-width="2"/>' +
        '<text x="' + f(x) + '" y="' + f(y + 4) + '" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="800" font-size="11" fill="#075E85">' + (m === 0 ? '00' : m * 5) + '</text>';
    }
    s += '</g>';
    s += '<g class="pg-hand pg-hour"><line x1="120" y1="132" x2="120" y2="70" stroke="#1B1740" stroke-width="14" stroke-linecap="round"/><line x1="120" y1="132" x2="120" y2="70" stroke="#F2643D" stroke-width="9" stroke-linecap="round"/></g>';
    s += '<g class="pg-hand pg-minute"><line x1="120" y1="136" x2="120" y2="40" stroke="#1B1740" stroke-width="10" stroke-linecap="round"/><line x1="120" y1="136" x2="120" y2="40" stroke="#0B9BD8" stroke-width="5.5" stroke-linecap="round"/></g>';
    s += '<circle cx="120" cy="120" r="9" fill="#FFC233" stroke="#1B1740" stroke-width="3"/></svg>';
    var el = document.createElement('div');
    el.className = 'pg-clock' + (opts.helpers ? ' helpers' : '');
    el.innerHTML = s;
    var svg = el.firstChild, hour = svg.querySelector('.pg-hour'), minute = svg.querySelector('.pg-minute');
    var total = 0, dragStep = 0, onDrag = null, grab = null;

    function paint() {
      var mm = total % 60, hh = Math.floor(total / 60) % 12;
      minute.setAttribute('transform', 'rotate(' + (mm * 6) + ' 120 120)');
      hour.setAttribute('transform', 'rotate(' + (hh * 30 + mm * 0.5) + ' 120 120)');
      svg.setAttribute('aria-label', 'A clock showing ' + A.timeText(total));
    }
    // Where the pointer is, as an angle (0 at the 12, clockwise) and a distance, both from the box size.
    function at(e) {
      var r = svg.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width * 240 - 120, y = (e.clientY - r.top) / r.height * 240 - 120;
      var deg = Math.atan2(x, -y) * 180 / Math.PI; if (deg < 0) deg += 360;
      return { deg: deg, dist: Math.sqrt(x * x + y * y) };
    }
    function angleGap(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
    function move(e) {
      var p = at(e);
      if (grab === 'minute') {
        var step = dragStep || 1, mm = Math.round(p.deg / 6 / step) * step % 60, old = total % 60, hh = Math.floor(total / 60);
        if (old >= 45 && mm < 15) hh++;           // swept past the 12 going forward
        else if (old < 15 && mm >= 45) hh--;      // and going back
        total = ((hh * 60 + mm) % 720 + 720) % 720;
      } else {
        var st = dragStep || 1, t = Math.round(p.deg * 2 / st) * st;   // the hour hand moves half a degree a minute
        total = ((t % 720) + 720) % 720;
      }
      paint(); if (onDrag) onDrag(total);
    }
    svg.addEventListener('pointerdown', function (e) {
      if (!dragStep) return;
      var p = at(e);
      if (p.dist > 112) return;
      var mm = total % 60, hDeg = (Math.floor(total / 60) % 12) * 30 + mm * 0.5, mDeg = mm * 6;
      // Near the middle and close to the hour hand: move the hour hand. Anywhere else: the minute hand.
      grab = p.dist < 62 && angleGap(p.deg, hDeg) < angleGap(p.deg, mDeg) + 20 ? 'hour' : 'minute';
      el.classList.add('grab-' + grab);
      svg.setPointerCapture(e.pointerId); e.preventDefault(); move(e);
    });
    svg.addEventListener('pointermove', function (e) { if (grab) move(e); });
    function end() { if (!grab) return; el.classList.remove('grab-hour', 'grab-minute'); grab = null; }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);

    paint();
    return {
      el: el,
      set: function (t, animate) {
        el.classList.toggle('slide', !!animate);
        total = ((t % 720) + 720) % 720; paint();
      },
      get: function () { return total; },
      helpers: function (on) { el.classList.toggle('helpers', !!on); },
      drag: function (on, step) { dragStep = on ? step || 1 : 0; el.classList.toggle('can-drag', !!on); },
      onDrag: function (fn) { onDrag = fn; }
    };
  };
  // 0 -> "12:00", 185 -> "3:05"
  A.timeText = function (t) {
    t = ((t % 720) + 720) % 720;
    var hh = Math.floor(t / 60), mm = t % 60;
    return (hh === 0 ? 12 : hh) + ':' + (mm < 10 ? '0' : '') + mm;
  };

  // ---------- Coins and bills ----------
  // Sizes follow the real coins (in mm): penny 19.05, nickel 21.21, dime 17.91, quarter 24.26.
  A.MONEY = {
    penny: { v: 1, name: 'Penny', many: 'Pennies', mm: 19.05, coin: true },
    nickel: { v: 5, name: 'Nickel', many: 'Nickels', mm: 21.21, coin: true },
    dime: { v: 10, name: 'Dime', many: 'Dimes', mm: 17.91, coin: true },
    quarter: { v: 25, name: 'Quarter', many: 'Quarters', mm: 24.26, coin: true },
    one: { v: 100, name: '1 Dollar', many: '1 Dollar Bills', word: 'ONE', n: 1 },
    five: { v: 500, name: '5 Dollars', many: '5 Dollar Bills', word: 'FIVE', n: 5 },
    ten: { v: 1000, name: '10 Dollars', many: '10 Dollar Bills', word: 'TEN', n: 10 }
  };
  A.ORDER = ['ten', 'five', 'one', 'quarter', 'dime', 'nickel', 'penny'];
  // 47 -> "47¢", 325 -> "$3.25", 500 -> "$5.00"
  A.cents = function (c) {
    if (c < 100) return c + '¢';
    return '$' + Math.floor(c / 100) + '.' + ('0' + c % 100).slice(-2);
  };

  var COIN_LOOK = {
    penny: { a: '#F0A56C', b: '#B8642E', rim: '#7E3F16', face: '#9C5223', ridge: false },
    nickel: { a: '#EEF1F4', b: '#A9B0B9', rim: '#646C77', face: '#7F8893', ridge: false },
    dime: { a: '#F4F6F8', b: '#B5BCC4', rim: '#646C77', face: '#7F8893', ridge: true },
    quarter: { a: '#F1F3F6', b: '#AEB5BE', rim: '#5C646F', face: '#7A838E', ridge: true }
  };
  // A simple head in profile, facing left. The penny's faces right, like the real one.
  var HEAD = 'M57 25c-12-2-21 6-22 16l-1 5-5 7 4 2-1 4 3 2-1 4c2 4 8 4 11 5v9h22c-3-7-2-14 2-20 7-11 5-31-12-34z';
  var gid = 0;
  function coinSvg(kind) {
    var L = COIN_LOOK[kind], id = 'pgc' + (++gid);
    var s = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="' + id + '" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="' + L.a + '"/><stop offset="1" stop-color="' + L.b + '"/></radialGradient></defs>';
    s += '<circle cx="50" cy="50" r="47" fill="url(#' + id + ')" stroke="' + L.rim + '" stroke-width="4"/>';
    if (L.ridge) { s += '<circle cx="50" cy="50" r="46" fill="none" stroke="' + L.rim + '" stroke-width="3" stroke-dasharray="1.2 2.2" opacity=".75"/>'; }
    s += '<circle cx="50" cy="50" r="39" fill="none" stroke="' + L.rim + '" stroke-width="1.6" opacity=".55"/>';
    s += '<path d="' + HEAD + '" fill="' + L.face + '" opacity=".8"' + (kind === 'penny' ? ' transform="translate(100 0) scale(-1 1)"' : '') + '/>';
    s += '<text x="50" y="22" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="800" font-size="8" letter-spacing="1" fill="' + L.rim + '">LIBERTY</text>';
    s += '<text x="' + (kind === 'penny' ? 26 : 74) + '" y="70" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="800" font-size="7" fill="' + L.rim + '">2026</text>';
    s += '<ellipse cx="34" cy="26" rx="14" ry="7" fill="#fff" opacity=".35" transform="rotate(-30 34 26)"/></svg>';
    return s;
  }
  function billSvg(kind) {
    var M = A.MONEY[kind];
    var s = '<svg viewBox="0 0 240 104" aria-hidden="true">';
    s += '<rect x="2" y="2" width="236" height="100" rx="6" fill="#DCE8D2" stroke="#3E6B3A" stroke-width="3"/>';
    s += '<rect x="9" y="9" width="222" height="86" rx="4" fill="none" stroke="#5E8C55" stroke-width="2" stroke-dasharray="4 2"/>';
    s += '<ellipse cx="120" cy="52" rx="30" ry="36" fill="#EEF4E8" stroke="#3E6B3A" stroke-width="2.5"/>';
    s += '<g transform="translate(91 18) scale(.6)"><path d="' + HEAD + '" fill="#4F7D48"/></g>';
    s += '<circle cx="62" cy="52" r="15" fill="none" stroke="#5E8C55" stroke-width="2"/><circle cx="178" cy="52" r="15" fill="none" stroke="#5E8C55" stroke-width="2"/>';
    s += '<text x="62" y="58" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="900" font-size="17" fill="#2F5A2C">' + M.n + '</text>';
    s += '<text x="178" y="58" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="900" font-size="17" fill="#2F5A2C">' + M.n + '</text>';
    [[24, 28], [216, 28], [24, 88], [216, 88]].forEach(function (p) {
      s += '<text x="' + p[0] + '" y="' + p[1] + '" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="900" font-size="18" fill="#2F5A2C">' + M.n + '</text>';
    });
    s += '<text x="120" y="98" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="800" font-size="9" letter-spacing="2" fill="#2F5A2C">' + M.word + ' DOLLAR' + (M.n > 1 ? 'S' : '') + '</text>';
    s += '<text x="120" y="17" text-anchor="middle" font-family="Gabarito, sans-serif" font-weight="800" font-size="7.5" letter-spacing="1.5" fill="#2F5A2C">PLAY MONEY · FOR PRACTICE</text></svg>';
    return s;
  }
  A.money = function (kind, opts) {
    opts = opts || {};
    var M = A.MONEY[kind];
    var el = document.createElement('span');
    el.className = 'pg-money ' + (M.coin ? 'pg-coin ' : 'pg-bill ') + 'pg-' + kind;
    if (M.coin) el.style.setProperty('--d', (M.mm / 24.26).toFixed(3));
    el.innerHTML = '<span class="pg-art">' + (M.coin ? coinSvg(kind) : billSvg(kind)) + '</span>' +
      (opts.label !== false ? '<span class="pg-tag">' + (M.coin ? M.name + ' · ' + M.v + '¢' : '$' + M.n) + '</span>' : '');
    return el;
  };

  function f(n) { return Math.round(n * 10) / 10; }
})();
