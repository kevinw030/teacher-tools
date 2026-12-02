// Labs: stud-style 3D pets and the Starter Egg for the Pet Eggs preview (tools/labs-pets.js).
// Built from boxes, studs and pyramids in three.js (assets/vendor/three.min.js, loaded only when the tab opens),
// in the style of Kevin's Roblox pet art: chunky blocks, thick dark outlines, studs on top, bright colors.
//
//   PetModels.PETS              the four pets: id, name, rarity, odds
//   PetModels.RARITY            rarity names and colors
//   PetModels.pet(THREE, id)    a THREE.Group, feet on y = 0, facing +z, about 2.2 tall
//   PetModels.egg(THREE)        { group, top, bottom, crack, setCrack(0..1) } with a zigzag seam that splits
//   PetModels.pedestal(THREE)   the white stand the egg and pets sit on (top at y = 0)
(function () {
  var OUT = 0x160c33;

  var RARITY = {
    common: { name: 'Common', color: '#9AA6BC' },
    rare: { name: 'Rare', color: '#37A8FF' },
    epic: { name: 'Epic', color: '#9B5CFF' },
    legendary: { name: 'Legendary', color: '#FFC93C' }
  };
  var PETS = [
    { id: 'pup', name: 'Stud Pup', rarity: 'common', odds: 55 },
    { id: 'kitty', name: 'Blue Kitty', rarity: 'rare', odds: 28 },
    { id: 'fox', name: 'Ember Fox', rarity: 'epic', odds: 13 },
    { id: 'dragon', name: 'Golden Dragon', rarity: 'legendary', odds: 4 }
  ];

  // ---------- Shared bits ----------
  var cache = null;
  function kit(T) {
    if (cache && cache.T === T) return cache;
    cache = { T: T, out: new T.MeshBasicMaterial({ color: OUT, side: T.BackSide }), mats: {} };
    return cache;
  }
  function mat(T, color, glow) {
    var k = kit(T), key = color + '|' + (glow || 0);
    if (!k.mats[key]) k.mats[key] = new T.MeshToonMaterial({ color: color, emissive: glow ? color : 0x000000, emissiveIntensity: glow || 0 });
    return k.mats[key];
  }
  var LINE = 0.075;   // outline thickness

  // One part: ['box', w, h, d, color, x, y, z, rx, ry, rz, kids?]  ('pyr' = 4-sided pyramid w x h; 'stud' = round stud)
  function part(T, p) {
    var kind = p[0], w = p[1], hh = p[2], d = p[3], color = p[4], g, o, m;
    if (kind === 'box') { g = new T.BoxGeometry(w, hh, d); o = new T.BoxGeometry(w + LINE, hh + LINE, d + LINE); }
    else if (kind === 'pyr') { g = new T.ConeGeometry(w, hh, 4); o = new T.ConeGeometry(w + LINE * 0.9, hh + LINE * 1.4, 4); g.rotateY(Math.PI / 4); o.rotateY(Math.PI / 4); }
    else { g = new T.CylinderGeometry(w, w, hh, 14); o = new T.CylinderGeometry(w + LINE * 0.55, w + LINE * 0.55, hh + LINE * 0.6, 14); }
    m = new T.Mesh(g, mat(T, color, p[12]));
    var line = new T.Mesh(o, kit(T).out); m.add(line);
    m.position.set(p[5] || 0, p[6] || 0, p[7] || 0);
    m.rotation.set(p[8] || 0, p[9] || 0, p[10] || 0);
    (p[11] || []).forEach(function (k) { m.add(part(T, k)); });
    return m;
  }
  // Studs in a grid on top of a block whose top is at y.
  function studs(color, y, xs, zs) {
    var out = [];
    xs.forEach(function (x) { zs.forEach(function (z) { out.push(['stud', 0.12, 0.08, 0, color, x, y + 0.04, z]); }); });
    return out;
  }

  // ---------- The pets (feet on y = 0, nose toward +z) ----------
  // Shared body plan: four legs, a body, a big head in front. Each pet adds its own ears, tail and face.
  function bodyPlan(c) {
    var p = [
      ['box', 0.3, 0.42, 0.3, c.leg || c.body, -0.33, 0.21, 0.42],
      ['box', 0.3, 0.42, 0.3, c.leg || c.body, 0.33, 0.21, 0.42],
      ['box', 0.3, 0.42, 0.3, c.leg || c.body, -0.33, 0.21, -0.42],
      ['box', 0.3, 0.42, 0.3, c.leg || c.body, 0.33, 0.21, -0.42],
      ['box', 1.0, 0.72, 1.3, c.body, 0, 0.76, -0.05],
      ['box', 1.06, 0.96, 0.94, c.body, 0, 1.5, 0.52],
      // eyes and a cheek shine
      ['box', 0.15, 0.27, 0.05, c.eye || OUT, -0.23, 1.6, 1.0],
      ['box', 0.15, 0.27, 0.05, c.eye || OUT, 0.23, 1.6, 1.0],
      ['box', 0.06, 0.08, 0.02, 0xffffff, -0.2, 1.67, 1.03],
      ['box', 0.06, 0.08, 0.02, 0xffffff, 0.26, 1.67, 1.03]
    ];
    if (c.belly) p.push(['box', 0.62, 0.42, 0.05, c.belly, 0, 0.74, 0.62]);
    return p.concat(studs(c.body, 1.98, [-0.24, 0.24], [0.3, 0.74]), studs(c.body, 1.12, [-0.24, 0.24], [-0.45, -0.05]));
  }

  var BUILD = {
    pup: function () {
      var body = 0xE8B071, ear = 0x8A5A34;
      return bodyPlan({ body: body, belly: 0xFFF1D6 }).concat([
        ['box', 0.5, 0.3, 0.2, 0xFFF1D6, 0, 1.24, 1.06],          // muzzle
        ['box', 0.18, 0.12, 0.06, OUT, 0, 1.35, 1.17],            // nose
        ['box', 0.2, 0.06, 0.04, 0xE5397A, 0, 1.12, 1.17],        // tongue
        ['box', 0.18, 0.56, 0.42, ear, -0.6, 1.5, 0.5, 0, 0, -0.18],
        ['box', 0.18, 0.56, 0.42, ear, 0.6, 1.5, 0.5, 0, 0, 0.18],
        ['box', 0.36, 0.38, 0.03, ear, 0.24, 1.6, 0.985],          // eye patch, behind the right eye
        ['box', 0.15, 0.15, 0.46, ear, 0, 1.0, -0.82, 0.65, 0, 0]
      ]);
    },
    kitty: function () {
      var body = 0x6FB6FF;
      return bodyPlan({ body: body, belly: 0xEAF5FF }).concat([
        ['box', 0.42, 0.24, 0.16, 0xEAF5FF, 0, 1.24, 1.04],
        ['pyr', 0.12, 0.1, 0, 0xFF6FB5, 0, 1.34, 1.13, Math.PI, 0, 0],   // little pink nose
        ['pyr', 0.27, 0.42, 0, body, -0.3, 2.18, 0.5, 0, 0, 0.12, [['pyr', 0.14, 0.24, 0, 0xFF9AC8, 0, -0.04, 0.14]]],
        ['pyr', 0.27, 0.42, 0, body, 0.3, 2.18, 0.5, 0, 0, -0.12, [['pyr', 0.14, 0.24, 0, 0xFF9AC8, 0, -0.04, 0.14]]],
        // whiskers
        ['box', 0.3, 0.03, 0.03, OUT, -0.42, 1.24, 1.06, 0, 0, 0.12],
        ['box', 0.3, 0.03, 0.03, OUT, 0.42, 1.24, 1.06, 0, 0, -0.12],
        // tall tail with a white tip
        ['box', 0.15, 0.15, 0.8, body, 0, 1.2, -0.92, 1.0, 0, 0, [['box', 0.17, 0.17, 0.22, 0xEAF5FF, 0, 0, -0.46]]]
      ]);
    },
    fox: function () {
      var body = 0xFF9838, dark = 0x2A1A3A, cream = 0xFFF6EA;
      return bodyPlan({ body: body, leg: dark, belly: cream }).concat([
        ['box', 0.56, 0.32, 0.26, cream, 0, 1.22, 1.1],
        ['box', 0.16, 0.12, 0.06, OUT, 0, 1.33, 1.25],
        ['box', 0.36, 0.2, 0.03, cream, -0.33, 1.25, 0.995],     // white cheeks
        ['box', 0.36, 0.2, 0.03, cream, 0.33, 1.25, 0.995],
        ['pyr', 0.3, 0.52, 0, dark, -0.32, 2.24, 0.5, 0, 0, 0.1],
        ['pyr', 0.3, 0.52, 0, dark, 0.32, 2.24, 0.5, 0, 0, -0.1],
        // big bushy tail, white tip
        ['box', 0.44, 0.44, 0.9, body, 0, 1.06, -1.0, 0.5, 0, 0, [['box', 0.46, 0.46, 0.28, cream, 0, 0, -0.56]]]
      ]);
    },
    dragon: function () {
      var gold = 0xFFD23C, horn = 0xFFF3C4, bronze = 0xB8862A, wing = 0xFFB21C;
      return bodyPlan({ body: gold, belly: horn }).concat([
        ['box', 0.72, 0.42, 0.42, gold, 0, 1.28, 1.16],          // snout
        ['box', 0.1, 0.08, 0.04, OUT, -0.16, 1.42, 1.38],         // nostrils
        ['box', 0.1, 0.08, 0.04, OUT, 0.16, 1.42, 1.38],
        ['box', 0.66, 0.08, 0.04, bronze, 0, 1.17, 1.38],         // mouth stripe
        ['box', 0.15, 0.48, 0.15, horn, -0.32, 2.2, 0.36, -0.35, 0, 0.15],
        ['box', 0.15, 0.48, 0.15, horn, 0.32, 2.2, 0.36, -0.35, 0, -0.15],
        // back spikes
        ['pyr', 0.13, 0.26, 0, horn, 0, 1.27, -0.1], ['pyr', 0.13, 0.26, 0, horn, 0, 1.27, -0.5],
        // wings
        ['box', 0.95, 0.07, 0.62, wing, -0.88, 1.36, -0.15, 0, 0, 0.5, [['box', 0.07, 0.36, 0.07, bronze, -0.42, 0.1, 0.28, 0, 0, -0.5]]],
        ['box', 0.95, 0.07, 0.62, wing, 0.88, 1.36, -0.15, 0, 0, -0.5, [['box', 0.07, 0.36, 0.07, bronze, 0.42, 0.1, 0.28, 0, 0, 0.5]]],
        // tail with a spade tip
        ['box', 0.3, 0.3, 0.9, gold, 0, 0.9, -1.0, 0.35, 0, 0, [['pyr', 0.26, 0.36, 0, bronze, 0, 0, -0.6, -Math.PI / 2, 0, 0]]]
      ]);
    }
  };

  function pet(T, id) {
    var g = new T.Group();
    BUILD[id]().forEach(function (p) { g.add(part(T, p)); });
    g.userData.wings = g.children.filter(function (m) { return m.position.y === 1.36 && Math.abs(m.position.x) === 0.88; });
    return g;
  }

  // ---------- The Starter Egg ----------
  // An egg profile (y from -1 to 1), split along a zigzag seam into a top and a bottom shell.
  var TEETH = 8, COLS = TEETH * 6, ROWS = 16, SEAM = 0.2, AMP = 0.13;
  function radius(y) { return 0.82 * Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.13 * y); }
  function seamY(a) { var f = ((a / (Math.PI * 2)) * TEETH) % 1; var tri = f < 0.5 ? f * 2 : 2 - f * 2; return SEAM - AMP + 2 * AMP * tri; }
  function shell(T, top) {
    var pos = [], uv = [], idx = [];
    for (var i = 0; i <= COLS; i++) {
      var a = i / COLS * Math.PI * 2, yc = seamY(a), from = top ? Math.asin(yc) : -Math.PI / 2, to = top ? Math.PI / 2 : Math.asin(yc);
      for (var j = 0; j <= ROWS; j++) {
        var y = Math.sin(from + (to - from) * j / ROWS), r = radius(y);
        pos.push(r * Math.sin(a), y, r * Math.cos(a));
        uv.push(i / COLS, (y + 1) / 2);
      }
    }
    for (i = 0; i < COLS; i++) for (j = 0; j < ROWS; j++) {
      var p = i * (ROWS + 1) + j, q = p + ROWS + 1;
      idx.push(p, q, p + 1, q, q + 1, p + 1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // Soft white spots on the shell, like Kevin's egg art (a canvas texture, not tiled icons).
  function spots(T, base) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 512, 256);
    x.fillStyle = 'rgba(255,255,255,.55)';
    for (var row = 0; row < 8; row++) for (var col = 0; col < 16; col++) {
      x.beginPath(); x.arc(col * 32 + (row % 2 ? 16 : 0) + 8, row * 32 + 16, 7, 0, Math.PI * 2); x.fill();
    }
    var t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping;
    return t;
  }

  function egg(T) {
    var shellMat = new T.MeshToonMaterial({ color: 0xffffff, map: spots(T, '#7FD7FF'), side: T.DoubleSide });
    function half(top) {
      var geo = shell(T, top), m = new T.Mesh(geo, shellMat);
      var line = new T.Mesh(geo, kit(T).out); line.scale.setScalar(1.045); m.add(line);
      return m;
    }
    var group = new T.Group(), top = half(true), bottom = half(false);
    var pivotTop = new T.Group(), pivotBottom = new T.Group();
    pivotTop.add(top); pivotBottom.add(bottom);

    // A band with three gems around the bottom shell, below the seam.
    var prof = [], y;
    for (y = -0.26; y <= 0.0001; y += 0.065) prof.push(new T.Vector2(radius(y) + 0.035, y));
    var band = new T.Mesh(new T.LatheGeometry(prof, COLS), mat(T, 0x2F6FD0));
    var bandLine = new T.Mesh(band.geometry, kit(T).out); bandLine.scale.set(1.03, 1.12, 1.03); band.add(bandLine);
    bottom.add(band);
    [[-0.5, 0xFF4F5E], [0, 0xFFC93C], [0.5, 0x4FC22E]].forEach(function (gm) {
      var a = gm[0], r = radius(-0.13) + 0.07;
      var gem = part(T, ['box', 0.15, 0.15, 0.09, gm[1], r * Math.sin(a), -0.13, r * Math.cos(a), 0, a, Math.PI / 4]);
      bottom.add(gem);
    });
    // The crack: a thin dark tube along the seam that grows as the egg is tapped.
    var path = new T.CurvePath(), pts = [];
    for (var i = 0; i <= TEETH * 2; i++) {
      var a2 = i / (TEETH * 2) * Math.PI * 2, yy = seamY(a2), rr = radius(yy) * 1.025;
      pts.push(new T.Vector3(rr * Math.sin(a2), yy, rr * Math.cos(a2)));
    }
    for (i = 0; i < pts.length - 1; i++) path.add(new T.LineCurve3(pts[i], pts[i + 1]));
    var RAD = 5, SEG = TEETH * 2 * 6;
    var crackGeo = new T.TubeGeometry(path, SEG, 0.035, RAD, false);
    var crack = new T.Mesh(crackGeo, new T.MeshBasicMaterial({ color: OUT }));
    crackGeo.setDrawRange(0, 0);
    top.add(crack);

    group.add(pivotBottom, pivotTop);
    group.scale.setScalar(1.2);
    group.position.y = 1.2;   // bottom of the shell rests on the stand
    return {
      group: group, top: pivotTop, bottom: pivotBottom, crack: crack, seam: function (a) { var yy = seamY(a); return { y: yy, r: radius(yy) }; },
      setCrack: function (f) {
        // start the crack at the front and run it around both ways: draw the tube from a rotated start
        var per = RAD * 6, n = Math.round(SEG * Math.max(0, Math.min(1, f)));
        crackGeo.setDrawRange(0, n * per);
      }
    };
  }

  function pedestal(T) {
    var g = new T.Group();
    g.add(part(T, ['stud', 1.55, 0.34, 0, 0xF8F8FA, 0, -0.17, 0]));
    g.add(part(T, ['stud', 1.3, 0.1, 0, 0xFFC93C, 0, 0.03, 0]));
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * Math.PI * 2;
      g.add(part(T, ['stud', 0.11, 0.08, 0, 0xF8F8FA, Math.sin(a) * 1.43, 0.04, Math.cos(a) * 1.43]));
    }
    return g;
  }

  window.PetModels = { PETS: PETS, RARITY: RARITY, pet: pet, egg: egg, pedestal: pedestal };
})();
