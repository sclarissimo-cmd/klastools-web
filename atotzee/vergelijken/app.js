/* Vergelijken – OpenBoard-widget
 * Twee hoeveelheden naast elkaar (getal, getalbeeld of voorwerpen, ook gemengd) en in het midden een vakje voor
 * <, > of =. Het teken sleep je uit de bak onderaan (of tik erop). Weergave als teken of als vis die naar het
 * grootste hapt, met het teken dik in de bek. Oefenen: juist = groen, fout = rood.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var FONT = '"Segoe UI", Arial, sans-serif';
  var INK = '#18212f', BOL = '#e5484d', LEEG = '#e9edf3', VIS = '#ff9f43', VIS_RAND = '#c46a12';
  var DINGEN = ['appel', 'ster', 'hart'];
  var TEKENS = ['<', '=', '>'];

  // ---------- Voorkeuren (OpenBoard bewaart ze per widget in het document) ----------
  // Sleutels: tot ('10'|'20'|'100'), soorten (wat mag: 'getal', 'beeld', 'voorwerp' met komma's),
  // weergave ('teken'|'vis'), links / rechts (de twee getallen), sl / sr (voorstelling links / rechts),
  // ding (soort voorwerp: 'appel'|'ster'|'hart'), teken (geplaatst teken '<' '>' '=' of leeg).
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
    try { var l = localStorage.getItem('vergelijken.' + k); if (l !== null) return l; } catch (e) {}
    return d;
  }
  function prefSet(k, v) {
    if (HAS_SANKORE) {
      try { sankore.setPreference(k, String(v)); } catch (e) {}
      return;
    }
    try { localStorage.setItem('vergelijken.' + k, String(v)); } catch (e) {}
  }
  function int(s, d) { var n = parseInt(s, 10); return isNaN(n) ? d : n; }

  var state = { tot: 10, soorten: ['getal', 'beeld', 'voorwerp'], weergave: 'vis', links: 7, rechts: 4, sl: 'beeld', sr: 'getal',
    ding: 'appel', teken: '', oefenen: null };
  (function load() {
    var t = int(prefGet('tot', '10'), 10);
    state.tot = t === 20 || t === 100 ? t : 10;
    var s = prefGet('soorten', 'getal,beeld,voorwerp').split(','), ok = [];
    for (var i = 0; i < s.length; i++) if ((s[i] === 'getal' || s[i] === 'beeld' || s[i] === 'voorwerp') && ok.indexOf(s[i]) < 0) ok.push(s[i]);
    state.soorten = ok.length ? ok : ['getal'];
    state.weergave = prefGet('weergave', 'vis') === 'teken' ? 'teken' : 'vis';
    state.links = Math.max(0, Math.min(state.tot, int(prefGet('links', '7'), 7)));
    state.rechts = Math.max(0, Math.min(state.tot, int(prefGet('rechts', '4'), 4)));
    state.sl = geldigeSoort(prefGet('sl', 'beeld'), state.links);
    state.sr = geldigeSoort(prefGet('sr', 'getal'), state.rechts);
    var d = prefGet('ding', 'appel');
    state.ding = DINGEN.indexOf(d) >= 0 ? d : 'appel';
    var te = prefGet('teken', '');
    state.teken = TEKENS.indexOf(te) >= 0 ? te : '';
  })();
  // voorwerpen enkel tot 20 (anders te veel om te tellen): dan een getalbeeld of getal
  function geldigeSoort(s, n) {
    if (s === 'voorwerp' && n > 20) s = state.soorten.indexOf('beeld') >= 0 ? 'beeld' : 'getal';
    if (s !== 'getal' && s !== 'beeld' && s !== 'voorwerp') s = 'getal';
    return s;
  }
  function juistTeken() { return state.links < state.rechts ? '<' : state.links > state.rechts ? '>' : '='; }
  function bewaar() {
    prefSet('links', state.links); prefSet('rechts', state.rechts);
    prefSet('sl', state.sl); prefSet('sr', state.sr);
    prefSet('ding', state.ding); prefSet('teken', state.teken);
  }

  // ---------- SVG ----------
  function $(id) { return document.getElementById(id); }
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, s, size, attrs) {
    var t = el('text', { x: x, y: y, 'text-anchor': 'middle', 'font-size': size, 'font-family': FONT, fill: INK, 'pointer-events': 'none' }, parent);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) t.setAttribute(k, attrs[k]);
    t.textContent = s;
    return t;
  }

  // ---------- Voorstellingen ----------
  function tekenGetal(g, n, cx, cy, bw, bh) {
    var s = String(n), fs = Math.min(bh * 0.62, bw / (s.length * 0.62));
    txt(g, cx, cy + fs * 0.35, s, fs, { 'font-weight': 700, 'class': 'getal' });
  }
  // getalbeeld: tot 20 in doosjes van 2 x 5 (zelfde vulvolgorde als de eierdozen), vanaf 21 staven van 10 + losse
  function tekenBeeld(g, n, cx, cy, bw, bh) {
    var i;
    if (n <= 20) {
      var dozen = n > 10 || state.tot > 10 ? 2 : 1, c = Math.min(bw / 6, bh / (dozen === 2 ? 5.2 : 2.6));
      var w = 5 * c, h = 2 * c, y0 = cy - (dozen * h + (dozen - 1) * c * 0.5) / 2;
      for (var d = 0; d < dozen; d++) {
        var yy = y0 + d * (h + c * 0.5), x0 = cx - w / 2;
        el('rect', { x: x0 - c * 0.12, y: yy - c * 0.12, width: w + c * 0.24, height: h + c * 0.24, rx: c * 0.25, ry: c * 0.25, fill: '#f4ede1', stroke: '#c9b79c', 'stroke-width': 2 }, g);
        for (i = 0; i < 10; i++) {
          var col = Math.floor(i / 2), row = i % 2, vol = d * 10 + i < n;
          el('circle', { cx: x0 + (col + 0.5) * c, cy: yy + (row + 0.5) * c, r: c * 0.4, fill: vol ? BOL : LEEG,
            stroke: vol ? '#b4292e' : '#d4dae4', 'stroke-width': 1.5, 'class': vol ? 'bol' : '' }, g);
        }
      }
      return;
    }
    // staven van 10 en losse eenheden
    var t = Math.floor(n / 10), e = n % 10, cols = t + (e ? 1 : 0), cs = Math.min(bh / 10.6, bw / (cols * 1.7));
    var bx = cx - (cols * cs * 1.7 - cs * 0.7) / 2, by = cy - 5 * cs;
    for (i = 0; i < t; i++) {
      el('rect', { x: bx + i * cs * 1.7, y: by, width: cs, height: 10 * cs, rx: 3, ry: 3, fill: '#4b8ff0', stroke: '#2463c4', 'stroke-width': 1.5, 'class': 'staaf' }, g);
      for (var k = 1; k < 10; k++) el('line', { x1: bx + i * cs * 1.7, y1: by + k * cs, x2: bx + i * cs * 1.7 + cs, y2: by + k * cs, stroke: '#2463c4', 'stroke-width': 1 }, g);
    }
    for (i = 0; i < e; i++) el('rect', { x: bx + t * cs * 1.7, y: by + (9 - i) * cs, width: cs, height: cs * 0.9, rx: 2, ry: 2, fill: '#ffd43b', stroke: '#d9a400', 'stroke-width': 1.5, 'class': 'blokje' }, g);
  }
  function tekenDing(g, soort, x, y, s) {
    if (soort === 'appel') {
      el('circle', { cx: x, cy: y + s * 0.05, r: s * 0.42, fill: '#e5484d', stroke: '#b4292e', 'stroke-width': 1.5 }, g);
      el('path', { d: 'M' + x + ' ' + (y - s * 0.3) + ' q' + s * 0.05 + ' ' + (-s * 0.2) + ' ' + s * 0.2 + ' ' + (-s * 0.25), stroke: '#6b4423', 'stroke-width': 2.5, fill: 'none' }, g);
      el('ellipse', { cx: x + s * 0.16, cy: y - s * 0.4, rx: s * 0.14, ry: s * 0.07, fill: '#2f9e44', transform: 'rotate(-30 ' + (x + s * 0.16) + ' ' + (y - s * 0.4) + ')' }, g);
    } else if (soort === 'ster') {
      var p = [];
      for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.2 : s * 0.46; p.push((x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1)); }
      el('polygon', { points: p.join(' '), fill: '#ffc53d', stroke: '#d9a400', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
    } else {
      var h = s * 0.42;
      el('path', { d: 'M' + x + ' ' + (y + h) + ' C' + (x - h * 1.6) + ' ' + (y - h * 0.2) + ' ' + (x - h * 0.6) + ' ' + (y - h * 1.3) + ' ' + x + ' ' + (y - h * 0.45) +
        ' C' + (x + h * 0.6) + ' ' + (y - h * 1.3) + ' ' + (x + h * 1.6) + ' ' + (y - h * 0.2) + ' ' + x + ' ' + (y + h) + ' Z', fill: '#f78fb3', stroke: '#c2185b', 'stroke-width': 1.5 }, g);
    }
  }
  // voorwerpen in rijen van 5 (makkelijker te tellen)
  function tekenVoorwerpen(g, n, cx, cy, bw, bh) {
    var cols = Math.min(5, Math.max(1, n)), rows = Math.max(1, Math.ceil(n / 5)), s = Math.min(bw / (cols + 0.4), bh / (rows + 0.3), 90);
    var x0 = cx - cols * s / 2, y0 = cy - rows * s / 2;
    for (var i = 0; i < n; i++) {
      var g2 = el('g', { 'class': 'ding' }, g);
      tekenDing(g2, state.ding, x0 + (i % 5 + 0.5) * s, y0 + (Math.floor(i / 5) + 0.5) * s, s * 0.9);
    }
  }
  function tekenKant(g, n, soort, cx, cy, bw, bh) {
    if (soort === 'getal') tekenGetal(g, n, cx, cy, bw, bh);
    else if (soort === 'beeld') tekenBeeld(g, n, cx, cy, bw, bh);
    else tekenVoorwerpen(g, n, cx, cy, bw, bh);
  }

  // ---------- Teken of vis ----------
  // De vis hapt naar het grootste: bij '>' staat de bek links open, bij '<' rechts. Het teken staat dik in de bek.
  function tekenTeken(g, t, cx, cy, s) {
    if (state.weergave === 'teken' || t === '=') {
      if (state.weergave === 'vis' && t === '=') el('circle', { cx: cx, cy: cy, r: s * 0.42, fill: '#fff3e0', stroke: VIS_RAND, 'stroke-width': 3 }, g);
      var w = s * 0.5, h = s * 0.42, sw = Math.max(8, s * 0.11);
      var punten = t === '<' ? [[cx + w / 2, cy - h / 2], [cx - w / 2, cy], [cx + w / 2, cy + h / 2]] : [[cx - w / 2, cy - h / 2], [cx + w / 2, cy], [cx - w / 2, cy + h / 2]];
      if (t === '=') {
        el('line', { x1: cx - w / 2, y1: cy - h * 0.22, x2: cx + w / 2, y2: cy - h * 0.22, stroke: INK, 'stroke-width': sw, 'stroke-linecap': 'round' }, g);
        el('line', { x1: cx - w / 2, y1: cy + h * 0.22, x2: cx + w / 2, y2: cy + h * 0.22, stroke: INK, 'stroke-width': sw, 'stroke-linecap': 'round' }, g);
      } else {
        el('polyline', { points: punten.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '), fill: 'none', stroke: INK,
          'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      }
      return;
    }
    var richting = t === '>' ? -1 : 1; // -1 = bek links
    // lijf + staart samen ongeveer 0,8 x s breed, mooi in het midden
    cx = cx + richting * s * 0.085;
    var rx = s * 0.32, ry = s * 0.23, bek = cx + richting * rx, staart = cx - richting * rx;
    // staart
    el('polygon', { points: [staart, cy, staart - richting * s * 0.17, cy - ry * 0.95, staart - richting * s * 0.17, cy + ry * 0.95].map(function (v) { return v.toFixed(1); })
      .join(' ').replace(/(\S+) (\S+)/g, '$1,$2'), fill: VIS, stroke: VIS_RAND, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
    // lijf met een open bek (driehoek naar binnen)
    // bek: twee hoeken op de rand van het lijf, punt naar binnen
    var op = ry * 0.7, diep = cx + richting * rx * 0.08;
    bek = cx + richting * rx * Math.sqrt(1 - 0.49);
    el('path', { d: 'M' + bek + ' ' + (cy - op) + ' A' + rx + ' ' + ry + ' 0 1 ' + (richting > 0 ? 0 : 1) + ' ' + bek + ' ' + (cy + op) +
      ' L' + diep + ' ' + cy + ' Z', fill: VIS, stroke: VIS_RAND, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
    // oog en vin
    el('circle', { cx: cx + richting * rx * 0.3, cy: cy - ry * 0.6, r: s * 0.045, fill: INK }, g);
    el('path', { d: 'M' + (cx - richting * rx * 0.35) + ' ' + (cy + ry * 0.1) + ' q' + (-richting * s * 0.08) + ' ' + s * 0.08 + ' ' + (-richting * s * 0.02) + ' ' + s * 0.14,
      fill: 'none', stroke: VIS_RAND, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    // het teken dik in de bek
    el('polyline', { points: [bek, cy - op, diep, cy, bek, cy + op].map(function (v) { return v.toFixed(1); }).join(' ').replace(/(\S+) (\S+)/g, '$1,$2'),
      fill: 'none', stroke: INK, 'stroke-width': Math.max(8, s * 0.1), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'class': 'bekteken' }, g);
  }

  var W = 1000, H = 600, geo = {};
  function layout() {
    var st = $('stageIn'), w = st.clientWidth, h = st.clientHeight;
    W = h > 0 ? Math.round(Math.max(900, Math.min(2200, H * w / h))) : 1000;
    $('board').setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var bw = Math.min(W * 0.36, 520);
    geo = { bw: bw, bh: 330, xl: W / 2 - 110 - bw / 2, xr: W / 2 + 110 + bw / 2, cy: 215, slot: 190, ty: 505, tile: 120 };
  }

  function render() {
    var svg = $('board'), i;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var oe = state.oefenen;
    // twee kanten
    var kanten = [[state.links, state.sl, geo.xl, 'links'], [state.rechts, state.sr, geo.xr, 'rechts']];
    for (i = 0; i < 2; i++) {
      var g = el('g', { 'data-kant': kanten[i][3] }, svg);
      el('rect', { x: kanten[i][2] - geo.bw / 2, y: geo.cy - geo.bh / 2, width: geo.bw, height: geo.bh, rx: 22, ry: 22, fill: '#ffffff', stroke: '#e3e7ef', 'stroke-width': 2 }, g);
      tekenKant(g, kanten[i][0], kanten[i][1], kanten[i][2], geo.cy, geo.bw - 40, geo.bh - 40);
    }
    // vakje in het midden
    var kl = oe && oe.uitslag === 'goed' ? 'goed' : oe && oe.uitslag === 'fout' ? 'fout' : '';
    var slot = el('g', { 'data-role': 'slot', style: 'cursor:pointer' }, svg);
    el('rect', { x: W / 2 - geo.slot / 2, y: geo.cy - geo.slot / 2, width: geo.slot, height: geo.slot, rx: 24, ry: 24,
      fill: kl === 'goed' ? '#d3f2df' : kl === 'fout' ? '#ffd6d6' : state.teken ? '#ffffff' : '#f7f9fc',
      stroke: kl === 'goed' ? '#2f9e44' : kl === 'fout' ? '#e5484d' : '#b8c1d1', 'stroke-width': kl ? 6 : 3, 'stroke-dasharray': state.teken || kl ? 'none' : '10 8',
      id: 'slot', 'class': kl }, slot);
    if (state.teken) {
      var tg = el('g', { 'data-geplaatst': state.teken }, slot);
      tekenTeken(tg, state.teken, W / 2, geo.cy, geo.slot * 0.95);
    } else {
      txt(slot, W / 2, geo.cy + 22, '?', 64, { fill: '#b8c1d1', 'font-weight': 700 });
    }
    // bak met de drie tekens
    for (i = 0; i < 3; i++) {
      var t = TEKENS[i], tx = W / 2 + (i - 1) * (geo.tile + 24);
      var tile = el('g', { 'data-role': 'tegel', 'data-teken': t, style: 'cursor:grab' }, svg);
      el('rect', { x: tx - geo.tile / 2, y: geo.ty - geo.tile / 2, width: geo.tile, height: geo.tile, rx: 18, ry: 18, fill: '#ffffff', stroke: '#d4dae4', 'stroke-width': 2 }, tile);
      tekenTeken(tile, t, tx, geo.ty, geo.tile * 0.9);
    }
    // knoppen
    var segs = $('totSeg').getElementsByTagName('button');
    for (i = 0; i < segs.length; i++) segs[i].className = int(segs[i].getAttribute('data-tot'), 0) === state.tot ? 'on' : '';
    var ws = $('weergaveSeg').getElementsByTagName('button');
    for (i = 0; i < ws.length; i++) ws[i].className = ws[i].getAttribute('data-weergave') === state.weergave ? 'on' : '';
    var ids = { getal: 'tGetal', beeld: 'tBeeld', voorwerp: 'tVoorwerp' };
    for (var k in ids) if (ids.hasOwnProperty(k)) $(ids[k]).className = 'btn small toggle' + (state.soorten.indexOf(k) >= 0 ? ' on' : '');
    $('aanpassen').className = oe ? 'hidden' : '';
    $('oefenbalk').className = oe ? 'oefenstatus' : 'hidden';
    $('btnOefenen').className = 'btn primary' + (oe ? ' hidden' : '');
    $('btnStop').className = 'btn' + (oe ? '' : ' hidden');
    if (oe) $('score').textContent = oe.juist + ' juist';
    $('lMin').disabled = state.links <= 0; $('lPlus').disabled = state.links >= state.tot;
    $('rMin').disabled = state.rechts <= 0; $('rPlus').disabled = state.rechts >= state.tot;
  }

  // ---------- Acties ----------
  function kiesSoort(n) {
    var lijst = [];
    for (var i = 0; i < state.soorten.length; i++) if (state.soorten[i] !== 'voorwerp' || n <= 20) lijst.push(state.soorten[i]);
    if (!lijst.length) lijst = state.soorten.indexOf('beeld') >= 0 ? ['beeld'] : ['getal'];
    return lijst[Math.floor(Math.random() * lijst.length)];
  }
  function nieuw() {
    var a = Math.floor(Math.random() * (state.tot + 1)), b;
    if (Math.random() < 0.25) b = a; // af en toe gelijk
    else if (state.tot > 20 && Math.random() < 0.5) b = Math.max(0, Math.min(state.tot, a + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 12))));
    else b = Math.floor(Math.random() * (state.tot + 1));
    state.links = a; state.rechts = b;
    state.sl = kiesSoort(a); state.sr = kiesSoort(b);
    state.ding = DINGEN[Math.floor(Math.random() * DINGEN.length)];
    state.teken = '';
    if (state.oefenen) state.oefenen.uitslag = null;
    bewaar();
    render();
  }
  var volgendeTimer = null, foutTimer = null;
  function plaats(t) {
    var oe = state.oefenen;
    if (oe && oe.uitslag === 'goed') return;
    state.teken = t;
    if (oe) {
      clearTimeout(foutTimer);
      if (t === juistTeken()) {
        oe.uitslag = 'goed';
        if (!oe.fout) oe.juist++;
        oe.fout = false;
        volgendeTimer = setTimeout(nieuw, 1600);
      } else {
        oe.uitslag = 'fout'; oe.fout = true;
        foutTimer = setTimeout(function () {
          if (state.oefenen && state.oefenen.uitslag === 'fout') { state.oefenen.uitslag = null; state.teken = ''; bewaar(); render(); }
        }, 1100);
      }
    }
    bewaar();
    render();
  }
  function setKant(kant, n) {
    n = Math.max(0, Math.min(state.tot, n));
    if (kant === 'links') { state.links = n; state.sl = geldigeSoort(state.sl, n); } else { state.rechts = n; state.sr = geldigeSoort(state.sr, n); }
    state.teken = '';
    bewaar();
    render();
  }
  function wisselSoort(kant) {
    var volgorde = ['getal', 'beeld', 'voorwerp'], cur = kant === 'links' ? state.sl : state.sr, n = kant === 'links' ? state.links : state.rechts;
    for (var i = 1; i <= 3; i++) {
      var s = volgorde[(volgorde.indexOf(cur) + i) % 3];
      if (s === 'voorwerp' && n > 20) continue;
      if (kant === 'links') state.sl = s; else state.sr = s;
      break;
    }
    bewaar();
    render();
  }

  // ---------- Slepen en tikken ----------
  function svgPoint(cx, cy) {
    var svg = $('board'), p = svg.createSVGPoint();
    p.x = cx; p.y = cy;
    var m = svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()) : p;
  }
  function roleOf(n) {
    var svg = $('board');
    while (n && n !== svg) {
      if (n.getAttribute && n.getAttribute('data-role')) return n;
      n = n.parentNode;
    }
    return null;
  }
  var press = null;
  function down(target, cx, cy) {
    var n = roleOf(target);
    if (!n) return false;
    press = { n: n, role: n.getAttribute('data-role'), t: n.getAttribute('data-teken'), cx: cx, cy: cy, drag: false };
    return true;
  }
  function move(cx, cy) {
    if (!press || press.role !== 'tegel') return;
    if (!press.drag) {
      if (Math.abs(cx - press.cx) + Math.abs(cy - press.cy) < 12) return;
      press.drag = true;
      press.ghost = el('g', { 'pointer-events': 'none', opacity: 0.9 }, $('board'));
      el('rect', { x: -geo.tile / 2, y: -geo.tile / 2, width: geo.tile, height: geo.tile, rx: 18, ry: 18, fill: '#ffffff', stroke: '#1f5fbf', 'stroke-width': 3 }, press.ghost);
      tekenTeken(press.ghost, press.t, 0, 0, geo.tile * 0.9);
    }
    var p = svgPoint(cx, cy);
    press.ghost.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ')');
  }
  function up(cx, cy) {
    var pr = press;
    press = null;
    if (!pr) return;
    if (pr.drag) {
      if (pr.ghost && pr.ghost.parentNode) pr.ghost.parentNode.removeChild(pr.ghost);
      var p = svgPoint(cx, cy);
      if (Math.abs(p.x - W / 2) < geo.slot * 0.8 && Math.abs(p.y - geo.cy) < geo.slot * 0.8) plaats(pr.t);
      else render();
      return;
    }
    if (pr.role === 'tegel') plaats(pr.t);
    else if (pr.role === 'slot' && !state.oefenen) { state.teken = ''; bewaar(); render(); }
  }
  function bindPointer() {
    var svg = $('board');
    svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !down(e.target, e.clientX, e.clientY)) return;
      e.preventDefault();
      function mv(ev) { move(ev.clientX, ev.clientY); }
      function u(ev) { document.removeEventListener('mousemove', mv, false); document.removeEventListener('mouseup', u, false); up(ev.clientX, ev.clientY); }
      document.addEventListener('mousemove', mv, false);
      document.addEventListener('mouseup', u, false);
    }, false);
    svg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || !down(e.target, e.touches[0].clientX, e.touches[0].clientY)) return;
      e.preventDefault();
      var tgt = e.target, last = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      function mv(ev) { if (ev.touches.length) { ev.preventDefault(); last.x = ev.touches[0].clientX; last.y = ev.touches[0].clientY; move(last.x, last.y); } }
      function u() {
        tgt.removeEventListener('touchmove', mv, false); tgt.removeEventListener('touchend', u, false); tgt.removeEventListener('touchcancel', u, false);
        up(last.x, last.y);
      }
      tgt.addEventListener('touchmove', mv, false);
      tgt.addEventListener('touchend', u, false);
      tgt.addEventListener('touchcancel', u, false);
    }, false);
  }

  // ---------- Opstarten ----------
  function on(id, fn) { $(id).addEventListener('click', fn, false); }
  function init() {
    var segs = $('totSeg').getElementsByTagName('button');
    for (var i = 0; i < segs.length; i++) (function (b) {
      b.addEventListener('click', function () { state.tot = int(b.getAttribute('data-tot'), 10); prefSet('tot', state.tot); nieuw(); }, false);
    })(segs[i]);
    var ws = $('weergaveSeg').getElementsByTagName('button');
    for (var j = 0; j < ws.length; j++) (function (b) {
      b.addEventListener('click', function () { state.weergave = b.getAttribute('data-weergave'); prefSet('weergave', state.weergave); render(); }, false);
    })(ws[j]);
    var ids = { tGetal: 'getal', tBeeld: 'beeld', tVoorwerp: 'voorwerp' };
    for (var id in ids) if (ids.hasOwnProperty(id)) (function (id, soort) {
      on(id, function () {
        var k = state.soorten.indexOf(soort);
        if (k >= 0 && state.soorten.length > 1) state.soorten.splice(k, 1); else if (k < 0) state.soorten.push(soort);
        prefSet('soorten', state.soorten.join(','));
        nieuw();
      });
    })(id, ids[id]);
    on('btnNieuw', nieuw);
    on('btnOplossing', function () { state.teken = juistTeken(); bewaar(); render(); });
    on('lMin', function () { setKant('links', state.links - 1); });
    on('lPlus', function () { setKant('links', state.links + 1); });
    on('rMin', function () { setKant('rechts', state.rechts - 1); });
    on('rPlus', function () { setKant('rechts', state.rechts + 1); });
    on('lSoort', function () { wisselSoort('links'); });
    on('rSoort', function () { wisselSoort('rechts'); });
    on('btnOefenen', function () { state.oefenen = { juist: 0, uitslag: null, fout: false }; nieuw(); });
    on('btnStop', function () { clearTimeout(volgendeTimer); clearTimeout(foutTimer); state.oefenen = null; render(); });
    on('btnTip', function () { $('overlayTip').className = 'overlay'; });
    on('btnTipClose', function () { $('overlayTip').className = 'overlay hidden'; });
    bindPointer();
    window.addEventListener('resize', function () { layout(); render(); }, false);
    layout();
    render();
  }

  window.__vergelijken = { state: state, render: render, nieuw: nieuw, juistTeken: juistTeken, geo: function () { return geo; }, W: function () { return W; } };
  init();
})();
