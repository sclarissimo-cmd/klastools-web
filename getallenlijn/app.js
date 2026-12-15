/* Getallenlijn – OpenBoard-widget
 * Getallenlijn van 0 tot 10, 20, 100, 1000 of 10000 met streepjes op maat. Tik op de lijn om een punt te zetten
 * (de waarde verschijnt eronder) of, in de stand "Sprong", tik op twee plaatsen voor een boog met +n of -n.
 * De getallen bij de streepjes kan je verbergen (enkel begin en einde blijven).
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var FONT = '"Segoe UI", Arial, sans-serif';
  var INK = '#18212f', PUNT = '#e5484d';
  var SPRONG = ['#1d63c4', '#2f9e44', '#e67700', '#7b2cbf', '#d6336c', '#0f8b8d'];
  // per bereik: stap van de kleine streepjes (= waarop een punt vastklikt), middelste en grote (met getal)
  var SCHAAL = {
    10: { klein: 1, midden: 1, groot: 1 },
    20: { klein: 1, midden: 5, groot: 1 },
    100: { klein: 1, midden: 5, groot: 10 },
    1000: { klein: 10, midden: 50, groot: 100 },
    10000: { klein: 100, midden: 500, groot: 1000 }
  };

  // ---------- Voorkeuren (OpenBoard bewaart ze per widget in het document) ----------
  // Sleutels: tot ('10'|'20'|'100'|'1000'|'10000'), getallen ('1'|'0': getallen bij de streepjes),
  // waarde ('1'|'0': waarde onder een punt), modus ('punt'|'sprong'),
  // punten (waarden met komma's), sprongen ('van-naar' met komma's, in volgorde).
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
    try { var l = localStorage.getItem('getallenlijn.' + k); if (l !== null) return l; } catch (e) {}
    return d;
  }
  function prefSet(k, v) {
    if (HAS_SANKORE) {
      try { sankore.setPreference(k, String(v)); } catch (e) {}
      return;
    }
    try { localStorage.setItem('getallenlijn.' + k, String(v)); } catch (e) {}
  }
  function int(s, d) { var n = parseInt(s, 10); return isNaN(n) ? d : n; }

  var state = { tot: 20, getallen: true, waarde: true, modus: 'punt', punten: [], sprongen: [], start: null };
  (function load() {
    var t = int(prefGet('tot', '20'), 20);
    state.tot = SCHAAL[t] ? t : 20;
    state.getallen = prefGet('getallen', '1') !== '0';
    state.waarde = prefGet('waarde', '1') !== '0';
    state.modus = prefGet('modus', 'punt') === 'sprong' ? 'sprong' : 'punt';
    var p = prefGet('punten', ''), l = p ? p.split(',') : [], i;
    for (i = 0; i < l.length; i++) { var v = int(l[i], -1); if (geldig(v) && state.punten.indexOf(v) < 0) state.punten.push(v); }
    var s = prefGet('sprongen', ''), ls = s ? s.split(',') : [];
    for (i = 0; i < ls.length; i++) {
      var m = /^(\d+)-(\d+)$/.exec(ls[i]);
      if (m && geldig(+m[1]) && geldig(+m[2]) && +m[1] !== +m[2]) state.sprongen.push([+m[1], +m[2]]);
    }
  })();
  function geldig(v) { return v >= 0 && v <= state.tot && v % SCHAAL[state.tot].klein === 0; }
  function bewaar() {
    prefSet('punten', state.punten.join(','));
    var s = [];
    for (var i = 0; i < state.sprongen.length; i++) s.push(state.sprongen[i][0] + '-' + state.sprongen[i][1]);
    prefSet('sprongen', s.join(','));
  }
  // 10000 schrijven we als 10 000 (Vlaamse schrijfwijze met spatie vanaf 10 000)
  function fmt(v) { return v >= 10000 ? String(v).replace(/(\d)(?=(\d{3})+$)/g, '$1 ') : String(v); }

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

  var W = 1000, H = 420, Y = 250, X0 = 60, X1 = 940;
  function layout() {
    var st = $('stageIn'), w = st.clientWidth, h = st.clientHeight;
    W = h > 0 ? Math.round(Math.max(900, Math.min(2400, H * w / h))) : 1000;
    X0 = 60; X1 = W - 60;
    $('board').setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  }
  function xVan(v) { return X0 + (X1 - X0) * v / state.tot; }
  function waardeBij(x) {
    var k = SCHAAL[state.tot].klein, v = Math.round(((x - X0) / (X1 - X0)) * state.tot / k) * k;
    return Math.max(0, Math.min(state.tot, v));
  }

  function render() {
    var svg = $('board'), sc = SCHAAL[state.tot], i, v;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    // tikzone over de hele breedte
    el('rect', { x: 0, y: 40, width: W, height: H - 40, fill: '#ffffff', 'fill-opacity': 0.01, 'data-role': 'lijn', style: 'cursor:pointer' }, svg);

    // de lijn met pijl
    el('line', { x1: X0 - 20, y1: Y, x2: X1 + 28, y2: Y, stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', 'pointer-events': 'none' }, svg);
    el('polygon', { points: (X1 + 40) + ',' + Y + ' ' + (X1 + 24) + ',' + (Y - 9) + ' ' + (X1 + 24) + ',' + (Y + 9), fill: INK, 'pointer-events': 'none' }, svg);

    // streepjes en getallen
    var fs = state.tot >= 10000 ? 20 : state.tot >= 100 ? 22 : 26;
    for (v = 0; v <= state.tot; v += sc.klein) {
      var x = xVan(v), groot = v % sc.groot === 0, mid = v % sc.midden === 0;
      var h = groot ? 22 : mid ? 15 : 9;
      if (state.tot === 20 && v % 10 === 0) h = 26;
      el('line', { x1: x, y1: Y - h, x2: x, y2: Y + h, stroke: INK, 'stroke-width': groot ? 3 : mid ? 2 : 1.3, 'pointer-events': 'none' }, svg);
      if (groot && (state.getallen || v === 0 || v === state.tot)) {
        var vet = v === 0 || v === state.tot || (state.tot === 20 && v === 10) || (state.tot === 100 && v % 50 === 0);
        txt(svg, x, Y + h + fs + 6, fmt(v), fs, { 'font-weight': vet ? 700 : 500, 'class': 'getal' });
      }
    }

    // sprongen: bogen boven de lijn met +n / -n
    for (i = 0; i < state.sprongen.length; i++) {
      var a = state.sprongen[i][0], b = state.sprongen[i][1], xa = xVan(a), xb = xVan(b), kl = SPRONG[i % SPRONG.length];
      var hoog = Math.max(36, Math.min(150, Math.abs(xb - xa) * 0.45)), xm = (xa + xb) / 2;
      el('path', { d: 'M' + xa + ' ' + (Y - 4) + ' Q' + xm + ' ' + (Y - 4 - hoog * 2) + ' ' + xb + ' ' + (Y - 4), fill: 'none', stroke: kl,
        'stroke-width': 4, 'stroke-linecap': 'round', 'pointer-events': 'none', 'data-sprong': a + '-' + b }, svg);
      var dir = b > a ? 1 : -1, pa = xb - dir * 14;
      el('polygon', { points: xb + ',' + (Y - 4) + ' ' + (pa - 6) + ',' + (Y - 20) + ' ' + (pa + 6) + ',' + (Y - 18), fill: kl, 'pointer-events': 'none' }, svg);
      var lbl = (b > a ? '+' : '−') + fmt(Math.abs(b - a));
      el('rect', { x: xm - (lbl.length * 9 + 14), y: Y - 4 - hoog - 30, width: lbl.length * 18 + 28, height: 34, rx: 10, ry: 10, fill: '#ffffff',
        stroke: kl, 'stroke-width': 2.5, 'pointer-events': 'none' }, svg);
      txt(svg, xm, Y - 4 - hoog - 5, lbl, 24, { 'font-weight': 700, fill: kl, 'class': 'sprong-label' });
    }
    // begin van een sprong die nog niet af is
    if (state.start !== null) {
      el('circle', { cx: xVan(state.start), cy: Y, r: 11, fill: '#ffffff', stroke: SPRONG[state.sprongen.length % SPRONG.length],
        'stroke-width': 4, 'pointer-events': 'none', id: 'startpunt' }, svg);
    }

    // punten
    for (i = 0; i < state.punten.length; i++) {
      var p = state.punten[i], xp = xVan(p);
      el('circle', { cx: xp, cy: Y, r: 10, fill: PUNT, stroke: '#ffffff', 'stroke-width': 3, 'pointer-events': 'none', 'data-punt': p }, svg);
      if (state.waarde) {
        var s = fmt(p), bw = s.length * 15 + 22;
        el('rect', { x: xp - bw / 2, y: Y + 82, width: bw, height: 38, rx: 10, ry: 10, fill: PUNT, 'pointer-events': 'none' }, svg);
        el('line', { x1: xp, y1: Y + 12, x2: xp, y2: Y + 82, stroke: PUNT, 'stroke-width': 2, 'stroke-dasharray': '4 4', 'pointer-events': 'none' }, svg);
        txt(svg, xp, Y + 109, s, 24, { 'font-weight': 700, fill: '#ffffff', 'class': 'puntwaarde' });
      }
    }

    // knoppen
    var segs = $('totSeg').getElementsByTagName('button');
    for (i = 0; i < segs.length; i++) segs[i].className = int(segs[i].getAttribute('data-tot'), 0) === state.tot ? 'on' : '';
    var ms = $('modusSeg').getElementsByTagName('button');
    for (i = 0; i < ms.length; i++) ms[i].className = ms[i].getAttribute('data-modus') === state.modus ? 'on' : '';
    $('btnGetallen').className = 'btn small toggle' + (state.getallen ? ' on' : '');
    $('btnWaarde').className = 'btn small toggle' + (state.waarde ? ' on' : '');
    $('btnTerug').disabled = !state.punten.length && !state.sprongen.length && state.start === null;
    $('btnWis').disabled = $('btnTerug').disabled;
  }

  // ---------- Acties ----------
  var geschiedenis = []; // 'p' of 's' in volgorde, voor "Terug"
  function tikOp(x) {
    var v = waardeBij(x);
    if (state.modus === 'punt') {
      var k = state.punten.indexOf(v);
      if (k >= 0) state.punten.splice(k, 1); else { state.punten.push(v); geschiedenis.push('p'); }
    } else if (state.start === null) {
      state.start = v;
    } else {
      if (v !== state.start) { state.sprongen.push([state.start, v]); geschiedenis.push('s'); }
      state.start = null;
    }
    bewaar();
    render();
  }
  function terug() {
    if (state.start !== null) { state.start = null; render(); return; }
    var laatste = geschiedenis.pop();
    if (laatste === 's' || (!laatste && state.sprongen.length)) state.sprongen.pop();
    else if (state.punten.length) state.punten.pop();
    else if (state.sprongen.length) state.sprongen.pop();
    bewaar();
    render();
  }
  function wis() { state.punten = []; state.sprongen = []; state.start = null; geschiedenis = []; bewaar(); render(); }
  function setTot(t) {
    if (t === state.tot) return;
    state.tot = t;
    prefSet('tot', t);
    wis();
  }

  // ---------- Tikken (muis en vinger) ----------
  function svgX(cx, cy) {
    var svg = $('board'), p = svg.createSVGPoint();
    p.x = cx; p.y = cy;
    var m = svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()).x : cx;
  }
  function isLijn(n) { return n && n.getAttribute && n.getAttribute('data-role') === 'lijn'; }
  function bindPointer() {
    var svg = $('board');
    svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !isLijn(e.target)) return;
      e.preventDefault();
      var x = e.clientX, y = e.clientY;
      function u(ev) {
        document.removeEventListener('mouseup', u, false);
        if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) < 14) tikOp(svgX(x, y));
      }
      document.addEventListener('mouseup', u, false);
    }, false);
    svg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || !isLijn(e.target)) return;
      e.preventDefault();
      var tgt = e.target, x = e.touches[0].clientX, y = e.touches[0].clientY, last = { x: x, y: y };
      function mv(ev) { if (ev.touches.length) { last.x = ev.touches[0].clientX; last.y = ev.touches[0].clientY; } }
      function u() {
        tgt.removeEventListener('touchmove', mv, false); tgt.removeEventListener('touchend', u, false); tgt.removeEventListener('touchcancel', u, false);
        if (Math.abs(last.x - x) + Math.abs(last.y - y) < 30) tikOp(svgX(x, y));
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
      b.addEventListener('click', function () { setTot(int(b.getAttribute('data-tot'), 20)); }, false);
    })(segs[i]);
    var ms = $('modusSeg').getElementsByTagName('button');
    for (var j = 0; j < ms.length; j++) (function (b) {
      b.addEventListener('click', function () { state.modus = b.getAttribute('data-modus'); state.start = null; prefSet('modus', state.modus); render(); }, false);
    })(ms[j]);
    on('btnGetallen', function () { state.getallen = !state.getallen; prefSet('getallen', state.getallen ? '1' : '0'); render(); });
    on('btnWaarde', function () { state.waarde = !state.waarde; prefSet('waarde', state.waarde ? '1' : '0'); render(); });
    on('btnTerug', terug);
    on('btnWis', wis);
    on('btnTip', function () { $('overlayTip').className = 'overlay'; });
    on('btnTipClose', function () { $('overlayTip').className = 'overlay hidden'; });
    bindPointer();
    window.addEventListener('resize', function () { layout(); render(); }, false);
    layout();
    render();
  }

  window.__getallenlijn = { state: state, render: render, xVan: xVan };
  init();
})();
