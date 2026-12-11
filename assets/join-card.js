// The shared "how to join" card every class-code game shows on the teacher's screen (Class Bingo,
// Exit Tickets, Fact Fluency, Silent Math Labyrinth and any new one). Kevin (2026-12-11): make it
// big and simple enough for a 1st grader across the room. The address always fits on one line,
// the 6-letter code is one huge unbroken row, and the QR code sits right beside the address.
//
//   JoinCard('PR7N3M')                      the full card
//   JoinCard('PR7N3M', { compact: true })   a slim one-row bar (Bingo while numbers are being called)
//   JoinCard('PR7N3M', { copy: false })     no "Copy Join Link" button
//   JoinCard('PR7N3M', { onCopy: fn })      called after the link is copied
(function () {
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null) el.append(x); }); else el.append(c);
    }
    return el;
  }

  var qrLoad = null;
  function loadQR() {
    if (window.qrcode) return Promise.resolve();
    if (!qrLoad) qrLoad = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = '/assets/qrcode.js?v=1'; s.onload = ok; s.onerror = no; document.head.append(s);
    });
    return qrLoad;
  }

  // Shrink the address until it fits its box on one line (never cut off, never wrapped).
  function fit(box, txt) {
    function run() {
      if (!box.isConnected) return;
      box.style.fontSize = '';
      var max = parseFloat(getComputedStyle(box).fontSize) || 40;
      var cs = getComputedStyle(box), room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var need = txt.scrollWidth;
      if (room > 0 && need > room) box.style.fontSize = Math.max(12, Math.floor(max * room / need * 0.98)) + 'px';
    }
    if (window.ResizeObserver) new ResizeObserver(run).observe(box.parentNode || box);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    requestAnimationFrame(run);
  }

  var ICON = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
  };

  window.JoinCard = function (code, opts) {
    opts = opts || {};
    code = String(code || '').toUpperCase();
    var host = (location.host || '').replace(/^www\./, '');
    if (opts.host) host = opts.host; else if (!host) host = 'edsidekick.com';
    var url = location.origin + '/join?code=' + code;

    var qr = h('div', { class: 'jc-qr', 'aria-hidden': 'true' });
    loadQR().then(function () {
      try { var q = window.qrcode(0, 'M'); q.addData(url); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) {}
    }, function () {});

    var copyBtn = null;
    if (opts.copy !== false) {
      copyBtn = h('button', { type: 'button', class: 'jc-copy', title: 'Post this link in Google Classroom so students can click it', onclick: function () {
        function done(ok) {
          copyBtn.lastChild.textContent = ok ? 'Copied!' : url; copyBtn.classList.toggle('ok', ok);
          if (ok) setTimeout(function () { copyBtn.lastChild.textContent = 'Copy Join Link'; copyBtn.classList.remove('ok'); }, 2600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
        else done(false);
        if (opts.onCopy) opts.onCopy();
      } }, h('span', { html: ICON.copy }), h('span', { text: 'Copy Join Link' }));
    }

    var urlTxt = h('span', { class: 'jc-url-t' }, h('span', { class: 'jc-url-host', text: host }), h('span', { class: 'jc-url-path', text: '/join' }));
    var urlBox = h('div', { class: 'jc-url' }, urlTxt);
    var tiles = h('div', { class: 'jc-code', role: 'img', 'aria-label': 'Class code ' + code.split('').join(' ') },
      code.split('').map(function (ch, i) { return h('span', { class: 'jc-ch', style: '--i:' + i, text: ch }); }));
    function num(n) { return h('span', { class: 'jc-n', 'aria-hidden': 'true', text: n }); }

    var card;
    if (opts.compact) {
      card = h('section', { class: 'jc compact', 'aria-label': 'How to join' },
        h('div', { class: 'jc-c-part' }, h('span', { class: 'jc-lab', text: 'Go To' }), urlBox),
        h('div', { class: 'jc-c-part' }, h('span', { class: 'jc-lab', text: 'Code' }), tiles),
        h('div', { class: 'jc-c-qr' }, qr, copyBtn));
    } else {
      card = h('section', { class: 'jc', 'aria-label': 'How to join' },
        h('div', { class: 'jc-top' },
          h('div', { class: 'jc-step jc-s1' },
            h('p', { class: 'jc-head' }, num('1'), h('span', { class: 'jc-lab', text: 'Go To This Website' })),
            urlBox),
          h('div', { class: 'jc-scan' },
            h('p', { class: 'jc-scan-t' }, h('span', { html: ICON.cam }), h('span', { text: 'Or Scan Me' })),
            qr)),
        h('div', { class: 'jc-step jc-s2' },
          h('p', { class: 'jc-head' }, num('2'), h('span', { class: 'jc-lab', text: 'Type This Code' })),
          tiles),
        h('div', { class: 'jc-foot' },
          h('p', { class: 'jc-head jc-s3' }, num('3'), h('span', { class: 'jc-go', text: 'Press Join!' })),
          copyBtn));
    }
    fit(urlBox, urlTxt);
    return card;
  };
})();
