/* Vormen – OpenBoard-widget
 * Vlakke figuren en ruimtefiguren met hun naam. De leerkracht kiest welke figuren er staan (alle, enkel vlakke,
 * enkel ruimtefiguren of zelf aanvinken). Oefenen: een woord flitst, de klas tikt de juiste figuur aan
 * (groen = juist, rood = nog eens). Met een luidsprekertje om het woord te laten voorlezen.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var FONT = '"Segoe UI", Arial, sans-serif';
  var INK = '#18212f';

  // id, naam, soort ('vlak'|'ruimte'), kleur
  var FIGUREN = [
    { id: 'vierkant', naam: 'vierkant', soort: 'vlak', kleur: '#f25555' },
    { id: 'rechthoek', naam: 'rechthoek', soort: 'vlak', kleur: '#4b8ff0' },
    { id: 'driehoek', naam: 'driehoek', soort: 'vlak', kleur: '#5fc95f' },
    { id: 'cirkel', naam: 'cirkel', soort: 'vlak', kleur: '#ffc53d' },
    { id: 'ovaal', naam: 'ovaal', soort: 'vlak', kleur: '#f78fb3' },
    { id: 'ruit', naam: 'ruit', soort: 'vlak', kleur: '#9b7fe6' },
    { id: 'parallellogram', naam: 'parallellogram', soort: 'vlak', kleur: '#3fc1c9' },
    { id: 'trapezium', naam: 'trapezium', soort: 'vlak', kleur: '#ff9f43' },
    { id: 'vijfhoek', naam: 'vijfhoek', soort: 'vlak', kleur: '#7bd389' },
    { id: 'zeshoek', naam: 'zeshoek', soort: 'vlak', kleur: '#6c9ef8' },
    { id: 'achthoek', naam: 'achthoek', soort: 'vlak', kleur: '#e8705f' },
    { id: 'kubus', naam: 'kubus', soort: 'ruimte', kleur: '#f25555' },
    { id: 'balk', naam: 'balk', soort: 'ruimte', kleur: '#4b8ff0' },
    { id: 'bol', naam: 'bol', soort: 'ruimte', kleur: '#ffc53d' },
    { id: 'cilinder', naam: 'cilinder', soort: 'ruimte', kleur: '#5fc95f' },
    { id: 'kegel', naam: 'kegel', soort: 'ruimte', kleur: '#ff9f43' },
    { id: 'piramide', naam: 'piramide', soort: 'ruimte', kleur: '#9b7fe6' },
    { id: 'prisma', naam: 'prisma', soort: 'ruimte', kleur: '#3fc1c9' }
  ];
  function fig(id) { for (var i = 0; i < FIGUREN.length; i++) if (FIGUREN[i].id === id) return FIGUREN[i]; return null; }

  // ---------- Voorkeuren (OpenBoard bewaart ze per widget in het document) ----------
  // Sleutels: keuze (id's van de getoonde figuren met komma's; leeg = alle), namen ('1'|'0': naam onder de figuur),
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
    try { var l = localStorage.getItem('vormen.' + k); if (l !== null) return l; } catch (e) {}
    return d;
  }
  function prefSet(k, v) {
    if (HAS_SANKORE) {
      try { sankore.setPreference(k, String(v)); } catch (e) {}
      return;
    }
    try { localStorage.setItem('vormen.' + k, String(v)); } catch (e) {}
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

  // Tekent figuur f in een vak rond (cx, cy) met maat s (ongeveer de breedte).
  function teken(g, defs, f, cx, cy, s) {
    var k = f.kleur, rand = tint(k, -0.35), lijn = { stroke: rand, 'stroke-width': 3, 'stroke-linejoin': 'round' };
    var vlak = function (a) { return el('polygon', merge({ points: pts(a), fill: k }, lijn), g); };
    var verborgen = function (a, b) { el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: rand, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, g); };
    var h = s * 0.5;
    switch (f.id) {
      case 'vierkant': vlak([[cx - h * 0.8, cy - h * 0.8], [cx + h * 0.8, cy - h * 0.8], [cx + h * 0.8, cy + h * 0.8], [cx - h * 0.8, cy + h * 0.8]]); break;
      case 'rechthoek': vlak([[cx - h, cy - h * 0.55], [cx + h, cy - h * 0.55], [cx + h, cy + h * 0.55], [cx - h, cy + h * 0.55]]); break;
      case 'driehoek': vlak([[cx, cy - h * 0.85], [cx + h * 0.95, cy + h * 0.75], [cx - h * 0.95, cy + h * 0.75]]); break;
      case 'cirkel': el('circle', merge({ cx: cx, cy: cy, r: h * 0.85, fill: k }, lijn), g); break;
      case 'ovaal': el('ellipse', merge({ cx: cx, cy: cy, rx: h, ry: h * 0.6, fill: k }, lijn), g); break;
      case 'ruit': vlak([[cx, cy - h * 0.9], [cx + h * 0.65, cy], [cx, cy + h * 0.9], [cx - h * 0.65, cy]]); break;
      case 'parallellogram': vlak([[cx - h * 0.6, cy - h * 0.55], [cx + h, cy - h * 0.55], [cx + h * 0.6, cy + h * 0.55], [cx - h, cy + h * 0.55]]); break;
      case 'trapezium': vlak([[cx - h * 0.5, cy - h * 0.55], [cx + h * 0.5, cy - h * 0.55], [cx + h, cy + h * 0.55], [cx - h, cy + h * 0.55]]); break;
      case 'vijfhoek': vlak(veelhoek(5, cx, cy + h * 0.05, h * 0.9)); break;
      case 'zeshoek': vlak(veelhoek(6, cx, cy, h * 0.88, Math.PI / 6)); break;
      case 'achthoek': vlak(veelhoek(8, cx, cy, h * 0.88, Math.PI / 8)); break;
      case 'kubus': case 'balk':
        var bw = f.id === 'kubus' ? h * 1.15 : h * 1.55, bh = f.id === 'kubus' ? h * 1.15 : h * 0.8, d = h * 0.45;
        var x0 = cx - (bw + d) / 2, y0 = cy - (bh - d) / 2;
        var A = [x0, y0 + bh], B = [x0 + bw, y0 + bh], C = [x0 + bw, y0], D = [x0, y0];
        var A2 = [A[0] + d, A[1] - d], B2 = [B[0] + d, B[1] - d], C2 = [C[0] + d, C[1] - d], D2 = [D[0] + d, D[1] - d];
        vlak([A, B, C, D]).setAttribute('fill', k);
        vlak([D, C, C2, D2]).setAttribute('fill', tint(k, 0.4));
        vlak([B, B2, C2, C]).setAttribute('fill', tint(k, -0.25));
        verborgen(A2, B2); verborgen(A2, D2); verborgen(A2, A);
        break;
      case 'piramide':
        var pb = h * 1.45, pd = h * 0.45, px = cx - (pb + pd) / 2, py = cy + h * 0.7;
        var P1 = [px, py], P2 = [px + pb, py], P3 = [px + pb + pd, py - pd], P4 = [px + pd, py - pd], T = [cx + pd * 0.05, cy - h * 0.95];
        vlak([P1, P2, T]).setAttribute('fill', k);
        vlak([P2, P3, T]).setAttribute('fill', tint(k, -0.25));
        verborgen(P3, P4); verborgen(P4, P1); verborgen(P4, T);
        break;
      case 'prisma':
        var qw = h * 1.3, qd = h * 0.55, qx = cx - (qw + qd) / 2, qy = cy + h * 0.7, qh = h * 1.25;
        var Q1 = [qx, qy], Q2 = [qx + qw, qy], Q3 = [qx + qw / 2, qy - qh];
        var R1 = [Q1[0] + qd, Q1[1] - qd], R2 = [Q2[0] + qd, Q2[1] - qd], R3 = [Q3[0] + qd, Q3[1] - qd];
        vlak([Q1, Q2, Q3]).setAttribute('fill', k);
        vlak([Q2, R2, R3, Q3]).setAttribute('fill', tint(k, -0.25));
        el('line', merge({ x1: Q3[0], y1: Q3[1], x2: R3[0], y2: R3[1] }, lijn), g);
        verborgen(Q1, R1); verborgen(R1, R2); verborgen(R1, R3);
        break;
      case 'bol':
        el('circle', merge({ cx: cx, cy: cy, r: h * 0.88, fill: verloop(defs, k, true) }, lijn), g);
        el('path', { d: 'M' + (cx - h * 0.88) + ' ' + cy + ' A' + h * 0.88 + ' ' + h * 0.25 + ' 0 0 0 ' + (cx + h * 0.88) + ' ' + cy,
          fill: 'none', stroke: rand, 'stroke-width': 2 }, g);
        el('path', { d: 'M' + (cx - h * 0.88) + ' ' + cy + ' A' + h * 0.88 + ' ' + h * 0.25 + ' 0 0 1 ' + (cx + h * 0.88) + ' ' + cy,
          fill: 'none', stroke: rand, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, g);
        break;
      case 'cilinder':
        var cr = h * 0.62, ce = h * 0.2, ct = cy - h * 0.7, cb = cy + h * 0.7;
        el('path', merge({ d: 'M' + (cx - cr) + ' ' + ct + ' L' + (cx - cr) + ' ' + cb + ' A' + cr + ' ' + ce + ' 0 0 0 ' + (cx + cr) + ' ' + cb +
          ' L' + (cx + cr) + ' ' + ct + ' Z', fill: verloop(defs, k, false) }, lijn), g);
        el('path', { d: 'M' + (cx - cr) + ' ' + cb + ' A' + cr + ' ' + ce + ' 0 0 1 ' + (cx + cr) + ' ' + cb, fill: 'none', stroke: rand, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, g);
        el('ellipse', merge({ cx: cx, cy: ct, rx: cr, ry: ce, fill: tint(k, 0.45) }, lijn), g);
        break;
      case 'kegel':
        var kr = h * 0.72, ke = h * 0.22, kb = cy + h * 0.65, kt = cy - h * 0.95;
        el('path', merge({ d: 'M' + cx + ' ' + kt + ' L' + (cx + kr) + ' ' + kb + ' A' + kr + ' ' + ke + ' 0 0 1 ' + (cx - kr) + ' ' + kb + ' Z',
          fill: verloop(defs, k, false) }, lijn), g);
        el('path', { d: 'M' + (cx - kr) + ' ' + kb + ' A' + kr + ' ' + ke + ' 0 0 1 ' + (cx + kr) + ' ' + kb, fill: 'none', stroke: rand, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, g);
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
      t.textContent = 'Kies bovenaan welke figuren je wil tonen.';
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
    var segs = $('soortSeg').getElementsByTagName('button');
    for (i = 0; i < segs.length; i++) segs[i].className = segs[i].getAttribute('data-soort') === soortVanKeuze() ? 'on' : '';
    $('btnNamen').className = 'btn small toggle' + (state.namen ? ' on' : '');
    $('btnOefenen').disabled = n < 2;
    $('oefenbalk').className = 'oefenbalk' + (state.oefenen ? '' : ' hidden');
    $('btnOefenen').className = 'btn small primary' + (state.oefenen ? ' hidden' : '');
  }
  function soortVanKeuze() {
    var alleV = true, alleR = true, geenV = true, geenR = true;
    for (var i = 0; i < FIGUREN.length; i++) {
      var aan = state.keuze.indexOf(FIGUREN[i].id) >= 0;
      if (FIGUREN[i].soort === 'vlak') { if (aan) geenV = false; else alleV = false; } else { if (aan) geenR = false; else alleR = false; }
    }
    return alleV && alleR ? 'alle' : alleV && geenR ? 'vlak' : alleR && geenV ? 'ruimte' : '';
  }
  function zetKeuze(soort) {
    state.keuze = [];
    for (var i = 0; i < FIGUREN.length; i++) if (soort === 'alle' || FIGUREN[i].soort === soort) state.keuze.push(FIGUREN[i].id);
    bewaarKeuze();
  }
  function bewaarKeuze() { prefSet('keuze', state.keuze.join(',')); }

  // ---------- Oefenen: een woord flitst, de klas tikt de figuur aan ----------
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
    var groepen = [['vlak', 'Vlakke figuren'], ['ruimte', 'Ruimtefiguren']];
    for (var gI = 0; gI < groepen.length; gI++) {
      var h = document.createElement('h3');
      h.appendChild(document.createTextNode(groepen[gI][1]));
      box.appendChild(h);
      for (i = 0; i < FIGUREN.length; i++) {
        if (FIGUREN[i].soort !== groepen[gI][0]) continue;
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
    var segs = $('soortSeg').getElementsByTagName('button');
    for (var i = 0; i < segs.length; i++) (function (b) {
      b.addEventListener('click', function () {
        zetKeuze(b.getAttribute('data-soort'));
        if (state.oefenen) volgende(); else render();
      }, false);
    })(segs[i]);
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

  window.__vormen = { state: state, render: render, FIGUREN: FIGUREN, volgende: volgende };
  init();
})();
