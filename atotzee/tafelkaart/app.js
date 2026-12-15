/* Tafelkaart – OpenBoard-widget
 * Tafels van vermenigvuldiging tot 10 x 10, in zachte kleurbanden (kleur van het grootste getal van rij en kolom),
 * de kwadraten wit op de diagonaal. Tik op een kop om een hele rij of kolom te verbergen of te tonen, of op een
 * vakje voor dat ene product. In de stand "Kader" zet een tik op een kop een kader rond die tafel (rij of kolom).
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var FONT = '"Segoe UI", Arial, sans-serif';
  var N = 10;
  // koppen (sterk) en vakjes (licht), van 1 tot 10: roze, paars, blauw, turkoois, groen, geel, oranje, rood
  var KOP = ['#d98bb5', '#b48ed6', '#8e9be0', '#6fa8dc', '#62bcc9', '#6cc29a', '#9cc95e', '#d9c84a', '#ecae4f', '#e88a7c'];
  var VAK = ['#f6dceb', '#ebdff6', '#dfe3f8', '#d9e8f6', '#d6eff2', '#d9f1e5', '#e7f2d5', '#f6f0cf', '#fbe7cd', '#f9dcd7'];
  var KADER = ['#c62828', '#1d63c4', '#2f9e44', '#e67700', '#7b2cbf', '#d6336c'];
  var INK = '#18212f';

  // ---------- Voorkeuren (OpenBoard bewaart ze per widget in het document) ----------
  // Sleutels: verborgen (100 tekens '0'/'1', rij per rij: rij 1 kolom 1..10, rij 2 ...; '1' = product verborgen),
  // kaders (kaders in volgorde van toevoegen, komma's: 'r3' = rij van 3, 'k7' = kolom van 7),
  // modus ('tonen'|'kader': wat een tik op een kop doet), kleur ('1'|'0'),
  // lijst ('1'|'0': de tafels met een kader uitgeschreven onder de kaart, sinds 0.2).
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
    try { var l = localStorage.getItem('tafelkaart.' + k); if (l !== null) return l; } catch (e) {}
    return d;
  }
  function prefSet(k, v) {
    if (HAS_SANKORE) {
      try { sankore.setPreference(k, String(v)); } catch (e) {}
      return;
    }
    try { localStorage.setItem('tafelkaart.' + k, String(v)); } catch (e) {}
  }

  var state = { verborgen: [], kaders: [], modus: 'tonen', kleur: true, lijst: true };
  (function load() {
    var v = prefGet('verborgen', ''), i;
    for (i = 0; i < N * N; i++) state.verborgen.push(v.charAt(i) === '1');
    var k = prefGet('kaders', ''), l = k ? k.split(',') : [];
    for (i = 0; i < l.length; i++) {
      var m = /^([rk])(\d+)$/.exec(l[i]);
      if (m && +m[2] >= 1 && +m[2] <= N && state.kaders.indexOf(l[i]) < 0) state.kaders.push(l[i]);
    }
    state.modus = prefGet('modus', 'tonen') === 'kader' ? 'kader' : 'tonen';
    state.kleur = prefGet('kleur', '1') !== '0';
    state.lijst = prefGet('lijst', '1') !== '0';
  })();
  function bewaar() {
    var s = '';
    for (var i = 0; i < N * N; i++) s += state.verborgen[i] ? '1' : '0';
    prefSet('verborgen', s);
    prefSet('kaders', state.kaders.join(','));
  }
  function idx(r, c) { return (r - 1) * N + (c - 1); }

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

  var C = 60, GAP = 4, PAD = 10; // vakje, tussenruimte, rand (in SVG-eenheden)
  function pos(i) { return PAD + i * (C + GAP); } // i = 0 voor de kop, 1..10 voor de tafels

  function render() {
    var svg = $('board'), r, c;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var size = pos(N + 1) - GAP + PAD;
    var metLijst = state.lijst && state.kaders.length > 0, LH = 28, lijstH = metLijst ? 44 + N * LH + 14 : 0;
    svg.setAttribute('viewBox', '0 0 ' + size + ' ' + (size + (metLijst ? lijstH + 8 : 0)));

    // hoekje ×
    el('rect', { x: pos(0), y: pos(0), width: C, height: C, rx: 8, ry: 8, fill: '#ffffff', stroke: '#d9dee8', 'stroke-width': 1.5 }, svg);
    txt(svg, pos(0) + C / 2, pos(0) + C * 0.7, '×', 40, { 'font-weight': 300, fill: '#5c677d' });

    // koppen: kolommen bovenaan, rijen links
    for (var i = 1; i <= N; i++) {
      var heelK = true, heelR = true;
      for (var j = 1; j <= N; j++) {
        if (!state.verborgen[idx(j, i)]) heelK = false;
        if (!state.verborgen[idx(i, j)]) heelR = false;
      }
      kop(svg, 'kol', i, pos(i), pos(0), heelK);
      kop(svg, 'rij', i, pos(0), pos(i), heelR);
    }

    // producten
    for (r = 1; r <= N; r++) {
      for (c = 1; c <= N; c++) {
        var g = el('g', { 'data-role': 'cel', 'data-r': r, 'data-k': c, style: 'cursor:pointer' }, svg);
        var x = pos(c), y = pos(r), weg = state.verborgen[idx(r, c)], kwadraat = r === c;
        var vul = weg ? '#eef1f6' : !state.kleur ? '#ffffff' : kwadraat ? '#ffffff' : VAK[Math.max(r, c) - 1];
        el('rect', { x: x, y: y, width: C, height: C, rx: 6, ry: 6, fill: vul,
          stroke: weg ? '#d9dee8' : kwadraat || !state.kleur ? '#d9dee8' : 'none', 'stroke-width': 1.2,
          'stroke-dasharray': weg ? '5 4' : 'none', 'class': 'vak' + (weg ? ' weg' : '') }, g);
        if (!weg) txt(g, x + C / 2, y + C * 0.66, String(r * c), r * c >= 100 ? 26 : 30, { 'font-weight': kwadraat ? 700 : 500, 'class': 'product' });
      }
    }

    // kaders bovenop, in de volgorde waarin ze gezet werden
    for (var k = 0; k < state.kaders.length; k++) {
      var soort = state.kaders[k].charAt(0), n = +state.kaders[k].substr(1), kl = KADER[k % KADER.length];
      var bx = soort === 'r' ? pos(0) : pos(n), by = soort === 'r' ? pos(n) : pos(0);
      var bw = soort === 'r' ? pos(N + 1) - GAP - pos(0) : C, bh = soort === 'r' ? C : pos(N + 1) - GAP - pos(0);
      el('rect', { x: bx - 3.5, y: by - 3.5, width: bw + 7, height: bh + 7, rx: 10, ry: 10, fill: 'none', stroke: kl,
        'stroke-width': 5, 'pointer-events': 'none', 'data-kader': state.kaders[k] }, svg);
    }

    // de tafels met een kader, uitgeschreven onder de kaart (verborgen producten als ...)
    if (metLijst) {
      var top = size + 8, n = state.kaders.length, colW = Math.min(230, (size - 2 * PAD) / n);
      var x0 = (size - n * colW) / 2, fs = colW >= 170 ? 22 : colW >= 120 ? 18 : 14;
      var lijst = el('g', { id: 'lijst', 'pointer-events': 'none' }, svg);
      el('rect', { x: PAD, y: top, width: size - 2 * PAD, height: lijstH, rx: 12, ry: 12, fill: '#ffffff', stroke: '#d9dee8', 'stroke-width': 1.5 }, lijst);
      for (k = 0; k < n; k++) {
        var code = state.kaders[k], rijK = code.charAt(0) === 'r', t = +code.substr(1), kk = KADER[k % KADER.length];
        var cx = x0 + k * colW + colW / 2;
        txt(lijst, cx, top + 30, 'tafel van ' + t, fs + 2, { 'font-weight': 700, fill: kk, 'data-tafel': code });
        for (var a = 1; a <= N; a++) {
          var rr = rijK ? t : a, cc = rijK ? a : t, weg2 = state.verborgen[idx(rr, cc)];
          txt(lijst, cx, top + 44 + a * LH - 6, rr + ' \u00d7 ' + cc + ' = ' + (weg2 ? '\u2026' : rr * cc), fs,
            { fill: weg2 ? '#98a2b3' : INK, 'class': 'regel', 'data-tafel': code });
        }
      }
    }

    // knoppen
    var segs = $('modusSeg').getElementsByTagName('button');
    for (i = 0; i < segs.length; i++) segs[i].className = segs[i].getAttribute('data-modus') === state.modus ? 'on' : '';
    $('btnKleur').className = 'btn small toggle' + (state.kleur ? ' on' : '');
    $('btnKadersWeg').disabled = !state.kaders.length;
    $('btnLijst').className = 'btn toggle' + (state.lijst ? ' on' : '');
  }
  function kop(svg, soort, n, x, y, heelWeg) {
    var g = el('g', { 'data-role': soort, 'data-n': n, style: 'cursor:pointer' }, svg);
    var kl = state.kleur ? KOP[n - 1] : '#5c677d';
    el('rect', { x: x, y: y, width: C, height: C, rx: 8, ry: 8, fill: kl, 'fill-opacity': heelWeg ? 0.4 : 1, 'class': 'kop' }, g);
    txt(g, x + C / 2, y + C * 0.68, String(n), 32, { 'font-weight': 700, fill: '#ffffff' });
  }

  // ---------- Acties ----------
  // Tik op een kop: staat er in die rij/kolom nog iets verborgen, dan wordt ze in één keer helemaal zichtbaar;
  // is alles al zichtbaar, dan wordt ze verborgen.
  function wisselLijn(soort, n) {
    var ietsWeg = false, j;
    for (j = 1; j <= N; j++) if (state.verborgen[soort === 'rij' ? idx(n, j) : idx(j, n)]) ietsWeg = true;
    for (j = 1; j <= N; j++) state.verborgen[soort === 'rij' ? idx(n, j) : idx(j, n)] = !ietsWeg;
  }
  function wisselKader(soort, n) {
    var code = (soort === 'rij' ? 'r' : 'k') + n, p = state.kaders.indexOf(code);
    if (p >= 0) state.kaders.splice(p, 1); else state.kaders.push(code);
  }
  function tik(n) {
    var role = n.getAttribute('data-role');
    if (role === 'cel') {
      var i = idx(+n.getAttribute('data-r'), +n.getAttribute('data-k'));
      state.verborgen[i] = !state.verborgen[i];
    } else if (state.modus === 'kader') {
      wisselKader(role, +n.getAttribute('data-n'));
    } else {
      wisselLijn(role, +n.getAttribute('data-n'));
    }
    bewaar();
    render();
  }
  function alles(weg) {
    for (var i = 0; i < N * N; i++) state.verborgen[i] = weg;
    bewaar();
    render();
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
        if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) < 14) tik(n);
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
        if (Math.abs(last.x - x) + Math.abs(last.y - y) < 30) tik(n);
      }
      tgt.addEventListener('touchmove', mv, false);
      tgt.addEventListener('touchend', u, false);
      tgt.addEventListener('touchcancel', u, false);
    }, false);
  }

  // ---------- Opstarten ----------
  function on(id, fn) { $(id).addEventListener('click', fn, false); }
  function init() {
    var segs = $('modusSeg').getElementsByTagName('button');
    for (var i = 0; i < segs.length; i++) (function (b) {
      b.addEventListener('click', function () { state.modus = b.getAttribute('data-modus'); prefSet('modus', state.modus); render(); }, false);
    })(segs[i]);
    on('btnKleur', function () { state.kleur = !state.kleur; prefSet('kleur', state.kleur ? '1' : '0'); render(); });
    on('btnToon', function () { alles(false); });
    on('btnVerberg', function () { alles(true); });
    on('btnLijst', function () { state.lijst = !state.lijst; prefSet('lijst', state.lijst ? '1' : '0'); render(); });
    on('btnKadersWeg', function () { state.kaders = []; bewaar(); render(); });
    on('btnTip', function () { $('overlayTip').className = 'overlay'; });
    on('btnTipClose', function () { $('overlayTip').className = 'overlay hidden'; });
    bindPointer();
    render();
  }

  window.__tafelkaart = { state: state, render: render };
  init();
})();
