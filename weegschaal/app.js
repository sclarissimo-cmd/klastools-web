/* Weegschaal – OpenBoard-widget voor meten: gewicht (massa)
 * Twee standen: een balans met twee schalen (vergelijken: zwaarder, lichter, even zwaar) en een
 * keukenweegschaal met wijzer en digitaal scherm (aflezen). Gewichten van 1 g tot 100 kg en voorwerpen
 * (pluim, steen, leeg/half/vol glas ...) uit de bak onderaan tikken of slepen. Alles in g, kg of kg en g.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  // Gewichten (g). Nooit een id hernoemen: oude lessen bewaren de inhoud van de schalen met deze id's.
  var GEWICHTEN = [];
  (function () {
    var gram = [1, 2, 5, 10, 20, 50, 100, 200, 250, 500], kilo = [1, 2, 5, 10, 20, 50, 100], i;
    for (i = 0; i < gram.length; i++) GEWICHTEN.push({ id: 'g' + gram[i], g: gram[i], kg: false });
    for (i = 0; i < kilo.length; i++) GEWICHTEN.push({ id: 'k' + kilo[i], g: kilo[i] * 1000, kg: true });
  })();
  var STD_GEWICHTEN = ['g100', 'g200', 'g250', 'g500', 'k1', 'k2', 'k5', 'k10', 'k20', 'k50', 'k100'];
  // Voorwerpen met een (afgerond) gewicht in g en hun tekengrootte.
  var VOORWERPEN = [
    { id: 'pluim', naam: 'pluim', g: 1, w: 120, h: 62 },
    { id: 'appel', naam: 'appel', g: 150, w: 86, h: 92 },
    { id: 'glasleeg', naam: 'leeg glas', g: 200, w: 72, h: 112 },
    { id: 'glashalf', naam: 'half vol glas', g: 325, w: 72, h: 112 },
    { id: 'glasvol', naam: 'vol glas', g: 450, w: 72, h: 112 },
    { id: 'boter', naam: 'pakje boter', g: 250, w: 120, h: 50 },
    { id: 'boek', naam: 'boek', g: 400, w: 132, h: 46 },
    { id: 'steen', naam: 'steen', g: 500, w: 112, h: 76 },
    { id: 'melk', naam: 'pak melk', g: 1000, w: 72, h: 142 },
    { id: 'kat', naam: 'kat', g: 4000, w: 120, h: 134 },
    { id: 'meloen', naam: 'watermeloen', g: 5000, w: 172, h: 116 },
    { id: 'patat', naam: 'zak aardappelen', g: 10000, w: 140, h: 160 },
    { id: 'hond', naam: 'hond', g: 20000, w: 210, h: 150 },
    { id: 'mys', naam: 'geheime doos', g: 0, w: 112, h: 112 }
  ];
  var DING = {};
  (function () {
    var i, it;
    for (i = 0; i < GEWICHTEN.length; i++) {
      it = GEWICHTEN[i];
      var h = it.kg ? 96 + 52 * Math.log(it.g / 1000) / Math.LN10 : 46 + 20 * Math.log(it.g) / Math.LN10;
      it.h = Math.round(h);
      it.w = Math.round(it.kg ? h * 1.05 : h * 0.74);
      it.gewicht = true;
      DING[it.id] = it;
    }
    for (i = 0; i < VOORWERPEN.length; i++) DING[VOORWERPEN[i].id] = VOORWERPEN[i];
  })();
  var MAX_OP_SCHAAL = 40;

  // ---------- Voorkeuren (OpenBoard bewaart ze per widget in het document) ----------
  // Sleutels: modus ('balans'|'weeg'), eenheid ('g'|'kg'|'kgg' = kg en g), links, rechts, plaat (id's op de
  // linkerschaal, rechterschaal en keukenweegschaal, komma's), actief ('L'|'R'), gewichten en voorwerpen
  // (wat er in de bak ligt, komma's), toonVoorwerp, totaal, teken, digitaal ('0'|'1'), mysterie (gram).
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
    try { var l = localStorage.getItem('weegschaal.' + k); if (l !== null) return l; } catch (e) {}
    return d;
  }
  function prefSet(k, v) {
    if (HAS_SANKORE) {
      try { sankore.setPreference(k, String(v)); } catch (e) {}
      return;
    }
    try { localStorage.setItem('weegschaal.' + k, String(v)); } catch (e) {}
  }

  var state = { modus: 'balans', eenheid: 'g', L: [], R: [], P: [], actief: 'L', gw: {}, vw: {},
    toonVw: false, totaal: true, teken: true, digitaal: true, mys: 750 };
  function lijst(s) {
    var out = [], a = s === '' ? [] : s.split(',');
    for (var i = 0; i < a.length && out.length < MAX_OP_SCHAAL; i++) if (DING.hasOwnProperty(a[i])) out.push(a[i]);
    return out;
  }
  (function load() {
    var m = prefGet('modus', 'balans');
    state.modus = m === 'weeg' ? 'weeg' : 'balans';
    var e = prefGet('eenheid', 'g');
    state.eenheid = e === 'kg' || e === 'kgg' ? e : 'g';
    state.L = lijst(prefGet('links', ''));
    state.R = lijst(prefGet('rechts', ''));
    state.P = lijst(prefGet('plaat', ''));
    state.actief = prefGet('actief', 'L') === 'R' ? 'R' : 'L';
    var gw = prefGet('gewichten', ''), vw = prefGet('voorwerpen', ''), i, a;
    a = gw === '' ? STD_GEWICHTEN : (gw === '-' ? [] : gw.split(','));
    for (i = 0; i < a.length; i++) if (DING[a[i]] && DING[a[i]].gewicht) state.gw[a[i]] = true;
    if (vw === '') { for (i = 0; i < VOORWERPEN.length; i++) state.vw[VOORWERPEN[i].id] = true; }
    else if (vw !== '-') { a = vw.split(','); for (i = 0; i < a.length; i++) if (DING[a[i]] && !DING[a[i]].gewicht) state.vw[a[i]] = true; }
    state.toonVw = prefGet('toonVoorwerp', '0') === '1';
    state.totaal = prefGet('totaal', '1') !== '0';
    state.teken = prefGet('teken', '1') !== '0';
    state.digitaal = prefGet('digitaal', '1') !== '0';
    var y = parseInt(prefGet('mysterie', ''), 10);
    if (y > 0) state.mys = y; else nieuwMysterie();
  })();

  function save() {
    prefSet('links', state.L.join(','));
    prefSet('rechts', state.R.join(','));
    prefSet('plaat', state.P.join(','));
    prefSet('actief', state.actief);
    prefSet('mysterie', state.mys);
  }
  function saveSettings() {
    prefSet('modus', state.modus);
    prefSet('eenheid', state.eenheid);
    var a = [], i;
    for (i = 0; i < GEWICHTEN.length; i++) if (state.gw[GEWICHTEN[i].id]) a.push(GEWICHTEN[i].id);
    prefSet('gewichten', a.length ? a.join(',') : '-');
    a = [];
    for (i = 0; i < VOORWERPEN.length; i++) if (state.vw[VOORWERPEN[i].id]) a.push(VOORWERPEN[i].id);
    prefSet('voorwerpen', a.length ? a.join(',') : '-');
    prefSet('toonVoorwerp', state.toonVw ? '1' : '0');
    prefSet('totaal', state.totaal ? '1' : '0');
    prefSet('teken', state.teken ? '1' : '0');
    prefSet('digitaal', state.digitaal ? '1' : '0');
  }

  // De geheime doos: een gewicht dat je met de gekozen gewichten kan leggen.
  function nieuwMysterie() {
    var pool = [], i;
    for (i = 0; i < GEWICHTEN.length; i++) if (state.gw[GEWICHTEN[i].id] && GEWICHTEN[i].g <= 5000) pool.push(GEWICHTEN[i].g);
    if (!pool.length) pool = [100, 200, 500, 1000];
    var oud = state.mys, s = 0, tries = 0;
    do {
      s = 0;
      var n = 2 + Math.floor(Math.random() * 2);
      for (i = 0; i < n; i++) s += pool[Math.floor(Math.random() * pool.length)];
      tries++;
    } while (s === oud && tries < 20);
    state.mys = s;
  }

  // ---------- Hulpjes ----------
  function $(id) { return document.getElementById(id); }
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function tekst(parent, x, y, t, fs, attrs) {
    var a = { x: x, y: y, 'text-anchor': 'middle', 'font-size': fs, 'font-family': 'Segoe UI, Arial, sans-serif', fill: '#18212f' };
    for (var k in attrs) if (attrs.hasOwnProperty(k)) a[k] = attrs[k];
    var n = el('text', a, parent);
    n.textContent = t;
    return n;
  }
  function massa(id) { return id === 'mys' ? state.mys : DING[id].g; }
  function som(l) { var s = 0; for (var i = 0; i < l.length; i++) s += massa(l[i]); return s; }
  function bekend(l) {
    if (state.toonVw) return true;
    for (var i = 0; i < l.length; i++) if (!DING[l[i]].gewicht) return false;
    return true;
  }
  var NB = ' ';
  function groep(n) {
    var s = String(n);
    while (/\d{4}/.test(s)) s = s.replace(/(\d)(\d{3})(?!\d)/, '$1' + NB + '$2');
    return s;
  }
  function kgTekst(g) {
    var hele = Math.floor(g / 1000), rest = g % 1000, s = groep(hele);
    if (rest) {
      var r = String(1000 + rest).slice(1).replace(/0+$/, '');
      s += ',' + r;
    }
    return s;
  }
  // gewicht als tekst in de gekozen eenheid
  function fmt(g, eenheid) {
    var e = eenheid || state.eenheid;
    if (e === 'kg') return kgTekst(g) + NB + 'kg';
    if (e === 'kgg') {
      if (g < 1000) return g + NB + 'g';
      var kg = Math.floor(g / 1000), r = g % 1000;
      return groep(kg) + NB + 'kg' + (r ? ' ' + r + NB + 'g' : '');
    }
    return groep(g) + NB + 'g';
  }

  // ---------- Tekenen van gewichten en voorwerpen (oorsprong = midden onderaan) ----------
  function past(t, w, max) { return Math.max(9, Math.min(max, w * 1.75 / Math.max(3, t.length))); }
  function tekenDing(parent, id, x, y, s, attrs) {
    var d = DING[id], g = el('g', { transform: 'translate(' + x + ',' + y + ') scale(' + s + ')' }, parent), k;
    for (k in attrs) if (attrs.hasOwnProperty(k)) g.setAttribute(k, attrs[k]);
    var w = d.w, h = d.h, lab;
    if (d.gewicht && !d.kg) {
      // koperen gewichtje met knopje
      el('rect', { x: -w / 2, y: -0.72 * h, width: w, height: 0.72 * h, rx: w * 0.12, fill: '#d9a521', stroke: '#9c6f0c', 'stroke-width': 3 }, g);
      el('rect', { x: -w / 2 + w * 0.12, y: -0.66 * h, width: w * 0.14, height: 0.58 * h, rx: w * 0.07, fill: '#f2cf6b' }, g);
      el('rect', { x: -w * 0.15, y: -0.84 * h, width: w * 0.3, height: 0.14 * h, fill: '#c8941a', stroke: '#9c6f0c', 'stroke-width': 3 }, g);
      el('circle', { cx: 0, cy: -0.9 * h, r: 0.1 * h, fill: '#d9a521', stroke: '#9c6f0c', 'stroke-width': 3 }, g);
      lab = fmt(d.g);
      tekst(g, 0, -0.3 * h, lab, past(lab, w, 26), { 'font-weight': 700, fill: '#4a3305', 'class': 'lab' });
    } else if (d.gewicht) {
      // gietijzeren gewicht met handvat
      el('path', { d: 'M' + (-w * 0.2) + ' ' + (-0.68 * h) + ' L' + (-w * 0.2) + ' ' + (-0.9 * h) + ' Q0 ' + (-1.06 * h) + ' ' + (w * 0.2) + ' ' + (-0.9 * h) +
        ' L' + (w * 0.2) + ' ' + (-0.68 * h), fill: 'none', stroke: '#2b313b', 'stroke-width': Math.max(8, w * 0.09), 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M' + (-w / 2) + ' 0 L' + (-w * 0.36) + ' ' + (-0.7 * h) + ' L' + (w * 0.36) + ' ' + (-0.7 * h) + ' L' + (w / 2) + ' 0 Z',
        fill: '#4a5361', stroke: '#2b313b', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
      lab = fmt(d.g);
      tekst(g, 0, -0.26 * h, lab, past(lab, w * 0.8, 34), { 'font-weight': 700, fill: '#ffffff', 'class': 'lab' });
    } else {
      voorwerp(g, id, w, h);
    }
    return g;
  }
  function voorwerp(g, id, w, h) {
    var f, yT, hw;
    if (id === 'pluim') {
      el('path', { d: 'M-56 -8 C-20 -20 20 -40 58 -56', fill: 'none', stroke: '#6c5fb0', 'stroke-width': 3 }, g);
      el('path', { d: 'M-40 -14 C-30 -46 20 -62 58 -56 C30 -30 0 -10 -40 -14 Z', fill: '#efeaff', stroke: '#8f84c9', 'stroke-width': 3 }, g);
      el('path', { d: 'M-40 -14 C-20 -4 20 -20 58 -56', fill: 'none', stroke: '#8f84c9', 'stroke-width': 2 }, g);
      for (var i = 0; i < 4; i++) el('line', { x1: -18 + i * 18, y1: -22 - i * 8, x2: -10 + i * 16, y2: -40 - i * 6, stroke: '#c2b9ee', 'stroke-width': 2 }, g);
    } else if (id === 'appel') {
      el('path', { d: 'M0 -70 C-6 -82 -2 -90 4 -92', fill: 'none', stroke: '#6b4423', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      el('ellipse', { cx: 18, cy: -82, rx: 14, ry: 7, transform: 'rotate(-25 18 -82)', fill: '#2f9e44' }, g);
      el('circle', { cx: 0, cy: -38, r: 38, fill: '#e5484d', stroke: '#a7282c', 'stroke-width': 3 }, g);
      el('ellipse', { cx: -14, cy: -52, rx: 8, ry: 12, fill: '#ff8a8d' }, g);
    } else if (id.indexOf('glas') === 0) {
      f = id === 'glasvol' ? 0.9 : id === 'glashalf' ? 0.45 : 0;
      if (f) {
        yT = -6 - 100 * f;
        hw = 28 + 6 * (-yT / h);
        el('path', { d: 'M-28 -4 L28 -4 L' + hw + ' ' + yT + ' L' + (-hw) + ' ' + yT + ' Z', fill: '#5aa7e0', opacity: 0.85 }, g);
      }
      el('path', { d: 'M-35 -112 L35 -112 L29 0 L-29 0 Z', fill: '#e3f2fd', 'fill-opacity': 0.35, stroke: '#6f97bb', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
      el('line', { x1: -24, y1: -100, x2: -20, y2: -14, stroke: '#ffffff', 'stroke-width': 4, opacity: 0.8 }, g);
    } else if (id === 'boter') {
      el('rect', { x: -60, y: -50, width: 120, height: 50, rx: 6, fill: '#ffd84d', stroke: '#c9a227', 'stroke-width': 3 }, g);
      el('rect', { x: -60, y: -32, width: 120, height: 14, fill: '#f2b705' }, g);
      tekst(g, 0, -20, 'boter', 15, { 'font-weight': 700, fill: '#7a5a00' });
    } else if (id === 'boek') {
      el('rect', { x: -66, y: -46, width: 132, height: 46, rx: 5, fill: '#7b2cbf', stroke: '#4f1a7d', 'stroke-width': 3 }, g);
      el('rect', { x: -58, y: -38, width: 124, height: 26, fill: '#fffaf0', stroke: '#d8cdb5', 'stroke-width': 2 }, g);
      for (var j = 0; j < 3; j++) el('line', { x1: -54, y1: -32 + j * 7, x2: 62, y2: -32 + j * 7, stroke: '#e3d9c3', 'stroke-width': 1.5 }, g);
    } else if (id === 'steen') {
      el('path', { d: 'M-54 0 C-62 -32 -36 -72 0 -74 C36 -76 62 -46 56 -12 C54 0 20 2 -54 0 Z', fill: '#8d939c', stroke: '#5f656e', 'stroke-width': 3 }, g);
      el('ellipse', { cx: -16, cy: -46, rx: 12, ry: 7, fill: '#a9aeb6' }, g);
      el('ellipse', { cx: 22, cy: -24, rx: 9, ry: 5, fill: '#737a84' }, g);
    } else if (id === 'melk') {
      el('path', { d: 'M-36 0 L-36 -116 L0 -142 L36 -116 L36 0 Z', fill: '#ffffff', stroke: '#1f5fbf', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
      el('line', { x1: -36, y1: -116, x2: 36, y2: -116, stroke: '#1f5fbf', 'stroke-width': 3 }, g);
      el('rect', { x: -36, y: -76, width: 72, height: 30, fill: '#1f5fbf' }, g);
      tekst(g, 0, -55, 'MELK', 17, { 'font-weight': 800, fill: '#ffffff' });
    } else if (id === 'kat') {
      el('path', { d: 'M40 -10 C78 -14 76 -60 56 -64', fill: 'none', stroke: '#b35f00', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
      el('ellipse', { cx: 0, cy: -44, rx: 44, ry: 44, fill: '#f08c00', stroke: '#b35f00', 'stroke-width': 3 }, g);
      el('path', { d: 'M-28 -110 L-26 -134 L-8 -118 Z M28 -110 L26 -134 L8 -118 Z', fill: '#f08c00', stroke: '#b35f00', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
      el('circle', { cx: 0, cy: -100, r: 30, fill: '#f08c00', stroke: '#b35f00', 'stroke-width': 3 }, g);
      el('circle', { cx: -11, cy: -104, r: 4.5, fill: '#18212f' }, g);
      el('circle', { cx: 11, cy: -104, r: 4.5, fill: '#18212f' }, g);
      el('path', { d: 'M-5 -92 L5 -92 L0 -87 Z', fill: '#d6336c' }, g);
    } else if (id === 'meloen') {
      el('ellipse', { cx: 0, cy: -58, rx: 86, ry: 58, fill: '#2f9e44', stroke: '#1b6b2b', 'stroke-width': 3 }, g);
      for (var k = -2; k <= 2; k++) el('path', { d: 'M' + (k * 30) + ' -114 C' + (k * 44) + ' -80 ' + (k * 44) + ' -36 ' + (k * 30) + ' -2',
        fill: 'none', stroke: '#1b6b2b', 'stroke-width': 7, opacity: 0.6 }, g);
    } else if (id === 'patat') {
      el('path', { d: 'M-62 0 Q-80 -84 -40 -130 L40 -130 Q80 -84 62 0 Z', fill: '#c49a6c', stroke: '#8a6a42', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M-40 -130 L-30 -158 M40 -130 L30 -158 M-30 -158 L30 -158', fill: 'none', stroke: '#8a6a42', 'stroke-width': 3 }, g);
      el('rect', { x: -44, y: -138, width: 88, height: 12, rx: 6, fill: '#6b4f2a' }, g);
      el('ellipse', { cx: -18, cy: -60, rx: 16, ry: 11, fill: '#d8b98b' }, g);
      el('ellipse', { cx: 20, cy: -36, rx: 14, ry: 10, fill: '#d8b98b' }, g);
      el('ellipse', { cx: 12, cy: -88, rx: 13, ry: 9, fill: '#d8b98b' }, g);
    } else if (id === 'hond') {
      el('path', { d: 'M-76 -86 C-96 -100 -100 -120 -92 -132', fill: 'none', stroke: '#7a4f24', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
      var poten = [-66, -44, 36, 58];
      for (var p = 0; p < 4; p++) el('rect', { x: poten[p], y: -60, width: 16, height: 60, rx: 7, fill: '#a0703c', stroke: '#7a4f24', 'stroke-width': 3 }, g);
      el('rect', { x: -80, y: -104, width: 160, height: 56, rx: 28, fill: '#a0703c', stroke: '#7a4f24', 'stroke-width': 3 }, g);
      el('circle', { cx: 74, cy: -116, r: 32, fill: '#a0703c', stroke: '#7a4f24', 'stroke-width': 3 }, g);
      el('ellipse', { cx: 100, cy: -106, rx: 18, ry: 13, fill: '#c08a52', stroke: '#7a4f24', 'stroke-width': 3 }, g);
      el('circle', { cx: 114, cy: -110, r: 5, fill: '#18212f' }, g);
      el('ellipse', { cx: 56, cy: -116, rx: 12, ry: 24, transform: 'rotate(18 56 -116)', fill: '#7a4f24' }, g);
      el('circle', { cx: 80, cy: -124, r: 4.5, fill: '#18212f' }, g);
    } else if (id === 'mys') {
      el('rect', { x: -56, y: -112, width: 112, height: 112, rx: 6, fill: '#d9b77e', stroke: '#9c7a43', 'stroke-width': 3 }, g);
      el('rect', { x: -10, y: -112, width: 20, height: 112, fill: '#c29a5a' }, g);
      el('circle', { cx: 0, cy: -56, r: 32, fill: '#ffffff', stroke: '#9c7a43', 'stroke-width': 3 }, g);
      tekst(g, 0, -40, '?', 46, { 'font-weight': 800, fill: '#7b2cbf' });
    }
  }

  // ---------- Afmetingen (viewBox 1600 x 1000) ----------
  var PIVOT = { x: 800, y: 170 }, ARM = 470, TOUW = 230, SCHAAL_W = 400, MAXA = 14;
  var TRAY = { x: 20, y: 698, w: 1560, h: 294 };
  var cur = { a: 0, n: 0 }, tgt = { a: 0, n: 0 }, animOn = false;
  function doelen() {
    var l = som(state.L), r = som(state.R), d = r - l;
    if (!d) tgt.a = 0;
    else tgt.a = (d > 0 ? 1 : -1) * MAXA * (0.35 + 0.65 * Math.min(1, 2 * Math.abs(d) / Math.max(l, r)));
    var t = som(state.P), m = schaalMax(t);
    tgt.n = Math.min(1.02, t / m);
  }
  var MAXES = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000];
  function schaalMax(t) {
    for (var i = 0; i < MAXES.length; i++) if (t <= MAXES[i]) return MAXES[i];
    return MAXES[MAXES.length - 1];
  }

  // Inhoud van een schaal: elk ding apart (2 x 500 g = twee gewichtjes), gelijke dingen naast elkaar en de grootste
  // onderaan. Past het niet naast elkaar, dan komt er een laag bovenop, zoals bij een echte weegschaal.
  function volgorde(l) {
    var eerst = {}, out = l.slice(0), i;
    for (i = 0; i < l.length; i++) if (!eerst.hasOwnProperty(l[i])) eerst[l[i]] = i;
    out.sort(function (a, b) { return DING[b].h - DING[a].h || eerst[a] - eerst[b]; });
    return out;
  }
  var TUSSEN = 10;
  function lagen(l, breed) {
    var rijen = [], rij = [], w = 0, i;
    for (i = 0; i < l.length; i++) {
      var dw = DING[l[i]].w;
      if (rij.length && w + TUSSEN + dw > breed) { rijen.push({ ids: rij, w: w }); rij = []; w = 0; }
      w += (rij.length ? TUSSEN : 0) + dw;
      rij.push(l[i]);
    }
    if (rij.length) rijen.push({ ids: rij, w: w });
    return rijen;
  }
  function tekenInhoud(parent, l, cx, baseY, maxW, maxH, p) {
    if (!l.length) return;
    var lijst = volgorde(l), s = 1, rijen, hoog, r, i;
    for (var poging = 0; poging < 40; poging++) {
      rijen = lagen(lijst, maxW / s);
      hoog = 0;
      for (r = 0; r < rijen.length; r++) {
        var mh = 0;
        for (i = 0; i < rijen[r].ids.length; i++) mh = Math.max(mh, DING[rijen[r].ids[i]].h);
        rijen[r].h = mh;
        hoog += mh;
      }
      if (hoog * s <= maxH) break;
      s *= 0.92;
    }
    var y = baseY;
    for (r = 0; r < rijen.length; r++) {
      var x = cx - rijen[r].w * s / 2;
      for (i = 0; i < rijen[r].ids.length; i++) {
        var id = rijen[r].ids[i], d = DING[id];
        tekenDing(parent, id, x + d.w * s / 2, y, s, { 'data-role': 'item', 'data-p': p, 'data-id': id, cursor: 'pointer' });
        x += (d.w + TUSSEN) * s;
      }
      y -= rijen[r].h * s;
    }
  }

  function tekenBalans(lay) {
    var a = cur.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    // voet en paal
    el('rect', { x: 640, y: 664, width: 320, height: 24, rx: 13, fill: '#6b7385', stroke: '#4a5263', 'stroke-width': 3 }, lay);
    el('rect', { x: 784, y: PIVOT.y, width: 32, height: 496, rx: 8, fill: '#8a93a6', stroke: '#5f6778', 'stroke-width': 3 }, lay);
    // wijzertje bovenaan: recht = even zwaar
    el('path', { d: 'M770 ' + (PIVOT.y - 92) + ' L830 ' + (PIVOT.y - 92) + ' L800 ' + (PIVOT.y - 70) + ' Z', fill: '#e5484d' }, lay);
    var ends = [{ p: 'L', x: PIVOT.x - ARM * ca, y: PIVOT.y - ARM * sa }, { p: 'R', x: PIVOT.x + ARM * ca, y: PIVOT.y + ARM * sa }];
    for (var i = 0; i < 2; i++) {
      var e = ends[i], by = e.y + TOUW, l = state[e.p], act = state.actief === e.p;
      el('rect', { x: e.x - SCHAAL_W / 2 - 20, y: e.y, width: SCHAAL_W + 40, height: TOUW + 50, fill: '#ffffff', 'fill-opacity': 0.01,
        'data-role': 'pan', 'data-p': e.p }, lay);
      el('path', { d: 'M' + e.x + ' ' + e.y + ' L' + (e.x - SCHAAL_W / 2 + 10) + ' ' + by + ' M' + e.x + ' ' + e.y + ' L' + (e.x + SCHAAL_W / 2 - 10) + ' ' + by,
        stroke: '#8a93a6', 'stroke-width': 3, fill: 'none', 'pointer-events': 'none' }, lay);
      tekenInhoud(lay, l, e.x, by, SCHAAL_W - 30, 200, e.p);
      el('path', { d: 'M' + (e.x - SCHAAL_W / 2) + ' ' + by + ' Q' + e.x + ' ' + (by + 56) + ' ' + (e.x + SCHAAL_W / 2) + ' ' + by + ' Z',
        fill: act ? '#cfe0fb' : '#dfe4ec', stroke: act ? '#1f5fbf' : '#8a93a6', 'stroke-width': act ? 5 : 3, 'data-role': 'pan', 'data-p': e.p, 'class': 'schaal' }, lay);
    }
    // balk met draaipunt en wijzer
    el('line', { x1: ends[0].x, y1: ends[0].y, x2: ends[1].x, y2: ends[1].y, stroke: '#4a5263', 'stroke-width': 16, 'stroke-linecap': 'round', 'class': 'balk' }, lay);
    el('line', { x1: PIVOT.x, y1: PIVOT.y, x2: PIVOT.x + 66 * sa, y2: PIVOT.y - 66 * ca, stroke: '#4a5263', 'stroke-width': 7, 'stroke-linecap': 'round' }, lay);
    el('circle', { cx: PIVOT.x, cy: PIVOT.y, r: 16, fill: '#f4f6fa', stroke: '#4a5263', 'stroke-width': 5 }, lay);
    // totalen en teken
    var lt = som(state.L), rt = som(state.R);
    if (state.totaal) {
      vakje(lay, 330, 'L', state.L);
      vakje(lay, 1270, 'R', state.R);
    }
    if (state.teken) {
      var t = lt < rt ? '<' : lt > rt ? '>' : '=', gelijk = t === '=' && state.L.length && state.R.length;
      el('circle', { cx: 800, cy: 642, r: 46, fill: gelijk ? '#2f9e44' : '#ffffff', stroke: gelijk ? '#2f9e44' : '#4a5263', 'stroke-width': 4 }, lay);
      tekst(lay, 800, 668, t, 76, { 'font-weight': 800, fill: gelijk ? '#ffffff' : '#18212f', 'class': 'teken' });
    }
  }
  function vakje(lay, x, p, l) {
    var t = bekend(l) ? fmt(som(l)) : '?';
    el('rect', { x: x - 170, y: 612, width: 340, height: 62, rx: 14, fill: '#ffffff', stroke: '#c9d1de', 'stroke-width': 2.5 }, lay);
    tekst(lay, x, 656, t, 40, { 'font-weight': 700, 'class': 'totaal totaal-' + p });
  }

  function tekenWeeg(lay) {
    var t = som(state.P), m = schaalMax(t), cx = 800, cy = 452, r = 168;
    el('rect', { x: 540, y: 140, width: 520, height: 130, fill: '#ffffff', 'fill-opacity': 0.01, 'data-role': 'pan', 'data-p': 'P' }, lay);
    tekenInhoud(lay, state.P, cx, 228, 440, 205, 'P');
    el('rect', { x: 548, y: 228, width: 504, height: 18, rx: 9, fill: '#c9d1de', stroke: '#8a93a6', 'stroke-width': 3, 'data-role': 'pan', 'data-p': 'P', 'class': 'schaal' }, lay);
    el('rect', { x: 780, y: 246, width: 40, height: 22, fill: '#8a93a6' }, lay);
    el('rect', { x: 590, y: 266, width: 420, height: 424, rx: 46, fill: '#e3e8f0', stroke: '#8a93a6', 'stroke-width': 4 }, lay);
    el('circle', { cx: cx, cy: cy, r: r + 12, fill: '#4a5263' }, lay);
    el('circle', { cx: cx, cy: cy, r: r, fill: '#ffffff' }, lay);
    // schaalverdeling: 270 graden, 10 grote stappen met telkens 5 kleine
    var e = state.eenheid === 'kgg' ? (m >= 5000 ? 'kg' : 'g') : state.eenheid, i;
    for (i = 0; i <= 50; i++) {
      var ang = (-135 + 270 * i / 50) * Math.PI / 180, groot = i % 5 === 0, r1 = groot ? r - 26 : r - 14;
      el('line', { x1: cx + r1 * Math.sin(ang), y1: cy - r1 * Math.cos(ang), x2: cx + (r - 4) * Math.sin(ang), y2: cy - (r - 4) * Math.cos(ang),
        stroke: '#18212f', 'stroke-width': groot ? 4 : 2 }, lay);
      if (groot) {
        var v = m * i / 50, lab = e === 'g' ? groep(v) : kgTekst(v);
        tekst(lay, cx + (r - 52) * Math.sin(ang), cy - (r - 52) * Math.cos(ang) + 8, lab, lab.length > 5 ? 17 : 22, { 'font-weight': 600, 'class': 'dial' });
      }
    }
    tekst(lay, cx, cy + 62, e === 'g' ? 'gram' : 'kilogram', 22, { fill: '#667085', 'class': 'dial-eenheid' });
    var na = (-135 + 270 * cur.n) * Math.PI / 180;
    el('line', { x1: cx - 24 * Math.sin(na), y1: cy + 24 * Math.cos(na), x2: cx + (r - 18) * Math.sin(na), y2: cy - (r - 18) * Math.cos(na),
      stroke: '#e5484d', 'stroke-width': 6, 'stroke-linecap': 'round', 'class': 'wijzer' }, lay);
    el('circle', { cx: cx, cy: cy, r: 12, fill: '#e5484d' }, lay);
    if (state.digitaal) {
      el('rect', { x: 660, y: 626, width: 280, height: 50, rx: 8, fill: '#1d2733' }, lay);
      tekst(lay, 800, 663, t > MAXES[MAXES.length - 1] ? 'te zwaar' : fmt(t), 32, { 'font-weight': 700, fill: '#7cf29a', 'font-family': 'Consolas, "Courier New", monospace', 'class': 'digitaal' });
    }
  }

  function renderSchaal() {
    var lay = $('laagSchaal');
    while (lay.firstChild) lay.removeChild(lay.firstChild);
    if (state.modus === 'balans') tekenBalans(lay); else tekenWeeg(lay);
  }

  var trayItems = [];
  function renderTray() {
    var lay = $('laagBak');
    while (lay.firstChild) lay.removeChild(lay.firstChild);
    el('rect', { x: TRAY.x, y: TRAY.y, width: TRAY.w, height: TRAY.h, rx: 18, fill: '#e9edf3', stroke: '#d3d9e3', 'stroke-width': 2, 'data-role': 'bak' }, lay);
    var rijen = [[], []], i, fs = 17;
    for (i = 0; i < GEWICHTEN.length; i++) if (state.gw[GEWICHTEN[i].id]) rijen[0].push(GEWICHTEN[i].id);
    for (i = 0; i < VOORWERPEN.length; i++) if (state.vw[VOORWERPEN[i].id]) rijen[1].push(VOORWERPEN[i].id);
    trayItems = [];
    if (!rijen[0].length && !rijen[1].length) {
      tekst(lay, TRAY.x + TRAY.w / 2, TRAY.y + TRAY.h / 2, 'Kies bovenaan "Kiezen…" om gewichten en voorwerpen in de bak te leggen', 30, { fill: '#667085' });
      return;
    }
    function label(id) {
      var d = DING[id];
      if (d.gewicht) return '';
      return d.naam + (state.toonVw ? ' (' + (id === 'mys' ? '?' : fmt(d.g)) + ')' : '');
    }
    // alles plaatsen, kleiner maken tot het past
    // in de bak is het grootste ding hoogstens 120 hoog (anders wordt de rest te klein)
    function bs(id) { return Math.min(1, 120 / DING[id].h); }
    var k = 1, items, y, innerW = TRAY.w - 40, tries;
    for (tries = 0; tries < 40; tries++) {
      items = [];
      y = 0;
      for (var r = 0; r < 2; r++) {
        if (!rijen[r].length) continue;
        var x = 0, rij = [], rh = 0;
        var sluit = function () {
          for (var q = 0; q < rij.length; q++) { rij[q].base = y + rh; items.push(rij[q]); }
          y += rh + (r === 1 ? fs + 10 : 0) + 12;
          rij = []; rh = 0; x = 0;
        };
        for (i = 0; i < rijen[r].length; i++) {
          var id = rijen[r][i], d = DING[id], lb = label(id), sk = k * bs(id), sw = Math.max(d.w * sk, lb.length * fs * 0.5) + 18;
          if (x > 0 && x + sw > innerW) sluit();
          rij.push({ id: id, x: x + sw / 2, k: sk, lb: lb });
          rh = Math.max(rh, d.h * sk);
          x += sw;
        }
        sluit();
      }
      if (y <= TRAY.h - 24) break;
      k *= 0.94;
    }
    var top = TRAY.y + (TRAY.h - y) / 2 + 6;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      it.x += TRAY.x + 20;
      it.y = top + it.base;
      tekenDing(lay, it.id, it.x, it.y, it.k, { 'data-role': 'bak-item', 'data-id': it.id, cursor: 'pointer' });
      if (it.lb) tekst(lay, it.x, it.y + fs + 4, it.lb, fs, { fill: '#3b4556', 'pointer-events': 'none', 'class': 'naam' });
      trayItems.push(it);
    }
  }

  function renderControls() {
    var segs = [['modusSeg', 'data-modus', state.modus], ['eenheidSeg', 'data-eenheid', state.eenheid]], s, b, i;
    for (s = 0; s < segs.length; s++) {
      b = $(segs[s][0]).getElementsByTagName('button');
      for (i = 0; i < b.length; i++) b[i].className = b[i].getAttribute(segs[s][1]) === segs[s][2] ? 'on' : '';
    }
    $('btnTotaal').className = 'btn toggle' + (state.totaal ? ' on' : '');
    $('btnTeken').className = 'btn toggle' + (state.teken ? ' on' : '');
    $('btnDigitaal').className = 'btn toggle' + (state.digitaal ? ' on' : '');
    $('btnTotaal').style.display = state.modus === 'balans' ? '' : 'none';
    $('btnTeken').style.display = state.modus === 'balans' ? '' : 'none';
    $('btnDigitaal').style.display = state.modus === 'weeg' ? '' : 'none';
    $('btnToonVw').className = 'btn small toggle' + (state.toonVw ? ' on' : '');
  }

  function render() {
    doelen();
    renderSchaal();
    renderTray();
    renderControls();
    anim();
  }
  // balk en wijzer bewegen rustig naar hun nieuwe stand
  function anim() {
    if (animOn) return;
    animOn = true;
    (function stap() {
      var da = tgt.a - cur.a, dn = tgt.n - cur.n;
      if (Math.abs(da) < 0.05 && Math.abs(dn) < 0.001) {
        cur.a = tgt.a; cur.n = tgt.n; animOn = false;
        renderSchaal();
        return;
      }
      cur.a += da * 0.22; cur.n += dn * 0.22;
      renderSchaal();
      setTimeout(stap, 30);
    })();
  }

  // ---------- Acties ----------
  function schaalVan(p) { return p === 'L' ? state.L : p === 'R' ? state.R : state.P; }
  function leg(id, p) {
    var l = schaalVan(p);
    if (l.length >= MAX_OP_SCHAAL) return;
    l.push(id);
    if (p !== 'P') state.actief = p;
    save(); render();
  }
  function neemWeg(id, p) {
    var l = schaalVan(p);
    for (var i = l.length - 1; i >= 0; i--) if (l[i] === id) { l.splice(i, 1); break; }
  }
  function standaardSchaal() { return state.modus === 'weeg' ? 'P' : state.actief; }

  // ---------- Muis en vinger: tikken en slepen ----------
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
  function schaalOp(p) {
    if (p.y >= TRAY.y) return null;
    if (state.modus === 'weeg') return 'P';
    return p.x < PIVOT.x ? 'L' : 'R';
  }
  var press = null;
  function down(target, cx, cy) {
    var n = roleOf(target);
    if (!n) return false;
    press = { role: n.getAttribute('data-role'), id: n.getAttribute('data-id'), p: n.getAttribute('data-p'), n: n, cx: cx, cy: cy, drag: false, ghost: null };
    return true;
  }
  function move(cx, cy) {
    if (!press) return;
    if (!press.drag) {
      if (press.role !== 'bak-item' && press.role !== 'item') return;
      if (Math.abs(cx - press.cx) + Math.abs(cy - press.cy) < 12) return;
      press.drag = true;
      press.s = 0.8;
      press.ghost = tekenDing($('board'), press.id, 0, 0, press.s, { opacity: 0.85, 'pointer-events': 'none' });
      if (press.role === 'item') { neemWeg(press.id, press.p); doelen(); renderSchaal(); anim(); }
    }
    var p = svgPoint(cx, cy);
    press.ghost.setAttribute('transform', 'translate(' + p.x + ',' + (p.y + DING[press.id].h * press.s / 2) + ') scale(' + press.s + ')');
  }
  function up(cx, cy) {
    var pr = press;
    press = null;
    if (!pr) return;
    if (pr.drag) {
      if (pr.ghost && pr.ghost.parentNode) pr.ghost.parentNode.removeChild(pr.ghost);
      var doel = schaalOp(svgPoint(cx, cy));
      if (doel) leg(pr.id, doel);
      else { save(); render(); }
      return;
    }
    if (pr.role === 'bak-item') leg(pr.id, standaardSchaal());
    else if (pr.role === 'item') { neemWeg(pr.id, pr.p); save(); render(); }
    else if (pr.role === 'pan' && pr.p !== 'P') { state.actief = pr.p; save(); render(); }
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
    // Vinger: luisteren op het aangeraakte element zelf (blijft de bestemming, ook na opnieuw tekenen).
    svg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || !down(e.target, e.touches[0].clientX, e.touches[0].clientY)) return;
      e.preventDefault();
      var tgtEl = e.target, last = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      function mv(ev) { if (ev.touches.length) { ev.preventDefault(); last.x = ev.touches[0].clientX; last.y = ev.touches[0].clientY; move(last.x, last.y); } }
      function u() {
        tgtEl.removeEventListener('touchmove', mv, false); tgtEl.removeEventListener('touchend', u, false); tgtEl.removeEventListener('touchcancel', u, false);
        up(last.x, last.y);
      }
      tgtEl.addEventListener('touchmove', mv, false);
      tgtEl.addEventListener('touchend', u, false);
      tgtEl.addEventListener('touchcancel', u, false);
    }, false);
  }

  // ---------- Venster: kiezen wat er in de bak ligt ----------
  function buildKiezen() {
    var box = $('keuzelijst'), i, html = '';
    function vak(id, naam, aan) {
      return '<label><input type="checkbox" data-k="' + id + '"' + (aan ? ' checked' : '') + '> ' + naam + '</label>';
    }
    html += '<h3>Gewichten in gram</h3>';
    for (i = 0; i < GEWICHTEN.length; i++) if (!GEWICHTEN[i].kg) html += vak(GEWICHTEN[i].id, GEWICHTEN[i].g + ' g', state.gw[GEWICHTEN[i].id]);
    html += '<h3>Gewichten in kilogram</h3>';
    for (i = 0; i < GEWICHTEN.length; i++) if (GEWICHTEN[i].kg) html += vak(GEWICHTEN[i].id, GEWICHTEN[i].g / 1000 + ' kg', state.gw[GEWICHTEN[i].id]);
    html += '<h3>Voorwerpen</h3>';
    for (i = 0; i < VOORWERPEN.length; i++) html += vak(VOORWERPEN[i].id, VOORWERPEN[i].naam, state.vw[VOORWERPEN[i].id]);
    box.innerHTML = html;
  }

  function on(id, fn) { $(id).addEventListener('click', fn, false); }
  function show(id, yes) { $(id).className = 'overlay' + (yes ? '' : ' hidden'); }
  function init() {
    window.__weegschaal = { state: state, render: render, doel: tgt, stand: cur, fmt: fmt, bak: function () { return trayItems; } };
    bindPointer();
    function seg(id, attr, key) {
      $(id).addEventListener('click', function (e) {
        var v = e.target.getAttribute && e.target.getAttribute(attr);
        if (v) { state[key] = v; saveSettings(); render(); }
      }, false);
    }
    seg('modusSeg', 'data-modus', 'modus');
    seg('eenheidSeg', 'data-eenheid', 'eenheid');
    on('btnTotaal', function () { state.totaal = !state.totaal; saveSettings(); render(); });
    on('btnTeken', function () { state.teken = !state.teken; saveSettings(); render(); });
    on('btnDigitaal', function () { state.digitaal = !state.digitaal; saveSettings(); render(); });
    on('btnToonVw', function () { state.toonVw = !state.toonVw; saveSettings(); render(); });
    on('btnMysterie', function () { nieuwMysterie(); save(); render(); });
    on('btnLeeg', function () {
      if (state.modus === 'weeg') state.P = []; else { state.L = []; state.R = []; }
      save(); render();
    });
    on('btnKiezen', function () { buildKiezen(); show('overlayKiezen', true); });
    on('btnKiezenKlaar', function () { show('overlayKiezen', false); });
    $('keuzelijst').addEventListener('change', function (e) {
      var id = e.target.getAttribute && e.target.getAttribute('data-k');
      if (!id) return;
      if (DING[id].gewicht) state.gw[id] = e.target.checked; else state.vw[id] = e.target.checked;
      saveSettings(); render();
    }, false);
    on('btnTip', function () { show('overlayTip', true); });
    on('btnTipClose', function () { show('overlayTip', false); });
    window.addEventListener('resize', render, false);
    cur.a = 0; cur.n = 0;
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, false);
  else init();
})();
