// The labyrinth for Silent Math Labyrinth (tools/silent.js), Kevin's idea 2026-12-07.
// A fresh maze every game (depth-first carve), the route from the start flag to the treasure is found,
// and locked gates are spaced along that route. The mascot walks the route one cell at a time.
// var mz = TT.silentMaze({ gates: 12 }); box.append(mz.el); mz.token.append(mascot);
// mz.walkTo(k, done) walks to the spot in front of gate k (k === mz.gates means the treasure).
// mz.open(k) / mz.lock(k) change a gate's look.
(function () {
  var TT = window.TT, h = TT.h;
  var NS = 'http://www.w3.org/2000/svg';
  var SIZES = { 8: [13, 7], 12: [15, 8], 16: [17, 9] };
  function s(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }

  function carve(cols, rows) {
    var cells = [];
    for (var i = 0; i < cols * rows; i++) cells.push({ n: 1, e: 1, s: 1, w: 1, seen: 0 });
    var stack = [0]; cells[0].seen = 1;
    var D = [['n', 0, -1, 's'], ['e', 1, 0, 'w'], ['s', 0, 1, 'n'], ['w', -1, 0, 'e']];
    while (stack.length) {
      var cur = stack[stack.length - 1], cx = cur % cols, cy = Math.floor(cur / cols);
      var opts = D.filter(function (d) { var x = cx + d[1], y = cy + d[2]; return x >= 0 && y >= 0 && x < cols && y < rows && !cells[y * cols + x].seen; });
      if (!opts.length) { stack.pop(); continue; }
      var d = opts[Math.floor(Math.random() * opts.length)], nx = cx + d[1], ny = cy + d[2], ni = ny * cols + nx;
      cells[cur][d[0]] = 0; cells[ni][d[3]] = 0; cells[ni].seen = 1; stack.push(ni);
    }
    return cells;
  }
  function route(cells, cols, from, to) {
    var prev = {}, q = [from]; prev[from] = -1;
    while (q.length) {
      var c = q.shift(); if (c === to) break;
      var x = c % cols;
      [['n', -cols], ['s', cols], ['e', 1], ['w', -1]].forEach(function (d) {
        if (cells[c][d[0]]) return;
        if ((d[0] === 'e' && x === cols - 1) || (d[0] === 'w' && x === 0)) return;
        var n = c + d[1]; if (!(n in prev)) { prev[n] = c; q.push(n); }
      });
    }
    var path = []; for (var p = to; p !== -1; p = prev[p]) path.unshift(p);
    return path;
  }

  TT.silentMaze = function (opts) {
    var G = opts.gates || 12, size = SIZES[G] || SIZES[12], cols = size[0], rows = size[1];
    var cells, path, best = null;
    for (var t = 0; t < 60; t++) {
      cells = carve(cols, rows); path = route(cells, cols, Math.floor(rows / 2) * cols, (Math.floor(rows / 2) + 1) * cols - 1);
      if (!best || path.length > best.path.length) best = { cells: cells, path: path };
      if (path.length >= 3.2 * (G + 1)) break;
    }
    cells = best.cells; path = best.path;
    var L = path.length, gateAt = [];
    for (var k = 0; k < G; k++) gateAt.push(Math.round((k + 1) * (L - 1) / (G + 1)));
    function xy(i) { var c = path[i]; return [(c % cols) * 10 + 5, Math.floor(c / cols) * 10 + 5]; }

    var W = cols * 10, H = rows * 10;
    var svg = s('svg', { viewBox: '-2 -2 ' + (W + 4) + ' ' + (H + 4), class: 'mz-svg', 'aria-hidden': 'true' });
    svg.append(s('rect', { x: -1, y: -1, width: W + 2, height: H + 2, rx: 4, class: 'mz-floor' }));
    // The route ahead as soft dots, then the glowing trail already walked.
    svg.append(s('polyline', { class: 'mz-route', points: path.map(function (c, i) { return xy(i).join(','); }).join(' ') }));
    var trail = s('polyline', { class: 'mz-trail', points: xy(0).join(',') });
    svg.append(trail);
    var d = '';
    cells.forEach(function (c, i) {
      var x = (i % cols) * 10, y = Math.floor(i / cols) * 10;
      if (c.n) d += 'M' + x + ' ' + y + 'h10';
      if (c.w && !(i === path[0])) d += 'M' + x + ' ' + y + 'v10';
      if (y === H - 10 && c.s) d += 'M' + x + ' ' + (y + 10) + 'h10';
      if (x === W - 10 && c.e && i !== path[L - 1]) d += 'M' + (x + 10) + ' ' + y + 'v10';
    });
    svg.append(s('path', { d: d, class: 'mz-wall-back' }), s('path', { d: d, class: 'mz-wall' }));
    // Start flag
    var st = xy(0), flag = s('g', { class: 'mz-flag', transform: 'translate(' + (st[0] - 2) + ' ' + (st[1] + 3.6) + ')' });
    flag.append(s('path', { d: 'M0 0V-8', class: 'mz-pole' }), s('path', { d: 'M0 -8l5 1.6L0 -4.8z', class: 'mz-flag-cloth' }));
    svg.append(flag);
    // Treasure chest at the exit
    var ex = xy(L - 1), chest = s('g', { class: 'mz-chest', transform: 'translate(' + ex[0] + ' ' + ex[1] + ')' });
    chest.append(s('circle', { r: 5.4, class: 'mz-chest-glow' }), s('rect', { x: -3.6, y: -1, width: 7.2, height: 4.6, rx: .8, class: 'mz-chest-box' }),
      s('path', { d: 'M-3.6 -1v-1.2a3.6 2.4 0 0 1 7.2 0V-1z', class: 'mz-chest-lid' }), s('rect', { x: -.8, y: -1.4, width: 1.6, height: 2, rx: .4, class: 'mz-chest-lock' }));
    svg.append(chest);
    // Gem spots (the setup preview, Kevin 2026-12-11): one small gem in each room, between two doors.
    if (opts.gems) gateAt.forEach(function (gi, k) {
      var from = k ? gateAt[k - 1] : 0, p = xy(Math.round((from + gi) / 2)), g = s('path', { d: 'M' + (p[0] - 1.8) + ' ' + (p[1] - .6) + 'l1-1.4h1.6l1 1.4-1.8 2.4z', class: 'mz-gem' });
      svg.append(g);
    });
    // Gates
    var gates = gateAt.map(function (gi, k) {
      var p = xy(gi), g = s('g', { class: 'mz-gate', transform: 'translate(' + p[0] + ' ' + p[1] + ')' });
      g.append(s('circle', { r: 3.9, class: 'mz-gate-bg' }),
        s('path', { d: 'M-1.3 -.4v-1a1.3 1.3 0 0 1 2.6 0v1', class: 'mz-shackle' }),
        s('rect', { x: -1.8, y: -.5, width: 3.6, height: 2.6, rx: .6, class: 'mz-lock' }),
        s('path', { d: 'M-1.6 .1l1.1 1.1 2.2-2.4', class: 'mz-check' }));
      var num = s('text', { y: -4.8, class: 'mz-num' }); num.textContent = k + 1; g.append(num);
      svg.append(g); return g;
    });

    var token = h('div', { class: 'mz-token' + (opts.mini ? ' dot' : '') });
    var el = h('div', { class: 'mz' + (opts.mini ? ' mini' : ''), style: 'aspect-ratio:' + (W + 4) + ' / ' + (H + 4) }, svg, token);
    var pos = 0, walking = 0;
    function place(i) {
      var p = xy(i);
      token.style.left = ((p[0] + 2) / (W + 4) * 100) + '%';
      token.style.top = ((p[1] + 2) / (H + 4) * 100) + '%';
      token.classList.toggle('edge-l', p[0] < W * .22); token.classList.toggle('edge-r', p[0] > W * .78);
      trail.setAttribute('points', path.slice(0, i + 1).map(function (c, j) { return xy(j).join(','); }).join(' '));
    }
    token.style.setProperty('--cell', (10 / (W + 4) * 100) + '%');
    el.style.setProperty('--cellw', (1000 / (W + 4)) + '');
    place(0);
    function spot(k) { return k >= G ? L - 1 : gateAt[k] - 1; }
    return {
      el: el, token: token, gates: G,
      walking: function () { return !!walking; },
      walkTo: function (k, done) {
        clearInterval(walking);
        var target = spot(k), dir = target >= pos ? 1 : -1;
        token.classList.toggle('back', dir < 0); token.classList.add('walk');
        if (pos === target) { token.classList.remove('walk'); walking = 0; if (done) done(); return; }
        walking = setInterval(function () {
          pos += dir; place(pos);
          if (pos === target) { clearInterval(walking); walking = 0; token.classList.remove('walk', 'back'); if (done) done(); }
        }, dir > 0 ? 150 : 90);
      },
      open: function (k) { if (gates[k]) gates[k].classList.add('open'); },
      lock: function (k) { if (gates[k]) gates[k].classList.remove('open'); },
      mark: function (k, cls) { if (gates[k]) gates[k].classList.add(cls); },
      stop: function () { clearInterval(walking); walking = 0; }
    };
  };
})();
