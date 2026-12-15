/* Plaatsbegrip – OpenBoard-widget
 * Een mannetje en een kubus: voor, achter, naast, onder en boven. Kies welke begrippen er staan, toon de woorden
 * eronder of niet. Oefenen: een woord flitst (of blijft staan, met voorlezen), de klas tikt het juiste plaatje aan
 * (groen = juist, rood = nog eens). Gebouwd op dezelfde opbouw als Vormen.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var FONT = '"Segoe UI", Arial, sans-serif';
  var INK = '#18212f';

  // de vijf plaatsbegrippen (de klas kijkt naar het mannetje ten opzichte van de kubus)
  var FIGUREN = [
    { id: 'voor', naam: 'voor', kleur: '#4b8ff0' },
    { id: 'achter', naam: 'achter', kleur: '#4b8ff0' },
    { id: 'naast', naam: 'naast', kleur: '#4b8ff0' },
    { id: 'onder', naam: 'onder', kleur: '#4b8ff0' },
    { id: 'boven', naam: 'boven', kleur: '#4b8ff0' }
  ];
  function fig(id) { for (var i = 0; i < FIGUREN.length; i++) if (FIGUREN[i].id === id) return FIGUREN[i]; return null; }

  // ---------- Voorkeuren (OpenBoard bewaart ze per widget in het document) ----------
  // Sleutels: keuze (id's van de getoonde begrippen met komma's; leeg = alle), namen ('1'|'0': woord onder het plaatje),
  // flits ('1'|'0': bij oefenen verdwijnt het woord na een paar seconden; '0' = het blijft staan).
  // Nooit hernoemen of een andere betekenis geven: oude lessen bewaren deze waarden.
  var HAS_SANKORE = !!(window.sankore && typeof sankore.preference === 'function');
  function prefGet(k, d) {
    if (HAS_SANKORE) {
      try {
        var v = sankore.preference(k, '');
        if (v !== '' && v !== null && v !== undefined) return String(v);
      } catch (e) {}
      return d;
    }
    try { var l = localStorage.getItem('plaatsbegrip.' + k); if (l !== null) return l; } catch (e) {}
    return d;
  }
  function prefSet(k, v) {
    if (HAS_SANKORE) {
      try { sankore.setPreference(k, String(v)); } catch (e) {}
      return;
    }
    try { localStorage.setItem('plaatsbegrip.' + k, String(v)); } catch (e) {}
  }

  var state = { keuze: [], namen: true, flits: true, oefenen: null };
  (function load() {
    var k = prefGet('keuze', ''), l = k ? k.split(',') : [], i;
    for (i = 0; i < l.length; i++) if (fig(l[i]) && state.keuze.indexOf(l[i]) < 0) state.keuze.push(l[i]);
    if (!state.keuze.length) for (i = 0; i < FIGUREN.length; i++) state.keuze.push(FIGUREN[i].id);
    state.namen = prefGet('namen', '1') !== '0';
    state.flits = prefGet('flits', '1') !== '0';
  })();
  function getoond() {
    var uit = [];
    for (var i = 0; i < FIGUREN.length; i++) if (state.keuze.indexOf(FIGUREN[i].id) >= 0) uit.push(FIGUREN[i]);
    return uit;
  }

  // ---------- SVG ----------
  function $(id) { return document.getElementById(id); }
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  // kleur lichter (f > 0) of donkerder (f < 0)
  function tint(hex, f) {
    var n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    for (var i = 0; i < 3; i++) c[i] = Math.round(f > 0 ? c[i] + (255 - c[i]) * f : c[i] * (1 + f));
    return '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1);
  }
  function pts(a) { var s = []; for (var i = 0; i < a.length; i++) s.push(a[i][0].toFixed(1) + ',' + a[i][1].toFixed(1)); return s.join(' '); }
  function veelhoek(n, cx, cy, r, draai) {
    var a = [];
    for (var i = 0; i < n; i++) {
      var h = (draai || 0) + i * 2 * Math.PI / n - Math.PI / 2;
      a.push([cx + r * Math.cos(h), cy + r * Math.sin(h)]);
    }
    return a;
  }
  var uid = 0;
  function verloop(defs, kleur, radiaal) {
    var id = 'v' + (++uid), g;
    if (radiaal) {
      g = el('radialGradient', { id: id, cx: '35%', cy: '30%', r: '75%' }, defs);
      el('stop', { offset: '0%', 'stop-color': tint(kleur, 0.75) }, g);
      el('stop', { offset: '55%', 'stop-color': kleur }, g);
      el('stop', { offset: '100%', 'stop-color': tint(kleur, -0.35) }, g);
    } else {
      g = el('linearGradient', { id: id, x1: '0', y1: '0', x2: '1', y2: '0' }, defs);
      el('stop', { offset: '0%', 'stop-color': tint(kleur, -0.2) }, g);
      el('stop', { offset: '35%', 'stop-color': tint(kleur, 0.45) }, g);
      el('stop', { offset: '100%', 'stop-color': tint(kleur, -0.3) }, g);
    }
    return 'url(#' + id + ')';
  }

  // Kubus met linksonder-voor op (x, y), zijde z (schuine projectie, zoals bij Vormen).
  function kubus(g, x, y, z) {
    var k = '#4b8ff0', rand = tint(k, -0.35), d = z * 0.38;
    var A = [x, y], B = [x + z, y], C = [x + z, y - z], D = [x, y - z];
    var C2 = [C[0] + d, C[1] - d], D2 = [D[0] + d, D[1] - d], B2 = [B[0] + d, B[1] - d];
    var lijn = { stroke: rand, 'stroke-width': 3, 'stroke-linejoin': 'round' };
    el('polygon', merge({ points: pts([A, B, C, D]), fill: k }, lijn), g);
    el('polygon', merge({ points: pts([D, C, C2, D2]), fill: tint(k, 0.4) }, lijn), g);
    el('polygon', merge({ points: pts([B, B2, C2, C]), fill: tint(k, -0.25) }, lijn), g);
  }
  // Mannetje met de voeten op (x, y) en hoogte h.
  function mannetje(g, x, y, h) {
    var r = h * 0.14, hy = y - h + r, schouder = y - h + 2.1 * r, heup = y - h * 0.4, bw = h * 0.3;
    var huid = '#f6c7a1', shirt = '#e5484d', broek = '#2b387c', ink = INK;
    // benen
    el('line', { x1: x - bw * 0.22, y1: heup, x2: x - bw * 0.3, y2: y, stroke: broek, 'stroke-width': h * 0.09, 'stroke-linecap': 'round' }, g);
    el('line', { x1: x + bw * 0.22, y1: heup, x2: x + bw * 0.3, y2: y, stroke: broek, 'stroke-width': h * 0.09, 'stroke-linecap': 'round' }, g);
    // armen
    el('line', { x1: x - bw * 0.45, y1: schouder + h * 0.04, x2: x - bw * 0.95, y2: heup - h * 0.02, stroke: shirt, 'stroke-width': h * 0.07, 'stroke-linecap': 'round' }, g);
    el('line', { x1: x + bw * 0.45, y1: schouder + h * 0.04, x2: x + bw * 0.95, y2: heup - h * 0.02, stroke: shirt, 'stroke-width': h * 0.07, 'stroke-linecap': 'round' }, g);
    // lijf
    el('rect', { x: x - bw / 2, y: schouder, width: bw, height: heup - schouder + h * 0.04, rx: bw * 0.3, ry: bw * 0.3, fill: shirt, stroke: tint(shirt, -0.3), 'stroke-width': 2 }, g);
    // hoofd met haar, ogen en lach
    el('circle', { cx: x, cy: hy, r: r, fill: huid, stroke: tint(huid, -0.3), 'stroke-width': 2 }, g);
    el('path', { d: 'M' + (x - r) + ' ' + (hy - r * 0.1) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + (hy - r * 0.1) +
      ' Q' + x + ' ' + (hy - r * 0.55) + ' ' + (x - r) + ' ' + (hy - r * 0.1) + ' Z', fill: '#6b4423' }, g);
    el('circle', { cx: x - r * 0.38, cy: hy + r * 0.05, r: r * 0.12, fill: ink }, g);
    el('circle', { cx: x + r * 0.38, cy: hy + r * 0.05, r: r * 0.12, fill: ink }, g);
    el('path', { d: 'M' + (x - r * 0.4) + ' ' + (hy + r * 0.38) + ' Q' + x + ' ' + (hy + r * 0.7) + ' ' + (x + r * 0.4) + ' ' + (hy + r * 0.38),
      fill: 'none', stroke: ink, 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
  }
  // Tekent het plaatje voor begrip f in een vak rond (cx, cy) met maat s.
  function teken(g, defs, f, cx, cy, s) {
    var grond = cy + s * 0.42, z = s * 0.42, h = s * 0.5, d = z * 0.38;
    el('line', { x1: cx - s * 0.62, y1: grond, x2: cx + s * 0.62, y2: grond, stroke: '#c9d1de', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    var kx = cx - (z + d) / 2; // kubus in het midden
    switch (f.id) {
      case 'voor': // mannetje vooraan, voor de kubus (overlapt de kubus, staat iets lager)
        kubus(g, kx, grond - s * 0.06, z);
        mannetje(g, cx - d * 0.1, grond + s * 0.02, h * 0.95);
        break;
      case 'achter': // mannetje achter de kubus: eerst het mannetje, de kubus dekt hem af
        // kubus iets kleiner, zodat het hoofd en de schouders erboven uitsteken
        var az = z * 0.78;
        mannetje(g, cx + az * 0.3, grond - s * 0.1, h);
        kubus(g, cx - (az + az * 0.38) / 2, grond, az);
        break;
      case 'naast':
        kubus(g, cx - s * 0.5, grond, z);
        mannetje(g, cx + s * 0.32, grond, h);
        break;
      case 'onder': // kubus op een plank, het mannetje eronder
        var py = grond - h - s * 0.06, pl = cx - s * 0.42, pr = cx + s * 0.42;
        el('rect', { x: pl, y: py, width: pr - pl, height: s * 0.045, rx: 4, ry: 4, fill: '#b08a5c', stroke: '#7a5a34', 'stroke-width': 2 }, g);
        el('line', { x1: pl + s * 0.04, y1: py, x2: pl + s * 0.04, y2: grond, stroke: '#7a5a34', 'stroke-width': s * 0.035 }, g);
        el('line', { x1: pr - s * 0.04, y1: py, x2: pr - s * 0.04, y2: grond, stroke: '#7a5a34', 'stroke-width': s * 0.035 }, g);
        kubus(g, cx - (z * 0.62 + z * 0.62 * 0.38) / 2, py, z * 0.62);
        mannetje(g, cx, grond, h * 0.92);
        break;
      case 'boven': // mannetje staat op de kubus
        var kz = z * 0.85;
        kubus(g, cx - (kz + kz * 0.38) / 2, grond, kz);
        mannetje(g, cx + kz * 0.19, grond - kz - kz * 0.19, h * 0.78);
        break;
    }
  }
  function merge(a, b) { for (var k in b) if (b.hasOwnProperty(k)) a[k] = b[k]; return a; }

  var W = 1000, H = 600;
  function render() {
    var svg = $('board'), i;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var st = $('stageIn'), sw = st.clientWidth, sh = st.clientHeight;
    W = sh > 0 ? Math.round(Math.max(700, Math.min(2200, H * sw / sh))) : 1000;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var defs = el('defs', {}, svg), lijst = getoond(), n = lijst.length;
    var namen = state.namen && !state.oefenen, top = state.oefenen ? 0 : 0;
    if (!n) {
      var t = el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', 'font-size': 26, 'font-family': FONT, fill: '#667085' }, svg);
      t.textContent = 'Kies bovenaan welke begrippen je wil tonen.';
    }
    // rooster met de grootste vakjes (vak iets breder dan hoog)
    var best = null, M = 14;
    for (var c = 1; c <= n; c++) {
      var r = Math.ceil(n / c), cw = (W - (c + 1) * M) / c, ch = (H - top - (r + 1) * M) / r;
      var s = Math.min(cw, (ch - (namen ? 44 : 10)) * 1.05);
      if (!best || s > best.s) best = { c: c, r: r, cw: cw, ch: ch, s: s };
    }
    for (i = 0; i < n; i++) {
      var f = lijst[i], col = i % best.c, row = Math.floor(i / best.c);
      // laatste rij centreren
      var inRij = row === best.r - 1 ? n - row * best.c : best.c, xs = (W - inRij * best.cw - (inRij - 1) * M) / 2;
      var x = xs + col * (best.cw + M), y = top + M + row * (best.ch + M);
      var oe = state.oefenen, kl = oe && oe.goed === f.id ? 'goed' : oe && oe.fout === f.id ? 'fout' : '';
      var g = el('g', { 'data-role': 'vorm', 'data-id': f.id, style: 'cursor:pointer' }, svg);
      el('rect', { x: x, y: y, width: best.cw, height: best.ch, rx: 16, ry: 16,
        fill: kl === 'goed' ? '#d3f2df' : kl === 'fout' ? '#ffd6d6' : '#ffffff',
        stroke: kl === 'goed' ? '#2f9e44' : kl === 'fout' ? '#e5484d' : '#e3e7ef', 'stroke-width': kl ? 5 : 1.5, 'class': 'vak' + (kl ? ' ' + kl : '') }, g);
      var maat = Math.min(best.s, best.cw) * 0.78, fy = y + (best.ch - (namen ? 40 : 0)) / 2;
      teken(g, defs, f, x + best.cw / 2, fy, maat);
      if (namen) {
        var nt = el('text', { x: x + best.cw / 2, y: y + best.ch - 16, 'text-anchor': 'middle', 'font-size': Math.max(16, Math.min(28, best.cw / 8)),
          'font-weight': 600, 'font-family': FONT, fill: INK, 'class': 'naam' }, g);
        nt.textContent = f.naam;
      }
    }
    // knoppen
    $('btnNamen').className = 'btn small toggle' + (state.namen ? ' on' : '');
    $('btnOefenen').disabled = n < 2;
    $('oefenbalk').className = 'oefenbalk' + (state.oefenen ? '' : ' hidden');
    $('btnOefenen').className = 'btn small primary' + (state.oefenen ? ' hidden' : '');
  }
  function bewaarKeuze() { prefSet('keuze', state.keuze.join(',')); }

  // ---------- Oefenen: een woord flitst, de klas tikt het plaatje aan ----------
  var flitsTimer = null, volgendeTimer = null;
  function stem() { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }
  function spreek(woord) {
    if (!stem()) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(woord), vs = window.speechSynthesis.getVoices(), i;
      u.lang = 'nl-BE'; u.rate = 0.85;
      for (i = 0; i < vs.length; i++) if (/^nl-BE/i.test(vs[i].lang)) { u.voice = vs[i]; break; }
      if (!u.voice) for (i = 0; i < vs.length; i++) if (/^nl/i.test(vs[i].lang)) { u.voice = vs[i]; break; }
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function startOefenen() {
    if (getoond().length < 2) return;
    state.oefenen = { woord: null, goed: null, fout: null, juist: 0, gedaan: 0 };
    volgende();
  }
  function stopOefenen() {
    clearTimeout(flitsTimer); clearTimeout(volgendeTimer);
    state.oefenen = null;
    render();
  }
  function volgende() {
    var oe = state.oefenen, lijst = getoond(), kies;
    clearTimeout(flitsTimer); clearTimeout(volgendeTimer);
    do { kies = lijst[Math.floor(Math.random() * lijst.length)].id; } while (lijst.length > 1 && kies === oe.woord);
    oe.woord = kies; oe.goed = null; oe.fout = null; oe.al = false;
    toonWoord(true);
    render();
  }
  function toonWoord(zichtbaar) {
    var oe = state.oefenen;
    $('flitswoord').textContent = zichtbaar ? fig(oe.woord).naam : '?';
    $('flitswoord').className = 'flitswoord' + (zichtbaar ? '' : ' weg');
    $('score').textContent = oe.juist + ' juist';
    clearTimeout(flitsTimer);
    if (zichtbaar && state.flits) flitsTimer = setTimeout(function () { toonWoord(false); }, 2500);
  }
  function tikVorm(id) {
    var oe = state.oefenen;
    if (!oe || oe.goed) return;
    if (id === oe.woord) {
      oe.goed = id; oe.fout = null;
      if (!oe.al) oe.juist++;
      oe.gedaan++;
      toonWoord(true);
      clearTimeout(flitsTimer);
      volgendeTimer = setTimeout(volgende, 1600);
    } else {
      oe.fout = id; oe.al = true;
      volgendeTimer = setTimeout(function () { if (state.oefenen && state.oefenen.fout === id) { state.oefenen.fout = null; render(); } }, 900);
    }
    render();
  }

  // ---------- Venster Kiezen ----------
  function openKiezen() {
    var box = $('keuzelijst'), i;
    box.innerHTML = '';
    for (var gI = 0; gI < 1; gI++) {
      for (i = 0; i < FIGUREN.length; i++) {
        var lab = document.createElement('label'), cb = document.createElement('input');
        cb.type = 'checkbox'; cb.value = FIGUREN[i].id; cb.checked = state.keuze.indexOf(FIGUREN[i].id) >= 0;
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(' ' + FIGUREN[i].naam));
        box.appendChild(lab);
      }
    }
    $('overlayKiezen').className = 'overlay';
  }
  function sluitKiezen() {
    var cbs = $('keuzelijst').getElementsByTagName('input'), k = [];
    for (var i = 0; i < cbs.length; i++) if (cbs[i].checked) k.push(cbs[i].value);
    state.keuze = k;
    bewaarKeuze();
    $('overlayKiezen').className = 'overlay hidden';
    if (state.oefenen && getoond().length < 2) stopOefenen(); else if (state.oefenen) volgende(); else render();
  }

  // ---------- Tikken (muis en vinger) ----------
  function roleOf(n) {
    var svg = $('board');
    while (n && n !== svg) {
      if (n.getAttribute && n.getAttribute('data-role')) return n;
      n = n.parentNode;
    }
    return null;
  }
  function bindPointer() {
    var svg = $('board');
    svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      var n = roleOf(e.target);
      if (!n) return;
      e.preventDefault();
      var x = e.clientX, y = e.clientY;
      function u(ev) {
        document.removeEventListener('mouseup', u, false);
        if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) < 14) tikVorm(n.getAttribute('data-id'));
      }
      document.addEventListener('mouseup', u, false);
    }, false);
    svg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var n = roleOf(e.target);
      if (!n) return;
      e.preventDefault();
      var tgt = e.target, x = e.touches[0].clientX, y = e.touches[0].clientY, last = { x: x, y: y };
      function mv(ev) { if (ev.touches.length) { last.x = ev.touches[0].clientX; last.y = ev.touches[0].clientY; } }
      function u() {
        tgt.removeEventListener('touchmove', mv, false); tgt.removeEventListener('touchend', u, false); tgt.removeEventListener('touchcancel', u, false);
        if (Math.abs(last.x - x) + Math.abs(last.y - y) < 30) tikVorm(n.getAttribute('data-id'));
      }
      tgt.addEventListener('touchmove', mv, false);
      tgt.addEventListener('touchend', u, false);
      tgt.addEventListener('touchcancel', u, false);
    }, false);
  }

  // ---------- Opstarten ----------
  function on(id, fn) { $(id).addEventListener('click', fn, false); }
  function init() {
    on('btnKiezen', openKiezen);
    on('btnKiezenKlaar', sluitKiezen);
    on('btnNamen', function () { state.namen = !state.namen; prefSet('namen', state.namen ? '1' : '0'); render(); });
    on('btnOefenen', startOefenen);
    on('btnStop', stopOefenen);
    on('btnVolgende', volgende);
    on('btnOpnieuw', function () { if (state.oefenen) toonWoord(true); });
    on('btnSpreek', function () { if (state.oefenen) spreek(fig(state.oefenen.woord).naam); });
    $('btnSpreek').className = 'icon-btn spreek' + (stem() ? '' : ' hidden');
    var fl = $('flitsSeg').getElementsByTagName('button');
    for (var j = 0; j < fl.length; j++) (function (b) {
      b.addEventListener('click', function () {
        state.flits = b.getAttribute('data-flits') === '1';
        prefSet('flits', state.flits ? '1' : '0');
        flitsSegKlasse();
        if (state.oefenen) toonWoord(true);
      }, false);
    })(fl[j]);
    flitsSegKlasse();
    on('btnTip', function () { $('overlayTip').className = 'overlay'; });
    on('btnTipClose', function () { $('overlayTip').className = 'overlay hidden'; });
    if (stem()) { try { window.speechSynthesis.getVoices(); } catch (e) {} }
    bindPointer();
    window.addEventListener('resize', render, false);
    render();
  }
  function flitsSegKlasse() {
    var fl = $('flitsSeg').getElementsByTagName('button');
    for (var j = 0; j < fl.length; j++) fl[j].className = (fl[j].getAttribute('data-flits') === '1') === state.flits ? 'on' : '';
  }

  window.__plaatsbegrip = { state: state, render: render, FIGUREN: FIGUREN, volgende: volgende };
  init();
})();
