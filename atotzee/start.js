// Startpagina: toont de tools uit tools.js per rubriek, met een filter per leerjaar (onthouden in de browser).
(function () {
  'use strict';
  var KEY = 'start.jaar';
  // null = alle leerjaren, 0 = kleuter, 1..6 = leerjaar. Bewaard als 'k' voor kleuter, '0' of leeg = alle.
  var jaar = null;
  try {
    var bewaard = localStorage.getItem(KEY);
    if (bewaard === 'k') jaar = 0;
    else if (parseInt(bewaard, 10) >= 1 && parseInt(bewaard, 10) <= 6) jaar = parseInt(bewaard, 10);
  } catch (e) {}

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.appendChild(document.createTextNode(text));
    return n;
  }
  function past(t) { return jaar === null || (t.jaren[0] <= jaar && jaar <= t.jaren[1]); }
  function jarenTekst(j) {
    if (j[0] === 0 && j[1] === 0) return 'kleuter';
    if (j[0] === 0) return 'kleuter – ' + j[1] + 'e leerjaar';
    if (j[0] === j[1]) return j[0] + 'e leerjaar';
    return j[0] + 'e – ' + j[1] + 'e leerjaar';
  }

  function chips() {
    var box = document.getElementById('jaren');
    box.innerHTML = '';
    var keuzes = [null, 0, 1, 2, 3, 4, 5, 6];
    for (var i = 0; i < keuzes.length; i++) {
      var j = keuzes[i];
      var b = el('button', 'chip' + (j === jaar ? ' on' : ''), j === null ? 'Alle' : j === 0 ? 'Kleuter' : j + 'e');
      b.setAttribute('aria-pressed', j === jaar ? 'true' : 'false');
      b.onclick = (function (v) {
        return function () {
          jaar = v;
          try { localStorage.setItem(KEY, v === null ? '0' : v === 0 ? 'k' : String(v)); } catch (e) {}
          chips();
          render();
        };
      })(j);
      box.appendChild(b);
    }
  }

  function render() {
    var main = document.getElementById('rubrieken');
    main.innerHTML = '';
    var totaal = 0;
    for (var r = 0; r < RUBRIEKEN.length; r++) {
      var rub = RUBRIEKEN[r], lijst = [];
      for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].rubriek === rub.id && past(TOOLS[i])) lijst.push(TOOLS[i]);
      if (!lijst.length) continue;
      totaal += lijst.length;
      var sec = el('section', 'rubriek');
      sec.id = 'r-' + rub.id;
      sec.appendChild(el('h2', '', rub.naam));
      sec.appendChild(el('p', 'uitleg', rub.uitleg));
      var kaarten = el('div', 'kaarten');
      for (var k = 0; k < lijst.length; k++) {
        var t = lijst[k];
        var a = el('a', 'kaart');
        a.href = t.map + '/';
        a.setAttribute('data-tool', t.map);
        var img = el('img', 'icoon');
        img.src = t.map + '/icon.svg';
        img.alt = '';
        a.appendChild(img);
        var tx = el('div', 'kaart-tekst');
        tx.appendChild(el('h3', '', t.naam));
        tx.appendChild(el('p', '', t.tekst));
        tx.appendChild(el('span', 'jaren', jarenTekst(t.jaren)));
        a.appendChild(tx);
        kaarten.appendChild(a);
      }
      sec.appendChild(kaarten);
      main.appendChild(sec);
    }
    document.getElementById('leeg').className = 'leeg' + (totaal ? ' hidden' : '');
  }

  var v = document.getElementById('versie');
  if (v && window.KT_VERSIE) v.textContent = 'versie ' + window.KT_VERSIE.datum;

  // blok om fouten en ideeën te melden (Google Formulier), enkel als het adres ingevuld is in tools.js
  if (window.MELDFORMULIER) {
    document.getElementById('meldKnop').href = window.MELDFORMULIER;
    document.getElementById('melden').className = 'melden';
  }

  chips();
  render();

  // Werkt ook zonder internet nadat de pagina één keer geopend is (enkel via https of localhost).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    try { navigator.serviceWorker.register('sw.js'); } catch (e) {}
  }
})();
