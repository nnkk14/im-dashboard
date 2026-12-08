/* Klickbarer Entwurf: Gestaltungsregeln vom 08.12.2026 (Runde 14), wirken auf jede Tafel beim Laden.
   1 Konzentrische Radien: innen = außen minus Abstand, sobald ein Element in der Ecke eines anderen sitzt
   2 4er-Raster: alle Abstände Vielfache von 4 (Seitenrand 20 statt 22), Zeilen 48 statt 50
   3 Tiefe in drei Lagen (Umgebungsschatten, Kontaktschatten, helle Kante) nur für schwebende Teile
   4 Flächen: je näher, desto heller. Karten bekommen eine feine helle Kante statt Schatten
   5 60:30:10 wird gemessen (werkzeuge/entwurf/farbanteile.py), nicht hier verändert
   Mit dem Schalter „Gestaltungsregeln 08.12.“ neben dem Handy lässt sich vorher und nachher vergleichen. */
(() => {
'use strict';
const BW = window.BW;
let an = true;
try { an = localStorage.getItem('mt-regeln') !== 'aus'; } catch (e) {}
BW.regelnAn = () => an;
BW.regelnSetzen = v => { an = !!v; try { localStorage.setItem('mt-regeln', an ? 'an' : 'aus'); } catch (e) {} };

const cs = el => el.ownerDocument.defaultView.getComputedStyle(el);
const px = v => { const m = /^(-?\d+(?:\.\d+)?)px$/.exec(v || ''); return m ? +m[1] : null; };
/* auf Vielfache von 4 runden, bei Gleichstand kleine Abstände auf (2 wird 4, 6 wird 8), größere ab (10 wird 8, 22 wird 20) */
const R4 = v => { const a = Math.abs(v), q = a / 4, f = Math.floor(q); const r = Math.abs(q - f - .5) < 1e-6 ? (a < 8 ? f + 1 : f) * 4 : Math.round(q) * 4; return Math.sign(v) * r; };
BW.R4 = R4;
const rgba = c => { const m = (c || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
const hellwert = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

BW.regeln = (d) => {
  if (!an) return;
  const s = d.querySelector('.scr'); if (!s) return;
  d.documentElement.dataset.bwRegeln = '1';
  raster(s, d); radien(s); flaechen(s); tiefe(s, d);
  /* Wird der Inhalt durch das Raster länger als die feste Höhe der Tafel, wächst die Tafel mit */
  const h = parseFloat(s.style.height);
  if (h) { const unten = Math.max(...[...s.children].filter(x => x.tagName !== 'NAV' && x.getClientRects().length && cs(x).position !== 'absolute').map(x => x.getBoundingClientRect().bottom + parseFloat(cs(x).marginBottom || 0) - s.getBoundingClientRect().top), 0);
    if (unten > h + .5) { s.style.minHeight = Math.ceil(unten) + 'px'; s.style.height = Math.ceil(unten) + 'px'; } }
};

/* ---------- 2 4er-Raster ---------- */
const ABSTAND = ['marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap'];
function raster(s, d) {
  for (const el of [s, ...s.querySelectorAll('[style]')]) {
    if (el.closest('svg,[role=switch]')) continue;
    const st = el.style;
    for (const k of ABSTAND) { const v = px(st[k]); if (v && v % 4) st[k] = R4(v) + 'px'; }
    if (/absolute|fixed|sticky/.test(st.position)) for (const k of ['top', 'right', 'bottom', 'left']) { const v = px(st[k]); if (v && v % 4 && Math.abs(v) < 120) st[k] = R4(v) + 'px'; }
    for (const k of ['height', 'minHeight']) { const v = px(st[k]); if (v && v >= 24 && v <= 120 && v % 4) st[k] = R4(v) + 'px'; }
  }
  const nav = s.querySelector('nav[aria-label="Bereiche"]');
  if (nav) { nav.style.setProperty('padding-top', '4px', 'important'); nav.style.setProperty('padding-bottom', '12px', 'important'); }
  /* Hauptknopf, der unten klebt (app.js), nutzt ebenfalls 20 */
}

/* ---------- 1 Konzentrische Radien ---------- */
const flaeche = c => { const b = rgba(c.backgroundColor); const r = rgba(c.borderTopColor); return (b && b[3] > .03) || (parseFloat(c.borderTopWidth) > 0 && r && r[3] > .1); };
function radien(s) {
  for (const el of s.querySelectorAll('*')) {
    if (el.closest('svg') || el.tagName === 'svg' || /^(BW-|STYLE)/.test(el.tagName)) continue;
    const c = cs(el), ist = parseFloat(c.borderTopLeftRadius); if (!(ist > 0)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 16 || r.height < 16) continue;
    if (ist >= Math.min(r.width, r.height) / 2 - 1) continue; /* Kreise und Pillen behalten ihre Form */
    let a = el.parentElement, ca = null;
    for (let i = 0; a && a !== s && i < 5; i++, a = a.parentElement) { ca = cs(a); if (parseFloat(ca.borderTopLeftRadius) > 0 && flaeche(ca)) break; }
    if (!a || a === s || !ca) continue;
    const R = parseFloat(ca.borderTopLeftRadius), ar = a.getBoundingClientRect(), b = parseFloat(ca.borderTopWidth) || 0;
    const gl = r.left - ar.left - b, gt = r.top - ar.top - b, gr = ar.right - r.right - b, gb = ar.bottom - r.bottom - b;
    let g = Infinity;
    for (const [x, y] of [[gl, gt], [gr, gt], [gl, gb], [gr, gb]]) if (x > -1 && y > -1 && x < R && y < R) g = Math.min(g, Math.max(x, y, 0));
    if (g === Infinity) continue;
    const soll = Math.round(R - g);
    if (Math.abs(ist - soll) < 1) continue;
    if (soll < 2) a.style.borderRadius = Math.round(ist + g) + 'px'; /* eckig: innen bleibt, außen wächst */
    else el.style.borderRadius = soll + 'px';
  }
}

/* ---------- 4 Flächen: je näher, desto heller ---------- */
const STUFEN = ['#000000', '#121314', '#16171A', '#1C1D20', '#232428', '#2A2B30', '#3A3C42'].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const grau = c => c && c[3] > .95 && Math.max(c[0], c[1], c[2]) < 90 && Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 12;
function flaechen(s) {
  for (const el of s.querySelectorAll('*')) {
    if (el.closest('svg,[role=switch],nav') || /^BW-/.test(el.tagName) || el.getAttribute('aria-hidden') === 'true') continue;
    const c = rgba(cs(el).backgroundColor); if (!grau(c)) continue;
    let a = el.parentElement, ac = null;
    for (; a; a = a.parentElement) { const x = rgba(cs(a).backgroundColor); if (x && x[3] > .95) { ac = x; break; } }
    if (!ac || !grau(ac)) continue;
    if (hellwert(c) > hellwert(ac) + 2) continue;
    const naechste = STUFEN.find(st => hellwert(st) > hellwert(ac) + 2); if (!naechste) continue;
    el.style.backgroundColor = `rgb(${naechste.join(',')})`;
  }
}

/* ---------- 3 Tiefe: drei Lagen für Schwebendes, helle Kante für Karten ---------- */
function tiefe(s, d) {
  const dim = [...s.querySelectorAll('div[aria-hidden="true"]')].find(x => /inset:\s*0/.test(x.getAttribute('style') || '') && /rgba\(0,\s*0,\s*0/.test(x.getAttribute('style') || ''));
  const schwebend = new Set();
  if (dim) for (let n = dim.nextElementSibling; n; n = n.nextElementSibling) if (n.tagName !== 'NAV' && n.tagName !== 'STYLE') schwebend.add(n);
  for (const el of s.querySelectorAll('[style*="box-shadow"]')) {
    const m = (el.getAttribute('style') || '').match(/box-shadow:\s*([^;"]+)/); if (!m) continue;
    /* Schatten mit weicher Kante ab 12 px gelten als schwebend */
    if ([...m[1].matchAll(/(-?\d+)px\s+(-?\d+)px\s+(\d+)px[^,]*rgba\(0,\s*0,\s*0/g)].some(x => +x[3] >= 12)) schwebend.add(el);
  }
  /* Rückgängig-Feld in KA-4 */
  for (const el of s.querySelectorAll('div')) if (/^#?2a2b30|rgb\(42, 43, 48\)/i.test(cs(el).backgroundColor) && /rückgängig/i.test(el.textContent) && el.textContent.length < 80) schwebend.add(el);
  schwebend.forEach(el => {
    if (el.getAttribute('role') === 'switch' || el.closest('[role=switch]')) return;
    /* Plattenteile wie das Blatt mit Griff: Kontaktschatten oben, damit er sichtbar ist */
    el.style.boxShadow = BW.SCHATTEN; el.dataset.bwSchwebt = '1';
  });
  for (const el of s.querySelectorAll('div,a,section')) {
    if (el.dataset.bwSchwebt || el.closest('[data-bw-schwebt],svg,nav,[role=switch]')) continue;
    const c = cs(el), bg = rgba(c.backgroundColor); if (!bg || !(parseFloat(c.borderTopLeftRadius) > 0)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 120 || r.height < 40) continue;
    let kante = null;
    if (grau(bg) && hellwert(bg) > 8) kante = 'inset 0 1px 0 rgba(255,255,255,.06)';
    else if (bg[3] < .3 && bg[0] > 200 && bg[1] > 200) kante = 'inset 0 1px 0 rgba(255,255,255,.10)';
    if (!kante) continue;
    const alt = el.style.boxShadow; el.style.boxShadow = alt && alt !== 'none' ? kante + ', ' + alt : kante;
  }
}
})();
