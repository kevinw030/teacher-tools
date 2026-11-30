// Signed game messages for class-code games (Class Bingo, Exit Tickets, Fact Fluency, Sidekick Live).
// Anyone who knows a class code can send messages on that game's channel, so a student with a changed copy
// of the page could pretend to be the teacher's screen (end the game, show a fake winner). To stop that:
//   * The teacher's screen makes a fresh key pair each game and saves the PUBLIC half in the database
//     (live_claim, supabase/live-keys.sql). Only a signed-in account can save one, and a code that another
//     account already holds can't be taken over.
//   * Every message from the teacher's screen carries a signature made with the private half, which never
//     leaves the teacher's computer, plus a counter so an old message can't be played again.
//   * Students' devices look up the public half by class code (live_key) and quietly drop any message
//     that isn't signed by it.
// Until live-keys.sql has been run in Supabase, students accept messages as before, so nothing breaks.
(function () {
  var S = window.LiveSign = window.LiveSign || {};
  var subtle = window.crypto && window.crypto.subtle;
  var ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  var enc = new TextEncoder();

  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(str) { var s = atob(str), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function text(topic, event, n, d) { return enc.encode(topic + '|' + event + '|' + n + '|' + d); }
  // The database function isn't there yet (live-keys.sql not run): fall back to the old, unsigned way.
  function missing(err) {
    var m = String((err && (err.code + ' ' + err.message)) || '');
    return /PGRST202|42883|404|Could not find the function|does not exist/i.test(m);
  }

  // ---------- The teacher's screen ----------
  // host(topic, client) -> { wrap(event, payload) -> Promise<message to send> }
  S.host = function (topic, client) {
    var n = 0, priv = null, ready;
    if (!subtle) ready = Promise.resolve();
    else {
      ready = subtle.generateKey(ALG, false, ['sign', 'verify']).then(function (kp) {
        priv = kp.privateKey;
        return subtle.exportKey('raw', kp.publicKey);
      }).then(function (raw) {
        var pub = b64(raw), tries = 0;
        function claim() {
          return client.rpc('live_claim', { p_topic: topic, p_key: pub }).then(function (r) {
            if (r.error && !missing(r.error) && ++tries < 4) return new Promise(function (ok) { setTimeout(ok, 1500 * tries); }).then(claim);
            if (r.error && !missing(r.error)) console.warn('Game key not saved', r.error);
            if (r.data === false) console.warn('This class code belongs to another account');
          });
        }
        // Don't hold the game up for long if the database is slow: messages sent before the key is
        // saved are simply re-checked by students once it is.
        return Promise.race([claim(), new Promise(function (ok) { setTimeout(ok, 5000); })]);
      }).catch(function (e) { console.warn('Signing off', e); priv = null; });
    }
    return {
      wrap: function (event, payload) {
        return ready.then(function () {
          var d = JSON.stringify(payload || {}), k = ++n;
          if (!priv) return { _ls: 1, d: d, n: k };
          return subtle.sign(SIG, priv, text(topic, event, k, d)).then(function (sig) { return { _ls: 1, d: d, n: k, s: b64(sig) }; });
        });
      }
    };
  };

  // ---------- A student's device ----------
  // guest(topic, client) -> { open(event, message) -> Promise<payload or null> }
  S.guest = function (topic, client) {
    var mode = 'unknown', key = null, keyText = '', fetchedAt = 0, fetching = null, last = {};
    function fetchKey() {
      if (fetching) return fetching;
      fetchedAt = Date.now();
      fetching = client.rpc('live_key', { p_topic: topic }).then(function (r) {
        if (r.error) { if (missing(r.error)) mode = 'legacy'; return; }
        mode = 'strict';
        if (!r.data) { key = null; keyText = ''; return; }
        if (r.data === keyText) return;
        keyText = r.data;
        return subtle.importKey('raw', unb64(r.data), ALG, false, ['verify']).then(function (k) { key = k; });
      }, function () {}).then(function () { fetching = null; }, function () { fetching = null; });
      return fetching;
    }
    if (subtle) fetchKey(); else mode = 'legacy';
    function check(event, m) {
      if (!key || !m.s) return Promise.resolve(false);
      var k = key, kt = keyText;
      return subtle.verify(SIG, k, unb64(m.s), text(topic, event, m.n, m.d)).then(function (ok) {
        if (!ok) return false;
        // Each message is used once: a copy played again later is dropped.
        if (typeof m.n !== 'number' || m.n <= (last[kt] || 0)) return false;
        last[kt] = m.n;
        return true;
      }, function () { return false; });
    }
    return {
      open: function (event, m) {
        var wait = fetching || Promise.resolve();
        return wait.then(function () {
          var signed = m && m._ls === 1 && typeof m.d === 'string';
          function parse() { try { return JSON.parse(m.d); } catch (e) { return null; } }
          if (mode === 'legacy' || mode === 'unknown') return signed ? parse() : m;
          if (!signed) return null;
          return check(event, m).then(function (ok) {
            if (ok) return parse();
            // The teacher may have started a new game (new key) since we looked: look again, at most every 2 seconds.
            if (Date.now() - fetchedAt < 2000) return null;
            return fetchKey().then(function () { return check(event, m); }).then(function (ok2) { return ok2 ? parse() : null; });
          });
        });
      }
    };
  };

  // Load this file once from the two game wires (assets/bingo-live.js and assets/live-core.js).
  S.ready = function () { return Promise.resolve(S); };
})();
