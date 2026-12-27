/* ═══════════════════════════════════════════════════════════════
   ticket-ocr.js — Scanare bilet din poză (OCR nativ ML Kit)
   Butonul apare doar în aplicația Android (podul Android.startOCRScan).
   Kotlin trimite rezultatul prin window.onOCRResult({events, stake, totalWon, totalOdds, rawText}) sau null la eroare.
═══════════════════════════════════════════════════════════════ */
'use strict';

(function () {
  function hasBridge() { return !!(window.Android && typeof window.Android.startOCRScan === 'function'); }
  function ro() { return typeof currentLang === 'undefined' || currentLang === 'ro'; }

  function setStatus(txt) { var st = document.getElementById('photo-status'); if (st) st.textContent = txt; }

  function mkBtn(id, icon, label, fn) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = id;
    btn.className = 'icon-btn';
    btn.style.cssText = 'width:auto;padding:0 12px;gap:6px;margin-right:8px;';
    btn.innerHTML = '<i class="' + icon + '"></i><span style="font-size:13px;font-weight:600">' + label + '</span>';
    btn.onclick = function () {
      setStatus(ro() ? 'Se citește biletul…' : 'Reading ticket…');
      try { fn(); } catch (e) { setStatus(ro() ? 'Scanarea nu este disponibilă.' : 'Scanning unavailable.'); }
    };
    return btn;
  }

  function injectButton() {
    if (!hasBridge() || document.getElementById('ocr-scan-btn')) return;
    var zone = document.querySelector('#add-ticket-card .photo-upload-zone');
    if (!zone) return;
    zone.style.flexWrap = 'wrap';
    if (typeof window.Android.startOCRCamera === 'function') {
      zone.insertBefore(mkBtn('ocr-cam-btn', 'fa-solid fa-camera-retro', ro() ? 'FĂ POZĂ BILET' : 'PHOTO TICKET', function () { window.Android.startOCRCamera(); }), zone.firstChild);
    }
    zone.insertBefore(mkBtn('ocr-scan-btn', 'fa-solid fa-image', ro() ? 'DIN GALERIE' : 'FROM GALLERY', function () { window.Android.startOCRScan(); }), zone.firstChild.nextSibling || null);
  }

  window.onOCRCancel = function () { setStatus(ro() ? 'Scanare anulată.' : 'Scan cancelled.'); };

  window.onOCRResult = function (r) {
    var st = document.getElementById('photo-status');
    if (!r) { if (st) st.textContent = ro() ? 'Scanarea a eșuat.' : 'Scan failed.'; return; }
    var added = 0, missing = null;
    (r.events || []).forEach(function (e) {
      var odds = parseFloat(e.odds);
      if (odds > 1 && typeof pushTicketEvent === 'function') {
        if (pushTicketEvent({ name: String(e.name).trim(), league: '', market: ro() ? 'Pronostic' : 'Market', odds: odds, time: '' })) added++;
      } else if (!missing) {
        missing = e;   // cota nu s-a citit: o lăsăm utilizatorului în formular
      }
    });
    if (missing) {
      var n = document.getElementById('event-name');
      if (n) n.value = missing.name;
    }
    var stakeEl = document.getElementById('stake');
    if (stakeEl && r.stake > 0) { stakeEl.value = r.stake; if (typeof updateRiskMeter === 'function') updateRiskMeter(); }
    if (added && typeof renderEvents === 'function') renderEvents();
    if (st) {
      st.textContent = (added || missing || r.stake > 0)
        ? (ro() ? ('Scanat: ' + added + ' evenimente' + (missing ? ' (completează cota pentru „' + missing.name + '”)' : '') + '. Verifică datele.')
                : ('Scanned: ' + added + ' events' + (missing ? ' (enter odds for "' + missing.name + '")' : '') + '. Please verify.'))
        : (ro() ? 'Nu am găsit evenimente pe poză. Încearcă o poză mai clară.' : 'No events found. Try a clearer photo.');
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectButton);
  else injectButton();
  window.addEventListener('load', injectButton);
})();
