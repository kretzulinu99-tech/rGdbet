/* acasa.js — prima pagină: alegerea ecranului, biletul înclinat după mouse, calculatorul din Laborator, posesia din Simulator */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ── ecranele aplicației: butoanele și telefoanele 3D arată mereu același lucru ── */
const ring = $('.telefoane'), tabs = $$('.file [role=tab]'), about = $('#despre-ecran');
if (ring && tabs.length) {
  const pick = (i, focus) => { i = (i + tabs.length) % tabs.length; ring.dataset.ales = i; tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; }); $$('.telefoane .tel').forEach((t, k) => t.classList.toggle('ales', k === i)); about.textContent = tabs[i].dataset.text; about.setAttribute('aria-labelledby', tabs[i].id); if (focus) tabs[i].focus(); ring.dispatchEvent(new CustomEvent('ales')); };
  tabs.forEach((t, i) => { t.onclick = () => pick(i); t.onkeydown = e => { const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); pick(k, true); } }; });
  ring.addEventListener('alege', e => pick(e.detail));
}

/* ── biletul se înclină după mouse ── */
const slip = $('.slip');
if (slip && matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  let r = null, f = 0; slip.parentElement.addEventListener('pointerenter', () => { r = slip.getBoundingClientRect(); slip.classList.add('sub'); });
  slip.parentElement.addEventListener('pointermove', e => { if (!r || f) return; f = requestAnimationFrame(() => { f = 0; if (!r) return; slip.style.setProperty('--ry', (clamp((e.clientX - r.left) / r.width - .5, -.8, .8) * 22).toFixed(2) + 'deg'); slip.style.setProperty('--rx', (clamp(.5 - (e.clientY - r.top) / r.height, -.8, .8) * 16).toFixed(2) + 'deg'); }); });
  slip.parentElement.addEventListener('pointerleave', () => { r = null; slip.classList.remove('sub'); slip.style.setProperty('--rx', '0deg'); slip.style.setProperty('--ry', '0deg'); });
}

/* ── Laborator: același model ca în simulator.js, Poisson cu corecția Dixon-Coles, ρ = -0,13 ── */
const H = $('#h'), A = $('#a'), scene = $('.scoruri');
if (H && A) {
  const RHO = -0.13, MAX = 14, n = [0, 1, 2, 3, 4, 5], two = v => v.toFixed(2).replace('.', ','), pc = v => (v * 100).toFixed(1).replace('.', ',') + '%', say = $('#scor');
  const pois = l => { const r = [Math.exp(-l)]; for (let k = 1; k <= MAX; k++) r[k] = r[k - 1] * l / k; return r; };
  const tau = (h, a, x, y) => Math.max(0, h > 1 || a > 1 ? 1 : h ? (a ? 1 - RHO : 1 + y * RHO) : (a ? 1 + x * RHO : 1 - x * y * RHO));
  /* tabelul cu toate scorurile stă închis cât timp există coloanele 3D; fără WebGL rămâne el */
  const table = $('.cifre'); table.open = !window.WebGL2RenderingContext; const plain = () => { table.open = true; hint = ''; tell(-1); };
  /* scrisul din tabel e negru sau alb, după cât de luminoasă iese celula peste fundalul paginii (contrast de cel puțin 4,5) */
  const lum = (c, o) => c.reduce((s, v, i) => { const u = (v * o + [5, 11, 28][i] * (1 - o)) / 255; return s + [.2126, .7152, .0722][i] * (u <= .03928 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4); }, 0);
  let m = [], hint = matchMedia('(hover:hover)').matches ? 'Ține mouse-ul pe o coloană ca să vezi scorul ei.' : 'Atinge o coloană ca să vezi scorul ei.';
  const tell = i => { say.textContent = i < 0 ? hint : `Gazde ${Math.floor(i / 6)}, oaspeți ${i % 6}: ${pc(m[Math.floor(i / 6)][i % 6])}`; };
  const draw = () => {
    const h = +H.value, a = +A.value, x = pois(h), y = pois(a); m = x.map((p, i) => y.map((q, j) => p * q * tau(i, j, h, a))); const sum = m.flat().reduce((s, v) => s + v, 0); m = m.map(r => r.map(v => v / sum));
    let w = 0, d = 0, l = 0, o = 0, b = 0, bi = 0, bj = 0; m.forEach((r, i) => r.forEach((p, j) => { if (i > j) w += p; else if (i === j) d += p; else l += p; if (i + j > 2) o += p; if (i && j) b += p; if (p > m[bi][bj]) { bi = i; bj = j; } }));
    $('#ho').textContent = two(h); $('#ao').textContent = two(a);
    $('#split').innerHTML = [['s1', w, 'Gazde'], ['sx', d, 'Egal'], ['s2', l, 'Oaspeți']].map(([c, v, t]) => `<div class="${c}" style="flex:${v}"><span>${pc(v)}<small>${t}</small></span></div>`).join('');
    $('#more').innerHTML = [[pc(o), 'Peste 2,5 goluri'], [pc(b), 'Ambele marchează'], [bi + '–' + bj, 'Cel mai probabil scor']].map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('');
    const top = Math.max(...m.flat()); $('#grid').innerHTML = `<tbody><tr><td></td>${n.map(j => `<th scope="col">${j}</th>`).join('')}</tr>${n.map(i => `<tr><th scope="row">${i}</th>${n.map(j => { const p = m[i][j], k = p / top, c = i > j ? [34, 211, 255] : i === j ? [255, 204, 0] : [255, 122, 156], o = .1 + .9 * k; return `<td style="background:rgba(${c},${o.toFixed(2)});color:${lum(c, o) > .179 ? '#000' : '#fff'}">${(p * 100).toFixed(1).replace('.', ',')}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
    scene.valori = n.map(i => n.map(j => m[i][j])); scene.dispatchEvent(new CustomEvent('valori', { detail: scene.valori })); tell(-1);
  };
  let f = 0; const later = () => { if (!f) f = requestAnimationFrame(() => { f = 0; draw(); }); }; H.addEventListener('input', later); A.addEventListener('input', later); scene.addEventListener('scor', e => tell(e.detail)); draw(); scene.addEventListener('fara', plain); if (scene.classList.contains('fara')) plain();
}

/* ── Simulator: posesia schimbă jocul de pe teren ── */
const p = $('#posesie'), field = $('.terenul'); if (p && field) { const f = () => { field.dataset.posesie = p.value; $('#po').textContent = p.value + '%'; }; p.addEventListener('input', f); f(); }
})();
