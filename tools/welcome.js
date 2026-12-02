// Home page welcome banner: the mascot greets the teacher beside a classroom window. The view out of
// the window follows the teacher's own time of day (sunrise, daytime, sunset, night) and the thing on
// the windowsill follows the season. The time zone comes from Settings (default: this computer).
(function () {
  var TT = window.TT;

  // The teacher's local time. Settings can name a time zone; otherwise the computer's clock is used.
  TT.clock = function () {
    var now = new Date(), tz = TT.settings && TT.settings.tz;
    if (tz && tz !== 'auto') {
      try {
        var parts = {}, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: 'numeric', minute: 'numeric', weekday: 'long', month: 'long', day: 'numeric' });
        f.formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
        return { hour: (+parts.hour) % 24, minute: +parts.minute, text: parts.weekday + ', ' + parts.month + ' ' + parts.day };
      } catch (e) { /* unknown zone: fall back to the computer's clock */ }
    }
    return { hour: now.getHours(), minute: now.getMinutes(), text: now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) };
  };
  TT.TIME_ZONES = [['auto', 'Match This Computer'], ['America/New_York', 'Eastern Time'], ['America/Chicago', 'Central Time'], ['America/Denver', 'Mountain Time'],
    ['America/Phoenix', 'Arizona'], ['America/Los_Angeles', 'Pacific Time'], ['America/Anchorage', 'Alaska'], ['Pacific/Honolulu', 'Hawaii'],
    ['America/Halifax', 'Atlantic Time'], ['America/Puerto_Rico', 'Puerto Rico'], ['Europe/London', 'United Kingdom and Ireland'], ['Europe/Paris', 'Central Europe'],
    ['Africa/Johannesburg', 'South Africa'], ['Asia/Dubai', 'Gulf (Dubai)'], ['Asia/Kolkata', 'India'], ['Asia/Manila', 'Philippines and Singapore'],
    ['Asia/Tokyo', 'Japan and Korea'], ['Australia/Sydney', 'Eastern Australia'], ['Pacific/Auckland', 'New Zealand']];

  // Which part of the day it is, for the sky outside the window.
  function phase(hr) { return hr >= 5 && hr < 8 ? 'sunrise' : hr >= 8 && hr < 17 ? 'day' : hr >= 17 && hr < 20 ? 'sunset' : 'night'; }
  var SKY = {
    sunrise: ['#FFB38A', '#FFD9A0', '#BFE3FF'], day: ['#49A8FF', '#8FD0FF', '#D8F1FF'],
    sunset: ['#3B2A8C', '#D9508A', '#FFB05C'], night: ['#0E1447', '#1B2466', '#2B3A8C']
  };
  var HILL = { sunrise: '#6FA06A', day: '#4FB86B', sunset: '#3A2A6B', night: '#1A2052' };

  // ----- little things for the windowsill, one per season -----
  function leaf(x, y, r, s, c) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')"><path d="M0 0 L-6 -10 L-16 -8 L-13 -18 L-24 -24 L-13 -28 L-16 -40 L-6 -34 L0 -48 L6 -34 L16 -40 L13 -28 L24 -24 L13 -18 L16 -8 L6 -10 Z" fill="' + c + '"/><path d="M0 0 V-34" stroke="#8A3A12" stroke-width="2" fill="none"/><path d="M0 0 l3 9" stroke="#8A3A12" stroke-width="3" stroke-linecap="round"/></g>';
  }
  function pot(x, y, top) {
    return '<g transform="translate(' + x + ' ' + y + ')">' + top + '<path d="M-17 -24 H17 L13 0 H-13 Z" fill="#E07A45"/><rect x="-20" y="-29" width="40" height="8" rx="3" fill="#F09560"/></g>';
  }
  function flower(c, mid) {
    return '<path d="M0 -24 V-52" stroke="#2F9E5B" stroke-width="4" stroke-linecap="round"/><path d="M0 -36 q-14 -2 -16 -14 q13 0 16 14Z M0 -40 q14 -2 16 -14 q-13 0 -16 14Z" fill="#3CCB7F"/>' +
      [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-66" rx="7" ry="11" fill="' + c + '" transform="rotate(' + a + ' 0 -56)"/>'; }).join('') + '<circle cx="0" cy="-56" r="6" fill="' + mid + '"/>';
  }
  // December's windowsill: a full tree in a red pot, with layered branches, twinkling lights,
  // shiny ornaments, a glowing star and a little gift beside it.
  function tier(b, w, h, c) {
    var d = 'M0 ' + (b - h) + ' L' + w + ' ' + b, n = w > 30 ? 5 : w > 24 ? 4 : 3, step = 2 * w / n;
    for (var i = 0; i < n; i++) { var x0 = w - i * step; d += ' Q' + (x0 - step / 2) + ' ' + (b + 7) + ' ' + (x0 - step) + ' ' + b; }
    return '<path d="' + d + 'Z" fill="' + c + '" stroke-linejoin="round"/>';
  }
  function xmasTree() {
    var T = [[-30, 38, 36], [-56, 30, 32], [-80, 22, 30]], out = '<g transform="translate(150 244)">';
    out += '<ellipse cx="0" cy="-70" rx="60" ry="64" fill="url(#hwtree)" opacity=".55"/>';
    // gift on the sill
    out += '<g transform="translate(44 0)"><rect x="-13" y="-22" width="26" height="22" rx="3" fill="#7C5CFF"/><rect x="-15" y="-26" width="30" height="7" rx="2.5" fill="#9B82FF"/><rect x="-3" y="-26" width="6" height="26" fill="#FFC233"/><path d="M0 -26 q-12 -12 -12 -2 q0 4 12 2 q12 -12 12 -2 q0 4 -12 2Z" fill="#FFC233"/></g>';
    // trunk and pot
    out += '<rect x="-6" y="-50" width="12" height="28" rx="2" fill="#7A4A22"/><rect x="-6" y="-50" width="4" height="28" fill="#9A6234"/><path d="M-6 -36 h12 M-6 -30 h12" stroke="#5E3818" stroke-width="1.2" opacity=".6"/>' +
      '<path d="M-19 -22 H19 L15 0 H-15 Z" fill="#D9434A"/><path d="M-19 -22 H-6 L-8 0 H-15 Z" fill="#EC5A60"/>' +
      '<rect x="-22" y="-28" width="44" height="9" rx="3" fill="#F06A6F"/><path d="M-17 -12 H17" stroke="#FFC233" stroke-width="3"/>';
    out += '<g transform="translate(0 -14)">';
    // branches: a darker layer behind, a brighter layer in front, a light edge on the left
    T.forEach(function (t) { out += tier(t[0] + 3, t[1] + 3, t[2] + 2, '#12703F'); });
    T.forEach(function (t) { out += tier(t[0], t[1], t[2], '#1E9E57'); });
    T.forEach(function (t) { out += '<path d="M0 ' + (t[0] - t[2]) + ' L' + (-t[1] * 0.92) + ' ' + (t[0] - 1) + ' L' + (-t[1] * 0.35) + ' ' + (t[0] - 1) + 'Z" fill="#34C072" opacity=".75"/>'; });
    // light strings draped across each layer
    var strings = [['M-31 -44 Q0 -32 30 -50', [[-24, -41], [-12, -38], [0, -38], [12, -40], [24, -46]]],
      ['M-23 -68 Q0 -58 22 -73', [[-17, -65], [-5, -63], [7, -64], [17, -69]]],
      ['M-14 -90 Q0 -84 13 -94', [[-9, -88], [2, -87], [10, -91]]]];
    var bc = ['#FFE066', '#FF7A85', '#7CD8FF', '#FFE066', '#B79BFF'], k = 0;
    strings.forEach(function (s) {
      out += '<path d="' + s[0] + '" fill="none" stroke="#0B4A2A" stroke-width="1.4" opacity=".7"/>';
      s[1].forEach(function (b) { var c = bc[k % bc.length]; out += '<circle class="hw-bulb" style="animation-delay:-' + (k * 0.37).toFixed(2) + 's" cx="' + b[0] + '" cy="' + b[1] + '" r="2.4" fill="' + c + '"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="5" fill="' + c + '" opacity=".25" class="hw-bulb" style="animation-delay:-' + (k * 0.37).toFixed(2) + 's"/>'; k++; });
    });
    // ornaments with a shine
    [[-19, -34, 4.6, '#E5484D'], [17, -36, 4.6, '#FFC233'], [-3, -47, 4, '#4DA3FF'], [-13, -58, 4, '#FFC233'], [12, -58, 4, '#E5484D'], [1, -76, 3.6, '#FF8FB8'], [-7, -96, 3.2, '#4DA3FF']].forEach(function (o) {
      out += '<circle cx="' + o[0] + '" cy="' + o[1] + '" r="' + o[2] + '" fill="' + o[3] + '"/><circle cx="' + (o[0] - o[2] * 0.35) + '" cy="' + (o[1] - o[2] * 0.35) + '" r="' + (o[2] * 0.32) + '" fill="#fff" opacity=".8"/>';
    });
    // star with a soft glow
    out += '<circle class="hw-glow" cx="0" cy="-113" r="15" fill="url(#hwstar)"/>' +
      '<path d="M0 -125 l3.8 8 l8.7 1.1 l-6.4 6 l1.7 8.6 l-7.8 -4.3 l-7.8 4.3 l1.7 -8.6 l-6.4 -6 l8.7 -1.1Z" fill="#FFC233" stroke="#E09A00" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M0 -121 l2 4.4 l-2 3 Z" fill="#FFF3B0"/>';
    return out + '</g></g>';
  }
  var TREE_DEFS = '<radialGradient id="hwtree"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="hwstar"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".95"/><stop offset="1" stop-color="#FFE066" stop-opacity="0"/></radialGradient>';

  // A string of holiday lights draped along the top of the banner, sized to the banner's width.
  TT.homeLights = function (width) {
    var seg = 92, n = Math.max(4, Math.round(width / seg)), sw = width / n, H = 46, wire = '', bulbs = '';
    var cols = ['#FF5C64', '#FFC233', '#3CCB7F', '#4DA3FF', '#FF8FB8'];
    for (var i = 0; i < n; i++) {
      var x0 = i * sw, x1 = x0 + sw, xm = x0 + sw / 2;
      wire += (i ? ' ' : 'M' + x0.toFixed(1) + ' 4') + ' Q' + xm.toFixed(1) + ' 26 ' + x1.toFixed(1) + ' 4';
      [0.25, 0.5, 0.75].forEach(function (f, j) {
        var t = f, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * xm + t * t * x1, y = (1 - t) * (1 - t) * 4 + 2 * (1 - t) * t * 26 + t * t * 4;
        var ang = (t - 0.5) * -50, c = cols[(i * 3 + j) % cols.length], d = (((i * 3 + j) * 0.41) % 2.4).toFixed(2);
        bulbs += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ang.toFixed(0) + ')">' +
          '<circle class="wl-halo" style="animation-delay:-' + d + 's" cx="0" cy="11" r="11" fill="' + c + '"/>' +
          '<rect x="-3" y="-1" width="6" height="5" rx="1.2" fill="#2B2350"/>' +
          '<path class="wl-bulb" style="animation-delay:-' + d + 's" d="M0 3 C-6 5 -6 13 0 18 C6 13 6 5 0 3Z" fill="' + c + '"/>' +
          '<ellipse cx="-1.6" cy="9" rx="1.2" ry="2.6" fill="#fff" opacity=".7"/></g>';
      });
    }
    return '<svg width="' + width + '" height="' + H + '" viewBox="0 0 ' + width + ' ' + H + '" aria-hidden="true" focusable="false"><path d="' + wire + '" fill="none" stroke="#1B1440" stroke-width="2.2" stroke-linecap="round"/>' + bulbs + '</svg>';
  };

  var SILL = {
    harvest: function () { return leaf(112, 245, -30, 1.35, '#E8601C') + leaf(204, 247, 36, 1.0, '#F08A2A'); },
    fall: function () { return leaf(112, 245, -30, 1.35, '#E8601C') + leaf(204, 247, 36, 1.0, '#F5AE14'); },
    halloween: function () { return '<g transform="translate(150 244)"><path d="M-2 -40 q4 -10 12 -8" stroke="#3E7A2E" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-16" cy="-20" rx="18" ry="20" fill="#F2861E"/><ellipse cx="16" cy="-20" rx="18" ry="20" fill="#F2861E"/><ellipse cx="0" cy="-20" rx="16" ry="21" fill="#FF9D2E"/><path d="M-13 -26 l6 -8 l5 8Z M13 -26 l-6 -8 l-5 8Z" fill="#3A1B05"/><path d="M-14 -13 q14 12 28 0 q-14 4 -28 0Z" fill="#3A1B05"/></g>'; },
    holidays: function () { return xmasTree(); },
    winter: function () { return '<g transform="translate(150 244)"><circle cx="0" cy="-16" r="17" fill="#fff"/><circle cx="0" cy="-42" r="12" fill="#fff"/><circle cx="-4" cy="-44" r="2" fill="#1B1740"/><circle cx="4" cy="-44" r="2" fill="#1B1740"/><path d="M0 -40 l9 3 l-9 2Z" fill="#FF8A1F"/><path d="M-12 -32 h24" stroke="#E0484D" stroke-width="5" stroke-linecap="round"/></g>'; },
    newyear: function () { return '<g transform="translate(150 244)"><path d="M-12 0 L-20 -44 H20 L12 0Z" fill="#7C5CFF"/><path d="M-20 -44 L0 -70 L20 -44Z" fill="#FFC043"/><circle cx="0" cy="-72" r="6" fill="#FF5C8A"/><path d="M-17 -28 H17 M-14 -14 H14" stroke="#FFC043" stroke-width="4"/></g>'; },
    valentine: function () { return pot(150, 244, '<path d="M0 -24 V-44" stroke="#2F9E5B" stroke-width="4"/><path d="M0 -46 C-22 -66 -30 -40 0 -22 C30 -40 22 -66 0 -46Z" fill="#FF5C8A" transform="translate(0 -22)"/>'); },
    stpat: function () { return pot(150, 244, '<path d="M0 -24 V-46" stroke="#2F9E5B" stroke-width="4"/>' + [0, 120, 240].map(function (a) { return '<path d="M0 -52 C-14 -70 -20 -50 0 -46 C20 -50 14 -70 0 -52Z" fill="#1FB565" transform="rotate(' + a + ' 0 -48)"/>'; }).join('')); },
    spring: function () { return pot(150, 244, flower('#FF8FB8', '#FFD43B')); },
    summer: function () { return pot(150, 244, flower('#FFC043', '#8A4B12')); },
    school: function () { return '<g transform="translate(150 244)"><path d="M0 -34 q4 -10 12 -10" stroke="#6B3E1B" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0 -34 C-26 -44 -30 -6 -8 0 q8 3 8 0 q0 3 8 0 C30 -6 26 -44 0 -34Z" fill="#E5484D"/><ellipse cx="-10" cy="-22" rx="4" ry="7" fill="#fff" opacity=".35"/><g transform="translate(38 -6) rotate(-12)"><rect x="-26" y="-5" width="44" height="10" fill="#FFD43B"/><path d="M18 -5 l12 5 l-12 5Z" fill="#F2C28A"/><rect x="-32" y="-5" width="7" height="10" fill="#FF8FB8"/></g></g>'; }
  };
  function plain() { return pot(150, 244, '<path d="M0 -24 q-20 -10 -18 -34 q16 8 18 34Z M0 -24 q20 -12 20 -38 q-17 10 -20 38Z M0 -24 q-4 -26 0 -48 q5 22 0 48Z" fill="#3CCB7F"/>'); }

  // The window and sill as one SVG. hr is 0 to 23, season is a TT.season() entry or null.
  TT.homeWindow = function (hr, season) {
    var ph = phase(hr), sky = SKY[ph], id = 'hw' + ph, out = '';
    out += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".6" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>' +
      TREE_DEFS + '<clipPath id="' + id + 'c"><rect x="52" y="22" width="236" height="210"/></clipPath></defs>';
    // sky and what is in it
    var body = '<rect x="52" y="22" width="236" height="210" fill="url(#' + id + ')"/>';
    if (ph === 'night') {
      body += [[84, 60, 2.2], [120, 96, 1.6], [150, 48, 1.8], [196, 120, 2], [100, 150, 1.5], [250, 150, 1.7], [178, 82, 1.3], [230, 44, 1.4]].map(function (s, i) { return '<circle class="hw-star" style="animation-delay:-' + (i * 0.7) + 's" cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#FFF3C4"/>'; }).join('') +
        '<path class="hw-star" d="M92 104 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3Z M214 164 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2Z" fill="#FFE08A"/>' +
        '<circle cx="232" cy="78" r="46" fill="url(#' + id + 'g)" opacity=".5"/><path d="M246 52 a30 30 0 1 0 14 50 a24 24 0 1 1 -14 -50Z" fill="#FFE9A8"/>';
    } else {
      var sun = ph === 'sunrise' ? [104, 196, '#FFD43B'] : ph === 'sunset' ? [236, 190, '#FFB05C'] : hr < 12 ? [112, 86, '#FFD43B'] : [232, 80, '#FFD43B'];
      body += '<circle cx="' + sun[0] + '" cy="' + sun[1] + '" r="64" fill="url(#' + id + 'g)"/><circle class="hw-sun" cx="' + sun[0] + '" cy="' + sun[1] + '" r="26" fill="' + sun[2] + '"/>';
      var cloud = ph === 'sunset' ? '#FFC9A8' : '#fff';
      body += '<g class="hw-cloud" fill="' + cloud + '" opacity="' + (ph === 'day' ? '.95' : '.75') + '"><ellipse cx="190" cy="66" rx="30" ry="12"/><ellipse cx="170" cy="60" rx="18" ry="12"/><ellipse cx="206" cy="58" rx="16" ry="11"/></g>' +
        '<g class="hw-cloud two" fill="' + cloud + '" opacity=".8"><ellipse cx="96" cy="132" rx="24" ry="9"/><ellipse cx="110" cy="126" rx="14" ry="9"/></g>';
    }
    // far hills (snowy in winter) and, in winter, falling snow
    var snowy = season && (season.id === 'winter' || season.id === 'holidays');
    body += '<path d="M52 232 V196 q40 -30 84 -8 q30 -26 70 -6 q40 -22 82 4 V232Z" fill="' + (snowy ? (ph === 'night' ? '#C9D6FF' : '#F4F9FF') : HILL[ph]) + '"/>';
    if (snowy) body += [[80, 40], [130, 90], [176, 30], [220, 110], [260, 60], [104, 150], [240, 170], [156, 140]].map(function (s, i) { return '<circle class="hw-snow" style="animation-delay:-' + (i * 0.9) + 's" cx="' + s[0] + '" cy="' + s[1] + '" r="3" fill="#fff"/>'; }).join('');
    out += '<g clip-path="url(#' + id + 'c)">' + body + '</g>';
    // glass shine and, in winter, frost in the pane corners
    var glass = '<path d="M64 108 L104 30 H126 L86 108Z M190 108 L222 46 H234 L202 108Z M64 220 L92 140 H104 L76 220Z" fill="#fff" opacity=".13"/>';
    if (snowy) glass += [[52, 232, 1, 1], [288, 232, -1, 1], [52, 124, 1, 1], [288, 124, -1, 1]].map(function (c) {
      return '<path d="M' + c[0] + ' ' + c[1] + ' v-26 q' + (8 * c[2]) + ' 4 ' + (10 * c[2]) + ' 12 q6 -10 ' + (14 * c[2]) + ' -4 q2 10 ' + (14 * c[2]) + ' 18Z" fill="#fff" opacity=".7"/>';
    }).join('');
    out += '<g clip-path="url(#' + id + 'c)">' + glass + '</g>';
    // window frame: wood with a bevel (light top and left, shaded bottom and right), soft grain and mitered corners
    out += '<path fill-rule="evenodd" d="M44 6 H296 a8 8 0 0 1 8 8 V240 H36 V14 a8 8 0 0 1 8 -8Z M52 22 V232 H288 V22Z" fill="#A9643A"/>' +
      '<path d="M44 6 H296 a8 8 0 0 1 8 8 L292 18 H48 L36 14 a8 8 0 0 1 8 -8Z" fill="#C98552"/>' +
      '<path d="M36 14 L48 18 V236 L36 240Z" fill="#BB7746"/>' +
      '<path d="M304 14 L292 18 V236 L304 240Z" fill="#8C4E2A"/>' +
      '<path d="M52 22 H288 V232 H52Z" fill="none" stroke="#6E3B1A" stroke-width="4"/>' +
      '<path d="M50 20 H290" stroke="#E3A26C" stroke-width="1.6" opacity=".7"/>' +
      '<path d="M41 40 q2 50 -1 100 q-2 50 1 90 M298 36 q-2 60 1 110 q2 40 -1 84 M80 11 q60 2 110 -1 q50 -2 96 1" fill="none" stroke="#7A4220" stroke-width="1" opacity=".35"/>' +
      '<path d="M36 14 L52 22 M304 14 L288 22" stroke="#7A4220" stroke-width="1.2" opacity=".45"/>' +
      // muntins with a lit edge and a little shadow on the glass
      '<path d="M176 24 V232 M54 130 H288" stroke="#1B2466" stroke-width="3" opacity=".12"/>' +
      '<rect x="165" y="22" width="10" height="210" fill="#A9643A"/><rect x="52" y="119" width="236" height="10" fill="#A9643A"/>' +
      '<path d="M166.5 22 V119 M166.5 129 V232 M52 120.5 H165 M175 120.5 H288" stroke="#D18E5A" stroke-width="2"/>' +
      '<rect x="163" y="117" width="14" height="14" rx="2" fill="#B56E40"/>';
    // sill with a warm glow: a front edge, a groove and two brackets underneath
    out += '<ellipse cx="170" cy="246" rx="140" ry="24" fill="#FFD58A" opacity="' + (ph === 'night' || ph === 'sunset' ? '.22' : '.12') + '"/>' +
      '<path d="M34 260 H306 V288 a8 8 0 0 1 -8 8 H42 a8 8 0 0 1 -8 -8Z" fill="#8E4E28"/><path d="M34 266 H306" stroke="#6E3B1A" stroke-width="3" opacity=".6"/>' +
      '<path d="M50 260 v14 q0 8 10 8 h4 v-22Z M290 260 v14 q0 8 -10 8 h-4 v-22Z" fill="#7A4220"/>' +
      '<rect x="18" y="240" width="304" height="20" rx="5" fill="#C87A42"/><rect x="18" y="240" width="304" height="7" rx="3.5" fill="#E09A5C"/>' +
      '<path d="M22 256 H318" stroke="#A9643A" stroke-width="2" opacity=".7"/>';
    // a soft drift of snow along the sill in winter
    if (snowy) out += '<path d="M20 243 q0 -7 10 -7 q14 -6 30 -1 q20 -6 40 0 q24 -7 46 -1 q26 -6 52 0 q24 -7 48 -1 q22 -6 42 0 q14 -4 22 2 q4 3 2 8 H20Z" fill="#fff"/><path d="M28 238 q40 -4 80 0 M180 238 q50 -4 100 0" stroke="#D8E6FF" stroke-width="1.5" fill="none"/>';
    out += (season && SILL[season.id] ? SILL[season.id]() : plain());
    return '<svg viewBox="0 0 340 300" aria-hidden="true" focusable="false">' + out + '</svg>';
  };
  TT.dayPhase = phase;
})();
