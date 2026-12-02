// Labs: Pet Eggs preview (Kevin 2026-12-02). Owner-only, inside /labs like the other tabs.
// One Starter Egg: tap it to shake, crack and hatch a random pet (Common, Rare, Epic or Legendary, weighted odds).
// The pet is a real 3D model (three.js) in the stud style of Kevin's Roblox pets; drag it to spin it around.
// Models: tools/pet-models.js. three.js lives in assets/vendor/three.min.js and only loads when this tab opens.
// Saved: only which pets have been found (localStorage "tt-pet-eggs"), on this computer.
(function () {
  var TT = window.TT, h = TT.h, PM = window.PetModels;
  if (!TT.labs || !PM) return;
  TT.labs.tab({ id: 'pets', title: 'Pet Eggs', order: 4, mount: mountPets });

  var THREE_SRC = '/assets/vendor/three.min.js?v=r149';
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sound(n) { if (TT.fx) TT.fx.sound(n); }

  var waiting = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (waiting) return waiting;
    waiting = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = THREE_SRC; s.async = true;
      s.onload = function () { window.THREE ? ok(window.THREE) : no(new Error('three')); };
      s.onerror = function () { waiting = null; no(new Error('three')); };
      document.head.appendChild(s);
    });
    return waiting;
  }

  function roll() {
    var total = PM.PETS.reduce(function (s, p) { return s + p.odds; }, 0), r = Math.random() * total;
    for (var i = 0; i < PM.PETS.length; i++) { r -= PM.PETS[i].odds; if (r < 0) return PM.PETS[i]; }
    return PM.PETS[0];
  }
  function loadFound() { try { return JSON.parse(localStorage.getItem('tt-pet-eggs') || '{}') || {}; } catch (e) { return {}; } }
  function saveFound(f) { try { localStorage.setItem('tt-pet-eggs', JSON.stringify(f)); } catch (e) {} }

  function mountPets(box) {
    var found = loadFound(), view = null, gone = false;

    var stage = h('div', { class: 'ph-stage', style: '--ray:#FFD678' });
    var canvasBox = h('div', { class: 'ph-canvas', role: 'img', 'aria-label': 'A 3D Starter Egg on a stand' });
    var tag = h('div', { class: 'ph-tag', text: 'Starter Egg' });
    var hint = h('div', { class: 'ph-hint', text: 'Getting the Egg Ready…' });
    var flash = h('div', { class: 'ph-flash', 'aria-hidden': 'true' });
    var result = h('div', { class: 'ph-result', 'aria-live': 'polite' });
    var hatchBtn = h('button', { type: 'button', class: 'btn primary ph-hatch', disabled: true, onclick: function () { if (view) view.button(); } }, 'Hatch the Egg');
    stage.append(canvasBox, flash, tag, hint, result);

    var list = h('div', { class: 'ph-odds' });
    function paintList() {
      list.textContent = '';
      list.append(h('div', { class: 'ph-odds-head' }, h('b', { text: 'What’s Inside' }),
        h('span', { class: 'muted', text: Object.keys(found).length + ' of ' + PM.PETS.length + ' Found' })));
      PM.PETS.forEach(function (p) {
        var R = PM.RARITY[p.rarity], have = found[p.id];
        list.append(h('button', { type: 'button', class: 'ph-odd' + (have ? ' have' : ''), style: '--rc:' + R.color, disabled: !have,
          title: have ? 'Show the ' + p.name : 'Not hatched yet',
          onclick: function () { if (view) view.show(p); } },
          h('span', { class: 'ph-dot', 'aria-hidden': 'true' }),
          h('span', { class: 'ph-odd-name', text: have ? p.name : '???' }),
          h('span', { class: 'ph-rar', text: R.name }),
          h('span', { class: 'ph-pct', text: p.odds + '%' })));
      });
      if (Object.keys(found).length) list.append(h('button', { type: 'button', class: 'ph-reset', onclick: function () { found = {}; saveFound(found); paintList(); } }, 'Clear Found Pets'));
    }
    paintList();

    box.append(h('div', { class: 'panel lab-panel ph-panel' },
      h('div', { class: 'lab-panel-head' }, h('div', null, h('h2', { text: 'Pet Eggs' }),
        h('p', { class: 'muted', text: 'A starter egg in the stud style of your Roblox pets. Tap the egg to hatch a random pet, then drag the pet to spin it around in 3D.' })),
        h('span', { class: 'pg-preview', text: 'Preview' })),
      h('div', { class: 'ph-grid' }, h('div', { class: 'ph-main' }, stage, h('div', { class: 'ph-under' }, hatchBtn)), list)));

    loadThree().then(function (T) {
      if (gone) return;
      try { view = makeView(T); } catch (e) { hint.textContent = 'This computer can’t show 3D right now.'; return; }
      hint.textContent = 'Tap the Egg to Hatch It!'; hatchBtn.disabled = false;
    }, function () { hint.textContent = 'The 3D viewer didn’t load. Check the connection and open this tab again.'; });

    // ---------- The 3D view ----------
    function makeView(T) {
      var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.5));   // a bit of supersampling keeps outlines smooth
      canvasBox.append(renderer.domElement);
      var scene = new T.Scene();
      var cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
      cam.position.set(0, 2.6, 9.6); cam.lookAt(0, 1.45, 0);
      scene.add(new T.HemisphereLight(0xffffff, 0x8a5cff, 0.55));
      var sun = new T.DirectionalLight(0xffffff, 0.6); sun.position.set(3, 6, 5); scene.add(sun);
      var glow = new T.PointLight(0xffd678, 0, 8); glow.position.set(0, 1.6, 2.4); scene.add(glow);

      var spin = new T.Group(); scene.add(spin);         // what dragging turns
      spin.add(PM.pedestal(T));
      var egg = null, pet = null, chips = [];
      var state = 'egg', t0 = 0, cracks = 0, dragTurn = 0, lastDrag = -9;

      function newEgg() {
        if (pet) { spin.remove(pet); pet = null; }
        if (egg) spin.remove(egg.group);
        egg = PM.egg(T); spin.add(egg.group); egg.setCrack(0);
        state = 'egg'; cracks = 0; spin.rotation.set(0, 0, 0);
        glow.intensity = 0;
        stage.style.setProperty('--ray', '#FFD678'); stage.classList.remove('reveal', 'r-legendary', 'r-epic');
        result.textContent = ''; result.classList.remove('on');
        tag.textContent = 'Starter Egg'; tag.classList.remove('hide');
        hint.textContent = 'Tap the Egg to Hatch It!'; hint.classList.remove('hide');
        canvasBox.setAttribute('aria-label', 'A 3D Starter Egg on a stand');
        hatchBtn.textContent = 'Hatch the Egg'; hatchBtn.disabled = false;
      }

      function chip(n, speed, y) {
        for (var i = 0; i < n; i++) {
          var a = Math.random() * Math.PI * 2, s = egg.seam(a);
          var m = new T.Mesh(new T.BoxGeometry(0.13, 0.13, 0.05), new T.MeshToonMaterial({ color: Math.random() < 0.5 ? 0x7FD7FF : 0xffffff }));
          var p = new T.Vector3(Math.sin(a) * s.r, s.y, Math.cos(a) * s.r).multiplyScalar(1.2); p.y += 1.2;
          m.position.copy(p);
          var v = new T.Vector3(Math.sin(a), 0.6 + Math.random() * (y || 0.8), Math.cos(a)).multiplyScalar(speed * (0.6 + Math.random() * 0.6));
          spin.add(m); chips.push({ m: m, v: v, life: 0, spinX: Math.random() * 8, spinZ: Math.random() * 8 });
        }
      }

      var picked = null;
      function hatch() {
        if (state !== 'egg') return;
        picked = roll();
        state = 'shake'; t0 = now(); spin.rotation.set(0, 0, 0); dragTurn = 0;
        hatchBtn.disabled = true; hint.classList.add('hide'); sound('tap');
      }

      function reveal() {
        var R = PM.RARITY[picked.rarity];
        state = 'pop'; t0 = now();
        pet = PM.pet(T, picked.id); pet.scale.setScalar(0.01); pet.position.y = 0.2; spin.add(pet);
        chip(still ? 0 : 16, 3.2, 1.2);
        flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
        stage.style.setProperty('--ray', R.color); stage.classList.add('reveal', 'r-' + picked.rarity);
        glow.color.set(R.color); glow.intensity = picked.rarity === 'legendary' ? 0.9 : picked.rarity === 'epic' ? 0.6 : 0.35;
        tag.classList.add('hide');
        found[picked.id] = (found[picked.id] || 0) + 1; saveFound(found); paintList();
        sound(picked.rarity === 'legendary' || picked.rarity === 'epic' ? 'win' : 'chime');
        setTimeout(function () {
          if (gone) return;
          if (picked.rarity !== 'common' && TT.fx) TT.fx.confetti(stage);
          showResult(picked, 'You Hatched');
        }, still ? 50 : 650);
      }

      function showResult(p, lead) {
        var R = PM.RARITY[p.rarity];
        result.textContent = '';
        result.style.setProperty('--rc', R.color);
        result.append(h('span', { class: 'ph-badge', text: R.name }), h('b', { text: lead + ' ' + (lead === 'You Hatched' ? (/^[AEIOU]/.test(p.name) ? 'an ' : 'a ') : '') + p.name + '!' }));
        hint.textContent = 'Drag to Spin It'; hint.classList.remove('hide');
        result.classList.add('on');
        canvasBox.setAttribute('aria-label', 'A 3D ' + p.name + ', ' + R.name + ' rarity');
        hatchBtn.textContent = 'Hatch Again'; hatchBtn.disabled = false;
      }

      // Show a pet that was already found, without hatching.
      function show(p) {
        if (state === 'shake' || state === 'pop') return;
        if (egg) { spin.remove(egg.group); egg = null; }
        if (pet) spin.remove(pet);
        chips.forEach(function (c) { spin.remove(c.m); }); chips = [];
        picked = p; pet = PM.pet(T, p.id); spin.add(pet); state = 'pet'; spin.rotation.set(0, 0, 0);
        var R = PM.RARITY[p.rarity];
        stage.style.setProperty('--ray', R.color); stage.classList.remove('r-legendary', 'r-epic'); stage.classList.add('reveal', 'r-' + p.rarity);
        glow.color.set(R.color); glow.intensity = p.rarity === 'legendary' ? 0.9 : p.rarity === 'epic' ? 0.6 : 0.35;
        tag.classList.add('hide');
        showResult(p, 'Your');
        sound('pop');
      }

      // ---------- Drag to spin, tap to hatch ----------
      var el = renderer.domElement, down = null;
      el.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - down.x, dy = e.clientY - down.y;
        down.moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
        if (state === 'egg' || state === 'pet') {
          spin.rotation.y += dx * 0.012;
          spin.rotation.x = Math.max(-0.35, Math.min(0.45, spin.rotation.x + dy * 0.006));
          lastDrag = now();
        }
      });
      function up() { if (down && down.moved < 8 && state === 'egg') hatch(); down = null; }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', function () { down = null; });

      // ---------- Size ----------
      function fit() {
        var w = canvasBox.clientWidth, hh = canvasBox.clientHeight;
        if (!w || !hh) return;
        renderer.setSize(w, hh, false); cam.aspect = w / hh;
        cam.position.z = w / hh < 1 ? 9.6 / (w / hh) * 0.85 : 9.6;     // tall phones: step back so it all fits
        cam.updateProjectionMatrix();
      }
      var ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
      if (ro) ro.observe(canvasBox); else window.addEventListener('resize', fit);
      fit();

      // ---------- The loop ----------
      function now() { return performance.now() / 1000; }
      function ease(x) { var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }   // overshoot
      var last = now(), raf = 0;
      function frame() {
        raf = requestAnimationFrame(frame);
        var t = now(), dt = Math.min(0.05, t - last); last = t;
        var since = t - t0;

        if (state === 'egg' && egg) {
          // a little wobble every few seconds so it looks alive
          var w = (t % 3.2) < 0.5 ? Math.sin((t % 3.2) * 25) * 0.06 * (1 - (t % 3.2) / 0.5) : 0;
          egg.group.rotation.z = still ? 0 : w;
          if (t - lastDrag > 2.5 && !still) spin.rotation.y += dt * 0.25;
        }
        if (state === 'shake') {
          var dur = still ? 0.4 : 1.8;
          var amp = still ? 0 : 0.05 + since * 0.1;
          egg.group.rotation.z = Math.sin(since * (24 + since * 14)) * amp;
          egg.group.position.x = Math.sin(since * 31) * amp * 0.4;
          var want = since < dur * 0.3 ? 0 : since < dur * 0.6 ? 1 : since < dur * 0.9 ? 2 : 3;
          while (cracks < want) {
            cracks++; egg.setCrack(cracks / 3); sound('pop');
            if (!still) chip(3, 1.6);
          }
          if (since >= dur) { egg.group.rotation.z = 0; egg.group.position.x = 0; state = 'split'; t0 = t; }
        }
        if (state === 'split') {
          // squash, then the top shell pops off
          var k = Math.min(1, since / 0.18);
          egg.group.scale.set(1.2 * (1 + 0.08 * Math.sin(k * Math.PI)), 1.2 * (1 - 0.1 * Math.sin(k * Math.PI)), 1.2 * (1 + 0.08 * Math.sin(k * Math.PI)));
          if (k >= 1) reveal();
        }
        if (state === 'pop' || state === 'pet') {
          if (egg && state === 'pop') {
            var s2 = since;
            egg.top.position.set(s2 * 1.6, s2 * 4 - s2 * s2 * 5, s2 * 0.6);
            egg.top.rotation.z = -s2 * 3; egg.top.rotation.x = s2 * 1.5;
            egg.bottom.position.y = -s2 * 0.5;
            var fade = Math.max(0, 1 - s2 / 0.9);
            egg.group.scale.setScalar(1.2 * Math.max(0.001, fade));
            if (s2 > 0.95) { spin.remove(egg.group); egg = null; }
          }
          if (pet) {
            if (state === 'pop') {
              var p = Math.min(1, since / (still ? 0.05 : 0.75));
              pet.scale.setScalar(Math.max(0.01, ease(p)));
              pet.position.y = 0.2 * (1 - p);
              pet.rotation.y = (1 - p) * Math.PI * 2;
              if (p >= 1 && !egg) { state = 'pet'; lastDrag = t - 1.5; }
            } else {
              pet.position.y = still ? 0 : Math.abs(Math.sin(t * 2.4)) * 0.08;
              if (t - lastDrag > 2.5 && !still) spin.rotation.y += dt * 0.5;
            }
            (pet.userData.wings || []).forEach(function (wg, i) { wg.rotation.z = (i ? -0.5 : 0.5) + (still ? 0 : Math.sin(t * 6) * 0.18 * (i ? -1 : 1)); });
          }
        }
        // flying shell chips
        for (var i = chips.length - 1; i >= 0; i--) {
          var c = chips[i]; c.life += dt;
          c.v.y -= 9 * dt; c.m.position.addScaledVector(c.v, dt);
          if (c.m.position.y < 0.05 && Math.abs(c.m.position.x) < 1.5 && Math.abs(c.m.position.z) < 1.5) { c.m.position.y = 0.05; c.v.multiplyScalar(0.4); c.v.y = Math.abs(c.v.y) * 0.3; }
          c.m.rotation.x += c.spinX * dt; c.m.rotation.z += c.spinZ * dt;
          if (c.life > 1.3) c.m.scale.setScalar(Math.max(0.001, 1 - (c.life - 1.3) / 0.4));
          if (c.life > 1.7) { spin.remove(c.m); c.m.geometry.dispose(); chips.splice(i, 1); }
        }
        renderer.render(scene, cam);
      }
      newEgg();
      frame();

      return {
        hatch: hatch, show: show,
        button: function () { if (state === 'egg') hatch(); else if (state === 'pet') { newEgg(); sound('pop'); } },
        stop: function () {
          cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', fit);
          renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
        }
      };
    }

    return { hide: function () { gone = true; if (view) view.stop(); view = null; } };
  }
})();
