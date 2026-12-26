/* rezultate.js — biletele de fotbal în așteptare se validează singure după rezultatele din results/{zi} (functions: fetchResults).
   Potrivirea se face în browser; la cea mai mică îndoială (echipă, meci sau pronostic neclar) biletul rămâne de confirmat manual. */
(() => {
  const FINAL = ['FT', 'AET', 'PEN'], cache = new Map();
  const simplu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const zi = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

  async function meciuri(day) {
    const c = cache.get(day);
    if (c && Date.now() - c.at < 600000) return c.list;
    let list = [];
    try {
      const d = await fbDb.collection('results').doc(day).get();
      if (d.exists) list = JSON.parse(d.data().data);
    } catch (e) { return c ? c.list : []; }
    cache.set(day, { at: Date.now(), list });
    return list;
  }

  /* echipa: toate cuvintele scrise trebuie să fie în numele oficial (sau invers), iar echipele de tineret, feminine sau secunde nu se amestecă cu prima echipă */
  const VID = new Set(['fc', 'cf', 'afc', 'sc', 'cs', 'csm', 'ac', 'fk', 'club']);
  const cuvinte = s => simplu(s).split(' ').filter(w => w && !VID.has(w));
  const marca = w => w.filter(x => /^(u\d\d|w|ii|iii|b|2)$/.test(x)).join();
  function echipa(scris, oficial) {
    const a = cuvinte(scris), b = cuvinte(oficial);
    if (!a.length || !b.length || marca(a) !== marca(b)) return false;
    const [mic, mare] = a.length <= b.length ? [a, b] : [b, a];
    return mic.join('').length >= 4 && mic.every(w => mare.includes(w));
  }
  function gaseste(nume, list) {
    const p = String(nume || '').split(/\s+(?:-|–|—|vs\.?|v)\s+/i);
    if (p.length !== 2) return null;
    let g = list.filter(m => echipa(p[0], m[3]) && echipa(p[1], m[4]));
    const exact = g.filter(m => simplu(m[3]) === simplu(p[0]) && simplu(m[4]) === simplu(p[1]));
    if (exact.length) g = exact;
    return new Set(g.map(m => m[0])).size === 1 ? g[0] : null;
  }

  /* pronosticul → true / false; null = nu știm sigur. Scorul este cel din 90 de minute. */
  function judeca(pronostic, m) {
    let t = String(pronostic || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/,/g, '.').replace(/\s+/g, ' ').trim(), g = m[8], o = m[9];
    const pauza = /^(pauza|prima repriza|repriza 1|ht) | (pauza|prima repriza|repriza 1|ht)$/;
    if (pauza.test(t)) { t = t.replace(pauza, '').trim(); g = m[6]; o = m[7]; }
    t = t.replace(/^(rezultat final|final|solist) /, '');
    if (g === null || o === null) return null;
    const simple = { '1': g > o, x: g === o, '2': g < o, '1x': g >= o, x2: g <= o, '12': g !== o };
    if (Object.prototype.hasOwnProperty.call(simple, t)) return simple[t];
    if (/^(gg|btts|btts da|ambele marcheaza|ambele marcheaza da)$/.test(t)) return g > 0 && o > 0;
    if (/^(ng|ngg|btts nu|ambele marcheaza nu)$/.test(t)) return !(g > 0 && o > 0);
    let r = t.match(/^(?:total goluri )?(peste|over|o|sub|under|u) ?(\d+\.5)(?: goluri| goals)?$/);
    if (r) return /^(peste|over|o)$/.test(r[1]) ? g + o > +r[2] : g + o < +r[2];
    r = t.match(/^scor(?: corect| exact)? (\d+) ?[-:] ?(\d+)$/);
    if (r) return g === +r[1] && o === +r[2];
    return null;
  }

  let lucreaza = false;
  async function valideaza() {
    if (lucreaza || document.hidden || typeof fbDb === 'undefined' || !fbDb || !fbAuth || !fbAuth.currentUser || typeof bets === 'undefined') return;
    lucreaza = true;
    try {
      const azi = new Date().toISOString().slice(0, 10), limita = zi(azi, -14);
      /* auto = l-am închis deja o dată: dacă utilizatorul l-a repus în așteptare, nu-l mai atingem */
      const deschise = bets.filter(b => b.status === 'pending' && !b.auto && (!b.sport || b.sport === 'football') && /^\d{4}-\d\d-\d\d$/.test(b.date) && b.date >= limita && b.date <= zi(azi, 1) && b.events && b.events.length);
      for (const bilet of deschise) {
        const list = [];
        for (const n of [-1, 0, 1, 2]) { const d = zi(bilet.date, n); if (d <= zi(azi, 1)) list.push(...await meciuri(d)); }
        const rez = bilet.events.map(e => {
          const m = gaseste(e.name, list);
          if (!m || !FINAL.includes(m[5])) return null;
          const ok = judeca(e.market, m);
          return ok === null ? null : { ok, scor: `${m[3]} ${m[8]}-${m[9]} ${m[4]}` };
        });
        const stare = rez.some(r => r && !r.ok) ? 'loss' : rez.every(r => r && r.ok) ? 'win' : null;
        const b = bets.find(x => x.id === bilet.id);                    // lista se putea schimba cât am așteptat
        if (!stare || !b || b.status !== 'pending') continue;
        b.auto = true;
        b.events.forEach((e, i) => { if (rez[i]) e.scor = rez[i].scor; });
        changeStatus(b.id, stare);
        const scoruri = [...new Set(rez.filter(Boolean).map(r => r.scor))].join(', ');
        if (typeof showMsgToast === 'function') showMsgToast(`Bilet validat automat: ${stare === 'win' ? 'câștigat' : 'pierdut'} (${scoruri})`, stare === 'win' ? 'success' : 'error');
      }
    } catch (e) { console.warn('[rezultate]', e && e.message); }
    lucreaza = false;
  }

  /* în formular: sugestii de meciuri cu numele oficiale, ca potrivirea să fie sigură */
  function sugestii() {
    const nume = document.getElementById('event-name'), data = document.getElementById('ticket-date');
    if (!nume) return;
    const lista = document.createElement('datalist'), gasite = new Map();
    lista.id = 'rg-meciuri';
    document.body.appendChild(lista);
    nume.setAttribute('list', lista.id);
    nume.addEventListener('input', async () => {
      const ales = gasite.get(nume.value);
      if (ales) {
        const liga = document.getElementById('event-league'), ora = document.getElementById('event-time'), t = new Date(ales[1]);
        if (liga) liga.value = ales[2];
        if (ora && !isNaN(t)) ora.value = t.toTimeString().slice(0, 5);
        return;
      }
      const q = simplu(nume.value);
      if (q.length < 3 || typeof fbDb === 'undefined' || !fbDb) return;
      const list = await meciuri((data && data.value) || new Date().toISOString().slice(0, 10));
      if (simplu(nume.value) !== q) return;
      lista.textContent = ''; gasite.clear();
      list.filter(m => simplu(`${m[3]} ${m[4]}`).includes(q)).slice(0, 12).forEach(m => {
        const v = `${m[3]} - ${m[4]}`, o = document.createElement('option');
        o.value = v; o.label = m[2]; lista.appendChild(o); gasite.set(v, m);
      });
    });
  }

  addEventListener('load', () => { sugestii(); setTimeout(valideaza, 6000); setInterval(valideaza, 600000); });
  document.addEventListener('visibilitychange', () => setTimeout(valideaza, 1500));
})();
