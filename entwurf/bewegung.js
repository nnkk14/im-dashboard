/* Klickbarer Entwurf: Bewegung (Runde 14, Wünsche Noah 08.12.2026).
   1 Knöpfe geben beim Drücken nach      2 Auswahl wandert hinüber      3 Zahlen zählen
   4 Felder wachsen heraus                5 Symbole verwandeln sich      6 Name nur beim aktiven Bereich
   7 vorwärts von rechts, zurück von links 8 Zeilen sortieren sich sichtbar 9 Ziehen: andere machen Platz
   10 jede Bewegung ist unterbrechbar     11 Löschen mit Rückgängig
   Alles nur über transform, opacity und clip-path, außer Aufklappen (gemessene Höhe).
   „Bewegung reduzieren“ (System oder Einstellung in der App) schaltet alles auf kurzes Überblenden. */
(() => {
'use strict';
const BW = window.BW = {};
const K = {aus:'cubic-bezier(.2,.8,.2,1)', inaus:'cubic-bezier(.65,0,.35,1)', ios:'cubic-bezier(.32,.72,0,1)', ein:'cubic-bezier(.4,0,1,1)'};
const SCHATTEN = 'inset 0 1px 0 rgba(255,255,255,.08), 0 1px 2px rgba(0,0,0,.55), 0 12px 32px rgba(0,0,0,.45)';
BW.K = K; BW.SCHATTEN = SCHATTEN;
let cfg = {acc: () => '#FFD60A', v: () => 'E'};
BW.konfig = c => { cfg = Object.assign(cfg, c); };
BW.rmApp = false;
BW.setRm = v => { BW.rmApp = !!v; };
const rm = BW.rm = () => BW.rmApp || matchMedia('(prefers-reduced-motion: reduce)').matches;
let leisteModus = 'aktiv';
try { leisteModus = localStorage.getItem('mt-leiste') || 'aktiv'; } catch (e) {}

/* ---------- Hilfen ---------- */
const scrOf = d => d && (d.querySelector('.scr') || d.body);
const navOf = d => d && d.querySelector('nav[aria-label="Bereiche"]');
const cs = el => el.ownerDocument.defaultView.getComputedStyle(el);
const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
const lab = el => norm(el.getAttribute('aria-label') || el.innerText || el.textContent);
const rgba = c => { const m = (c || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
const hell = el => { const c = rgba(cs(el).backgroundColor); return !!c && c[3] >= .5 && (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 > .5; };
const unterstrich = el => { const c = cs(el); const f = rgba(c.borderBottomColor); return parseFloat(c.borderBottomWidth) >= 2 && f && f[3] > .5 && parseFloat(c.borderTopWidth) < 1; };
const gewaehlt = el => el.getAttribute('aria-selected') === 'true' || el.hasAttribute('aria-current') || hell(el) || unterstrich(el);
const raf = (d, f) => (d.defaultView || window).requestAnimationFrame(f);
const sichtbar = el => el.getClientRects().length > 0 && cs(el).visibility !== 'hidden';
function stil(d, id, css) {
  let s = d.getElementById(id); if (!s) { s = d.createElement('style'); s.id = id; (d.head || d.documentElement).appendChild(s); }
  s.textContent = css; return s;
}

/* ---------- Pro Bildschirm einrichten ---------- */
const GRUNDSTIL = `
button:active{transform:none}
bw-blatt,bw-dim,bw-pille,bw-ind,bw-name,bw-ablage,bw-platz{display:block}
bw-pille{position:absolute;left:0;top:0;z-index:-1;pointer-events:none;transition:transform .34s ${K.inaus}}
nav[aria-label="Bereiche"]{isolation:isolate}
nav[aria-label="Bereiche"]>a{transition:color .24s ease}
nav[aria-label="Bereiche"]>a>svg{transition:transform .3s ${K.aus},stroke .24s ease,stroke-width .24s ease}
[data-bw-l]{display:block;transition:opacity .2s ease,transform .3s ${K.aus}}
html[data-bw-leiste=aktiv] nav[aria-label="Bereiche"]>a:not([data-bw-akt]) [data-bw-l]{opacity:0;transform:translateY(-5px) scale(.9)}
html[data-bw-leiste=aktiv] nav[aria-label="Bereiche"]>a:not([data-bw-akt])>svg{transform:translateY(9px)}
.bw-sofort,.bw-sofort *{transition:none!important}
html.bw-still .scr>*:not(nav):not(style):not([aria-hidden]){animation:none}
[data-bw-pm] path{transition:transform .26s ${K.inaus};transform-box:fill-box;transform-origin:center}
[data-bw-pm]{transition:transform .26s ${K.inaus}}
[data-bw-pm].auf{transform:rotate(180deg)}[data-bw-pm].auf .v{transform:scaleY(0)}
`;
BW.einrichten = (d, id) => {
  if (!d || d.__bw) return; d.__bw = true;
  stil(d, 'bw-grund', GRUNDSTIL);
  d.documentElement.dataset.bwLeiste = leisteModus;
  if (rm()) d.documentElement.classList.add('bw-sofort');
  /* Links nicht als Datei ziehen lassen, sonst bricht Ziehen in der Woche ab */
  d.addEventListener('dragstart', e => e.preventDefault(), true);
  druecken(d);
  leiste(d);
  schwebeName(d);
  if (BW.regeln) BW.regeln(d, id);
};
BW.leisteModus = (m, docs) => {
  leisteModus = m; try { localStorage.setItem('mt-leiste', m); } catch (e) {}
  (docs || []).forEach(d => { if (d && d.documentElement) d.documentElement.dataset.bwLeiste = m; });
};
BW.leisteModusJetzt = () => leisteModus;

/* ---------- 1 Knöpfe geben nach ---------- */
const DRUCK = 'button,a,[role=tab],[role=button],[role=switch],[data-begriff],[data-bw-tipp]';
function druecken(d) {
  let el = null, x0 = 0, y0 = 0;
  const los = () => {
    if (!el) return; const e = el; el = null;
    const a = e.__bwDruck; let jetzt = 1;
    try { jetzt = parseFloat(cs(e).scale) || 1; } catch (er) {}
    if (a) a.cancel();
    if (rm() || e.__bwGehoben) return;
    e.__bwDruck = e.animate([{scale: String(jetzt)}, {scale: '1'}], {duration: 220, easing: K.aus});
  };
  d.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const t = e.target.closest && e.target.closest(DRUCK);
    if (!t || t.closest('[data-bw-eigen],[contenteditable]') || t.__bwGehoben || rm()) return;
    const r = t.getBoundingClientRect(); if (r.height > d.defaultView.innerHeight * .6) return;
    const s = 1 - Math.min(.03, 6 / Math.max(r.width, r.height, 1));
    if (t.__bwDruck) t.__bwDruck.cancel();
    t.__bwDruck = t.animate([{scale: '1'}, {scale: String(s)}], {duration: 110, easing: K.aus, fill: 'forwards'});
    el = t; x0 = e.clientX; y0 = e.clientY;
  }, true);
  d.addEventListener('pointermove', e => { if (el && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) los(); }, true);
  ['pointerup', 'pointercancel', 'dragstart'].forEach(t => d.addEventListener(t, los, true));
  d.defaultView.addEventListener('blur', los);
}
BW.druckWeg = el => { if (el && el.__bwDruck) { el.__bwDruck.cancel(); el.__bwDruck = null; } };

/* ---------- 6 Leiste: Name nur beim aktiven Bereich, 2 Anzeige wandert ---------- */
function leiste(d) {
  const nav = navOf(d); if (!nav) return;
  const items = [...nav.children].filter(x => x.tagName === 'A');
  if (items.length < 2) return;
  items.forEach(a => [...a.childNodes].forEach(n => {
    if (n.nodeType === 3 && n.nodeValue.trim()) { const s = d.createElement('span'); s.dataset.bwL = ''; s.textContent = n.nodeValue.trim(); n.replaceWith(s); }
  }));
  const akt = Math.max(0, items.findIndex(a => a.hasAttribute('aria-current')));
  items.forEach((a, i) => a.toggleAttribute('data-bw-akt', i === akt));
  const p = d.createElement('bw-pille');
  const glas = cfg.v() === 'G';
  p.style.background = glas ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.08)';
  p.style.borderRadius = glas ? '16px' : '4px';
  nav.prepend(p);
  nav.__bw = {items, pille: p, akt};
  nav.classList.add('bw-sofort'); pille(nav, akt); void nav.offsetWidth; nav.classList.remove('bw-sofort');
  if (rm()) nav.classList.add('bw-sofort');
}
function pille(nav, i) {
  const {items, pille: p} = nav.__bw, a = items[i]; if (!a) return;
  const w = Math.min(a.offsetWidth - 12, 76), h = Math.max(44, a.offsetHeight - 8);
  p.style.width = w + 'px'; p.style.height = h + 'px';
  p.style.transform = `translate(${a.offsetLeft + (a.offsetWidth - w) / 2}px, ${a.offsetTop + (a.offsetHeight - h) / 2}px)`;
}
BW.leisteIndex = d => { const nav = navOf(d); return nav && nav.__bw ? nav.__bw.items.findIndex(a => a.hasAttribute('aria-current')) : -1; };
/* Nach dem Wechsel der Bereiche: vom alten Zustand in den neuen gleiten */
BW.leisteVon = (d, alt) => {
  const nav = navOf(d); if (!nav || !nav.__bw || rm()) return;
  const {items} = nav.__bw, neu = items.findIndex(a => a.hasAttribute('aria-current'));
  if (alt < 0 || neu < 0 || alt === neu || !items[alt]) return;
  const aN = items[neu], aA = items[alt], sN = aN.querySelector('svg'), sA = aA.querySelector('svg');
  const farbe = [cs(aN).color, cs(aA).color];
  const strich = [sN && [sN.getAttribute('stroke'), sN.getAttribute('stroke-width')], sA && [sA.getAttribute('stroke'), sA.getAttribute('stroke-width')]];
  const altFarbe = [aN.style.color, aA.style.color];
  nav.classList.add('bw-sofort');
  items.forEach((a, i) => a.toggleAttribute('data-bw-akt', i === alt)); pille(nav, alt);
  aN.style.color = farbe[1]; aA.style.color = farbe[0];
  if (sN && strich[1]) { sN.style.stroke = strich[1][0]; sN.style.strokeWidth = strich[1][1]; }
  if (sA && strich[0]) { sA.style.stroke = strich[0][0]; sA.style.strokeWidth = strich[0][1]; }
  void nav.offsetWidth;
  nav.classList.remove('bw-sofort');
  items.forEach((a, i) => a.toggleAttribute('data-bw-akt', i === neu)); pille(nav, neu);
  aN.style.color = altFarbe[0]; aA.style.color = altFarbe[1];
  [sN, sA].forEach(s => { if (s) { s.style.stroke = ''; s.style.strokeWidth = ''; } });
};

/* ---------- 6b Name erscheint beim Zeigen mit der Maus ---------- */
function schwebeName(d) {
  const w = d.defaultView;
  if (!w.matchMedia('(hover: hover)').matches) return;
  d.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || rm()) return;
    const b = e.target.closest && e.target.closest('button[aria-label]');
    if (!b || b.__bwName || b.closest('nav,[data-bw-eigen]') || (b.innerText || '').trim()) return;
    const r = b.getBoundingClientRect(); if (r.width > 64 || r.width < 20) return;
    const c = cs(b), bg = rgba(c.backgroundColor), name = b.getAttribute('aria-label');
    const links = r.left + r.width / 2 > w.innerWidth / 2;
    const p = d.createElement('bw-name'); p.dataset.bwEigen = '';
    const fuell = bg && bg[3] > .2 ? c.backgroundColor : '#2A2B30';
    p.style.cssText = `position:fixed;top:${r.top}px;height:${r.height}px;${links ? 'right:' + (w.innerWidth - r.right) : 'left:' + r.left}px;` +
      `display:flex;align-items:center;white-space:nowrap;pointer-events:none;z-index:80;background:${fuell};border-radius:${c.borderRadius};` +
      `color:#FFFFFF;font:600 15px/1 ${cs(scrOf(d)).fontFamily};padding:${links ? `0 ${r.width + 2}px 0 14px` : `0 14px 0 ${r.width + 2}px`}`;
    const t = d.createElement('span'); t.textContent = name; p.appendChild(t);
    const svg = b.querySelector('svg');
    if (svg) { const k = svg.cloneNode(true), sr = svg.getBoundingClientRect(); k.style.cssText = `position:absolute;top:${sr.top - r.top}px;${links ? 'right:' + (r.right - sr.right) : 'left:' + (sr.left - r.left)}px`; p.appendChild(k); }
    d.body.appendChild(p);
    const pr = p.getBoundingClientRect();
    const zu = links ? `inset(0px 0px 0px ${pr.width - r.width}px round ${c.borderRadius})` : `inset(0px ${pr.width - r.width}px 0px 0px round ${c.borderRadius})`;
    const a = p.animate([{clipPath: zu}, {clipPath: `inset(0px 0px 0px 0px round ${c.borderRadius})`}], {duration: 220, easing: K.aus, fill: 'both'});
    t.animate([{opacity: 0}, {opacity: 1}], {duration: 160, delay: 60, fill: 'both'});
    b.__bwName = {p, a};
    const weg = () => {
      b.removeEventListener('pointerleave', weg);
      const n = b.__bwName; if (!n) return; b.__bwName = null;
      n.a.reverse(); n.a.finished.then(() => n.p.remove(), () => n.p.remove());
    };
    b.addEventListener('pointerleave', weg);
  }, true);
}

/* ---------- Absicht beim Tippen: Bereich, Reiter oder vorwärts ---------- */
BW.absicht = (e, d, ctl, el) => {
  const pkt = e ? {x: e.clientX, y: e.clientY} : null;
  const nav = ctl && ctl.closest('nav[aria-label="Bereiche"]');
  if (nav && nav.__bw) {
    const i = nav.__bw.items.indexOf(ctl.closest('a'));
    return {art: 'navtab', altIdx: nav.__bw.items.findIndex(a => a.hasAttribute('aria-current')), neuIdx: i, punkt: pkt};
  }
  const g = ctl && gruppe(ctl);
  if (g) return Object.assign({art: 'tab', punkt: pkt}, g);
  const k = karte(el || ctl, d);
  return {art: 'vor', punkt: pkt, karte: k};
};
function gruppe(ctl) {
  const p = ctl.parentElement; if (!p) return null;
  const sib = [...p.children].filter(x => x.tagName === ctl.tagName);
  if (sib.length < 2 || sib.length > 8) return null;
  const sel = sib.filter(gewaehlt);
  if (sel.length !== 1 || sel[0] === ctl) return null;
  return {labels: sib.map(lab), altIdx: sib.indexOf(sel[0]), neuIdx: sib.indexOf(ctl), dir: Math.sign(sib.indexOf(ctl) - sib.indexOf(sel[0])) || 1};
}
/* Eine Karte ist eine Fläche mit Hintergrund oder Rahmen, mindestens 56 px hoch */
function karte(el, d) {
  for (let n = el, i = 0; n && n.nodeType === 1 && i < 6 && !n.classList.contains('scr'); n = n.parentElement, i++) {
    if (n.closest('nav')) return null;
    const r = n.getBoundingClientRect(); if (r.height > d.defaultView.innerHeight * .6) return null;
    const c = cs(n), bg = rgba(c.backgroundColor), rand = parseFloat(c.borderTopWidth) > 0 && (rgba(c.borderTopColor) || [0, 0, 0, 0])[3] > .1;
    if (r.height >= 56 && r.width >= 120 && ((bg && bg[3] > .03) || rand)) return {rect: {top: r.top, left: r.left, right: r.right, bottom: r.bottom}, rad: parseFloat(c.borderTopLeftRadius) || 0, el: n};
  }
  return null;
}

/* ---------- Überlagerungen (Blatt, Menü, Rückfrage) ---------- */
function dimVon(d) {
  const s = scrOf(d); if (!s) return null;
  return [...s.querySelectorAll('div[aria-hidden="true"]')].find(x => /inset:\s*0/.test(x.getAttribute('style') || '') && /rgba\(0,\s*0,\s*0,\s*\.[0-9]+\)/.test(x.getAttribute('style') || '')) || null;
}
BW.istOverlay = d => !!dimVon(d);
function overlayTeile(d) {
  const dim = dimVon(d); if (!dim) return null;
  const panels = []; for (let n = dim.nextElementSibling; n; n = n.nextElementSibling) if (n.tagName !== 'NAV' && n.tagName !== 'STYLE') panels.push(n);
  return panels.map(p => {
    const r = p.getBoundingClientRect(), H = d.defaultView.innerHeight;
    const blatt = !!p.querySelector('span[style*="width:36px"][style*="height:5px"]') || r.bottom >= H - 2;
    return {el: p, art: p.getAttribute('role') === 'dialog' ? 'dialog' : blatt ? 'blatt' : 'menue', r};
  }).concat([{el: dim, art: 'dim'}]);
}
/* Nur die Überlagerung zeigen, darunter bleibt der echte vorige Bildschirm sichtbar */
BW.nurOverlay = d => {
  const dim = dimVon(d); if (!dim || d.__bwOverlay) return;
  const s = scrOf(d), versteckt = [], farben = [];
  const panels = new Set(); for (let n = dim.nextElementSibling; n; n = n.nextElementSibling) panels.add(n);
  for (let n = dim; n && n !== s; n = n.parentElement) {
    for (const x of n.parentElement.children) if (x !== n && !panels.has(x) && x.tagName !== 'STYLE') { versteckt.push([x, x.style.visibility]); x.style.visibility = 'hidden'; }
    if (n !== dim) { farben.push([n, n.style.background]); n.style.background = 'transparent'; }
  }
  farben.push([s, s.style.background]); s.style.background = 'transparent';
  const st = stil(d, 'bw-durch', 'html,body,x-dc{background:transparent!important}');
  d.__bwOverlay = {weg() { versteckt.forEach(([x, v]) => { x.style.visibility = v; }); farben.forEach(([x, b]) => { x.style.background = b; }); st.remove(); d.__bwOverlay = null; }};
};
BW.undurchsichtig = d => { if (d && d.__bwOverlay) d.__bwOverlay.weg(); };

/* ---------- 7 Übergänge zwischen Bildschirmen ---------- */
let lauf = null;
BW.lauf = () => lauf;
const KLASSEN = (f, k) => { f.classList.remove('an', 'sicht'); if (k) f.classList.add(k); };
function teile(d, ohneNav) {
  const s = scrOf(d); if (!s) return [];
  return [...s.children].filter(x => !/^(STYLE|TEMPLATE|SCRIPT|BW-BLATT|BW-DIM|BW-ABLAGE)$/.test(x.tagName) && !(ohneNav && x.tagName === 'NAV'));
}
function blatt(d) {
  const s = scrOf(d), c = cs(s), b = d.createElement('bw-blatt');
  let bg = c.backgroundColor, bi = c.backgroundImage;
  if ((rgba(bg) || [0, 0, 0, 0])[3] < .05 && bi === 'none') bg = cs(d.body).backgroundColor === 'rgba(0, 0, 0, 0)' ? '#000' : cs(d.body).backgroundColor;
  b.style.cssText = `position:absolute;left:0;top:0;width:100%;height:${Math.max(s.scrollHeight, s.offsetHeight)}px;z-index:-1;pointer-events:none;background-color:${bg};background-image:${bi}`;
  const alt = [s.style.background, s.style.isolation];
  const st = stil(d, 'bw-blattstil', 'html,body,x-dc{background:transparent!important}');
  s.style.background = 'transparent'; s.style.isolation = 'isolate'; s.prepend(b);
  return {el: b, weg() { b.remove(); st.remove(); s.style.background = alt[0]; s.style.isolation = alt[1]; }};
}
function dimmer(d) {
  const s = scrOf(d), m = d.createElement('bw-dim');
  m.style.cssText = `position:absolute;left:0;top:0;width:100%;height:${Math.max(s.scrollHeight, s.offsetHeight)}px;z-index:4;pointer-events:none;background:#000;opacity:0`;
  s.appendChild(m); return m;
}
function durchsichtigMachen(d) {
  const s = scrOf(d), alt = s.style.background;
  const st = stil(d, 'bw-tabstil', 'html,body,x-dc{background:transparent!important}');
  s.style.background = 'transparent';
  return () => { st.remove(); s.style.background = alt; };
}
function statischBis(d, labels) {
  /* Reiter einer Seite: Kopf bis einschließlich der Reiterzeile bleibt stehen */
  const s = scrOf(d); if (!s || !labels) return null;
  const kand = [...s.querySelectorAll('*')].find(p => { const k = [...p.children]; return k.length === labels.length && k.every((x, i) => lab(x) === labels[i]); });
  if (!kand) return null;
  let top = kand; while (top.parentElement && top.parentElement !== s) top = top.parentElement;
  const alle = [...s.children]; const i = alle.indexOf(top);
  return new Set(alle.slice(0, i + 1));
}

BW.wechsel = (alt, neu, art, o = {}) => {
  BW.abschliessen();
  const ad = alt && alt.contentDocument, nd = neu.contentDocument;
  if (!ad || alt === neu) art = 'sofort';
  if (rm() && art !== 'sofort') art = 'fade';
  const L = {anims: [], weg: [], art, alt, neu, umgekehrt: false, umkehrbar: /^(vor|aufklappen|overlay)$/.test(art), unterBleibt: false};
  lauf = L;
  const oben = /^(zurueck|zuklappen|overlayZu)$/.test(art) ? alt : neu, unten = oben === alt ? neu : alt;
  oben.style.zIndex = 3; if (unten) unten.style.zIndex = 2;
  KLASSEN(neu, 'an'); if (alt && alt !== neu) KLASSEN(alt, 'sicht');
  const an = (el, kf, op) => { const a = el.animate(kf, Object.assign({fill: 'both'}, op)); L.anims.push(a); return a; };
  if (art !== 'fade' && nd) nd.documentElement.classList.add('bw-still');
  const W = 390, X = -Math.round(W * .3);
  const navS = ad && nd && navOf(ad) && navOf(nd);

  if (art === 'vor') {
    const B = blatt(nd); L.weg.push(B.weg);
    [B.el, ...teile(nd, navS)].forEach(x => an(x, [{translate: W + 'px 0'}, {translate: '0 0'}], {duration: 400, easing: K.ios}));
    teile(ad, navS).forEach(x => an(x, [{translate: '0 0'}, {translate: X + 'px 0'}], {duration: 400, easing: K.ios}));
    const m = dimmer(ad); L.weg.push(() => m.remove()); an(m, [{opacity: 0}, {opacity: .35}], {duration: 400, easing: K.ios});
  } else if (art === 'zurueck') {
    const B = blatt(ad); L.weg.push(B.weg);
    [B.el, ...teile(ad, navS)].forEach(x => an(x, [{translate: '0 0'}, {translate: W + 'px 0'}], {duration: 340, easing: K.ios}));
    teile(nd, navS).forEach(x => an(x, [{translate: X + 'px 0'}, {translate: '0 0'}], {duration: 340, easing: K.ios}));
    const m = dimmer(nd); L.weg.push(() => m.remove()); an(m, [{opacity: .35}, {opacity: 0}], {duration: 340, easing: K.ios});
  } else if (art === 'aufklappen' || art === 'zuklappen') {
    const r = o.rect, H = (nd || ad).defaultView.innerHeight;
    const klein = `inset(${r.top}px ${W - r.right}px ${Math.max(0, H - r.bottom)}px ${r.left}px round ${o.rad || 4}px)`, gross = 'inset(0px 0px 0px 0px round 0px)';
    if (art === 'aufklappen') {
      an(neu, [{clipPath: klein}, {clipPath: gross}], {duration: 420, easing: K.ios});
      an(neu, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: 1}], {duration: 420});
      if (o.quelle && o.quelle.isConnected) an(o.quelle, [{opacity: 1}, {opacity: 0}], {duration: 120});
      const m = dimmer(ad); L.weg.push(() => m.remove()); an(m, [{opacity: 0}, {opacity: .3}], {duration: 420, easing: K.ios});
    } else {
      an(alt, [{clipPath: gross}, {clipPath: klein}], {duration: 360, easing: K.ios});
      an(alt, [{opacity: 1}, {opacity: 1, offset: .65}, {opacity: 0}], {duration: 360});
      const m = dimmer(nd); L.weg.push(() => m.remove()); an(m, [{opacity: .3}, {opacity: 0}], {duration: 360, easing: K.ios});
    }
  } else if (art === 'overlay') {
    if (o.durchsichtig) { BW.nurOverlay(nd); L.unterBleibt = true; }
    else an(neu, [{opacity: 0}, {opacity: 1}], {duration: 140, easing: 'linear'});
    (overlayTeile(nd) || []).forEach(t => {
      if (t.art === 'dim') an(t.el, [{opacity: 0}, {opacity: 1}], {duration: 260, easing: K.aus});
      else if (t.art === 'blatt') an(t.el, [{translate: `0 ${Math.round(t.r.height + 40)}px`}, {translate: '0 0'}], {duration: 420, easing: K.ios});
      else if (t.art === 'dialog') an(t.el, [{opacity: 0, scale: .94}, {opacity: 1, scale: 1}], {duration: 240, easing: K.aus});
      else {
        const p = o.punkt, ox = p ? Math.max(0, Math.min(100, (p.x - t.r.left) / t.r.width * 100)) : 100, oy = p ? Math.max(0, Math.min(100, (p.y - t.r.top) / t.r.height * 100)) : 100;
        t.el.style.transformOrigin = `${ox}% ${oy}%`;
        an(t.el, [{opacity: 0, scale: .85}, {opacity: 1, scale: 1}], {duration: 260, easing: K.aus});
      }
    });
  } else if (art === 'overlayZu') {
    (overlayTeile(ad) || []).forEach(t => {
      if (t.art === 'dim') an(t.el, [{opacity: 1}, {opacity: 0}], {duration: 240, easing: K.aus});
      else if (t.art === 'blatt') an(t.el, [{translate: '0 0'}, {translate: `0 ${Math.round(t.r.height + 40)}px`}], {duration: 280, easing: K.ein});
      else an(t.el, [{opacity: 1, scale: 1}, {opacity: 0, scale: t.art === 'dialog' ? .96 : .88}], {duration: 180, easing: K.ein});
    });
    if (!ad.__bwOverlay) an(alt, [{opacity: 1}, {opacity: 1, offset: .6}, {opacity: 0}], {duration: 280});
  } else if (art === 'tab' || art === 'navtab') {
    const dir = o.dir || 1;
    const statN = (art === 'tab' && statischBis(nd, o.labels)) || new Set();
    const statA = (art === 'tab' && statischBis(ad, o.labels)) || new Set();
    L.weg.push(durchsichtigMachen(nd));
    teile(ad, false).forEach(x => {
      if (x.tagName === 'NAV' || statA.has(x)) { const v = x.style.visibility; x.style.visibility = 'hidden'; L.weg.push(() => { x.style.visibility = v; }); return; }
      an(x, [{opacity: 1, translate: '0 0'}, {opacity: 0, translate: `${-dir * 24}px 0`}], {duration: 120, easing: K.ein});
    });
    teile(nd, true).filter(x => !statN.has(x)).forEach(x => an(x, [{opacity: 0, translate: `${dir * 32}px 0`}, {opacity: 1, translate: '0 0'}], {duration: 280, delay: 70, easing: K.aus}));
  } else if (art === 'ersetzen') {
    an(neu, [{opacity: 0}, {opacity: 1}], {duration: 180, easing: 'linear'});
  } else if (art === 'fade') {
    an(neu, [{opacity: 0}, {opacity: 1}], {duration: rm() ? 120 : 200, easing: 'linear'});
  }
  L.fertig = Promise.all(L.anims.map(a => a.finished.catch(() => {}))).then(() => ende(L));
  if (!L.anims.length) ende(L);
  return L;
};
function ende(L) {
  if (L.beendet) return; L.beendet = true;
  const ziel = L.umgekehrt ? L.alt : L.neu, weg = ziel === L.neu ? L.alt : L.neu;
  L.anims.forEach(a => { try { a.cancel(); } catch (e) {} });
  L.weg.forEach(f => { try { f(); } catch (e) {} });
  KLASSEN(ziel, 'an'); ziel.style.zIndex = 2;
  if (weg && weg !== ziel) { KLASSEN(weg, L.unterBleibt && !L.umgekehrt ? 'sicht' : ''); weg.style.zIndex = 1; }
  if (L.umgekehrt && L.unterBleibt) BW.undurchsichtig(L.neu.contentDocument);
  /* bw-still bleibt: sonst startet die Einblendung der Tafel nach dem Übergang noch einmal */
  if (lauf === L) lauf = null;
  if (L.nachher) try { L.nachher(ziel, L.umgekehrt); } catch (e) { console.error(e); }
}
BW.abschliessen = () => { const L = lauf; if (L && !L.beendet) ende(L); };
/* 10 Mitten in der Bewegung umentscheiden: dieselbe Bewegung läuft rückwärts */
BW.umkehren = () => {
  const L = lauf; if (!L || L.beendet || !L.umkehrbar) return false;
  L.umgekehrt = !L.umgekehrt;
  KLASSEN(L.umgekehrt ? L.alt : L.neu, 'an'); KLASSEN(L.umgekehrt ? L.neu : L.alt, 'sicht');
  L.anims.forEach(a => a.reverse());
  return true;
};

/* ---------- 2 Auswahl wandert hinüber ---------- */
function blick(el) {
  const c = cs(el);
  return {bg: c.backgroundColor, rad: c.borderTopLeftRadius, farbe: c.color, kinder: [...el.querySelectorAll('*')].map(k => cs(k).color)};
}
BW.gleiten = (altEl, neuEl) => {
  if (!altEl || !neuEl || altEl === neuEl || rm()) return;
  const d = neuEl.ownerDocument, p = neuEl.parentElement; if (!p || altEl.parentElement !== p) return;
  if (unterstrich(neuEl)) return linie(altEl, neuEl);
  if (!hell(neuEl)) return;
  const sel = blick(neuEl), aus = blick(altEl);
  /* Unterbrechen: vom aktuellen Stand aus weiter */
  let start = null;
  if (p.__bwGleit) { const g = p.__bwGleit; try { start = cs(g.k).clipPath; } catch (e) {} g.fertig(); }
  const pr = p.getBoundingClientRect(), rr = el => { const r = el.getBoundingClientRect(); return `inset(${r.top - pr.top}px ${pr.right - r.right}px ${pr.bottom - r.bottom}px ${r.left - pr.left}px round ${sel.rad})`; };
  if (!start || start === 'none') start = rr(altEl);
  if (cs(p).position === 'static') { p.style.position = 'relative'; }
  /* Darunter: neues Element wie nicht gewählt. Darüber: Kopie der Gruppe in gewählter Farbe, nur im Ausschnitt sichtbar */
  const alt = [neuEl.style.getPropertyValue('background-color'), neuEl.style.getPropertyPriority('background-color'), neuEl.style.color];
  neuEl.style.setProperty('background-color', 'transparent', 'important'); neuEl.style.color = aus.farbe;
  const kinderN = [...neuEl.querySelectorAll('*')]; const kalt = kinderN.map(k => k.style.color);
  if (kinderN.length === aus.kinder.length) kinderN.forEach((k, i) => { k.style.color = aus.kinder[i]; });
  const k = p.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.dataset.bwEigen = '';
  k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  Object.assign(k.style, {position: 'absolute', left: -p.clientLeft + 'px', top: -p.clientTop + 'px', width: p.offsetWidth + 'px', height: p.offsetHeight + 'px',
    margin: '0', boxSizing: 'border-box', background: sel.bg, borderColor: 'transparent', zIndex: '3', pointerEvents: 'none'});
  [...k.children].forEach(x => {
    x.style.setProperty('background', 'transparent', 'important'); x.style.borderColor = 'transparent'; x.style.color = sel.farbe;
    const ks = [...x.querySelectorAll('*')]; if (ks.length === sel.kinder.length) ks.forEach((y, i) => { y.style.color = sel.kinder[i]; });
    x.style.fontWeight = cs(neuEl).fontWeight;
  });
  [...k.querySelectorAll('bw-ind')].forEach(x => x.remove());
  p.appendChild(k);
  const a = k.animate([{clipPath: start}, {clipPath: rr(neuEl)}], {duration: 320, easing: K.inaus, fill: 'both'});
  const g = p.__bwGleit = {k, fertig() {
    if (p.__bwGleit !== g) return; p.__bwGleit = null; a.cancel(); k.remove();
    if (alt[0]) neuEl.style.setProperty('background-color', alt[0], alt[1]); else neuEl.style.removeProperty('background-color');
    neuEl.style.color = alt[2]; kinderN.forEach((x, i) => { x.style.color = kalt[i]; });
  }};
  a.finished.then(() => g.fertig(), () => {});
};
function linie(altEl, neuEl) {
  const d = neuEl.ownerDocument, p = neuEl.parentElement;
  const a = altEl.getBoundingClientRect(), n = neuEl.getBoundingClientRect(), pr = p.getBoundingClientRect(), c = cs(neuEl);
  if (cs(p).position === 'static') p.style.position = 'relative';
  const bar = d.createElement('bw-ind'); const bw = parseFloat(c.borderBottomWidth);
  bar.style.cssText = `position:absolute;left:${a.left - pr.left - p.clientLeft}px;top:${n.bottom - pr.top - p.clientTop - bw}px;width:${a.width}px;height:${bw}px;background:${c.borderBottomColor};transform-origin:0 0;pointer-events:none;z-index:2`;
  p.appendChild(bar);
  const o = [neuEl.style.borderBottomColor];
  neuEl.style.borderBottomColor = 'transparent';
  const fa = cs(altEl).color, fn = c.color;
  neuEl.animate([{color: fa}, {color: fn}], {duration: 300, easing: K.inaus});
  altEl.animate([{color: fn}, {color: fa}], {duration: 300, easing: K.inaus});
  const an = bar.animate([{transform: 'translateX(0) scaleX(1)'}, {transform: `translateX(${n.left - a.left}px) scaleX(${n.width / a.width})`}], {duration: 320, easing: K.inaus, fill: 'both'});
  an.finished.then(() => { bar.remove(); neuEl.style.borderBottomColor = o[0]; }, () => {});
}
/* Nach einem Wechsel zwischen Reitern: im neuen Bildschirm von der alten Stelle hinübergleiten */
BW.tabGleiten = (d, w) => {
  if (!w || !w.labels || rm()) return;
  const s = scrOf(d); if (!s) return;
  const p = [...s.querySelectorAll('*')].find(x => { const k = [...x.children]; return k.length === w.labels.length && k.every((y, i) => lab(y) === w.labels[i]); });
  if (!p) return;
  const k = [...p.children]; BW.gleiten(k[w.altIdx], k[w.neuIdx]);
};
/* Auswahl im selben Bildschirm (Chips): vorher merken, nachher gleiten */
BW.vorWahl = el => {
  const p = el.parentElement; if (!p) return null;
  const sib = [...p.children].filter(x => x.tagName === el.tagName);
  const sel = sib.filter(hell); return sel.length === 1 && sel[0] !== el ? sel[0] : null;
};
BW.nachWahl = (alt, el) => { if (alt && hell(el) && !hell(alt)) BW.gleiten(alt, el); else if (!alt && hell(el)) BW.rein(el, {klein: true}); };

/* ---------- 3 Zahlen zählen hoch oder runter ---------- */
const NUM = /\d+(?:[.,:]\d+)?/g;
function wert(t) {
  if (/^\d+:\d\d$/.test(t)) { const [a, b] = t.split(':').map(Number); return {art: 'zeit', v: a * 60 + b}; }
  if (/^\d+,\d+$/.test(t)) return {art: 'komma', v: parseFloat(t.replace(',', '.')), n: t.split(',')[1].length};
  if (/^\d+\.\d{3}$/.test(t)) return {art: 'tausend', v: parseInt(t.replace('.', ''), 10)};
  if (/^\d+\.\d+$/.test(t)) return {art: 'punkt', v: parseFloat(t), n: t.split('.')[1].length};
  if (/^\d+$/.test(t)) return {art: 'ganz', v: parseInt(t, 10), lang: t.length};
  return null;
}
function schreib(w, v) {
  if (w.art === 'zeit') { const r = Math.round(v); return Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); }
  if (w.art === 'komma') return v.toFixed(w.n).replace('.', ',');
  if (w.art === 'punkt') return v.toFixed(w.n);
  if (w.art === 'tausend') return Math.round(v).toLocaleString('de-DE');
  return String(Math.round(v));
}
function zaehlen(node, von, nach) {
  if (von === nach) return false;
  if (/\d{1,2}\.\d{1,2}\./.test(von + ' ' + nach) || /\b(19|20)\d\d\b/.test(von + ' ' + nach)) return false;
  const sk = s => s.replace(NUM, '#'); if (sk(von) !== sk(nach)) return false;
  const a = von.match(NUM) || [], b = nach.match(NUM) || []; if (!b.length || b.length > 3 || a.length !== b.length) return false;
  const tok = b.map((t, i) => { const x = wert(a[i]), y = wert(t); return x && y && x.art === y.art ? {von: x.v, nach: y.v, w: y} : null; });
  if (tok.some(t => !t)) return false;
  const stuecke = nach.split(NUM), d = node.ownerDocument, el = node.parentElement;
  const altFont = el.style.fontVariantNumeric; el.style.fontVariantNumeric = 'tabular-nums';
  const D = 560, t0 = performance.now(), nr = (node.__bwZahl = (node.__bwZahl || 0) + 1);
  const schritt = () => {
    if (node.__bwZahl !== nr) return;
    const p = Math.max(0, Math.min(1, (performance.now() - t0) / D)), e = 1 - Math.pow(1 - p, 3);
    node.nodeValue = stuecke[0] + tok.map((t, i) => schreib(t.w, t.von + (t.nach - t.von) * e) + stuecke[i + 1]).join('');
    if (p < 1) raf(d, schritt); else { node.nodeValue = nach; el.style.fontVariantNumeric = altFont; }
  };
  node.nodeValue = von; raf(d, schritt);
  return true;
}
function zahlKnoten(d) {
  const s = scrOf(d), m = new Map(); if (!s) return m;
  const w = d.createTreeWalker(s, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    if (!/\d/.test(n.nodeValue) || !n.parentElement || n.parentElement.closest('nav,svg,style,script,[data-bw-eigen]')) continue;
    const p = []; for (let x = n; x && x !== s; x = x.parentNode) p.push([...x.parentNode.childNodes].indexOf(x));
    m.set(p.join('.'), n);
  }
  return m;
}
BW.zahlen = (ad, nd) => {
  if (!ad || !nd || rm()) return;
  const A = zahlKnoten(ad), N = zahlKnoten(nd);
  N.forEach((n, k) => { const a = A.get(k); if (a && a.nodeValue !== n.nodeValue) zaehlen(n, a.nodeValue, n.nodeValue); });
};
BW.zahlText = (node, nach) => { if (!node) return; if (rm() || !zaehlen(node, node.nodeValue, nach)) node.nodeValue = nach; };

/* ---------- 5 Symbole verwandeln sich ---------- */
function form(svg) {
  try {
    const vb = svg.viewBox && svg.viewBox.baseVal, cx = vb && vb.width ? vb.x + vb.width / 2 : 12, cy = vb && vb.height ? vb.y + vb.height / 2 : 12;
    const geo = [...svg.querySelectorAll('path,line,polyline')]; if (!geo.length || geo.length > 3) return null;
    let plus = true, x = true, n = 0;
    for (const g of geo) {
      const L = g.getTotalLength(); for (let i = 0; i <= 12; i++) {
        const q = g.getPointAtLength(L * i / 12), dx = q.x - cx, dy = q.y - cy; n++;
        if (!(Math.abs(dx) < 1.3 || Math.abs(dy) < 1.3)) plus = false;
        if (Math.abs(Math.abs(dx) - Math.abs(dy)) > 1.3) x = false;
      }
    }
    return n ? (plus && !x ? 'plus' : x && !plus ? 'x' : null) : null;
  } catch (e) { return null; }
}
const sig = s => s.innerHTML.replace(/\s+/g, '') + '|' + (s.getAttribute('stroke') || '') + (s.getAttribute('fill') || '');
function svgListe(d) {
  const s = scrOf(d); if (!s) return [];
  return [...s.querySelectorAll('svg')].filter(x => !x.closest('nav,[data-bw-eigen]') && !(x.parentElement && x.parentElement.closest('svg')) && sichtbar(x))
    .map(x => ({s: x, r: x.getBoundingClientRect()})).filter(o => o.r.width >= 10 && o.r.width <= 64);
}
const gleicheStelle = (a, b) => Math.abs(a.left - b.left) < 2.5 && Math.abs(a.top - b.top) < 2.5 && Math.abs(a.width - b.width) < 2.5;
BW.symbole = (ad, nd) => {
  if (!ad || !nd || rm()) return;
  const A = svgListe(ad);
  for (const n of svgListe(nd)) {
    const m = A.find(a => gleicheStelle(a.r, n.r)); if (!m || sig(m.s) === sig(n.s)) continue;
    const fa = form(m.s), fn = form(n.s);
    if (fa && fn && fa !== fn) { n.s.animate([{rotate: fn === 'x' ? '-45deg' : '45deg'}, {rotate: '0deg'}], {duration: 280, easing: K.inaus}); continue; }
    unschaerfe(m.s, n.s, nd);
  }
};
/* Beim Schließen einer Überlagerung: × dreht sich zurück zum Plus */
BW.symboleZu = (ad, nd) => {
  if (!ad || !nd || rm()) return;
  const N = svgListe(nd);
  for (const a of svgListe(ad)) {
    const m = N.find(n => gleicheStelle(a.r, n.r)); if (!m) continue;
    const fa = form(a.s), fn = form(m.s);
    if (fa && fn && fa !== fn) a.s.animate([{rotate: '0deg'}, {rotate: fa === 'x' ? '-45deg' : '45deg'}], {duration: 240, easing: K.inaus, fill: 'forwards'});
  }
};
function unschaerfe(altSvg, neuSvg, nd) {
  const r = neuSvg.getBoundingClientRect(), g = altSvg.cloneNode(true);
  g.setAttribute('aria-hidden', 'true');
  g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:90;color:${cs(neuSvg).color}`;
  nd.body.appendChild(g);
  g.animate([{opacity: 1, filter: 'blur(0px)', scale: 1}, {opacity: 0, filter: 'blur(4px)', scale: .6}], {duration: 200, easing: K.ein, fill: 'forwards'}).finished.then(() => g.remove(), () => g.remove());
  neuSvg.animate([{opacity: 0, filter: 'blur(4px)', scale: .6}, {opacity: 1, filter: 'blur(0px)', scale: 1}], {duration: 260, delay: 40, easing: K.aus, fill: 'backwards'});
}
/* Plus wird Minus beim Aufklappen */
BW.plusMinus = (span, auf) => {
  if (!span) return;
  if (!span.querySelector('[data-bw-pm]')) {
    span.textContent = '';
    span.innerHTML = '<svg data-bw-pm width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" style="display:block"><path d="M2 7h10"/><path class="v" d="M7 2v10"/></svg>';
    if (auf) { const s = span.firstElementChild; s.classList.add('bw-sofort', 'auf'); void s.getBoundingClientRect(); s.classList.remove('bw-sofort'); return; }
  }
  span.firstElementChild.classList.toggle('auf', auf);
};
/* Häkchen zeichnet sich */
BW.haken = box => {
  const p = box && box.querySelector('path'); if (!p || rm()) return;
  const L = p.getTotalLength ? p.getTotalLength() : 20;
  p.style.strokeDasharray = L; p.animate([{strokeDashoffset: L}, {strokeDashoffset: 0}], {duration: 240, easing: K.aus, fill: 'backwards'});
  box.animate([{scale: .8}, {scale: 1}], {duration: 220, easing: K.aus});
};

/* ---------- 4 Felder wachsen heraus ---------- */
BW.hoehe = (el, mutate) => {
  const von = el.getBoundingClientRect().height;
  if (el.__bwH) { el.__bwH.cancel(); }
  mutate();
  if (rm()) return null;
  const nach = el.getBoundingClientRect().height; if (Math.abs(nach - von) < 1) return null;
  if (el.__bwOv === undefined) el.__bwOv = el.style.overflow;
  el.style.overflow = 'hidden';
  const a = el.animate([{height: von + 'px'}, {height: nach + 'px'}], {duration: Math.min(420, 220 + Math.abs(nach - von) * .5), easing: K.inaus});
  el.__bwH = a;
  const fertig = () => { if (el.__bwH === a) { el.__bwH = null; el.style.overflow = el.__bwOv; el.__bwOv = undefined; } };
  a.onfinish = fertig; a.oncancel = fertig;
  return a;
};
BW.zeigen = (el, an) => {
  if (!el) return;
  const jetzt = el.style.display === 'none' ? 0 : el.getBoundingClientRect().height;
  if (el.__bwZ) { el.__bwZ.cancel(); el.__bwZ = null; }
  el.style.display = '';
  if (rm()) { if (!an) el.style.display = 'none'; return; }
  const voll = el.getBoundingClientRect().height;
  const ov = el.style.overflow; el.style.overflow = 'hidden';
  const a = el.animate([{height: jetzt + 'px', opacity: jetzt ? 1 : 0}, {height: (an ? voll : 0) + 'px', opacity: an ? 1 : 0}], {duration: 280, easing: K.inaus});
  el.__bwZ = a;
  a.onfinish = () => { el.__bwZ = null; el.style.overflow = ov; if (!an) el.style.display = 'none'; };
};
BW.rein = (el, o = {}) => {
  if (!el || rm()) return;
  if (o.klein) { el.animate([{scale: .94}, {scale: 1}], {duration: 220, easing: K.aus}); return; }
  if (o.ursprung) el.style.transformOrigin = o.ursprung;
  el.animate([{opacity: 0, scale: .92, translate: '0 8px'}, {opacity: 1, scale: 1, translate: '0 0'}], {duration: 280, easing: K.aus, fill: 'backwards', delay: o.delay || 0});
};
/* Karte zwischen andere Inhalte schieben: Hülle wächst, Karte blendet auf */
BW.einschieben = (vor, html, o = {}) => {
  const d = vor.ownerDocument, h = d.createElement('div'); h.dataset.bwHuelle = o.id || '';
  h.innerHTML = html; vor.after(h);
  if (rm() || o.sofort) return h;
  const voll = h.getBoundingClientRect().height; h.style.overflow = 'hidden';
  h.animate([{height: '0px'}, {height: voll + 'px'}], {duration: 320, easing: K.inaus}).onfinish = () => { h.style.overflow = ''; };
  if (h.firstElementChild) h.firstElementChild.animate([{opacity: 0, scale: .96}, {opacity: 1, scale: 1}], {duration: 300, delay: 80, easing: K.aus, fill: 'backwards'});
  return h;
};
BW.herausnehmen = h => {
  if (!h) return; if (rm()) { h.remove(); return; }
  const von = h.getBoundingClientRect().height; h.style.overflow = 'hidden';
  h.animate([{height: von + 'px', opacity: 1}, {height: '0px', opacity: 0}], {duration: 260, easing: K.inaus, fill: 'forwards'}).finished.then(() => h.remove(), () => h.remove());
};

/* ---------- 8 Zeilen sortieren sich sichtbar (FLIP mit Ein- und Austritt) ---------- */
const sichtKinder = c => [...c.children].filter(x => x.dataset.bwId && !x.dataset.bwGeist && x.getClientRects().length);
BW.umordnen = (box, mutate, o = {}) => {
  const vor = new Map(); sichtKinder(box).forEach(x => vor.set(x.dataset.bwId, {r: x.getBoundingClientRect(), el: x}));
  mutate();
  if (rm()) return;
  const br = box.getBoundingClientRect();
  if (cs(box).position === 'static') box.style.position = 'relative';
  const da = new Set();
  sichtKinder(box).forEach(x => {
    const v = vor.get(x.dataset.bwId); da.add(x.dataset.bwId);
    const r = x.getBoundingClientRect();
    if (v) {
      const dx = v.r.left - r.left, dy = v.r.top - r.top, sx = v.r.width / r.width;
      if (Math.abs(dx) > .5 || Math.abs(dy) > .5) x.animate([{translate: `${dx}px ${dy}px`, scale: x === o.gezogen ? String(Math.max(.9, Math.min(1.1, sx))) : '1'}, {translate: '0 0', scale: '1'}], {duration: 300, easing: K.inaus});
    } else {
      x.animate([{opacity: 0, scale: .96}, {opacity: 1, scale: 1}], {duration: 260, delay: 60, easing: K.aus, fill: 'backwards'});
    }
  });
  vor.forEach((v, id) => {
    if (da.has(id)) return;
    const g = v.el.isConnected ? v.el.cloneNode(true) : v.el; g.dataset.bwGeist = '1'; g.removeAttribute('data-bw-id');
    Object.assign(g.style, {position: 'absolute', left: (v.r.left - br.left - box.clientLeft) + 'px', top: (v.r.top - br.top - box.clientTop) + 'px', width: v.r.width + 'px', height: v.r.height + 'px', margin: '0', pointerEvents: 'none', zIndex: '1', translate: '', scale: ''});
    box.appendChild(g);
    const ziel = o.wegNach || {x: -24, y: 0};
    g.animate([{opacity: 1, translate: '0 0', scale: 1}, {opacity: 0, translate: `${ziel.x}px ${ziel.y}px`, scale: ziel.s || .96}], {duration: 260, easing: K.ein, fill: 'forwards'}).finished.then(() => g.remove(), () => g.remove());
  });
};

/* ---------- 11 Löschen mit Rückgängig ---------- */
BW.rueckgaengig = (d, text, beiRueck, o = {}) => {
  if (d.__bwSnack) d.__bwSnack.weg(true);
  const glas = cfg.v() === 'G', W = d.defaultView;
  const bar = d.createElement('div'); bar.dataset.bwEigen = ''; bar.setAttribute('role', 'status');
  bar.style.cssText = `position:fixed;left:20px;right:20px;bottom:${navOf(d) ? 92 : 20}px;z-index:70;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;` +
    `padding:0 4px 0 16px;background:#2A2B30;border-radius:${glas ? 20 : 4}px;color:#FFFFFF;font-size:15px;overflow:hidden;box-shadow:${SCHATTEN};font-family:${cs(scrOf(d)).fontFamily}`;
  const t = d.createElement('span'); t.textContent = text;
  const b = d.createElement('button'); b.type = 'button'; b.textContent = 'Rückgängig';
  b.style.cssText = 'min-height:44px;padding:0 12px;background:transparent;border:0;color:#FFFFFF;font:inherit;font-weight:700;cursor:pointer';
  const zeit = d.createElement('i'); zeit.style.cssText = 'position:absolute;left:0;bottom:0;height:2px;width:100%;background:rgba(255,255,255,.3);transform-origin:0 0';
  bar.append(t, b, zeit); d.body.appendChild(bar);
  const dauer = o.dauer || 5000;
  if (!rm()) {
    bar.animate([{opacity: 0, translate: '0 16px', scale: .96}, {opacity: 1, translate: '0 0', scale: 1}], {duration: 260, easing: K.aus});
    zeit.animate([{transform: 'scaleX(1)'}, {transform: 'scaleX(0)'}], {duration: dauer, easing: 'linear', fill: 'forwards'});
  }
  /* Plus-Knopf weicht nach oben aus, solange das Feld da ist */
  const fab = d.querySelector('button[aria-label="Schnellaktionen"]'); let fabA = null;
  if (fab) { const fr = fab.getBoundingClientRect(), brr = bar.getBoundingClientRect(); const hoch = fr.bottom > brr.top - 12 ? Math.round(fr.bottom - brr.top + 12) : 0;
    if (hoch) fabA = fab.animate([{translate: '0 0'}, {translate: `0 ${-hoch}px`}], {duration: rm() ? 0 : 260, easing: K.aus, fill: 'forwards'}); }
  let weg = false; const tm = W.setTimeout(() => s.weg(), dauer);
  const s = d.__bwSnack = {weg(sofort) {
    if (weg) return; weg = true; W.clearTimeout(tm); if (d.__bwSnack === s) d.__bwSnack = null;
    if (fabA) { fabA.reverse(); }
    if (sofort || rm()) { bar.remove(); return; }
    bar.animate([{opacity: 1, translate: '0 0'}, {opacity: 0, translate: '0 12px'}], {duration: 200, easing: K.ein, fill: 'forwards'}).finished.then(() => bar.remove(), () => bar.remove());
  }};
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (weg) return; s.weg(); beiRueck(); });
  return s;
};

/* ---------- 9 Woche: Einheit halten, ziehen, ablegen, löschen ---------- */
const WT = {mo: 'Montag', di: 'Dienstag', mi: 'Mittwoch', do: 'Donnerstag', fr: 'Freitag', sa: 'Samstag', so: 'Sonntag'};
const istZeile = x => x && x.tagName === 'A' && /grid-template-columns:\s*30px 24px 1fr auto/.test(x.getAttribute('style') || '');
const tagVon = r => (r.children[0] && r.children[0].textContent.trim()) || '';
const textVon = r => (r.children[2] ? r.children[2].textContent.replace(/\s+/g, ' ').trim() : '');
const ruhe = r => /^ruhetag$/i.test(textVon(r));
const dauer = t => { let m = t.match(/(\d+):(\d\d)\s*h/); if (m) return +m[1] * 60 + +m[2]; m = t.match(/(\d+)\s*Minuten/); return m ? +m[1] : 0; };
const hm = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');
function wocheTeile(d) {
  const s = scrOf(d); if (!s) return null;
  const rows = [...s.querySelectorAll('a')].filter(istZeile); if (!rows.length) return null;
  const box = rows[0].parentElement;
  return {box, rows: () => [...box.children].filter(x => istZeile(x) && !x.dataset.bwGeist)};
}
function ids(W) {
  const n = {};
  W.rows().forEach(r => { if (r.dataset.bwId) return; let k = ruhe(r) ? 'r:' + tagVon(r) : 'u:' + textVon(r); n[k] = (n[k] || 0) + 1; if (n[k] > 1) k += '#' + n[k]; r.dataset.bwId = k; });
}
function gruppen(W) {
  const g = []; let akt = null;
  W.rows().forEach(r => { const t = tagVon(r); if (t) { akt = {tag: t, rows: []}; g.push(akt); } if (akt) akt.rows.push(r); });
  return g;
}
function ruheZeile(vorlage, tag) {
  const r = vorlage.cloneNode(true); r.dataset.bwId = 'r:' + tag + ':' + Math.random().toString(36).slice(2, 6);
  r.removeAttribute('data-bw-gehoben');
  r.style.cssText = vorlage.dataset.bwOrig || vorlage.style.cssText;
  r.children[0].textContent = tag;
  const s = r.children[1], vorbild = [...vorlage.parentElement.children].find(x => istZeile(x) && ruhe(x) && x !== vorlage);
  if (vorbild) s.replaceWith(vorbild.children[1].cloneNode(true)); else { s.setAttribute('stroke', '#6E6F75'); s.innerHTML = ''; }
  r.children[2].innerHTML = '<span style="color:#A1A1A6">Ruhetag</span>'; if (r.children[3]) r.children[3].textContent = '';
  return r;
}
function quelleLeeren(row) {
  const tag = tagVon(row); if (!tag) return;
  const nx = row.nextElementSibling;
  if (istZeile(nx) && !tagVon(nx)) nx.children[0].textContent = tag; else row.before(ruheZeile(row, tag));
  row.children[0].textContent = '';
}
function einsetzen(W, row, ziel) {
  const g = gruppen(W).find(x => x.tag === ziel); if (!g) return false;
  const rs = g.rows.filter(r => r !== row);
  if (rs.length === 1 && ruhe(rs[0])) { row.children[0].textContent = ziel; rs[0].replaceWith(row); }
  else rs[rs.length - 1].after(row);
  return true;
}
function summen(d) {
  const s = scrOf(d), w = d.createTreeWalker(s, NodeFilter.SHOW_TEXT); let n, plan = null, naechste = null;
  while ((n = w.nextNode())) {
    if (!plan && /von \d+:\d\d/.test(n.nodeValue)) plan = n;
    else if (!naechste && /\d+:\d\d/.test(n.nodeValue) && n.parentElement.closest('a') && /nächste woche/i.test(n.parentElement.closest('a').textContent)) naechste = n;
  }
  const v = n => { const m = n && n.nodeValue.match(/(\d+):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null; };
  return {plan, naechste, vPlan: v(plan), vNaechste: v(naechste)};
}
function summeSetzen(node, wert, sanft) {
  if (!node || wert == null) return;
  const t = node.nodeValue.replace(/\d+:\d\d/, hm(wert));
  if (sanft) BW.zahlText(node, t); else node.nodeValue = t;
}
function ablage(d) {
  const s = scrOf(d), glas = cfg.v() === 'G', a = d.createElement('bw-ablage');
  a.dataset.bwEigen = '';
  a.style.cssText = `position:absolute;left:0;right:0;bottom:0;height:92px;z-index:50;display:flex;gap:12px;padding:12px 20px 16px 20px;box-sizing:border-box;` +
    (glas ? 'background:rgba(28,29,32,.94);backdrop-filter:blur(18px);border-top:1px solid rgba(255,255,255,.12)' : 'background:#16171A;border-top:1px solid #4A4C53');
  const zone = (art, txt, farbe, pfad) => {
    const z = d.createElement('div'); z.dataset.zone = art;
    z.style.cssText = `flex:1;height:64px;border-radius:${glas ? 16 : 4}px;border:1.5px dashed #4A4C53;display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;font-weight:600;color:${farbe};transition:background-color .15s,border-color .15s,scale .15s`;
    z.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${farbe}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pfad}</svg>${txt}`;
    return z;
  };
  a.append(zone('naechste', 'Nächste Woche', '#FFFFFF', '<path d="M5 12h14M13 6l6 6-6 6"/>'), zone('loeschen', 'Löschen', '#FF5A4E', '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'));
  s.appendChild(a);
  if (!rm()) a.animate([{opacity: 0, translate: '0 24px'}, {opacity: 1, translate: '0 0'}], {duration: 220, easing: K.aus});
  const nav = navOf(d); if (nav) nav.animate([{opacity: 1}, {opacity: 0}], {duration: 160, fill: 'forwards'});
  return {el: a, zonen: [...a.children], weg() {
    if (nav) nav.getAnimations().forEach(x => x.cancel());
    if (rm()) { a.remove(); return; }
    a.animate([{opacity: 1, translate: '0 0'}, {opacity: 0, translate: '0 24px'}], {duration: 180, easing: K.ein, fill: 'forwards'}).finished.then(() => a.remove(), () => a.remove());
    if (nav) nav.animate([{opacity: 0}, {opacity: 1}], {duration: 220, delay: 60, fill: 'backwards'});
  }};
}
BW.woche = {
  /* ctx: {laden(), speichern(z), halten(info), karte()} */
  einrichten(d, ctx) {
    const W = wocheTeile(d); if (!W) return;
    const z = ctx.laden && ctx.laden();
    if (z && z.html) {
      W.box.innerHTML = z.html; const S = summen(d); summeSetzen(S.plan, z.plan); summeSetzen(S.naechste, z.naechste);
      if (z.karte) karteRein(d, ctx, true);
    }
    ids(W); W.rows().forEach(r => { r.dataset.bwOrig = r.style.cssText; });
    d.__bwWoche = {W, ctx};
    ziehen(d, W, ctx);
  },
  ausfuehren(d, a) {
    const w = d.__bwWoche; if (!w) return;
    const row = w.W.rows().find(r => r.dataset.bwId === a.id); if (!row) return;
    aendern(d, w.W, w.ctx, row, a.art, a.tag);
  }
};
function sauber(W) {
  const k = W.box.cloneNode(true);
  k.querySelectorAll('bw-platz,[data-bw-geist]').forEach(x => x.remove());
  [...k.children].forEach(x => { if (istZeile(x)) { x.style.cssText = x.dataset.bwOrig || x.style.cssText; x.removeAttribute('data-bw-gehoben'); } });
  return k.innerHTML;
}
function zustand(d, W) { const S = summen(d); return {html: sauber(W), plan: S.vPlan, naechste: S.vNaechste, karte: !!d.querySelector('[data-bw-huelle="ki"]')}; }
const listeMonat = d => [...scrOf(d).children].find(x => /^\s*liste\s*monat\s*$/i.test(x.innerText || ''));
function karteRein(d, ctx, sofort) {
  if (d.querySelector('[data-bw-huelle="ki"]')) return;
  const html = ctx.karte && ctx.karte(); if (!html) return;
  const s = scrOf(d); const tabs = s.querySelector('[role=tablist]'); if (!tabs) return;
  let top = tabs; while (top.parentElement && top.parentElement !== s) top = top.parentElement;
  /* wie Tafel KA-4: die Karte steht an der Stelle von Liste und Monat */
  const lm = listeMonat(d); if (lm) { if (sofort || rm()) lm.style.display = 'none'; else BW.zeigen(lm, false); }
  BW.einschieben(top, html, {id: 'ki', sofort});
}
function karteRaus(d) {
  const h = d.querySelector('[data-bw-huelle="ki"]'); if (!h) return;
  BW.herausnehmen(h); const lm = listeMonat(d); if (lm) BW.zeigen(lm, true);
}
function aendern(d, W, ctx, row, art, ziel, gezogen) {
  const vorher = zustand(d, W), name = textVon(row).split(',')[0], min = dauer(textVon(row)), S = summen(d);
  const geht = () => {
    [...W.box.children].forEach(r => { r.style.transition = 'none'; r.style.translate = ''; });
    if (gezogen) row.getAnimations().forEach(a => a.cancel());
    quelleLeeren(row);
    if (art === 'move') einsetzen(W, row, ziel); else row.remove();
  };
  BW.umordnen(W.box, geht, {gezogen: gezogen ? row : null, wegNach: art === 'loeschen' ? {x: 0, y: 24, s: .8} : art === 'naechste' ? {x: 60, y: 0, s: .9} : null});
  if (art !== 'move') { summeSetzen(S.plan, S.vPlan - min, true); if (art === 'naechste') summeSetzen(S.naechste, S.vNaechste + min, true); }
  karteRein(d, ctx, false);
  ctx.speichern(zustand(d, W));
  const txt = art === 'move' ? `${name} auf ${WT[ziel.toLowerCase()] || ziel} verschoben.` : art === 'loeschen' ? `${name} gelöscht.` : `${name} in die nächste Woche gelegt.`;
  BW.rueckgaengig(d, txt, () => {
    const S2 = summen(d);
    BW.umordnen(W.box, () => { W.box.innerHTML = vorher.html; });
    summeSetzen(S2.plan, vorher.plan, true); summeSetzen(S2.naechste, vorher.naechste, true);
    if (!vorher.karte) karteRaus(d);
    ctx.speichern(vorher);
  });
}
function ziehen(d, W, ctx) {
  const w = d.defaultView; let p = null;
  const acc = () => cfg.acc(), glas = () => cfg.v() === 'G';
  const heben = q => {
    q.gehoben = true; const r = q.row; r.__bwGehoben = true; BW.druckWeg(r);
    r.dataset.bwGehoben = '1';
    Object.assign(r.style, {position: 'relative', zIndex: '40', background: glas() ? 'rgba(60,62,68,.96)' : '#2A2B30', borderRadius: glas() ? '16px' : '4px', boxShadow: SCHATTEN, borderBottomColor: 'transparent'});
    if (!rm()) r.animate([{scale: 1}, {scale: 1.03}], {duration: 160, easing: K.aus, fill: 'forwards'});
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  };
  const senken = r => {
    r.__bwGehoben = false; r.removeAttribute('data-bw-gehoben');
    r.getAnimations().forEach(a => a.cancel());
    r.style.cssText = r.dataset.bwOrig || '';
  };
  const starten = () => {
    p.zieht = true; d.__bwKlickWeg = Date.now();
    const rows = W.rows(); p.order = [...W.box.children].filter(x => x.tagName !== 'BW-PLATZ' && !x.dataset.bwGeist && cs(x).position !== 'absolute'); p.s = p.order.indexOf(p.row); p.h = p.row.offsetHeight;
    /* Liste darf beim Ziehen überlaufen, die gezogene Zeile liegt über der Ablage */
    p.ov = []; for (let x = W.box; x && !x.classList.contains('scr'); x = x.parentElement) if (cs(x).overflow !== 'visible') { p.ov.push([x, x.style.overflow]); x.style.overflow = 'visible'; }
    p.row.style.zIndex = '60';
    /* Die Einblendung der Tafel hält den obersten Block als eigene Ebene fest: beenden, damit die gezogene Zeile über der Ablage liegt */
    let top = W.box; while (top.parentElement && !top.parentElement.classList.contains('scr')) top = top.parentElement;
    top.getAnimations().forEach(a => a.cancel()); d.documentElement.classList.add('bw-still');
    p.band = gruppen(W).map(g => ({tag: g.tag, rows: g.rows, top: g.rows[0].getBoundingClientRect().top, bottom: g.rows[g.rows.length - 1].getBoundingClientRect().bottom}));
    p.quelleTag = (p.band.find(b => b.rows.includes(p.row)) || {}).tag;
    const nx = p.row.nextElementSibling; p.bleibt = !!tagVon(p.row) && !(istZeile(nx) && !tagVon(nx));
    p.order.forEach(r => { if (r !== p.row) r.style.transition = `translate .22s ${K.inaus}`; });
    if (p.bleibt) {
      const pl = d.createElement('bw-platz'), r = p.row;
      if (cs(W.box).position === 'static') W.box.style.position = 'relative';
      pl.style.cssText = `position:absolute;left:${r.offsetLeft}px;top:${r.offsetTop}px;width:${r.offsetWidth}px;height:${p.h}px;display:flex;align-items:center;padding:0 4px;box-sizing:border-box;pointer-events:none;transition:translate .22s ${K.inaus}`;
      pl.innerHTML = `<span style="width:40px;color:#A1A1A6;font-size:16px">${tagVon(r)}</span><span style="flex:1;height:36px;border-radius:${glas() ? 12 : 4}px;border:1.5px dashed #4A4C53"></span>`;
      W.box.insertBefore(pl, W.box.firstChild); p.platz = pl;
    }
    p.ab = ablage(d);
  };
  const ziel = e => {
    const zr = p.ab && p.ab.el.getBoundingClientRect();
    if (zr && e.clientY >= zr.top) { const z = p.ab.zonen.find(x => { const r = x.getBoundingClientRect(); return e.clientX >= r.left - 6 && e.clientX <= r.right + 6; }); return z ? {zone: z.dataset.zone, el: z} : null; }
    const b = p.band.find(b => e.clientY >= b.top - 2 && e.clientY <= b.bottom + 2);
    return b && b.tag !== p.quelleTag ? {tag: b.tag, band: b} : null;
  };
  const markieren = z => {
    if (p.markiert) { const m = p.markiert; if (m.el) Object.assign(m.el.style, {borderStyle: 'dashed', borderColor: '#4A4C53', background: '', scale: ''}); if (m.row) { m.row.style.boxShadow = ''; m.row.style.background = ''; } if (m.ruhe) m.ruhe.style.opacity = ''; }
    p.markiert = null; if (!z) return;
    if (z.zone) { Object.assign(z.el.style, {borderStyle: 'solid', borderColor: z.zone === 'loeschen' ? '#FF5A4E' : acc(), background: z.zone === 'loeschen' ? 'rgba(255,90,78,.12)' : 'rgba(255,255,255,.06)', scale: '1.03'}); p.markiert = {el: z.el}; return; }
    const r0 = z.band.rows[0]; r0.style.boxShadow = `inset 3px 0 0 ${acc()}`; r0.style.background = 'rgba(255,255,255,.04)';
    p.markiert = {row: r0};
    const rs = z.band.rows.filter(r => r !== p.row); if (rs.length === 1 && ruhe(rs[0])) { rs[0].children[2].style.opacity = '.35'; p.markiert.ruhe = rs[0].children[2]; }
  };
  const platzMachen = z => {
    let gap = null;
    if (z && z.tag) { const rs = z.band.rows.filter(r => r !== p.row); if (!(rs.length === 1 && ruhe(rs[0]))) gap = p.order.indexOf(rs[rs.length - 1]); }
    p.order.forEach((r, i) => {
      if (r === p.row) return; let v = 0;
      if (!p.bleibt && i > p.s) v -= p.h;
      if (gap !== null && i > gap) v += p.h;
      r.style.translate = v ? `0 ${v}px` : '';
    });
    if (p.platz) p.platz.style.translate = gap !== null && p.s > gap ? `0 ${p.h}px` : '';
  };
  const bewegen = e => {
    const dy = e.clientY - p.y0, dx = (e.clientX - p.x0) * .15;
    p.row.style.translate = `${dx}px ${dy}px`;
    const z = ziel(e), key = z ? (z.zone || z.tag) : '';
    if (key !== p.key) { p.key = key; markieren(z); platzMachen(z); p.z = z; if (z && navigator.vibrate) try { navigator.vibrate(4); } catch (er) {} }
    p.row.style.opacity = z && z.zone === 'loeschen' ? '.8' : '';
  };
  const aufraeumen = () => { markieren(null); if (p.platz) p.platz.remove(); if (p.ab) p.ab.weg(); (p.ov || []).forEach(([x, o]) => { x.style.overflow = o; }); };
  const abbrechen = () => {
    const r = p.row;
    aufraeumen();
    p.order.forEach(x => { if (x !== r) x.style.translate = ''; });
    w.setTimeout(() => p.order.forEach(x => { if (x !== r) x.style.transition = ''; }), 260);
    r.style.transition = `translate .3s ${K.inaus}`; r.style.translate = '';
    if (!rm()) r.animate([{scale: 1.03}, {scale: 1}], {duration: 300, easing: K.inaus, fill: 'forwards'});
    w.setTimeout(() => senken(r), rm() ? 0 : 320);
  };
  const ablegen = () => {
    const z = p.z, r = p.row;
    if (!z) return abbrechen();
    aufraeumen();
    p.order.forEach(x => { x.style.transition = 'none'; });
    if (z.zone) {
      aendern(d, W, ctx, r, z.zone, null, true);
      r.__bwGehoben = false;
    } else {
      aendern(d, W, ctx, r, 'move', z.tag, true);
      w.setTimeout(() => { senken(r); ctx.speichern(zustand(d, W)); }, rm() ? 0 : 320);
    }
    [...W.box.children].forEach(x => { if (x !== r) x.style.transition = ''; });
  };
  d.addEventListener('pointerdown', e => {
    if (e.button > 0 || p) return;
    const row = e.target.closest && e.target.closest('a');
    if (!istZeile(row) || row.parentElement !== W.box || ruhe(row)) return;
    p = {row, x0: e.clientX, y0: e.clientY, maus: e.pointerType === 'mouse', gehoben: false, zieht: false};
    const q = p; p.t = w.setTimeout(() => { if (p === q && !q.gehoben) heben(q); }, 380);
  }, true);
  d.addEventListener('pointermove', e => {
    if (!p) return;
    const dist = Math.hypot(e.clientX - p.x0, e.clientY - p.y0);
    if (!p.gehoben) {
      if (p.maus && dist > 6) { w.clearTimeout(p.t); heben(p); starten(); bewegen(e); }
      else if (dist > 8) { w.clearTimeout(p.t); p = null; }
      return;
    }
    if (!p.zieht) { if (dist > 6) starten(); else return; }
    e.preventDefault(); bewegen(e);
  }, true);
  d.addEventListener('pointerup', e => {
    if (!p) return; w.clearTimeout(p.t);
    const q = p;
    if (q.zieht) { ablegen(); p = null; return; }
    if (q.gehoben) { d.__bwKlickWeg = Date.now(); const r = q.row.getBoundingClientRect(); senken(q.row); p = null; ctx.halten({id: q.row.dataset.bwId, tag: (gruppen(W).find(g => g.rows.includes(q.row)) || {}).tag, text: textVon(q.row), rect: r, punkt: {x: e.clientX, y: e.clientY}}); return; }
    p = null;
  }, true);
  d.addEventListener('pointercancel', () => { if (!p) return; w.clearTimeout(p.t); if (p.zieht) abbrechen(); else if (p.gehoben) senken(p.row); p = null; }, true);
  d.addEventListener('touchmove', e => { if (p && p.gehoben) e.preventDefault(); }, {passive: false});
  d.addEventListener('contextmenu', e => { if (p) e.preventDefault(); });
}

/* Einträge (EI-4): Zeile löschen, Rückgängig */
BW.eintragLoeschen = el => {
  const row = el.closest('div[style*="min-height:60px"]'); if (!row) return false;
  const box = row.parentElement, d = row.ownerDocument;
  [...box.children].forEach((x, i) => { if (!x.dataset.bwId) x.dataset.bwId = 'e' + i; });
  const vorher = box.innerHTML, name = (row.querySelector('span span') || row).textContent.split(',')[0].trim();
  BW.umordnen(box, () => row.remove());
  BW.rueckgaengig(d, `${name} gelöscht.`, () => BW.umordnen(box, () => { box.innerHTML = vorher; }));
  return true;
};
})();
