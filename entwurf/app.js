/* Klickbarer Entwurf: Ablauf zwischen den Canvas-Tafeln (Stand Runde 14, 08.12.2026 nachts).
   Jeder Bildschirm ist eine Tafel aus dem Canvas (s/<ID>.html). Diese Datei legt fest,
   welche Stelle wohin führt. Alle Werte sind Beispiele, nichts geht an intervals.icu. */
(() => {
'use strict';
const D = window.ENTWURF, S = D.screens;
const has = id => Object.prototype.hasOwnProperty.call(S, id);
const BW = window.BW;
const RM = () => BW.rm();

/* ---------- Zustand ---------- */
const NEU = () => ({v:'E', abo:'plus', checkin:false, krank:false, fieber:false, krankSeen:0, ki:true, rb:true, done:false,
  onb:false, goal:'wk', ps:'triathlon', pz:'wk', ci:'normal', saetze:0, abschnitt:2, tausch:null, ohneUhr:false,
  fuZurueck:false, ciZurueck:null, wk:null, gehalten:null, kaWahl:null, en7:'fuehrung', zielWahl:null, kaFieber:false,
  uebung:0, verletzt:false, kaArt:null, rm:false, sports:[], uhr:null, jahr:null, geschlecht:null, std:null, tage:null, mitKraft:true, mitAusdauer:true});
let st = NEU();
let hist = [], pos = [], cur = null, timer = null, storyT = null;

/* ---------- Farben zum Ausprobieren (Entscheidung offen, 7.1) ---------- */
const PAL = {
  gelb:{name:'Gelb',E:{acc:'#FFD60A',g1:'#C9A908',g2:'#8F7806',kor:'#2A2405',txt:'#000000',link:'#FFD60A',z:['#FEB555', '#FE925C', '#FC6969']},G:{acc:'#E2B12A',g1:'#B98F1F',g2:'#8A6B17',kor:'#2A220B',txt:'#000000',link:'#E2B12A',z:['#E78E2D', '#DE6E49', '#CB5564']}},
  kupfer:{name:'Kupfer',E:{acc:'#F09A5A',g1:'#C07B48',g2:'#8A5734',kor:'#2A1A0E',txt:'#000000',link:'#F09A5A',z:['#E87B66', '#D2647C', '#B2548F']},G:{acc:'#B8793F',g1:'#93612F',g2:'#6E4923',kor:'#24170C',txt:'#000000',link:'#D9A06B',z:['#BB5436', '#AA3F51', '#A14175']}},
  blau:{name:'Blau',E:{acc:'#2F5BE8',g1:'#2649BA',g2:'#1C378B',kor:'#0D1838',txt:'#FFFFFF',link:'#86A2FF',z:['#7E56EF', '#A743D2', '#C530A6']},G:{acc:'#3B54B5',g1:'#2F4391',g2:'#23326C',kor:'#0F1635',txt:'#FFFFFF',link:'#8FA0E6',z:['#6F52B9', '#8C46A3', '#A13C83']}},
  gruen:{name:'Grün',E:{acc:'#2EE07A',g1:'#25B362',g2:'#1B8649',kor:'#0E2E1B',txt:'#000000',link:'#2EE07A',z:['#00C6A7', '#14ACB3', '#1394B8']},G:{acc:'#6FBF8A',g1:'#589970',g2:'#437454',kor:'#12261A',txt:'#000000',link:'#8FD3A6',z:['#1DB098', '#1098A0', '#1180A2']}},
  rot:{name:'Rot',E:{acc:'#F0443A',g1:'#C0362E',g2:'#902922',kor:'#2E0F0C',txt:'#000000',link:'#FF7066',z:['#D6286C', '#C434A0', '#A945CC']},G:{acc:'#C8584B',g1:'#A04639',g2:'#78352B',kor:'#2A100D',txt:'#000000',link:'#E58A7E',z:['#B04263', '#9E4182', '#8A49A0']}},
  pink:{name:'Pink',E:{acc:'#FF4F9A',g1:'#CC3F7B',g2:'#99305C',kor:'#2E0E1C',txt:'#000000',link:'#FF4F9A',z:['#D445BE', '#A245D8', '#7758F2']},G:{acc:'#D46A93',g1:'#AA5576',g2:'#7F4058',kor:'#2A1520',txt:'#000000',link:'#E58FB0',z:['#B05DA3', '#8754AB', '#6359B5']}}
};
let pal = 'gelb';
try { const f = localStorage.getItem('mt-farbe'); if (f && PAL[f]) pal = f; } catch (e) {}
const ACC = (v = st.v) => PAL[pal][v === 'G' ? 'G' : 'E'].acc;
const ACC_TXT = (v = st.v) => PAL[pal][v === 'G' ? 'G' : 'E'].txt;
BW.konfig({acc: () => ACC(), v: () => st.v});
function umfaerben(html, v) {
  if (pal === 'gelb') return html;
  for (const f of (v === 'G' ? ['G', 'E'] : ['E', 'G'])) html = umfaerbenEine(html, f);
  return html;
}
/* Eine Fassung umfärben. Eckige Tafeln enthalten auch Honig aus Glas (Rückblick), deshalb beide (E29). */
function umfaerbenEine(html, v) {
  const b = PAL.gelb[v], p = PAL[pal][v], rx = x => new RegExp(x, 'gi');
  html = html.replace(rx('background:\\s*' + b.acc + ';\\s*color:\\s*#000(000)?\\b'), 'background:' + p.acc + ';color:' + p.txt);
  html = html.replace(rx('([^-])color:\\s*' + b.acc), '$1color:' + p.link).replace(rx('stroke="' + b.acc + '"'), 'stroke="' + p.link + '"');
  for (const k of ['acc', 'g1', 'g2', 'kor']) html = html.replace(rx(b[k]), p[k]);
  /* Zonen 3 bis 5 nach Weg B (G25, Runde 17), Punkte und Flächen auch als rgb() (Fund 09.12.: Punkt über Schlaf blieb gelb) */
  b.z.forEach((c, i) => { html = html.replace(rx(c), p.z[i]); });
  const rgbT = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ');
  html = html.replace(rx('rgb\\(' + rgbT(b.acc).replace(/ /g, ' ?') + '\\)'), 'rgb(' + rgbT(p.acc) + ')');
  /* Verläufe in Glas: helle Stufe und halbdurchsichtige Akzentfarbe */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  html = html.replace(rx('#F5D06A'), p.link).replace(rx('rgba\\(245, ?208, ?106'), 'rgba(' + rgb(p.link))
    .replace(rx('rgba\\(226, ?177, ?42'), 'rgba(' + rgb(PAL[pal].G.acc)).replace(rx('rgba\\(255, ?214, ?10'), 'rgba(' + rgb(PAL[pal].E.acc));
  return html;
}

const vn = t => {
  if (!t.includes('*')) return t;
  const a = t.replace('*', st.v); if (has(a)) return a;
  const b = t.replace('*', 'E'); return has(b) ? b : a;
};
const partner = (id, v) => {
  const c = id.replace(/GE[EG]-/, 'GE' + v + '-').replace(/NB[EG]-/, 'NB' + v + '-')
    .replace(/^EX-[EG]/, 'EX-' + v).replace(/([0-9a-z])[EG]$/, '$1' + v);
  return has(c) && S[c].v === v ? c : null;
};

/* ---------- Wurzeln der Bereiche ---------- */
const R = {
  heute() {
    if (st.krank && st.verletzt) return vn('ST-NB*-5v');
    if (st.krank) { if (st.krankSeen++ > 0) return vn('HE-2*'); return st.fieber ? vn('ST-NB*-5b') : vn('ST-NB*-5'); }
    if (!st.checkin) return vn('ST-GE*-0');
    if (st.abo === 'free') return vn('HE-5*');
    if (st.done) return vn('ST-GE*-2');
    if (st.rb && st.v === 'E' && !st.tausch) return 'RB-1-Heute';
    return vn('ST-Q1*');
  },
  training: () => st.abo === 'free' ? vn('KA-0*') : vn('KA-1*'),
  plan: () => st.abo === 'free' ? vn('BS-1*') : vn('ST-GE*-6'),
  fortschritt: () => (st.v === 'E' && (st.pz === 'kraft' || st.goal === 'kraft')) ? 'FO-7E' : vn('ST-NB*-0'),
  verlauf: () => st.v === 'E' ? 'RB-0-Verlauf' : 'ST-NBG-1',
  erholung: () => vn('ER-0*'),
  coach: () => st.ki ? vn('ST-GE*-9') : vn('BS-4*'),
  einst: () => vn('ES-0*'),
  gestern: () => st.v === 'E' ? 'EI-1E' : 'DE-1G',
  planStart() { return st.v === 'G' ? 'PL-1G' : 'PL-0E'; },
  planErgebnis() {
    if (st.v === 'G') return st.pz === 'kraft' ? 'PL-5kG' : 'PL-5G';
    return ({wk:'PL-5E', dist:'PL-5cE', schnell:'PL-5dE', fit:'PL-5eE', kraft:'PL-5kE'})[st.pz] || 'PL-5E';
  },
  zurWoche() {
    if (st.v === 'E' && st.pz !== 'wk') toast('Ab hier zeigt der Entwurf das Beispiel eines Triathleten.');
    if (st.onb) return vn('EN-7*');
    return R.training();
  },
  abo: () => st.abo === 'free' ? vn('ES-6f*') : vn('ES-6*')
};
/* Bereiche der Leiste fangen neu an. Einstellungen nicht: Schließen führt dorthin zurück, wo man herkam. */
const TAB = new Set(['heute','training','plan','fortschritt','verlauf','erholung','coach']);

/* ---------- Regeln: Beschriftung -> Ziel ----------
   'text' = genau diese Beschriftung, '~text' = enthält den Text (auch in umgebenden Karten).
   Ziel: Bildschirm (mit * für eckig oder Glas), '@bereich', 'back', 'toast:…', 'chip', 'switch', 'haken'
   oder eine Funktion, die eines davon zurückgibt. */
const GL = {
  'heute':'@heute', 'training':'@training', 'erholung':'@erholung', 'coach':'@coach',
  'woche':'@training', 'plan':'@plan', 'fortschritt':'@fortschritt', 'verlauf':'@verlauf',
  'einstellungen':'@einst', 'zurück':'back', 'schließen':'schliessen', 'abbrechen':'back', 'verstanden':'back',
  'frag den coach':'@coach', 'liste':'repl:KA-1*', 'monat':'repl:KA-2*', 'schnellaktionen':'KA-8*', 'bereiche':'none'
};
const T_OFFEN = 'Im Entwurf nicht verbunden';
const T_LISTE = 'Gespeichert. Im Entwurf bleibt die Beispielliste.';
/* Einheiten in Woche, Monat und Plan: jede öffnet ihre eigene Tafel */
const TAGE = [
  ['~✓ erledigt', () => st.v === 'E' ? 'EI-1E' : 'DE-1G'], ['~1:08', 'EI-1E'], ['~✓ 45', 'DE-1G'],
  ['~ruhetag', 'toast:Ruhetag. Hier ist nichts geplant.'],
  ['~kraft', 'DE-4*'], ['~ganzkörper', 'DE-4*'],
  ['~3:00', 'EH-3E'], ['~1:15', 'EH-4E'], ['~schwimmen', 'EH-2E'], ['~rad', 'EH-1E'],
  ['~spaziergang', 'EH-1G'], ['~lauf', 'ST-GE*-3'], ['~gehen', 'ST-GE*-3'], ['~steigerungen', 'ST-GE*-3'], ['~test', 'FO-3bE']
];
const HEUTE = [
  ['details', () => radHeute() && st.v === 'E' ? 'EH-1E' : /^Kraft/.test(st.tausch || '') ? 'DE-4*' : st.tausch === 'Ruhetag.' ? 'toast:Heute ist Ruhetag.' : 'ST-GE*-3'], ['anders', 'HE-4*'],
  ['~wochenrückblick', () => { st.rb = false; return '@story'; }],
  ['~wie war es', '@gestern'],
  ['~ansehen', () => st.v === 'G' ? 'toast:Morgen ist Ruhetag.' : 'EH-1E'],
  ['mehr', 'toast:Mehr zur Karte, im Entwurf nicht gestaltet'],
  ['~nach dem marathon', 'DE-2E'], ['~erholung', '@erholung'], ['~woche', '@training'],
  ['~zone 2', 'ST-GE*-3'], ['~zügig', 'ST-GE*-3']
];
const PLAN_KOPF = [['~zielprüfung', 'toast:Erklärung zur Zielprüfung, im Entwurf nicht gestaltet'],
  ['~wann schaffst du es', 'toast:Erklärung der Schätzung, im Entwurf nicht gestaltet'],
  ['~woran du es merkst', 'toast:Erklärung zum Test, im Entwurf nicht gestaltet'],
  ['~phasen', 'toast:Ansicht der Phasen, im Entwurf nicht gestaltet']];
const wahl = (key, werte) => werte.map(([p, w]) => [p, () => { st[key] = w; return 'chip'; }]);
const TAGWAHL = ['mo','di','mi','do','fr','sa','so'].flatMap(t => [[t, 'tag'], [t + ' lang', 'tag']]);
const ZIEL = [['ankommen', el => { zielzeit(el, false); return 'chip'; }], ['zielzeit', el => { zielzeit(el, true); return 'chip'; }]];
const CHECKIN_ENDE = () => { st.checkin = true; if (st.ciZurueck) { st.ciZurueck = null; return '@erholung'; } return '@heute'; };
const PLAN_WEG = () => { while (hist.length > 1 && /^PL-/.test(hist[hist.length - 1])) hist.pop(); };
const TAUSCH = {rad:'Rad, 60 Minuten locker.', schwimmen:'Schwimmen, 45 Minuten locker.', laufen:'Lauf, 25 Minuten locker.', kraft:'Kraft zu Hause, 20 Minuten.'};
const ANMELDEN = () => { st.onb = false; st.checkin = false; return '@heute'; };
const ABMELDEN = () => { hist = []; return 'KO-1E'; };
function pwZeigen(el) {
  const f = el.parentElement && el.parentElement.querySelector('input'); if (!f) return 'none';
  const zu = f.type === 'password'; f.type = zu ? 'text' : 'password';
  el.setAttribute('aria-label', zu ? 'Passwort verbergen' : 'Passwort anzeigen'); el.style.opacity = zu ? '1' : '';
  return 'none';
}
const NUR_HEUTE = 'toast:Der geführte Ablauf ist im Entwurf nur für die Einheit von heute gestaltet.';

const M = {
  /* Einstieg */
  'EN-0E': [['~los geht', () => { st.onb = true; return 'KO-2E'; }],
    ['~mit beispieldaten', () => { st.onb = false; st.checkin = false; return '@heute'; }],
    ['~anmelden', 'KO-1E']],
  /* Anmelden und Konto (7.36, 28.12.): Konto anlegen kommt gleich nach „Los geht’s“ (Noah 28.12.) */
  'KO-1E': [['anmelden', ANMELDEN], ['~mit google anmelden', () => { toast('Mit Google angemeldet (Beispiel)'); return ANMELDEN(); }],
    ['~konto anlegen', 'KO-2E'], ['~passwort vergessen', 'KO-3E'], ['passwort anzeigen', el => pwZeigen(el)], ['passwort verbergen', el => pwZeigen(el)]],
  'KO-2E': [['konto anlegen', () => { toast('Konto angelegt'); st.onb = true; return 'EN-1E'; }],
    ['~mit google weiter', () => { toast('Mit Google verbunden (Beispiel)'); st.onb = true; return 'EN-1E'; }],
    ['~anmelden', 'KO-1E'], ['passwort anzeigen', el => pwZeigen(el)], ['passwort verbergen', el => pwZeigen(el)], ['datenschutzerklärung', 'toast:Text zum Datenschutz folgt']],
  'KO-3E': [['adresse kopieren', 'toast:Adresse kopiert'], ['mail ans team schreiben', 'toast:Öffnet dein Mailprogramm mit der Adresse des Teams']],
  'KO-4*': [['~e-mail und passwort', 'toast:Ändern der E-Mail-Adresse, im Entwurf nicht gestaltet'],
    ['~google', 'toast:Google trennen fragt vorher nach (nicht gestaltet).'], ['passwort ändern', 'toast:Passwort ändern, im Entwurf nicht gestaltet'],
    ['auf diesem gerät abmelden', () => { toast('Abgemeldet'); return ABMELDEN(); }],
    ['auf allen geräten abmelden', () => { toast('Auf allen Geräten abgemeldet'); return ABMELDEN(); }],
    ['konto löschen', 'toast:Fragt vorher nach (nicht gestaltet).']],
  'EN-AE': [['~anmelden', () => { st.onb = false; st.checkin = false; toast('Angemeldet. Der Weg dafür ist noch offen.'); return '@heute'; }]],
  'EN-1E': [...wahl('goal', [['~wettkampf','wk'],['~fitter werden','fit'],['~gesund bleiben','gesund'],['~kraft aufbauen','kraft']]),
    ['weiter', () => pflicht() || (setV(st.goal === 'gesund' ? 'G' : 'E'), 'EN-2*')]],
  'EN-2*': [['ohne uhr', el => { st.ohneUhr = true; st.uhr = null; return chip(el), 'none'; }],
    ...['garmin','apple watch','coros','polar','andere uhr','app oder radcomputer'].map(x => [x, el => { st.ohneUhr = false; st.uhr = el.textContent.trim(); chip(el); return 'none'; }]),
    ...['laufen','rad','schwimmen','kraft','gehen','wandern','yoga','tennis','ballsport'].map(x => [x, el => { chip(el); sportMerken(el.ownerDocument); return 'none'; }]),
    ['weiter', () => pflicht() || (st.ohneUhr ? 'EN-3o*' : 'EN-3*')]],
  'EN-3*': [['~mit intervals.icu anmelden', () => { toast('Verbunden (Beispiel)'); return 'EN-4*'; }],
    ['später verbinden', 'EN-4*'], ['öffnen', 'toast:Öffnet intervals.icu, im Entwurf nicht verbunden']],
  'EN-3o*': [['weiter', 'EN-4*']],
  'EN-4*': [['weiter', () => pflicht() || (tageMerken(frames[aktiv].contentDocument), 'EN-5*')], ...TAGWAHL,
    ...['mann','frau','divers'].map(x => [x, el => { st.geschlecht = ({mann:'Mann', frau:'Frau', divers:'Divers'})[x]; chip(el); return 'none'; }])],
  'EN-5*': [['~mindestens 18', 'haken'], ['~ich willige ein', 'haken'],
    ['einwilligen und weiter', () => { st.ki = true; return 'EN-5b*'; }],
    ['ohne ki weiter', () => { st.ki = false; return 'EN-5b*'; }],
    ['~datenschutz lesen', 'toast:Text zum Datenschutz folgt'], ['code einlösen', () => R.abo()]],
  'EN-5b*': [['ziel einrichten', () => { st.onb = true; return R.planStart(); }], ['später', 'EN-7*']],
  'EN-6*': [['zu heute', 'EN-7*']],
  'EN-7*': [['~kurz durch die app', () => { st.en7 = 'fuehrung'; return 'chip'; }], ['~direkt starten', () => { st.en7 = 'direkt'; return 'chip'; }],
    ['weiter', () => { st.onb = false; st.checkin = false; st.rb = true;
      if (st.en7 === 'fuehrung') { st.fuZurueck = false; return 'FU-1*'; } return '@heute'; }]],
  /* Führung durch die App: jederzeit mit X beenden */
  'FU-1*': [['weiter', 'repl:FU-2*']], 'FU-2*': [['weiter', 'repl:FU-3*']], 'FU-3*': [['weiter', 'repl:FU-4*']],
  'FU-4*': [['los geht’s', () => fuEnde()]],

  /* Heute und Check-in */
  'ST-GE*-0': [...wahl('ci', [['fit','fit'],['normal','normal'],['müde','müde'],['krank','krank']]),
    ['weiter', () => st.ci === 'krank' ? 'KA-10*' : 'ST-GE*-1'],
    ['überspringen', CHECKIN_ENDE], ['~deine nacht', 'EX-*1']],
  'ST-GE*-1': [['passt so', () => { if (st.kaWahl && TAUSCH[st.kaWahl]) { st.tausch = TAUSCH[st.kaWahl]; toast('Für heute übernommen'); } st.kaWahl = null; return CHECKIN_ENDE(); }],
    ['überspringen', CHECKIN_ENDE], ...['rad','schwimmen','ruhetag','laufen','kraft'].map(x => [x, () => { st.kaWahl = x; return 'chip'; }])],
  'ST-Q1*': HEUTE, 'HK-1*': HEUTE, 'RB-1-Heute': HEUTE,
  'HE-5*': [['plus ansehen', () => R.abo()], ...HEUTE],
  'KA-0*': [['plus ansehen', () => R.abo()], ...TAGE],
  'HE-4*': [...[['~rad, 60','rad'],['~schwimmen, 45','schwimmen'],['~lauf, 20','laufen'],['~kraft zu hause, 20','kraft'],['~ruhetag','ruhetag']].map(([p, w]) => [p, () => { st.kaWahl = w; return 'chip'; }]),
    ['übernehmen', () => { const w = st.kaWahl || (st.v === 'E' ? 'rad' : 'laufen'); st.kaWahl = null;
      if (w === 'ruhetag') { st.tausch = 'Ruhetag.'; toast('Heute Ruhetag. Der Plan bleibt.'); }
      else { st.tausch = TAUSCH[w]; toast('Für heute übernommen'); }
      return '@heute'; }],
    ['beim plan bleiben', 'back']],
  'ST-GE*-2': [['~morgen', () => st.v === 'G' ? 'toast:Morgen ist Ruhetag.' : 'EH-1E'], ['~puls im verlauf', 'DE-1*'],
    ['~angeben', 'toast:Hier erscheint der Regler von 0 bis 10.']],
  'ST-GE*-3': [['~warum heute', 'HE-3*'], ['starten', () => { st.abschnitt = 1; return 'TR-2*'; }]],
  'EH-1E': [['starten', () => radHeute() ? (st.abschnitt = 1, 'TR-2E') : NUR_HEUTE]], 'EH-2E': [['starten', NUR_HEUTE]],
  'EH-3E': [['starten', NUR_HEUTE], ['~verpflegung', 'WZ-1E']], 'EH-4E': [['starten', NUR_HEUTE], ['~verpflegung', 'WZ-1E']],
  'EH-1G': [['starten', NUR_HEUTE]],
  'HE-1*': [['~rumpf', 'DE-4*'], ['~kraft zu hause', 'DE-4*'], ['~dehnen', 'toast:Dehnen, im Entwurf nicht gestaltet'],
    ['nein danke', 'toast:Ausgeblendet']],
  'HE-2*': [['noch krank', 'toast:Gute Besserung. Die App fragt morgen wieder.'],
    ['wieder gesund', () => { st.krank = false; st.fieber = false; toast('Schön, dass du wieder fit bist.'); return '@heute'; }]],
  'ST-NB*-5': [['wieder gesund', () => { st.krank = false; st.fieber = false; return '@heute'; }]],
  'ST-NB*-5b': [['wieder gesund', () => { st.krank = false; st.fieber = false; return '@heute'; }]],
  'ST-NB*-5v': [['wieder fit', () => { st.krank = false; st.verletzt = false; toast('Schön, dass es wieder geht.'); return '@heute'; }]],
  'ST-NB*-6': [['eintragen', 'KA-9*'], ['uhr verbinden', 'ES-2*']],
  'ST-NB*-8': [['erneut versuchen', 'toast:Lädt neu …'], ['verbindungen prüfen', 'ES-2*']],
  'TR-2*': [['pause', el => { el.textContent = 'Weiter'; return 'toast:Pausiert'; }],
    ['weiter', el => { el.textContent = 'Pause'; return 'toast:Weiter geht’s'; }],
    ['nächster abschnitt', () => { if (st.abschnitt === 1) { st.abschnitt = 2; show(cur); return 'none'; }
      if (st.abschnitt < 3) { st.abschnitt = 3; abschnitt3(); return 'none'; } return trFertig(); }],
    ['fertig', () => trFertig()]],

  /* Training */
  'KA-1*': [['~nächste woche', 'toast:Die nächste Woche klappt auf. Im Entwurf nicht gestaltet.'], ['~passt die woche noch', 'KA-5*'], ...TAGE],
  'KA-2*': [['voriger monat', 'toast:' + T_OFFEN], ['nächster monat', 'toast:' + T_OFFEN], ...TAGE],
  'KA-3*': [['~nächste woche', 'toast:Die nächste Woche klappt auf. Im Entwurf nicht gestaltet.'], ...TAGE],
  'KA-4*': [['~passt die woche noch', 'KA-5*'], ['rückgängig', () => { toast('Rückgängig gemacht'); return 'repl:KA-1*'; }], ...TAGE],
  'KA-5*': [['vorschlag übernehmen', () => { toast('Übernommen'); return '@training'; }],
    ['so lassen', '@training'], ['gut', '@training'], ...TAGE],
  'KA-6*': [['einheit ansehen', () => st.gehalten ? einheitVon(st.gehalten.text) : 'ST-GE*-3'],
    ['~mit einem anderen tag tauschen', 'toast:Wähl oben einen Tag zum Tauschen.'],
    ['~in die nächste woche', () => ausWoche('naechste') || (toast('In die nächste Woche gelegt'), 'repl:KA-4*')],
    ['einheit löschen', () => ausWoche('loeschen') || 'KA-7*'],
    ...['mo','di','mi','do','fr','sa','so'].map(t => [t, () => ausWoche('move', t) || (toast('Auf ' + WT[t] + ' gelegt'), 'repl:KA-4*')]),
    ...TAGE],
  'KA-7*': [['löschen', () => { toast('Einheit gelöscht'); return '@training'; }]],
  'KA-8*': [['einheit eintragen', 'repl:KA-9*'], ['krank oder pause eintragen', 'repl:KA-10*'], ['wettkampf eintragen', 'repl:KA-11*'], ...TAGE],
  'KA-9*': [['andere', 'repl:KA-9b*'], ['speichern', () => pflicht() || (toast(T_LISTE), 'repl:EI-4*')]],
  'KA-9b*': [['übernehmen', 'repl:KA-9*'], ['speichern', () => { toast(T_LISTE); return 'repl:EI-4*'; }]],
  'KA-10*': [['~pause', 'repl:KA-10b*'], ['~krank, nur', () => { st.kaArt = 'krank'; return 'chip'; }], ['~krank, auch', () => { st.kaArt = 'fieber'; return 'chip'; }],
    ['verletzt', () => { st.kaArt = 'verletzt'; return 'chip'; }],
    ['eintragen', () => { if (!st.kaArt) return pflicht(true);
      st.krank = true; st.fieber = st.kaArt === 'fieber'; st.verletzt = st.kaArt === 'verletzt'; st.kaArt = null; st.krankSeen = 0; st.checkin = true; return '@heute'; }]],
  'KA-10b*': [['~krank, nur', () => { st.kaArt = 'krank'; return 'repl:KA-10*'; }], ['~krank, auch', () => { st.kaArt = 'fieber'; return 'repl:KA-10*'; }],
    ['verletzt', () => { st.kaArt = 'verletzt'; return 'repl:KA-10*'; }],
    ['eintragen', () => { toast('Pause eingetragen'); return '@heute'; }]],
  'KA-11*': [['~auf den wettkampf hin trainieren', () => { setV('E'); st.onb = false; return 'PL-0E'; }], ...ZIEL,
    ['eintragen', () => {
      if (hist.length > 1 && /^PL-/.test(hist[hist.length - 2])) { toast('Wettkampf eingetragen'); return 'back'; }
      toast(T_LISTE); return st.v === 'E' ? 'repl:WZ-2E' : 'back'; }]],
  'KA-12*': [['löschen', () => { toast('Plan gelöscht (im Entwurf nur zum Ansehen)'); return '@training'; }], ...PLAN_KOPF],
  'ST-GE*-6': [['plan ändern', () => { st.onb = false; return R.planStart(); }], ['plan löschen', 'KA-12*'], ...PLAN_KOPF, ...TAGE],
  'TR-1*': [...PLAN_KOPF, ['~kraft', 'DE-4*'], ['~stabi', 'DE-4*'], ['~gleichgewicht', 'DE-4*'],
    ['~beweglichkeit', 'toast:Beweglichkeit, im Entwurf nicht gestaltet']],
  'BS-1*': [['plus ansehen', () => R.abo()]],
  'BS-2*': [['plan neu erstellen', 'toast:Wieder möglich ab Donnerstag.'], ...PLAN_KOPF],
  'BS-4*': [['~ich willige', 'haken'], ['~mindestens 18', 'haken'], ['zustimmen', () => { st.ki = true; return 'repl:ST-GE*-9'; }], ['nicht jetzt', '@heute']],

  /* Plan erstellen */
  'PL-0E': [...wahl('ps', [['laufen','laufen'],['rad','rad'],['schwimmen','schwimmen'],['triathlon','triathlon'],['kraft','kraft']]),
    ['weiter', () => pflicht() || (st.ps === 'kraft' ? (st.pz = 'kraft', 'PL-K1E') : 'PL-1E')]],
  'PL-1E': [...wahl('pz', [['~ein wettkampf','wk'],['~eine distanz','dist'],['~schneller werden','schnell'],['~einfach fitter','fit']]),
    ['weiter', () => pflicht() || ({wk: ({rad:'PL-1dE', schwimmen:'PL-1eE'})[st.ps] || 'PL-1bE', dist:'PL-1cE', schnell:'PL-1gE', fit:'PL-2E'})[st.pz] || 'PL-1bE']],
  'PL-1G': [['weiter', () => { st.pz = 'gesund'; return 'PL-2G'; }]],
  'PL-1bE': [['weiter', 'PL-2E'], ['~noch einen wettkampf', 'KA-11E'], ...ZIEL],
  'PL-1cE': [['weiter', 'PL-2E']], 'PL-1fE': [['weiter', 'PL-2E']], 'PL-1gE': [['weiter', 'PL-2E']],
  'PL-1dE': [['weiter', 'PL-2E'], ['~noch einen wettkampf', 'KA-11E'], ...ZIEL],
  'PL-1eE': [['weiter', 'PL-2E'], ['~noch einen wettkampf', 'KA-11E'], ...ZIEL],
  'PL-2*': [['weiter', () => pflicht() || 'PL-3*'], ['ändern', 'ES-1*']],
  'PL-3*': [['kraft einplanen', () => { st.mitKraft = true; return 'PL-4*'; }], ['ohne kraft planen', () => { st.mitKraft = false; return 'PL-4*'; }]],
  'PL-K1*': [['weiter', () => pflicht() || 'PL-K2*']], 'PL-K2*': [['weiter', () => pflicht() || 'PL-K3*']], 'PL-K3*': [['weiter', () => pflicht() || 'PL-K4*'], ['ändern', 'ES-1*']],
  'PL-K4*': [['ausdauer einplanen', () => { st.pz = 'kraft'; st.mitAusdauer = true; return 'PL-4*'; }], ['ohne ausdauer planen', () => { st.pz = 'kraft'; st.mitAusdauer = false; return 'PL-4*'; }]],
  'PL-5*': [['zur woche', () => '@zurWoche'], ...PLAN_KOPF, ...TAGE], 'PL-5cE': [['zur woche', () => '@zurWoche'], ...PLAN_KOPF, ...TAGE],
  'PL-5dE': [['zur woche', () => '@zurWoche'], ...PLAN_KOPF, ...TAGE], 'PL-5eE': [['zur woche', () => '@zurWoche'], ...PLAN_KOPF, ...TAGE],
  'PL-5k*': [['zur woche', () => '@zurWoche'], ...PLAN_KOPF, ...TAGE],
  'PL-5bE': [['zur woche', () => '@zurWoche'], ['~so machst du den test', 'FO-3bE'], ['test heute machen', 'FO-3bE'], ...TAGE],
  'PL-6*': [['vorschläge übernehmen', () => { toast('Übernommen'); return '@training'; }], ['nein danke', 'back']],

  /* Einheiten */
  'DE-1*': [['~tag hinzufügen', 'toast:Tags ändern, im Entwurf nicht gestaltet'], ['~karte der strecke', 'toast:Karte groß, im Entwurf nicht gestaltet'],
    ['~wie anstrengend', 'toast:Hier erscheint der Regler zum Ändern.'], ['~alle', 'toast:' + T_OFFEN]],
  'DE-2E': [['~tag hinzufügen', 'toast:Tags ändern, im Entwurf nicht gestaltet'], ['~erholung nach dem wettkampf', 'HK-1E'],
    ['zeit oder strecke ändern', 'toast:' + T_OFFEN], ['~karte der strecke', 'toast:Karte groß, im Entwurf nicht gestaltet'],
    ['~wie anstrengend', 'toast:Hier erscheint der Regler zum Ändern.'], ['~alle', 'toast:' + T_OFFEN]],
  'DE-3*': [['~rad ', 'DE-3b*'], ['~schwimmen', () => st.v === 'E' ? 'EI-1E' : 'toast:' + T_OFFEN], ['~laufen', 'DE-1*'],
    ['~tag hinzufügen', 'toast:Tags ändern, im Entwurf nicht gestaltet'], ['~wie anstrengend', 'toast:Hier erscheint der Regler zum Ändern.'],
    ['~zeiten ändern', 'toast:' + T_OFFEN]],
  'DE-3b*': [['~zurück zum triathlon', 'back'], ['~karte der strecke', 'toast:Karte groß, im Entwurf nicht gestaltet'], ['~alle', 'toast:' + T_OFFEN]],
  'DE-4*': [['starten', () => { st.saetze = 0; st.uebung = 0; return 'DE-4b*'; }]],
  'DE-4b*': [['satz geschafft', () => { st.saetze++; return 'repl:DE-4c*'; }], ['~anders gemacht', 'toast:Wiederholungen und Gewicht ändern'],
    ['~figur', 'toast:Video zur Übung, im Entwurf nicht verbunden. Die Figur zeigt im Entwurf immer den Liegestütz.']],
  'DE-4c*': [['weiter', () => naechsterSatz()], ['pause überspringen', () => naechsterSatz()]],
  'EI-1E': [['zu leicht', 'chip'], ['passend', 'chip'], ['zu schwer', 'chip'], ['~angeben', 'toast:Hier erscheint der Regler von 0 bis 10.']],
  'EI-2*': [['von der ki bewerten lassen', 'toast:Die KI bewertet die Einheit. Das dauert ein paar Sekunden.']],
  'EI-3E': [['ja, triathlon', 'repl:DE-3E'], ['nein, einzeln', 'back']],
  'EI-4*': [['löschen', el => BW.eintragLoeschen(el) ? 'none' : 'toast:Eintrag gelöscht'], ['einheit eintragen', 'KA-9*']],

  /* Verlauf und Fortschritt */
  'RB-0-Verlauf': [['~woche 48', () => '@story'], ['~november', 'toast:Monatsrückblick noch offen'],
    ['~oktober', 'toast:Monatsrückblick noch offen'], ['alle', 'chip'], ['laufen', 'VE-1E'], ['rad', 'VE-1E'],
    ['schwimmen', 'VE-1E'], ['kraft', 'VE-1E'], ['~schwimmen, technik', 'EI-1E'], ['~lauf, lang', 'DE-1E'],
    ['~intervalle', 'DE-1E'], ['~rad, locker', 'EI-2E'], ['~kraft, ganzkörper', 'toast:Krafteinheit erledigt, im Entwurf nicht gestaltet']],
  'ST-NBE-1': [['alle', 'chip'], ['laufen', 'VE-1E'], ['rad', 'VE-1E'], ['schwimmen', 'VE-1E'], ['kraft', 'VE-1E'],
    ['~schwimmen, technik', 'EI-1E'], ['~lauf, lang', 'DE-1E'], ['~intervalle', 'DE-1E'], ['~rad, locker', 'EI-2E'],
    ['~kraft, ganzkörper', 'toast:Krafteinheit erledigt, im Entwurf nicht gestaltet']],
  'ST-NBG-1': [['~woche 48', () => '@story'], ['alle', 'chip'], ['laufen', 'VE-1G'], ['gehen', 'VE-1G'], ['kraft', 'VE-1G'],
    ['~spaziergang', 'DE-1G'], ['~zügig gehen', 'DE-1G'], ['~lauf, locker', 'EI-2G'],
    ['~kraft zu hause', 'toast:Krafteinheit erledigt, im Entwurf nicht gestaltet']],
  'VE-1*': [['alle', 'back'], ['~intervalle', 'DE-1E'], ['~spaziergang', 'DE-1G']],
  'ST-NBE-0': [['~bestzeiten', 'FO-1E'], ['~zonen', 'ZO-1E'], ['~geschätzte zeiten', 'FO-2E'], ['~stunden pro woche', 'FO-5E']],
  'ST-NBG-0': [['~rekorde', 'FO-1G'], ['~ruhepuls', 'FO-6G'], ['~bewegung pro woche', 'FO-4G'], ['~diese woche', 'FO-2G']],
  'FO-1E': [['laufen', 'none'], ['rad', 'repl:FO-1bE'], ['schwimmen', 'repl:FO-1cE']],
  'FO-1bE': [['laufen', 'repl:FO-1E'], ['rad', 'none'], ['schwimmen', 'repl:FO-1cE']],
  'FO-1cE': [['laufen', 'repl:FO-1E'], ['rad', 'repl:FO-1bE'], ['schwimmen', 'none']],
  'FO-1G': [['laufen', 'none'], ['gehen', 'repl:FO-1bG']], 'FO-1bG': [['laufen', 'repl:FO-1G'], ['gehen', 'none']],
  'FO-3E': [['~so geht der test', 'FO-3bE'], ['werte ändern', 'toast:' + T_OFFEN]], 'FO-3G': [['werte ändern', 'toast:' + T_OFFEN]],
  'FO-3bE': [['test in den plan legen', () => { toast('Test für Dienstag eingeplant'); return 'back'; }]],
  'ZO-1E': [['zonen erklärt', 'EX-E4']],

  /* Erholung */
  'ER-0*': [['~dein check-in', () => { st.checkin = false; st.ciZurueck = 'erholung'; return vn('ST-GE*-0'); }],
    ['~erholung 71', 'EX-*1'], ['~herzvariabilität', 'EX-*2'], ['~62 ms', 'EX-*2'], ['~ruhepuls', 'EX-*3'], ['~schlaf', 'EX-*5'],
    ['~belastung', 'toast:Erklärung zur Belastung, im Entwurf nicht gestaltet'], ['~krank oder pause eintragen', 'KA-10*']],
  'EX-E0': [['~erholung 71', 'EX-E1'], ['~dein check-in', () => { st.checkin = false; st.ciZurueck = 'erholung'; return vn('ST-GE*-0'); }]],
  'ER-1*': [['krank oder pause eintragen', 'KA-10*']],

  /* Coach: Vorschläge und eigene Fragen bleiben im selben Gespräch */
  'ST-GE*-9': [['~für heute übernehmen', () => uebernehmen()],
    ['neues gespräch', () => { neuesGespraech(); return 'none'; }],
    ['was mache ich morgen?', el => coachFrage(el.innerText)], ['knie tut weh', el => coachFrage(el.innerText)],
    ['lieber rad heute?', el => coachFrage(el.innerText)], ['lieber laufen heute?', el => coachFrage(el.innerText)],
    ['~essen vor dem', el => coachFrage(el.innerText)], ['senden', () => coachFrage(null)],
    ['nein', 'toast:Nicht eingetragen'], ['eintragen', 'toast:Verletzung eingetragen: Knie, seit heute']],
  'CO-1*': [['~für heute übernehmen', () => uebernehmen()],
    ['neues gespräch', 'repl:ST-GE*-9'], ['senden', 'toast:Im Entwurf antwortet hier noch keine KI.']],
  'CO-2*': [['eintragen', () => { st.krank = true; st.fieber = false; st.krankSeen = 0; st.checkin = true; return '@heute'; }],
    ['nein', 'toast:Nicht eingetragen'], ['neues gespräch', 'repl:ST-GE*-9'], ['senden', 'toast:Im Entwurf antwortet hier noch keine KI.']],

  /* Einstellungen */
  'ES-0*': [['~anmeldung', 'KO-4*'], ['~über dich', 'ES-1*'], ['~ziel und sportarten', 'ES-9*'],
    ['~garmin', 'ES-2*'], ['~apple health', 'ES-2*'], ['~einheiten der app auf die uhr', 'switch'], ['~check-in am morgen', 'switch'],
    ['~animationen reduzieren', el => { schalter(el); const s = el.getAttribute('role') === 'switch' ? el : el.querySelector('[role=switch]'); BW.setRm(s && s.getAttribute('aria-checked') === 'true'); return 'none'; }], ['~einwilligung', 'ES-5*'], ['~code einlösen', () => R.abo()], ['~abo', () => R.abo()],
    ['~sicherung', 'ES-3*'], ['~deine daten', 'ES-4*'], ['~feedback geben', 'ES-7*'], ['~hilfe und begriffe', 'ES-8*'],
    ['~datenschutz und impressum', 'toast:Texte folgen']],
  'ES-1*': [['speichern', () => { toast('Gespeichert'); return 'back'; }], ...TAGWAHL],
  'ES-9*': [...[['~wettkampf','wk'],['~fitter werden','fit'],['~gesund bleiben','gesund'],['~kraft aufbauen','kraft']].map(([p, w]) => [p, () => { st.zielWahl = w; return 'chip'; }]),
    ['speichern', () => {
      const w = st.zielWahl; st.zielWahl = null;
      if (!w || w === st.goal) { toast('Gespeichert'); return 'back'; }
      st.goal = w; const v = w === 'gesund' ? 'G' : 'E';
      toast('Gespeichert. Die KI erstellt deinen Plan neu.');
      if (v !== st.v) { setV(v); hist = []; return '@einst'; }
      return 'back'; }]],
  'ES-2*': [['trennen', 'toast:Trennen fragt vorher nach (nicht gestaltet).'], ['~einheiten der app auf die uhr', 'switch'],
    ...['~apple health','~garmin','~coros','~polar','~whoop','~oura','~andere über intervals.icu'].map(x => [x, 'toast:Anbindung noch offen'])],
  'ES-3*': [['jetzt sichern', 'toast:Gesichert'], ['~automatisch sichern', 'switch'], ['sicherung löschen', 'toast:Fragt vorher nach (nicht gestaltet).']],
  'ES-4*': [['alle daten löschen', 'ES-4b*'], ['~meine daten herunterladen', 'toast:Die Datei wird erstellt.']],
  'ES-4b*': [['löschen', () => { neuStart(); return 'none'; }], ['~meine daten herunterladen', 'toast:Die Datei wird erstellt.']],
  'ES-5*': [['einwilligung widerrufen', () => { st.ki = false; toast('Einwilligung widerrufen. Der Coach fragt jetzt danach.'); return 'back'; }],
    ['datenschutz lesen', 'toast:Text zum Datenschutz folgt']],
  'ES-6*': [['einlösen', el => feldLeer(el) ? 'toast:Gib zuerst einen Code ein.' : 'toast:Code eingelöst (Beispiel)'], ['abo ändern', 'toast:Abo-Auswahl noch offen'],
    ['abo kündigen', 'toast:Kündigen ist noch offen']],
  'ES-6f*': [['plus wählen', 'toast:Abo-Auswahl noch offen'], ['einlösen', el => feldLeer(el) ? 'toast:Gib zuerst einen Code ein.' : 'toast:Code eingelöst (Beispiel)']],
  'ES-7*': [['senden', () => { toast('Danke für dein Feedback'); return 'back'; }]],
  'ES-8*': [['~begriffe erklärt', 'WZ-4*'], ['~führung durch die app', () => { st.fuZurueck = true; return 'FU-1*'; }],
    ['~anleitung für die testphase', 'toast:' + T_OFFEN], ['datenschutz', 'toast:Text folgt'], ['impressum', 'toast:Text folgt'], ['~lizenzen', 'toast:Liste der Lizenzen folgt']],

  /* Werkzeuge */
  'WZ-2E': [['wettkampf eintragen', 'KA-11E'], ['~ironman frankfurt', 'WZ-3E'],
    ['~halbmarathon freiburg', () => { st.wk = ['Halbmarathon Freiburg.', '28.03.2027, Laufen, Priorität B']; return 'WZ-3bE'; }],
    ['~silvesterlauf', () => { st.wk = ['Silvesterlauf Heilbronn.', '31.12.2026, Laufen, 10 km, C Test']; return 'WZ-3bE'; }],
    ['~frankfurt marathon', 'toast:Vergangener Wettkampf']],
  'WZ-3E': [['wettkampf bearbeiten', 'KA-11E'], ['neu suchen', 'toast:Die KI sucht neu.']],
  'WZ-3bE': [['infos suchen', 'toast:Die KI sucht. Das dauert ein paar Sekunden.']],
  'WZ-5*': [['auf sonntag legen', 'KA-4*']],

  /* Rückblick */
  'RB-C4-Teilen-Auswahl': [['seite wählen', 'toast:Wähl zuerst eine Seite.'], ['~seite teilen', () => { toast('Hier öffnet sich das Teilen-Menü des Handys.'); return 'back'; }],
    ['~seiten teilen', () => { toast('Hier öffnet sich das Teilen-Menü des Handys.'); return 'back'; }]],
  'LG-1-Home': [['~l1', 'LG-2-Start-eckig'], ['~l2', 'LG-2-Start-eckig'], ['~l7', 'LG-2-Start-eckig']]
};
const WT = {mo:'Montag', di:'Dienstag', mi:'Mittwoch', do:'Donnerstag', fr:'Freitag', sa:'Samstag', so:'Sonntag'};
const MAP = {};
const nk = p => p.toLowerCase().replace(/ß/g, 'ss');
for (const k of Object.keys(GL)) { const n = nk(k); if (n !== k) GL[n] = GL[k]; }
for (const [k, r0] of Object.entries(M)) {
  const r = r0.map(([p, a]) => [nk(p), a]);
  if (k.includes('*')) { MAP[k.replace('*', 'E')] = r; MAP[k.replace('*', 'G')] = r; } else MAP[k] = r;
}
const STORY = {E:['RB-A1-Plakat-Summe','RB-A2-Plakat-Kalender','RB-A2c-Plakat-Strecke','RB-A3-Plakat-Bestzeit'],
  G:['RB-G1-Glas-Gesund','RB-G2-Glas-Uebersicht']};
const istStory = id => /^RB-[ABCG]/.test(id) && id !== 'RB-C4-Teilen-Auswahl';
const LANG_DRUECKEN = new Set(['KA-2E','KA-2G','KA-5E','KA-5G','ST-GEE-6','ST-GEG-6']);
const MULTI = new Set(['EN-2E','EN-2G','RB-C4-Teilen-Auswahl','PL-K2E','PL-K2G','ES-9E','ES-9G','KA-9bE','KA-9bG']);

/* Woche (Runde 14): halten, ziehen, ablegen, löschen mit Rückgängig. Änderungen bleiben, solange der Entwurf offen ist. */
function ausWoche(art, tag) {
  const vorher = hist[hist.length - 2];
  if (!st.gehalten || !st.gehalten.id || !/^KA-1/.test(vorher || '')) return null;
  st.ausstehend = {art, id: st.gehalten.id, tag: tag ? tag[0].toUpperCase() + tag[1] : null};
  return 'back';
}
const KI_KARTE = {};
function wocheKontext() {
  const v = st.v;
  return {
    laden: () => st.woche && st.woche[v],
    speichern: z => { st.woche = st.woche || {}; st.woche[v] = z; },
    halten: info => { st.gehalten = {tag: WT[(info.tag || '').toLowerCase()] || '', text: info.text, id: info.id};
      absicht = {art: 'vor', punkt: info.punkt, karte: null}; go(vn('KA-6*')); absicht = null; },
    karte: () => KI_KARTE[v] || null
  };
}
async function kiKarteHolen(v) {
  if (KI_KARTE[v]) return;
  try {
    const d = new DOMParser().parseFromString(umfaerben(await holen('KA-4' + v), v), 'text/html');
    const s = d.querySelector('.scr'); const k = s && [...s.children].find(x => /passt die woche noch/i.test(x.textContent));
    if (k) KI_KARTE[v] = k.outerHTML;
  } catch (e) {}
}
function einheitVon(text) { const t = nk(text || ''); for (const [p, a] of TAGE) if (t.includes(p.slice(1))) return a.startsWith('toast:') ? 'none' : a; return 'ST-GE*-3'; }
function uebernehmen() { st.tausch = st.v === 'E' ? 'Rad, 60 Minuten locker.' : 'Lauf, 25 Minuten locker.'; toast('Für heute übernommen'); return '@heute'; }
function trFertig() { st.done = true; st.abschnitt = 2; toast('Einheit geschafft'); return '@heute'; }
/* Krafteinheit: fünf Übungen mit je drei Sätzen, wie in DE-4E und DE-4G */
const UEBUNGEN = {
  E: [['Kniebeuge mit Kurzhanteln.', 'Füße hüftbreit, Rücken gerade, tief in die Hocke.', 'Wiederholungen', '10'],
      ['Rudern einarmig.', 'Rücken gerade, Ellbogen nah am Körper nach hinten ziehen.', 'Wiederholungen je Seite', '10'],
      ['Liegestütz.', 'Körper gerade, Brust bis kurz über den Boden.', 'Wiederholungen', '8'],
      ['Ausfallschritt rückwärts.', 'Großer Schritt nach hinten, vorderes Knie über dem Fuß.', 'Wiederholungen je Seite', '8'],
      ['Seitstütz.', 'Körper in einer Linie, Hüfte oben halten.', 'Sekunden je Seite', '30']],
  G: [['Kniebeuge.', 'Füße hüftbreit, Rücken gerade, langsam in die Hocke.', 'Wiederholungen', '12'],
      ['Brücke.', 'Auf dem Rücken, Füße aufgestellt, Hüfte anheben.', 'Wiederholungen', '12'],
      ['Liegestütz.', 'Körper gerade, Brust bis kurz über den Boden. Gern an der Wand.', 'Wiederholungen', '8'],
      ['Ausfallschritt rückwärts.', 'Großer Schritt nach hinten, am Stuhl festhalten geht auch.', 'Wiederholungen je Seite', '8'],
      ['Seitstütz.', 'Körper in einer Linie, Hüfte oben halten.', 'Sekunden je Seite', '30']]
};
function naechsterSatz() {
  if (st.saetze >= 3) {
    st.uebung++; st.saetze = 0;
    if (st.uebung >= 5) { st.uebung = 0; toast('Krafteinheit geschafft'); while (hist.length > 1 && /^DE-4/.test(hist[hist.length - 1])) hist.pop(); show(hist[hist.length - 1]); return 'none'; }
  }
  return 'repl:DE-4b*';
}
function kraftAnzeigen(id, d) {
  const u = UEBUNGEN[S[id].v === 'G' ? 'G' : 'E'], i = Math.min(st.uebung, 4), [name, text, art, zahl] = u[i];
  texte(d, [[/Übung \d von 5/, 'Übung ' + (i + 1) + ' von 5']]);
  if (/^DE-4b/.test(id)) {
    const h = d.querySelector('h1'); if (h) { h.textContent = name; const p = h.nextElementSibling; if (p) p.textContent = text; }
    const ps = [...d.querySelectorAll('p')];
    const satz = ps.find(x => x.textContent.trim() === 'Satz'), wdh = ps.find(x => /^Wiederholungen$/.test(x.textContent.trim()));
    if (satz && satz.nextElementSibling) { const n = satz.nextElementSibling.firstChild; if (n && n.nodeType === 3) n.nodeValue = (st.saetze + 1) + ' '; }
    if (wdh) { wdh.textContent = art; if (wdh.nextElementSibling) wdh.nextElementSibling.textContent = zahl; }
    /* Fortschritt der Übungen oben */
    const punkte = [...d.querySelectorAll('span')].filter(x => !x.children.length && !x.textContent.trim() && x.parentElement && x.parentElement.children.length === 5);
    punkte.slice(0, 5).forEach((x, k) => { x.style.background = k < i ? '#FFFFFF' : k === i ? ACC() : '#3A3C42'; });
  }
  if (/^DE-4c/.test(id)) {
    const naechste = st.saetze >= 3 ? u[Math.min(i + 1, 4)] : u[i], satz = st.saetze >= 3 ? 1 : st.saetze + 1;
    const ende = st.saetze >= 3 && i >= 4;
    texte(d, [[/^Liegestütz, Satz \d von 3, 8 Wiederholungen$/, ende ? 'Dehnen, 5 Minuten' : naechste[0].replace(/\.$/, '') + ', Satz ' + satz + ' von 3, ' + naechste[3] + ' ' + naechste[2]]]);
  }
}
function fuEnde() {
  if (st.fuZurueck) { while (hist.length > 1 && /^FU-/.test(hist[hist.length - 1])) hist.pop(); st.fuZurueck = false; show(hist[hist.length - 1], pos[hist.length - 1] || 0); return 'none'; }
  return '@heute';
}

/* ---------- Anzeige ---------- */
const frames = [document.getElementById('fa'), document.getElementById('fb')];
let aktiv = 0;
const cache = new Map();
async function holen(id) {
  if (cache.has(id)) return cache.get(id);
  const r = await fetch('s/' + id + '.html'); const t = await r.text(); cache.set(id, t); return t;
}
function scrollJetzt() { try { return frames[aktiv].contentWindow.scrollY || 0; } catch (e) { return 0; } }
/* Wie ein Bildschirm geöffnet wurde, bestimmt, wie er wieder geht (Runde 14) */
let absicht = null, wie = [];
const RUECK = {vor: 'zurueck', aufklappen: 'zuklappen', overlay: 'overlayZu'};
const gegen = w => w ? Object.assign({}, w, {art: RUECK[w.art] || 'zurueck'}) : {art: 'zurueck'};
function artFuer(o) {
  if (o.art) return {art: o.art};
  const a = absicht;
  if (a && (a.art === 'navtab' || a.art === 'tab')) return Object.assign({}, a);
  if (a && o.replace) return {art: 'ersetzen'};
  if (a) return a.karte ? {art: 'aufklappen', rect: a.karte.rect, rad: a.karte.rad, quelle: a.karte.el, punkt: a.punkt} : {art: 'vor', punkt: a.punkt};
  return {art: o.replace ? 'ersetzen' : 'fade'};
}
function go(id, o = {}) {
  if (!id || id === 'none') return;
  const w = artFuer(o);
  if (hist.length) pos[hist.length - 1] = scrollJetzt();
  if (o.reset) { hist = [id]; pos = [0]; wie = [w]; }
  else if (o.replace && hist.length) { hist[hist.length - 1] = id; pos[hist.length - 1] = 0; w.vorher = wie[hist.length - 1]; wie[hist.length - 1] = w; }
  else { hist.push(id); pos[hist.length - 1] = 0; wie[hist.length - 1] = w; }
  show(id, 0, w);
}
function back() {
  if (hist.length > 1) {
    let w = wie[hist.length - 1];
    if (w && w.art === 'ersetzen' && w.vorher) w = w.vorher;
    hist.pop(); wie.length = hist.length;
    show(hist[hist.length - 1], pos[hist.length - 1] || 0, gegen(w));
  }
  else go(R.heute(), {reset:true});
}
function schliessen() {
  /* X beendet einen ganzen Ablauf (Plan erstellen, Führung, Geschichte), sonst wie Zurück */
  const w = gegen(wie[hist.length - 1]);
  const hin = () => { wie.length = hist.length; return show(hist[hist.length - 1], pos[hist.length - 1] || 0, w); };
  if (/^PL-/.test(cur)) { PLAN_WEG(); if (!hist.length || /^PL-/.test(hist[hist.length - 1])) return go(R.training(), {reset:true}); return hin(); }
  if (/^FU-/.test(cur)) return act(fuEnde());
  if (istStory(cur)) { while (hist.length > 1 && istStory(hist[hist.length - 1])) hist.pop(); if (istStory(hist[hist.length - 1]) || hist[hist.length - 1] === 'RB-1-Heute') return go(R.heute(), {reset:true}); return hin(); }
  back();
}
const ZURUECK = new Set(['zurueck', 'zuklappen', 'overlayZu']);
const signatur = () => { const x = Object.assign({}, st); ['gehalten', 'ausstehend', 'krankSeen', 'woche', 'kaWahl', 'zielWahl'].forEach(k => delete x[k]); return JSON.stringify(x) + pal; };
let ladeNr = 0;
async function show(id, y = 0, w = null) {
  if (!has(id)) { toast('Bildschirm fehlt: ' + id); return; }
  const nr = ++ladeNr; clearTimeout(timer); clearTimeout(storyT);
  w = w || {art: 'fade'};
  /* 10 Umentscheiden: läuft die Bewegung noch, läuft sie einfach rückwärts */
  const L = BW.lauf();
  if (L && !L.beendet && ZURUECK.has(w.art) && L.alt && L.alt.dataset.id === id && L.umkehrbar && !L.umgekehrt) {
    BW.umkehren(); aktiv = frames.indexOf(L.alt); cur = id; nachher(id, L.alt.contentDocument, true); return;
  }
  /* Zurück, bevor der neue Bildschirm überhaupt da war: einfach stehen bleiben */
  if (id === cur && ZURUECK.has(w.art) && !(L && !L.beendet)) return;
  BW.abschliessen();
  const alt = frames[aktiv], neu = frames[1 - aktiv];
  /* Zurück zum Bildschirm, der noch im anderen Rahmen liegt: nicht neu laden */
  if (ZURUECK.has(w.art) && neu.dataset.id === id && neu.dataset.sig === signatur() && neu.contentDocument && neu.contentDocument.__bw) {
    return uebergang(neu, id, y, w, true);
  }
  if (alt.contentDocument && alt.contentDocument.__bwOverlay) { BW.undurchsichtig(alt.contentDocument); neu.classList.remove('sicht'); }
  if (/^KA-1/.test(id)) await kiKarteHolen(S[id].v);
  const html = await holen(id); if (nr !== ladeNr) return;
  neu.onload = () => {
    if (nr !== ladeNr) return;
    neu.dataset.id = id; neu.dataset.sig = signatur();
    verbinden(neu, id);
    if (y) try { neu.contentWindow.scrollTo(0, y); } catch (e) {}
    uebergang(neu, id, y, w, false);
  };
  neu.classList.remove('an', 'sicht');
  neu.srcdoc = umfaerben(html, S[id].v);
}
function uebergang(neu, id, y, w, wieder) {
  const alt = frames[aktiv], ad = alt.contentDocument, nd = neu.contentDocument;
  cur = id;
  let art = w.art;
  const o = {rect: w.rect, rad: w.rad, quelle: w.quelle, punkt: w.punkt, dir: w.dir, labels: w.labels};
  if ((art === 'vor' || art === 'aufklappen') && BW.istOverlay(nd)) { art = w.art = 'overlay'; o.durchsichtig = !/^FU-/.test(id); }
  if (art === 'zuklappen' && !o.rect) art = 'zurueck';
  if (wieder) { if (y) try { neu.contentWindow.scrollTo(0, y); } catch (e) {} melden(id); document.getElementById('ort').textContent = id + ' · ' + S[id].t; }
  else nachLaden(id, nd);
  if (ad && nd && ad !== nd) {
    if (art === 'ersetzen' || art === 'tab') BW.zahlen(ad, nd);
    if (art === 'ersetzen' || art === 'tab' || art === 'overlay') BW.symbole(ad, nd);
    if (art === 'overlayZu') BW.symboleZu(ad, nd);
  }
  const L = BW.wechsel(alt, neu, art, o);
  aktiv = frames.indexOf(neu);
  if (art === 'navtab') BW.leisteVon(nd, w.altIdx);
  if (art === 'tab') BW.tabGleiten(nd, w);
  L.nachher = (ziel, umgekehrt) => { if (!umgekehrt) nachher(id, nd, false); };
  try { history.replaceState(null, '', '#' + id); } catch (e) {}
}
/* Nach dem Ankommen: ausstehende Änderung der Woche zeigen */
function nachher(id, d, umgekehrt) {
  if (/^KA-1/.test(id) && st.ausstehend && d) { const a = st.ausstehend; st.ausstehend = null; if (!umgekehrt) BW.woche.ausfuehren(d, a); }
}
function nachLaden(id, d) {
  if (/^PL-4/.test(id)) timer = setTimeout(() => { if (cur === id) go(R.planErgebnis(), {replace:true}); }, 6500);
  /* Startanimationen (7.27, Runde 16): erster Start etwa 3 s, Alltag etwa 1,1 s, danach kurz stehen lassen */
  if (start.ziel && hist.length === 1 && Object.values(START).some(x => x.E === id || x.G === id)) {
    const dauer = RM() ? 700 : (id === START.besonders.E || id === START.besonders.G ? 3900 : 1900);
    timer = setTimeout(() => { const z = start.ziel; start.ziel = null; start.splash = false; go(typeof z === 'function' ? z() : z, {reset:true}); }, dauer);
  }
  const seq = STORY[st.v === 'G' ? 'G' : 'E'], i = seq.indexOf(id);
  if (i >= 0 && !RM()) storyT = setTimeout(() => storyWeiter(1), 7000);
  anpassen(id, d);
  if (/^KA-1/.test(id)) BW.woche.einrichten(d, wocheKontext());
  document.getElementById('ort').textContent = id + ' · ' + S[id].t;
  melden(id);
}
function melden(id) { if (window.ENTWURF_LOG) window.ENTWURF_LOG.push(id); }

/* Texte im Bildschirm an den Zustand anpassen */
function texte(d, paare, wurzel) {
  const w = d.createTreeWalker(wurzel || d.body, NodeFilter.SHOW_TEXT); const n = [];
  while (w.nextNode()) n.push(w.currentNode);
  for (const t of n) for (const [a, b] of paare) if (typeof a === 'string' ? t.nodeValue.includes(a) : a.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(a, b);
}
function anpassen(id, d) {
  if (!d) return;
  if (/^ST-Q1|^RB-1-Heute/.test(id) && st.tausch) { const h = d.querySelector('h1'); if (h) h.textContent = st.tausch; }
  if (st.tausch) tauschAnpassen(id, d);
  if (/^(ST-Q1|RB-1-Heute|HK-1|HE-5)/.test(id) && !st.ki) d.querySelectorAll('span').forEach(x => { if (x.textContent.trim() === 'KI' && !x.children.length) x.style.display = 'none'; });
  if (/^(ER-0|EX-E0|EX-[EG]\d)/.test(id)) texte(d, [['Normal, gut geschlafen', ({fit:'Fit', normal:'Normal, gut geschlafen', 'müde':'Müde'})[st.ci] || 'Normal, gut geschlafen']]);
  if (/^ES-0/.test(id)) einstellungen(d);
  if (id === 'KO-2E') kontoFelder(d);
  if (/^EN-3[EG]$/.test(id) && st.uhr) uhrText(d);
  if (/^PL-0E/.test(id)) { const w = vorgabeSport(); if (w) { st.ps = w; waehle(d, ({laufen:'Laufen', rad:'Rad', schwimmen:'Schwimmen', triathlon:'Triathlon', kraft:'Kraft'})[w]); } }
  if (/^PL-1E/.test(id)) { beispiele(d); const w = ({wk:'Ein Wettkampf', fit:'Einfach fitter werden'})[st.goal]; if (w) { st.pz = st.goal; waehle(d, w); } }
  if (/^PL-2E/.test(id) && st.ps && st.ps !== 'triathlon') ohneSchwerpunkt(d);
  if (/^PL-(2|K3)/.test(id)) ausEinrichtung(d);
  if (/^PL-5/.test(id) && (!st.mitKraft || !st.mitAusdauer)) ohneTeile(d);
  if (st.ohneUhr) ohneUhrAnpassen(id, d);
  if (AUSWAHL.test(id)) d.querySelectorAll('button').forEach(b => { if (hell(b) && gruppe(b)) haekchen(b, true); });
  if (/^ES-0/.test(id) && st.abo === 'free') texte(d, [[/^Plus$/, 'Free']]);
  if (/^ES-0/.test(id) && BW.rmApp) { const z = [...d.querySelectorAll('a')].find(a => /animationen reduzieren/i.test(a.textContent)); const s = z && z.querySelector('[role=switch]'); if (s && s.getAttribute('aria-checked') !== 'true') schalter(s); }
  if (/^DE-4[bc]/.test(id)) kraftAnzeigen(id, d);
  if (id === 'WZ-3bE' && st.wk) { const h = d.querySelector('h1'); if (h) { h.textContent = st.wk[0]; const p = h.nextElementSibling; if (p) p.textContent = st.wk[1]; } }
  if (/^KA-6/.test(id) && st.gehalten) blattTitel(d);
  if (/^TR-2/.test(id) && st.abschnitt === 3) abschnitt3(d);
  if (/^TR-2/.test(id) && st.abschnitt === 1) abschnitt1(d);
  /* Hauptknopf bleibt sichtbar, wenn ein Formular länger als der Bildschirm ist */
  const scr = d.querySelector('.scr');
  if (scr && !scr.querySelector(':scope>nav') && scr.scrollHeight > d.defaultView.innerHeight + 4) {
    const l = scr.lastElementChild;
    if (l && l.querySelector('button') && !l.matches('[data-fuehrung],template')) Object.assign(l.style, {position:'sticky', bottom:'0', zIndex:'25', background:'#000', boxShadow:'0 -12px 12px #000', marginBottom:'0', paddingBottom: BW.regelnAn() ? '20px' : '22px', paddingTop:'12px'});
  }
}
/* Konto anlegen: Passwort leer, Bedingungen haken sich beim Tippen ab, Knopf erst mit beiden (7.36) */
function kontoFelder(d) {
  const f = d.getElementById('pw2'), btn = [...d.querySelectorAll('button')].find(b => /konto anlegen/i.test(b.textContent));
  if (!f || !btn) return;
  f.value = '';
  const regeln = [...d.querySelectorAll('span')].filter(x => /^(Mindestens 10 Zeichen|Eine Zahl oder ein Sonderzeichen)$/.test(x.textContent.trim()));
  const tests = [v => v.length >= 10, v => /[0-9]|[^A-Za-z0-9äöüÄÖÜß]/.test(v)];
  const zeichen = an => an ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3DDC84" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>'
    : '<span aria-hidden="true" style="width:14px;height:14px;display:inline-flex;align-items:center;justify-content:center"><span style="width:6px;height:6px;border-radius:3px;background:#6E6F75"></span></span>';
  const pruefen = () => {
    const v = f.value; let alle = true;
    regeln.forEach((r, i) => { const an = tests[i](v); alle = alle && an; const t = r.textContent.trim(); r.innerHTML = zeichen(an) + t; r.style.color = an ? '#FFFFFF' : '#A1A1A6'; });
    if (alle) { btn.removeAttribute('disabled'); btn.style.background = ACC(); btn.style.color = '#000'; }
    else { btn.setAttribute('disabled', ''); btn.style.background = '#3A3C42'; btn.style.color = '#8E8E93'; }
  };
  f.addEventListener('input', pruefen); pruefen();
}
function abschnitt1(doc) {
  texte(doc, [['Abschnitt 2 von 3', 'Abschnitt 1 von 3'], ['Zone 2, locker', 'Einlaufen'], [/^Locker$/, 'Sehr locker'], ['24:10', '10:00'], ['11:20', '5:00'],
    ['Puls 140 bis 152', 'Puls unter 140'], ['Puls 100 bis 120', 'Puls unter 100'], ['Danach: 5 Minuten auslaufen', 'Danach: 30 Minuten in Zone 2'],
    ['Danach: 5 Minuten sehr locker', 'Danach: 15 Minuten locker']]);
}
function abschnitt3(doc) {
  doc = doc || frames[aktiv].contentDocument; if (!doc) return;
  texte(doc, [['Abschnitt 2 von 3', 'Abschnitt 3 von 3'], ['Zone 2, locker', 'Auslaufen'], [/^Locker$/, 'Sehr locker'], ['24:10', '5:00'], ['11:20', '5:00'],
    ['Puls 140 bis 152', 'Puls unter 140'], ['Puls 100 bis 120', 'Puls unter 100'], ['Danach: 5 Minuten auslaufen', 'Danach: fertig'], ['Danach: 5 Minuten sehr locker', 'Danach: fertig']]);
  const b = [...doc.querySelectorAll('button')].find(x => /nächster abschnitt/i.test(x.innerText)); if (b) b.textContent = 'Fertig';
}

/* ---------- Anpassen an die Einrichtung (Runde 14) ---------- */
const AUSWAHL = /^(EN-[124]|PL-|KA-9|KA-10|ST-GE[EG]-[012]|HE-4|ES-[19]|EI-1E)/;
const radHeute = () => !!st.tausch && /^Rad/.test(st.tausch);
const TAGNAME = {mo:'Montag', di:'Dienstag', mi:'Mittwoch', do:'Donnerstag', fr:'Freitag', sa:'Samstag', so:'Sonntag'};
const DATUM = {Montag:'30.11.', Dienstag:'01.12.', Mittwoch:'02.12.', Donnerstag:'03.12.', Freitag:'04.12.', Samstag:'05.12.', Sonntag:'06.12.'};
function gruppe(b) {
  const p = b.parentElement; if (!p || b.closest('nav,[role=tablist],[data-vorschlaege]')) return false;
  if (/^(mo|di|mi|do|fr|sa|so)( lang)?$/.test(norm(b.innerText))) return false;
  return [...p.children].filter(x => x.tagName === b.tagName).length >= 2;
}
function haekchen(b, an) {
  const alt = b.querySelector(':scope>[data-haken]'); if (alt) alt.remove();
  if (!an) return;
  const d = b.ownerDocument, h = d.createElement('span'); h.dataset.haken = '1'; h.setAttribute('aria-hidden', 'true');
  h.style.cssText = 'position:absolute;top:50%;right:10px;margin-top:-10px;width:20px;height:20px;border-radius:10px;background:#000;display:flex;align-items:center;justify-content:center;pointer-events:none';
  h.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
  if (cs(b).position === 'static') b.style.position = 'relative';
  /* Kleine Felder: Haken an der Ecke, damit er den Text nicht verdeckt */
  if (b.getBoundingClientRect().width < 200) { h.style.cssText = 'position:absolute;top:-7px;right:-7px;width:20px;height:20px;border-radius:10px;background:#FFF;border:2px solid #000;box-sizing:border-box;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2';
    h.firstElementChild.setAttribute('stroke', '#000'); }
  b.appendChild(h);
}
/* Weiter erst, wenn in jeder Auswahl etwas gewählt ist (G19) */
function pflicht(immer) {
  if (immer) { toast('Wähl zuerst eine Antwort aus.'); return 'none'; }
  const d = frames[aktiv].contentDocument; if (!d) return null;
  const gruppen = new Set();
  d.querySelectorAll('button').forEach(b => { if (gruppe(b) && !/^(weiter|speichern|eintragen|später|ändern)$/.test(norm(b.innerText))) gruppen.add(b.parentElement); });
  for (const g of gruppen) if (![...g.children].some(x => hell(x) || x.getAttribute('aria-pressed') === 'true')) { toast('Wähl zuerst eine Antwort aus.'); return 'none'; }
  return null;
}
function sportMerken(d) {
  const b = [...d.querySelectorAll('button')].find(x => norm(x.innerText) === 'laufen'); if (!b) return;
  st.sports = [...b.parentElement.children].filter(hell).map(x => x.textContent.trim());
}
function tageMerken(d) {
  st.eigene = true;
  const t = {};
  d.querySelectorAll('button').forEach(b => { const n = norm(b.innerText).slice(0, 2);
    if (!/^(mo|di|mi|do|fr|sa|so)$/.test(n) || !/^(mo|di|mi|do|fr|sa|so)( lang)?$/.test(norm(b.innerText))) return;
    const bg = cs(b).backgroundColor; t[n] = (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') ? 'frei' : bg === 'rgb(255, 255, 255)' ? 'training' : 'lang'; });
  st.tage = t;
}
function vorgabeSport() {
  const s = st.sports.map(x => x.toLowerCase());
  if (st.goal === 'kraft') return 'kraft';
  if (['laufen', 'rad', 'schwimmen'].every(x => s.includes(x))) return 'triathlon';
  return ['laufen', 'rad', 'schwimmen', 'kraft'].find(x => s.includes(x)) || null;
}
function waehle(d, text) {
  const b = [...d.querySelectorAll('button')].find(x => norm(x.innerText).startsWith(norm(text)));
  if (b && !hell(b)) chip(b);
}
function beispiele(d) {
  const B = {
    laufen: ['zum Beispiel ein Halbmarathon', 'zum Beispiel 10 km am Stück', 'Zum Beispiel eine bessere Zeit über 10 km', 'Mehr Ausdauer beim Laufen'],
    rad: ['zum Beispiel ein Radmarathon', 'zum Beispiel 100 km am Stück', 'Zum Beispiel eine bessere Zeit über 40 km', 'Mehr Ausdauer auf dem Rad'],
    schwimmen: ['zum Beispiel ein Freiwasserschwimmen', 'zum Beispiel 1,5 km am Stück', 'Zum Beispiel eine bessere Zeit über 1.500 m', 'Mehr Ausdauer im Wasser']}[st.ps];
  if (!B) return;
  texte(d, [['zum Beispiel eine Olympische Distanz', B[0]], ['zum Beispiel die erste Mitteldistanz am Stück', B[1]],
    ['Zum Beispiel eine bessere Zeit auf der Sprintdistanz', B[2]], ['Mehr Ausdauer in allen drei Sportarten', B[3]]]);
}
function ohneSchwerpunkt(d) {
  const l = [...d.querySelectorAll('p')].find(x => x.textContent.trim() === 'Schwerpunkt'); if (!l) return;
  l.style.display = 'none'; if (l.nextElementSibling) l.nextElementSibling.style.display = 'none';
}
function ausEinrichtung(d) {
  if (!st.eigene) return;
  const l = [...d.querySelectorAll('p')].find(x => x.textContent.trim() === 'Aus der Einrichtung'); if (!l) return;
  const karte = l.parentElement;
  const tage = st.tage || {}, k = Object.keys(TAGNAME);
  const n = k.filter(x => tage[x] && tage[x] !== 'frei').length;
  const liste = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1] : a[0];
  const lang = k.filter(x => tage[x] === 'lang').map(x => TAGNAME[x]), frei = k.filter(x => tage[x] === 'frei').map(x => TAGNAME[x]);
  const satz = [lang.length ? (lang.length > 1 ? 'Lange Einheiten am ' : 'Lange Einheit am ') + liste(lang) : '', frei.length ? liste(frei) + ' frei' : ''].filter(Boolean).join(', ');
  const std = /^\d+/.test(st.std || '') ? st.std.match(/^\d+/)[0] : null;
  texte(d, [...(std ? [[/^\d+ ?$/, std + ' ']] : []), [/pro Woche, \d Tage/, 'pro Woche, ' + n + ' Tage'], [/^(Lange Einheit|[A-Z][a-z]+( und|,) ).*frei$|^Lange Einheiten? am .*$/, satz || 'Jeden Tag Training']], karte);
}
function ohneTeile(d) {
  const zeilen = [...d.querySelectorAll('a')].filter(a => /^(Mo|Di|Mi|Do|Fr|Sa|So) \d\d\.\d\d\./.test(a.innerText.trim()));
  const minuten = t => { let m = t.match(/(\d+):(\d\d)\s*h/); if (m) return +m[1] * 60 + +m[2]; m = t.match(/(\d+)\s*Min/); return m ? +m[1] : 0; };
  let summe = 0, kraft = 0;
  zeilen.forEach(a => {
    const t = a.innerText;
    const istKraft = /kraft|ganzkörper/i.test(t), istAusdauer = /lauf|rad|schwimm|gehen|spazier|steigerung/i.test(t);
    if ((!st.mitKraft && istKraft) || (!st.mitAusdauer && istAusdauer && !istKraft)) {
      const sp = [...a.querySelectorAll(':scope>span')];
      if (sp[1]) sp[1].textContent = 'Ruhetag'; if (sp[2]) sp[2].textContent = '';
      const svg = a.querySelector('svg'); if (svg) svg.setAttribute('stroke', '#6E6F75');
      return;
    }
    summe += minuten(t); if (istKraft) kraft++;
  });
  const kopf = [...d.querySelectorAll('p')].find(x => x.textContent.trim() === 'Deine erste Woche');
  const wert = kopf && kopf.nextElementSibling; if (!wert) return;
  const glas = S[cur] && S[cur].v === 'G';
  const zeit = glas ? summe + ' Min.' : Math.floor(summe / 60) + ':' + String(summe % 60).padStart(2, '0') + ' h';
  wert.textContent = zeit + (/mal Kraft/.test(wert.textContent) && kraft ? ', ' + (['', 'einmal', 'zweimal', 'dreimal'][kraft] || kraft + '-mal') + ' Kraft' : '');
  toast(!st.mitKraft ? 'Ohne Kraft geplant' : 'Ohne Ausdauer geplant');
}
function ohneUhrAnpassen(id, d) {
  const verstecke = (wort, ohneKnopf = true) => {
    let e = [...d.querySelectorAll('div,svg')].filter(x => x.textContent.includes(wort) || (x.getAttribute && (x.getAttribute('aria-label') || '').includes(wort)));
    e = e.filter(x => !e.some(y => y !== x && x.contains(y)));
    e.forEach(x => { let z = x; while (z.parentElement && !z.parentElement.matches('.scr') && z.parentElement.children.length === 1) z = z.parentElement;
      if (!ohneKnopf || !z.querySelector('button,a')) z.style.display = 'none'; });
  };
  if (/^ST-GE[EG]-0/.test(id)) {
    texte(d, [['Du hast gut geschlafen. Dein Ruhepuls ist etwas höher als sonst.', 'Ohne Uhr fragt die App nur, wie du dich fühlst.']]);
    const ring = d.querySelector('svg[aria-label^="Deine Nacht"]'); if (ring) { let z = ring; while (z.parentElement && !z.parentElement.matches('.scr')) z = z.parentElement; z.style.display = 'none'; }
    verstecke('Herzvariabilität');
  }
  if (/^ST-NB[EG]-5/.test(id)) { verstecke('Heute gemessen'); texte(d, [['sobald Ruhepuls und Herzvariabilität passen', 'sobald du dich wieder fit fühlst']]); }
  if (/^ER-0/.test(id)) {
    ['Ruhepuls etwas höher als sonst.'].forEach(w => texte(d, [[w, 'Ohne Uhr zeigt Erholung nur deinen Check-in. Mit Uhr kommen Schlaf, Ruhepuls und Herzvariabilität dazu.']]));
    const ring = [...d.querySelectorAll('svg')].find(x => x.textContent.includes('71') || /Erholung/.test(x.getAttribute('aria-label') || ''));
    if (ring) { let z = ring; while (z.parentElement && z.parentElement.children.length === 1) z = z.parentElement; z.style.display = 'none'; }
    verstecke('Herzvariabilität'); verstecke('Belastung');
    texte(d, [[/^Erholung gut\.$/, 'Erholung.']]);
  }
  if (/^(ST-Q1|RB-1-Heute|HE-5|HK-1)/.test(id)) {
    const k = [...d.querySelectorAll('a,div')].filter(x => /^Erholung/.test(x.innerText.trim()) && x.innerText.includes('von 100')).sort((a, b) => a.innerText.length - b.innerText.length)[0];
    if (k) k.style.display = 'none';
  }
}
function einstellungen(d) {
  if (st.abo === 'free') texte(d, [[/^Plus$/, 'Free']]);
  if (!st.ki) { texte(d, [['✓ erteilt', 'nicht erteilt']]); grau(d, 'nicht erteilt'); }
  if (!st.eigene) return;
  const g = st.geschlecht, j = st.jahr;
  if (g || j) texte(d, [[/^(\d{4}), (Mann|Frau|Divers)$/, (m0, a, b) => (j || a) + ', ' + (g || b)]]);
  const std = /^\d+/.test(st.std || '') ? st.std.match(/^\d+/)[0] : null, n = st.tage ? Object.values(st.tage).filter(x => x !== 'frei').length : null;
  if (st.sports.length) texte(d, [[/^[A-ZÄÖÜ][^,]*(, [A-ZÄÖÜ][^,]*)*, (\d+) $/, st.sports.join(', ') + ', ' + (std || '$2') + ' ']]);
  if (n) texte(d, [[/pro Woche, \d Tage/, 'pro Woche, ' + n + ' Tage']]);
  texte(d, [[/^(Wettkampf|Gesund bleiben|Fitter werden|Kraft aufbauen)$/, ({wk:'Wettkampf', fit:'Fitter werden', gesund:'Gesund bleiben', kraft:'Kraft aufbauen'})[st.goal]]]);
  if (st.ohneUhr) { texte(d, [[/^(Garmin|Apple Health)$/, 'Keine Uhr'], [/^(Einheiten, Schlaf, Erholung|Apple Watch: Einheiten, Schlaf, Puls)$/, 'Einheiten trägst du selbst ein'], ['✓ verbunden', 'Verbinden']]); grau(d, 'Verbinden'); }
  else if (st.uhr) texte(d, [[/^(Garmin|Apple Health)$/, st.uhr === 'Apple Watch' ? 'Apple Health' : st.uhr],
    [/^(Einheiten, Schlaf, Erholung|Apple Watch: Einheiten, Schlaf, Puls)$/, st.uhr === 'Apple Watch' ? 'Apple Watch: Einheiten, Schlaf, Puls' : 'Einheiten, Schlaf, Erholung']]);
}
function grau(d, text) { d.querySelectorAll('span,p,b').forEach(x => { if (!x.children.length && x.textContent.trim() === text) x.style.color = '#A1A1A6'; }); }
function uhrText(d) {
  const direkt = st.uhr === 'Garmin';
  texte(d, [[/^(Garmin|Apple Watch) dort verbinden$/, (m0, a) => (direkt ? 'Garmin' : /^(Coros|Polar|Apple Watch)$/.test(st.uhr) ? st.uhr : st.uhr ? 'Deine Uhr' : a) + ' dort verbinden'],
    ['„Öffnen“ führt direkt zu Garmin unter „Verbindungen“.', direkt ? '„Öffnen“ führt direkt zu Garmin unter „Verbindungen“.' : '„Öffnen“ zeigt die Verbindungen bei intervals.icu.']]);
}
function blattTitel(d) {
  const g = st.gehalten, tag = g.tag || 'Samstag';
  const p = [...d.querySelectorAll('p,span')].find(x => /^Samstag, 05\.12\.$/.test(x.textContent.trim()));
  if (!p) return;
  p.textContent = tag + ', ' + (DATUM[tag] || '');
  const t = p.nextElementSibling; if (t) { const svg = t.querySelector('svg'); t.textContent = ''; if (svg) t.appendChild(svg); t.appendChild(d.createTextNode((svg ? ' ' : '') + g.text)); }
  /* Der Tag der gehaltenen Einheit ist im Blatt nicht wählbar, nicht immer Samstag */
  const knoepfe = [...d.querySelectorAll('button')].filter(b => /^(mo|di|mi|do|fr|sa|so)$/.test(norm(b.textContent)));
  const sa = knoepfe.find(b => norm(b.textContent) === 'sa'), eigen = knoepfe.find(b => WT[norm(b.textContent)] === tag);
  if (sa && eigen && sa !== eigen) { const a = sa.getAttribute('style'); sa.setAttribute('style', eigen.getAttribute('style')); eigen.setAttribute('style', a);
    if (sa.disabled) { sa.disabled = false; eigen.disabled = true; } }
}
/* Nach einem Tausch passen Details, geführte Einheit und Abschluss (E21) */
function tauschAnpassen(id, d) {
  const t = st.tausch, ohne = t.replace(/\.$/, ''), sport = t.split(',')[0].replace(/\.$/, '').replace(/ zu Hause/, '');
  if (/^ST-GE[EG]-3/.test(id)) {
    const h = d.querySelector('h1'); if (h) h.textContent = t; const p = h && h.nextElementSibling; if (p && p.tagName === 'P') p.textContent = 'Für heute getauscht.';
    toast('Der Ablauf darunter ist im Entwurf nur für Lauf und Rad gestaltet.');
  }
  if (id === 'EH-1E' && radHeute()) {
    texte(d, [['Mittwoch, 02.12.', 'Dienstag, 01.12.'], ['Rad, 75 Minuten', 'Rad, 60 Minuten'], [/^60 Min\.$/, '45 Min.'], [/^75 Min\.$/, '60 Min.'],
      ['Gestern der lockere Lauf, heute lockere Ausdauer auf dem Rad. Schont die Beine.', 'Für heute getauscht. Lockere Ausdauer auf dem Rad statt Laufen, das schont die Beine.']]);
  }
  if (/^TR-2/.test(id)) texte(d, [[/^(Lauf, 45 Minuten locker|Zügig gehen, 25 Minuten)$/, ohne]]);
  if (/^ST-GE[EG]-2/.test(id) && sport !== 'Ruhetag') {
    texte(d, [[/^(Lauf|Gehen) geschafft\.$/, sport + ' geschafft.'], ...(sport === 'Rad' ? [[/^8,4$/, '24,6']] : [])]);
  }
}
/* Rückblick teilen: Seiten an- und abwählen (E19) */
function seiteWaehlen(b, d) {
  const an = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(an));
  b.style.border = an ? '3px solid #FFFFFF' : '1px solid #2C2E33';
  const alt = [...b.children].find(x => x.tagName === 'SPAN' && /position:\s*absolute/.test(x.getAttribute('style') || ''));
  if (!an && alt) alt.remove();
  if (an && !alt) { const h = d.createElement('span'); h.setAttribute('style', 'position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:11px;background:#FFFFFF;display:flex;align-items:center;justify-content:center');
    h.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'; b.appendChild(h); }
  const n = d.querySelectorAll('button[aria-pressed=true]').length;
  const k = [...d.querySelectorAll('button')].find(x => /seiten? (teilen|wählen)$/i.test(x.innerText.trim()));
  if (k) k.textContent = n === 0 ? 'Seite wählen' : n === 1 ? '1 Seite teilen' : n + ' Seiten teilen';
}

/* ---------- Tippen ---------- */
const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/ß/g, 'ss');
const lab = el => norm(el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder);
const CTL = 'button,a,[role=tab],[role=button],[role=switch],input,textarea,select,[contenteditable],[aria-label]';

function verbinden(f, id) {
  const d = f.contentDocument; if (!d) return;
  const w = d.defaultView;
  let druck = null, lang = false;
  d.addEventListener('click', e => tippen(e, d, id, lang && (lang = false, true)), true);
  d.addEventListener('pointerdown', e => {
    if (!LANG_DRUECKEN.has(id)) return;
    const z = e.target.closest('button,a'); if (!z || !/^(mo|di|mi|do|fr|sa|so)\b/i.test(norm(z.innerText))) return;
    druck = setTimeout(() => {
      lang = true;
      const zeilen = z.innerText.trim().split('\n').map(x => x.trim()).filter(Boolean);
      const t = norm(zeilen[0]).slice(0, 2);
      st.gehalten = {tag: WT[t] || '', text: zeilen.slice(1).join(' ').replace(/\s*(heute|✓ erledigt)$/i, '').replace(/^\d\d\.\d\d\.\s*/, '') || zeilen.join(' ')};
      go(vn('KA-6*'));
    }, 450);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => d.addEventListener(t, () => clearTimeout(druck)));
  d.addEventListener('contextmenu', e => e.preventDefault());
  d.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input,textarea,[contenteditable]')) {
      e.preventDefault();
      const r = (MAP[id] || []).find(([p]) => p === 'senden'); if (r) act(r[1], e.target); else e.target.blur();
    }
  });
  /* Links behalten ihr href (Unterstreichung wie im Canvas), das Klicken fängt tippen() ab */
  /* Keine Scrollleiste am Rand, auf keinem Gerät (Noah 08.12.) */
  const ohneLeiste = d.createElement('style');
  ohneLeiste.textContent = 'html,body,*{scrollbar-width:none!important}::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}html,body{overscroll-behavior:contain}'
;
  d.head.appendChild(ohneLeiste);
  BW.einrichten(d, id);
  felder(d); regler(d); begriffe(d, id); quer(d); gummi(d, w); if (istStory(id)) wischen(d);
}
function tippen(e, d, id, nachLang) {
  if (nachLang) { e.preventDefault(); e.stopPropagation(); return; }
  if (e.target.closest && e.target.closest('[data-bw-eigen]')) return;
  if (d.__bwKlickWeg && Date.now() - d.__bwKlickWeg < 700) { d.__bwKlickWeg = 0; e.preventDefault(); e.stopPropagation(); return; }
  const t = e.target, ctl = t.closest(CTL);
  /* Runde 14: wie getippt wurde (Leiste, Reiter, Karte), bestimmt die Bewegung */
  const los = (a, el) => { absicht = BW.absicht(e, d, ctl, el); try { return act(a, el); } finally { absicht = null; } };
  if (ctl && ctl.matches('input,textarea,select,[contenteditable]')) return;
  e.preventDefault();
  const L = ctl ? lab(ctl) : '';
  if (istStory(id)) {
    if (/schlie/.test(L)) return schliessen();
    if (L === 'teilen') return go('RB-C4-Teilen-Auswahl');
    return storyTippen(e, d, id);
  }
  if (/^FU-/.test(id) && /beenden/.test(L)) return los(fuEnde());
  if (id === 'RB-C4-Teilen-Auswahl' && ctl && ctl.hasAttribute('aria-pressed')) return seiteWaehlen(ctl, d);
  const regeln = MAP[id] || [];
  if (ctl) {
    for (const [p, a] of regeln) if (p[0] !== '~' && p === L) return los(a, ctl);
    if (Object.prototype.hasOwnProperty.call(GL, L)) return los(GL[L], ctl);
    if (/^schritt \d/.test(L)) return;
    for (const [p, a] of regeln) if (p[0] === '~' && L.includes(p.slice(1))) return los(a, ctl);
  }
  if (/^KA-2/.test(id) && ctl && /^\d+$/.test((ctl.innerText || '').trim())) return monatTag(ctl, d);
  const H = d.defaultView.innerHeight;
  const knopf = ctl && ctl.matches('button,a,[role=tab],[role=button],[role=switch]');
  for (let n = t; n && n.nodeType === 1 && !(n.classList && n.classList.contains('scr')); n = n.parentElement) {
    if (n.getBoundingClientRect().height > H * 0.55) break;
    if (knopf && !ctl.contains(n)) break;
    const tx = norm(n.getAttribute('aria-label') || n.innerText);
    for (const [p, a] of regeln) if (p[0] === '~' && tx.includes(p.slice(1))) return los(a, n);
  }
  if (!ctl) return;
  if (ctl.getAttribute('role') === 'switch' || ctl.querySelector('[role=switch]')) return schalter(ctl);
  if (/^(button|a)$/i.test(ctl.tagName) || /tab|button/.test(ctl.getAttribute('role') || '')) {
    if (chipGleit(ctl)) return;
    toast(T_OFFEN); offen(id, L);
  }
}
function offen(id, L) { if (window.ENTWURF_OFFEN) window.ENTWURF_OFFEN.push([id, L]); }
function act(a, el) {
  if (typeof a === 'function') a = a(el);
  if (!a || a === 'none') return;
  if (a === 'back') return back();
  if (a === 'schliessen') return schliessen();
  if (a === 'chip') return void chipGleit(el.closest('button,a,[role=tab]') || el);
  if (a === 'switch') return schalter(el);
  if (a === 'tag') return tag(el);
  if (a === 'haken') return haken(el);
  if (a.startsWith('toast:')) return toast(a.slice(6));
  if (a === '@story') return storyStart();
  if (a[0] === '@') { const k = a.slice(1); return go(R[k](), {reset: TAB.has(k)}); }
  if (a.startsWith('repl:')) return go(vn(a.slice(5)), {replace:true});
  go(vn(a));
}

/* Auswahl: gewählt ist, was hell hinterlegt ist. Einfachwahl tauscht, Mehrfachwahl schaltet um. */
const PROPS = ['backgroundColor', 'color', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle', 'fontWeight'];
const cs = x => x.ownerDocument.defaultView.getComputedStyle(x);
function hell(x) {
  const m = cs(x).backgroundColor.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); if (!m) return false;
  const a = m[4] === undefined ? 1 : +m[4]; if (a < 0.5) return false;
  return (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) / 255 > 0.5;
}
function aussehen(x) { const c = cs(x); return [PROPS.map(k => c[k]), [...x.querySelectorAll('*')].map(y => cs(y).color)]; }
function anwenden(x, a) {
  PROPS.forEach((k, i) => { x.style[k] = a[0][i]; });
  const k = [...x.querySelectorAll('*')]; if (k.length === a[1].length) k.forEach((y, i) => { y.style.color = a[1][i]; });
}
const AN_WERTE = {backgroundColor:'rgb(255, 255, 255)', color:'rgb(0, 0, 0)', fontWeight:'700'};
function chip(el) {
  const p = el.parentElement; if (!p) return false;
  const sib = [...p.children].filter(x => x.tagName === el.tagName);
  if (sib.length < 2) return false;
  sib.forEach(x => haekchen(x, false));
  const r = chipInnen(el, p, sib);
  if (AUSWAHL.test(cur || '') && gruppe(el)) sib.forEach(x => { if (hell(x)) haekchen(x, true); });
  return r;
}
function chipInnen(el, p, sib) {
  if (!p.dataset.art) { const n = sib.filter(hell).length; p.dataset.art = (n > 1 || MULTI.has(cur)) ? 'mehr' : 'eins'; }
  const an = sib.filter(hell), aus = sib.filter(x => !hell(x));
  const lookAn = an[0] ? aussehen(an[0]) : null, lookAus = aus.find(x => x !== el) ? aussehen(aus.find(x => x !== el)) : aussehen(el);
  const setzeAn = x => {
    if (lookAn) return anwenden(x, lookAn);
    PROPS.forEach(k => { x.style[k] = AN_WERTE[k] || (/Width/.test(k) ? '0px' : /Style/.test(k) ? 'none' : 'rgb(255, 255, 255)'); });
    x.querySelectorAll('*').forEach(y => { y.style.color = 'rgb(58, 60, 66)'; }); if (x.firstElementChild) x.firstElementChild.style.color = 'rgb(0, 0, 0)';
  };
  if (p.dataset.art === 'mehr') { if (hell(el)) anwenden(el, lookAus); else setzeAn(el); return true; }
  if (hell(el)) return true;
  setzeAn(el); an.forEach(x => anwenden(x, lookAus)); return true;
}
/* Trainingstage: frei, Training, lange Einheit */
/* 2 Auswahl wandert hinüber (Runde 14) */
function chipGleit(el) { const alt = BW.vorWahl(el); const r = chip(el); if (r) BW.nachWahl(alt, el); return r; }
function tag(el) {
  const b = el.closest('button'); if (!b) return;
  const bg = cs(b).backgroundColor, lang = b.querySelector('span');
  const acc = ACC();
  const frei = bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent', weiss = bg === 'rgb(255, 255, 255)';
  if (frei) Object.assign(b.style, {background:'#FFFFFF', color:'#000', border:'0', fontWeight:'700'});
  else if (weiss) {
    Object.assign(b.style, {background:acc, color:'#000', border:'0', fontWeight:'700', lineHeight:'1.05'});
    if (!lang) { const sp = b.ownerDocument.createElement('span'); sp.textContent = 'lang';
      sp.setAttribute('style', 'display:block;font-size:11px;font-weight:600;text-transform:none;letter-spacing:0'); b.appendChild(sp); }
  } else { Object.assign(b.style, {background:'transparent', color:'#FFFFFF', border:'1px solid #4A4C53', fontWeight:'500'}); if (lang) lang.remove(); }
}
/* Häkchen, Hauptknopf erst mit allen Häkchen */
function haken(el) {
  const zeile = el.closest('div'), box = zeile && zeile.querySelector('span'); if (!box) return;
  const d = box.ownerDocument, an = box.dataset.an === '1';
  const acc = ACC();
  box.dataset.an = an ? '0' : '1';
  box.style.background = an ? 'transparent' : acc; box.style.borderColor = an ? '#4A4C53' : acc;
  box.innerHTML = an ? '' : '<svg width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if (!an) BW.haken(box);
  const alle = [...d.querySelectorAll('[data-an]')], btn = d.querySelector('button[disabled]') || d.querySelector('button[data-war-aus]');
  if (!btn) return;
  const fertig = alle.length >= 2 && alle.every(x => x.dataset.an === '1');
  if (fertig) { btn.removeAttribute('disabled'); btn.dataset.warAus = '1'; btn.style.background = acc; btn.style.color = '#000'; }
  else { btn.setAttribute('disabled', ''); btn.style.background = '#3A3C42'; btn.style.color = '#8E8E93'; }
}
function schalter(el) {
  const s = el.getAttribute('role') === 'switch' ? el : el.querySelector('[role=switch]'); if (!s) return;
  const an = s.getAttribute('aria-checked') === 'true', k = s.firstElementChild;
  if (an) s.dataset.akzent = s.style.background;
  s.setAttribute('aria-checked', String(!an));
  s.style.background = an ? '#3A3C42' : (s.dataset.akzent || ACC());
  if (k) k.style.left = an ? '3px' : '23px';
}
/* Zielzeit nur, wenn Zielzeit gewählt ist */
function zielzeit(el, an) {
  const grid = el.closest('div'); const feld = grid && grid.parentElement && grid.parentElement.querySelector('[data-zielzeit]');
  if (feld) BW.zeigen(feld, an);
}
/* Felder zum Tippen, Geburtsjahr als Auswahl */
function felder(d) {
  const win = d.defaultView, liste = [];
  d.querySelectorAll('p.lab').forEach(l => {
    const f = l.nextElementSibling; if (!f || f.tagName !== 'DIV' || !/height:\s*48px/.test(f.getAttribute('style') || '')) return;
    if (/^Geburtsjahr/.test(l.textContent.trim())) {
      const s = d.createElement('select'); s.setAttribute('aria-label', 'Geburtsjahr');
      const jetzt = f.textContent.trim();
      for (let j = 2008; j >= 1940; j--) { const o = d.createElement('option'); o.value = o.textContent = j; if (String(j) === jetzt) o.selected = true; s.appendChild(o); }
      Object.assign(s.style, {position:'absolute', inset:'0', opacity:'0', width:'100%', height:'100%', cursor:'pointer', fontSize:'17px'});
      f.style.position = 'relative'; f.appendChild(s);
      s.addEventListener('change', () => { const t = [...f.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim()); if (t) t.nodeValue = s.value; st.jahr = s.value; });
      if (/^EN-4/.test(cur || '')) st.jahr = jetzt;
      return;
    }
    liste.push(f);
  });
  /* Suchfelder (Begriffe) haben keine Beschriftung darüber */
  d.querySelectorAll('[data-suche]').forEach(s => {
    let f = s.parentElement; while (f && !(f.tagName === 'DIV' && /height:\s*48px/.test(f.getAttribute('style') || ''))) f = f.parentElement;
    if (f) liste.push(f);
  });
  new Set(liste).forEach(f => {
    const span = f.querySelector('span'); if (!span) return;
    f.style.cursor = 'text';
    f.addEventListener('click', () => {
      if (!span.isContentEditable) {
        if (span.querySelector('[data-suche]')) { span.textContent = ''; span.style.fontWeight = '400'; }
        else if (/6E6F75/i.test(span.innerHTML)) span.textContent = '';
        span.setAttribute('contenteditable', 'true'); Object.assign(span.style, {outline:'none', minWidth:'60%', display:'inline-block'});
      }
      span.focus();
      const r = d.createRange(); r.selectNodeContents(span); r.collapse(false); const se = win.getSelection(); se.removeAllRanges(); se.addRange(r);
    });
  });
  /* Eingabe im Coach */
  d.querySelectorAll('div').forEach(x => {
    if (x.children.length === 0 && /^Frag den Coach …$/.test(x.textContent.trim())) {
      x.dataset.eingabe = '1'; x.style.cursor = 'text';
      x.addEventListener('click', () => { if (!x.isContentEditable) { x.textContent = ''; x.style.color = '#FFFFFF'; x.setAttribute('contenteditable', 'true'); } x.focus(); });
    }
  });
}
function feldLeer(el) { const s = el.ownerDocument.querySelector('[contenteditable]'); return !s || !s.textContent.trim(); }
/* Regler: ziehen und einrasten, 2 bis 20 h und „Ohne Grenze“ */
function regler(d) {
  d.querySelectorAll('span[style*="box-shadow:0 0 0 4px"]').forEach(knopf => {
    const feld = knopf.parentElement, spur = feld.firstElementChild, fill = spur && spur.firstElementChild; if (!spur || !fill || spur === knopf) return;
    knopf.dataset.regler = '1';
    const anzeige = feld.previousElementSibling && feld.previousElementSibling.querySelector('p');
    const proStd = 100 / 25.7;
    const setze = pct => {
      let txt;
      if (pct > 84) { pct = 100; txt = 'Ohne Grenze'; }
      else { const h = Math.max(2, Math.min(20, Math.round(pct / proStd) + 2)); pct = (h - 2) * proStd; txt = h + ' h'; }
      fill.style.width = pct + '%'; knopf.style.left = `calc(${pct}% - 12px)`;
      if (anzeige) anzeige.textContent = txt;
      st.std = txt;
    };
    if (anzeige && /^EN-4/.test(cur || '')) st.std = anzeige.textContent.trim();
    let zieht = false;
    const wo = e => { const r = spur.getBoundingClientRect(); return Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); };
    feld.style.touchAction = 'none'; feld.style.cursor = 'pointer';
    feld.addEventListener('pointerdown', e => { zieht = true; feld.setPointerCapture(e.pointerId); setze(wo(e)); e.preventDefault(); });
    feld.addEventListener('pointermove', e => { if (zieht) setze(wo(e)); });
    feld.addEventListener('pointerup', () => { zieht = false; });
  });
}
/* Begriffe: suchen und aufklappen */
function begriffe(d, id) {
  if (!/^WZ-4/.test(id)) return;
  const items = [...d.querySelectorAll('[data-begriff]')];
  items.forEach(it => {
    it.style.cursor = 'pointer'; it.dataset.bwTipp = '';
    const z = it.querySelector('p span[aria-hidden]'); BW.plusMinus(z, false);
    it.addEventListener('click', () => {
      const m = it.querySelector('[data-mehr]'); if (!m) return; const auf = m.style.display === 'none';
      BW.hoehe(it, () => { m.style.display = auf ? 'inline' : 'none'; });
      if (auf && !RM()) m.animate([{opacity: 0}, {opacity: 1}], {duration: 220, delay: 60, fill: 'backwards'});
      BW.plusMinus(z, auf);
    });
  });
  d.addEventListener('input', () => {
    const q = norm((d.querySelector('[contenteditable]') || {}).textContent || '');
    items.forEach(it => { const ja = !q || norm(it.innerText).includes(q); if (ja !== (it.style.display !== 'none')) BW.zeigen(it, ja); });
  });
}
/* Waagrecht scrollende Reihen mit der Maus ziehen (Laptop) */
function quer(d) {
  [...d.querySelectorAll('div')].filter(x => x.scrollWidth > x.clientWidth + 8 && /auto|scroll|hidden/.test(cs(x).overflowX) && x.getBoundingClientRect().height < 400).forEach(x => {
    let sx = 0, sl = 0, zieht = false, bewegt = false;
    x.style.overflowX = 'auto'; x.style.scrollbarWidth = 'none'; x.classList.add('ziehen');
    x.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; zieht = true; bewegt = false; sx = e.clientX; sl = x.scrollLeft; });
    x.addEventListener('pointermove', e => { if (!zieht) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) bewegt = true; x.scrollLeft = sl - dx; });
    x.addEventListener('pointerup', () => { zieht = false; });
    x.addEventListener('pointerleave', () => { zieht = false; });
    x.addEventListener('click', e => { if (bewegt) { e.stopPropagation(); e.preventDefault(); bewegt = false; } }, true);
    x.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { x.scrollLeft += e.deltaY; e.preventDefault(); } }, {passive:false});
  });
}
/* Gummiband am Ende des Scrollens wie auf dem iPhone */
function gummi(d, w) {
  if (RM()) return;
  const scr = d.querySelector('.scr') || d.body.firstElementChild; if (!scr) return;
  const teile = () => [...scr.children].filter(x => x.tagName !== 'NAV' && x.tagName !== 'TEMPLATE' && !x.matches('[data-fuehrung]'));
  let off = 0, tz = null, ty = 0;
  const setze = v => { off = v; teile().forEach(x => { x.style.transition = 'none'; x.style.transform = v ? `translateY(${v}px)` : ''; }); };
  const zurueck = () => { teile().forEach(x => { x.style.transition = 'transform .38s cubic-bezier(.2,.8,.2,1)'; x.style.transform = ''; }); off = 0; };
  const amRand = dy => { const oben = w.scrollY <= 0, unten = w.scrollY + w.innerHeight >= d.documentElement.scrollHeight - 1; return (dy < 0 && oben) || (dy > 0 && unten); };
  d.addEventListener('wheel', e => {
    if (e.ctrlKey || (e.target.closest && e.target.closest('.ziehen,[data-verlauf]'))) return;
    if (!amRand(e.deltaY) && !off) return;
    setze(Math.max(-90, Math.min(90, off - e.deltaY * 0.35)));
    clearTimeout(tz); tz = setTimeout(zurueck, 90);
  }, {passive:true});
  d.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, {passive:true});
  d.addEventListener('touchmove', e => { const dy = ty - e.touches[0].clientY; if (amRand(dy)) setze(Math.max(-90, Math.min(90, -dy * 0.35))); }, {passive:true});
  d.addEventListener('touchend', () => { if (off) zurueck(); }, {passive:true});
}
/* Geschichten nach unten wegziehen wie bei Instagram */
let wischGeschlossen = false;
function wischen(d) {
  const scr = d.querySelector('.scr') || d.querySelector('x-dc > div') || d.body;
  let y0 = null, dy = 0;
  d.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; });
  d.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0);
    if (dy > 6) { clearTimeout(storyT); scr.style.transition = 'none'; scr.style.transform = `translateY(${dy}px) scale(${1 - dy / 2400})`; scr.style.borderRadius = '18px'; } });
  const ende = () => {
    if (y0 === null) return; y0 = null;
    if (dy > 110) { wischGeschlossen = true; scr.style.transition = 'transform .22s ease-in'; scr.style.transform = 'translateY(900px)'; setTimeout(() => { wischGeschlossen = false; schliessen(); }, 200); }
    else if (dy > 6) { wischGeschlossen = true; scr.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)'; scr.style.transform = ''; setTimeout(() => { wischGeschlossen = false; }, 60); }
  };
  d.addEventListener('pointerup', ende); d.addEventListener('pointercancel', ende);
}
/* Monat: ein Tag ist gewählt, darunter steht seine Einheit */
const PLAN_E = ['Kraft, 40 Minuten', 'Lauf, 45 Minuten locker', 'Rad, 75 Minuten locker', 'Schwimmen, 1:00 h', 'Ruhetag', 'Rad, 3:00 h lang', 'Lauf, 1:15 h lang'];
const PLAN_G = ['Kraft zu Hause, 30 Minuten', 'Zügig gehen, 25 Minuten', 'Ruhetag', 'Kraft zu Hause, 30 Minuten', 'Zügig gehen, 25 Minuten', 'Spaziergang, 45 Minuten', 'Ruhetag'];
const WTAG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
function monatTag(a, d) {
  const zellen = [...d.querySelectorAll('a')].filter(x => /^\d+$/.test((x.innerText || '').trim()));
  const i = zellen.indexOf(a); if (i < 0) return;
  const datum = new Date(2026, 10, 30 + i);            /* erste Zelle ist Montag, 30.11. */
  zellen.forEach(x => { if (/2px solid/.test(x.getAttribute('style') || '')) x.style.border = '0'; });
  a.style.border = '2px solid #FFFFFF';
  const wt = (datum.getDay() + 6) % 7, plan = (st.v === 'E' ? PLAN_E : PLAN_G)[wt];
  const tt = String(datum.getDate()).padStart(2, '0') + '.' + String(datum.getMonth() + 1).padStart(2, '0') + '.';
  const p = [...d.querySelectorAll('p')].find(x => /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), \d\d\.\d\d\.$/.test(x.textContent.trim()));
  if (!p) return;
  p.textContent = WTAG[wt] + ', ' + tt;
  const z = p.nextElementSibling; if (!z) return;
  const svg = z.querySelector('svg'); z.textContent = '';
  if (svg && plan !== 'Ruhetag') z.appendChild(svg);
  const s = d.createElement('span'); s.style.cssText = 'font-size:17px;font-weight:700'; s.textContent = plan; z.appendChild(s);
}

/* Coach: Fragen und Vorschläge im selben Gespräch */
const ANTWORT = {
  'was mache ich morgen?': {E:'Morgen, Mittwoch, steht Rad, 75 Minuten locker an. Bleib ruhig in Zone 2.', G:'Morgen ist Ruhetag. Am Donnerstag geht es mit Kraft zu Hause weiter.'},
  'knie tut weh': {E:'Lass das Laufen heute weg, wenn es schon beim Gehen wehtut. Rad oder Schwimmen gehen oft ohne Schmerz. Wird es nicht besser, lass es ärztlich anschauen.', G:'Dann heute lieber nicht laufen. Ein ruhiger Spaziergang geht, wenn er nicht wehtut. Wird es nicht besser, lass es ärztlich anschauen.', karte:true},
  'essen vor dem lauf': {E:'Für 45 Minuten locker reicht deine normale Mahlzeit zwei bis drei Stunden vorher. Unterwegs brauchst du nur Wasser, wenn es warm ist.'},
  'essen vor dem training': {G:'Für 25 Minuten zügiges Gehen brauchst du nichts Besonderes. Trink etwas Wasser.'},
  'heute lieber rad?': {E:'Ja. Fahr heute 60 Minuten locker in Zone 2. Das passt zu deiner Erholung und schont die Beine.', karte:'tausch'},
  'heute lieber laufen?': {G:'Ja, wenn dir danach ist. Lauf 25 Minuten ganz locker, du kannst dich dabei unterhalten.', karte:'tausch'}
};
/* Eigene Fragen zum Tausch erkennt der Entwurf an Stichworten (G31) */
function stichwort(f) {
  const t = norm(f);
  if (st.v === 'E' && /\brad|fahrrad|radfahren/.test(t)) return ANTWORT['heute lieber rad?'];
  if (st.v === 'G' && /lauf|jogg/.test(t)) return ANTWORT['heute lieber laufen?'];
  return null;
}
function coachFrage(text) {
  const d = frames[aktiv].contentDocument; if (!d) return 'none';
  const ein = d.querySelector('[data-eingabe]');
  let frage = text;
  if (frage === null) { frage = ein && ein.isContentEditable ? ein.textContent.trim() : ''; if (!frage) { toast('Schreib zuerst eine Frage.'); return 'none'; } }
  const v = d.querySelector('[data-verlauf]'), ti = d.getElementById('t-ich'), tk = d.getElementById('t-ki'); if (!v || !ti || !tk) return 'none';
  v.style.overflowY = 'auto'; v.style.justifyContent = 'flex-start'; v.style.scrollbarWidth = 'none';
  if (v.firstElementChild) v.firstElementChild.style.marginTop = 'auto';
  const neu = (tpl, txt) => { const n = tpl.content.firstElementChild.cloneNode(true); const p = n.querySelectorAll('p'); p[p.length - 1].textContent = txt; v.appendChild(n); BW.rein(n, {ursprung: tpl === ti ? '100% 100%' : '0% 100%'}); return n; };
  neu(ti, frage.trim());
  if (ein) { ein.textContent = ''; ein.blur(); }
  const a = ANTWORT[norm(frage)] || stichwort(frage);
  const tipp = neu(tk, '…');
  v.scrollTop = v.scrollHeight;
  setTimeout(() => {
    const ps = tipp.querySelectorAll('p');
    BW.hoehe(tipp, () => { ps[ps.length - 1].textContent = a ? (a[st.v] || a.E || a.G) : 'Im Entwurf antwortet hier noch keine KI. In der App kommt die Antwort nach ein paar Sekunden.'; });
    if (a && a.karte) {
      const k = d.createElement('div'); k.style.marginTop = '12px';
      const acc = ACC(), r = st.v === 'E' ? '4px' : '20px', rk = st.v === 'E' ? '4px' : '24px';
      const bg = st.v === 'E' ? 'background:#16171A' : 'background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)';
      if (a.karte === 'tausch') {
        k.innerHTML = `<div style="${bg};border-radius:${r};padding:14px 16px"><p style="font-size:13px;color:#A1A1A6">Neu für heute</p><p style="font-size:17px;font-weight:700;margin-top:2px">${st.v === 'E' ? 'Rad, 60 Minuten locker' : 'Lauf, 25 Minuten locker'}</p><button style="height:48px;width:100%;border-radius:${rk};background:${acc};border:0;color:#000;font-size:16px;font-weight:700;margin-top:12px">Für heute übernehmen</button></div>`;
        v.appendChild(k); BW.rein(k, {ursprung: '0% 100%'}); v.scrollTop = v.scrollHeight; return;
      }
      k.innerHTML = `<div style="${bg};border-radius:${r};padding:12px 16px 16px 16px"><p style="font-size:13px;color:#A1A1A6">Eintragen?</p><p style="font-size:17px;font-weight:700;margin-top:2px">Verletzt, Knie</p><p style="font-size:14px;color:#A1A1A6;margin-top:2px">seit heute</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px"><button style="height:48px;border-radius:${rk};background:transparent;border:1px solid #4A4C53;color:#FFFFFF;font-size:16px;font-weight:700">Nein</button><button style="height:48px;border-radius:${rk};background:${acc};border:0;color:#000;font-size:16px;font-weight:700">Eintragen</button></div></div>`;
      v.appendChild(k); BW.rein(k, {ursprung: '0% 100%'});
    }
    v.scrollTop = v.scrollHeight;
  }, 700);
  return 'none';
}
function neuesGespraech() {
  const d = frames[aktiv].contentDocument; const v = d && d.querySelector('[data-verlauf]'); if (!v) return;
  v.innerHTML = ''; const tk = d.getElementById('t-ki');
  const n = tk.content.firstElementChild.cloneNode(true); const p = n.querySelectorAll('p'); p[p.length - 1].textContent = 'Frag mich etwas zu deinem Training.'; v.appendChild(n);
}

/* Geschichte (Wochenrückblick) */
function storyStart() { go(STORY[st.v === 'G' ? 'G' : 'E'][0]); }
function storyWeiter(r) {
  const seq = STORY[st.v === 'G' ? 'G' : 'E'], i = seq.indexOf(cur);
  if (i < 0) return back();
  const j = i + r;
  if (j < 0) return;
  if (j >= seq.length) return schliessen();
  go(seq[j], {replace:true});
}
function storyTippen(e, d, id) {
  if (wischGeschlossen) return;
  const w = d.defaultView.innerWidth;
  if (STORY.E.includes(id) || STORY.G.includes(id)) return storyWeiter(e.clientX < w / 3 ? -1 : 1);
  back();
}

/* ---------- Hinweis ---------- */
let toastT = null;
function toast(t) {
  const el = document.getElementById('toast'); el.textContent = t; el.classList.add('an');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('an'), 2800);
}

/* ---------- Steuerung neben dem Handy ---------- */
function setV(v) {
  st.v = v;
  document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  miniZeichnen();
}
/* Am Handy: kleine Leiste über dem Handy mit Fassung und Farbe (G33) */
function miniZeichnen() {
  const m = document.getElementById('mini'); if (!m) return;
  m.innerHTML = `<button type="button" data-v="E" aria-pressed="${st.v === 'E'}">eckig</button><button type="button" data-v="G" aria-pressed="${st.v === 'G'}">Glas</button>`
    + Object.entries(PAL).map(([k, v]) => `<button type="button" class="punkt" data-p="${k}" aria-pressed="${k === pal}" aria-label="Farbe ${v.name}"><i style="background:${v[st.v === 'G' ? 'G' : 'E'].acc}"></i></button>`).join('');
}
document.getElementById('mini').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const ziel = b.dataset.v ? document.querySelector(`#seg button[data-v="${b.dataset.v}"]`) : document.querySelector(`#farben button[data-p="${b.dataset.p}"]`);
  if (ziel) ziel.click();
});
const EINSTIEG_ANFANG = new Set(['EN-0E', 'EN-1E', 'EN-AE', 'KO-1E', 'KO-2E', 'KO-3E', 'LG-2-Start-eckig', 'LG-3-Start-Glas']);
const START_IDS = new Set(['LG-4-Reveal-Alltag-eckig', 'LG-5-Reveal-Alltag-Glas', 'LG-6-Reveal-besonders-eckig', 'LG-7-Reveal-besonders-Glas']);
document.getElementById('seg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.v === st.v) return;
  setV(b.dataset.v);
  if (cur && START_IDS.has(cur)) { const art = /besonders/.test(cur) ? 'besonders' : 'alltag'; clearTimeout(timer); go(START[art][st.v === 'G' ? 'G' : 'E'], {reset:true}); return; }
  if (cur && EINSTIEG_ANFANG.has(cur)) { if (cur === 'EN-1E') st.goal = b.dataset.v === 'G' ? 'gesund' : 'wk'; return; }
  const p = cur && partner(cur, st.v);
  if (p) { hist = hist.map(h => partner(h, st.v) || h); show(p, scrollJetzt()); return; }
  if (cur === 'RB-0-Verlauf' || cur === 'ST-NBE-1' || cur === 'ST-NBG-1') return go(R.verlauf(), {reset:true});
  if (cur && istStory(cur)) return go(STORY[st.v][0], {reset:true});
  go(R.heute(), {reset:true});
});
(() => {
  const f = document.getElementById('farben'); if (!f) return;
  const zeichnen = () => { document.documentElement.style.setProperty('--acc', PAL[pal].E.acc); document.documentElement.style.setProperty('--acc-txt', PAL[pal].E.txt);
    f.innerHTML = Object.entries(PAL).map(([k, v]) => `<button type="button" data-p="${k}" aria-pressed="${k === pal}"><i aria-hidden="true"><b style="background:${v.E.acc}"></b><b style="background:${v.G.acc}"></b></i>${v.name}</button>`).join(''); };
  zeichnen();
  f.addEventListener('click', e => {
    const b = e.target.closest('button[data-p]'); if (!b || b.dataset.p === pal) return;
    pal = b.dataset.p; try { localStorage.setItem('mt-farbe', pal); } catch (er) {}
    zeichnen(); miniZeichnen(); if (cur) show(cur, scrollJetzt());
  });
})();
document.getElementById('abo').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  st.abo = b.dataset.a;
  document.querySelectorAll('#abo button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  if (cur && /^(ST-Q1|RB-1-Heute|HE-5)/.test(cur)) go(R.heute(), {reset:true});
  else if (cur && /^(KA-[01]|ST-GE[EG]-6|BS-1)/.test(cur)) go(R.training(), {reset:true});
  else if (cur && /^ES-6/.test(cur)) go(R.abo(), {replace:true});
  else if (cur && /^ES-0/.test(cur)) show(cur, scrollJetzt());
});
const SPRUNG = {
  einstieg: () => { neuStart(false); return 'EN-0E'; },
  oeffnen: () => { st.checkin = false; st.krank = false; st.done = false; st.rb = false; start.ziel = () => R.heute(); return START.alltag[st.v === 'G' ? 'G' : 'E']; },
  erster: () => { neuStart(false); start.ziel = 'EN-0E'; return START.besonders[st.v === 'G' ? 'G' : 'E']; },
  checkin: () => { st.checkin = false; st.krank = false; st.done = false; return R.heute(); },
  heute: () => { st.checkin = true; st.krank = false; st.done = false; st.rb = false; return R.heute(); },
  erledigt: () => { st.checkin = true; st.krank = false; st.done = true; return R.heute(); },
  woche: () => R.training(), planen: () => { st.onb = false; return R.planStart(); },
  krank: () => { st.krank = true; st.fieber = false; st.krankSeen = 0; st.checkin = true; return R.heute(); },
  rueckblick: () => { st.rb = false; return STORY[st.v === 'G' ? 'G' : 'E'][0]; },
  erholung: () => R.erholung(), coach: () => R.coach(), einst: () => R.einst(),
  fuehrung: () => { st.fuZurueck = false; return vn('FU-1*'); }
};
document.getElementById('sprung').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go === 'alle') return liste();
  const id = SPRUNG[b.dataset.go](); go(id, {reset:true});
});

/* Alle Bildschirme */
function liste() {
  const dlg = document.getElementById('alle'), box = dlg.querySelector('.inhalt');
  if (!box.childElementCount) {
    for (const [pid, name] of Object.entries(D.seiten)) {
      const ids = Object.keys(S).filter(i => S[i].p === pid); if (!ids.length) continue;
      const h = document.createElement('h3'); h.textContent = name; box.appendChild(h);
      const g = document.createElement('div'); g.className = 'gitter';
      ids.forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = i;
        b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = i; b.lastChild.textContent = S[i].t; g.appendChild(b); });
      box.appendChild(g);
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('button[data-id]'); if (!b) return;
      dlg.close(); const id = b.dataset.id; if (S[id].v !== st.v) setV(S[id].v); go(id);
    });
  }
  dlg.showModal();
}
document.getElementById('alle-zu').addEventListener('click', () => document.getElementById('alle').close());

/* ---------- Start ---------- */
const start = {splash:true, ziel:null};
/* Startanimationen aus dem Canvas (Seite 10, LG-4 bis LG-7): erster Start und nach Updates die besondere, sonst die Alltagsfassung */
const START = {besonders: {E: 'LG-6-Reveal-besonders-eckig', G: 'LG-7-Reveal-besonders-Glas'}, alltag: {E: 'LG-4-Reveal-Alltag-eckig', G: 'LG-5-Reveal-Alltag-Glas'}};
function neuStart(mitSplash = true) {
  const v = st.v, abo = st.abo; st = NEU(); st.v = v; st.abo = abo; start.splash = mitSplash; start.ziel = null;
  if (mitSplash) { start.ziel = 'EN-0E'; go(START.besonders[v === 'G' ? 'G' : 'E'], {reset:true}); } else return 'EN-0E';
}
document.getElementById('neu').addEventListener('click', () => neuStart(true));
window.addEventListener('resize', passen); passen(); miniZeichnen();
function passen() {
  const schmal = innerWidth <= 560;
  document.body.classList.toggle('schmal', schmal);
  /* das ganze Handy passt immer auf den Bildschirm, auch am Handy: Hauptknopf und Leiste bleiben sichtbar */
  const s = schmal ? Math.min(innerWidth / 390, (innerHeight - 84) / 844) : Math.min(1, (innerHeight - 40) / 844, (innerWidth - 40) / 390);
  document.documentElement.style.setProperty('--s', s.toFixed(4));
  document.documentElement.style.setProperty('--ph', '844px');
}
const tiefe = decodeURIComponent(location.hash.slice(1));
if (tiefe && has(tiefe)) { setV(S[tiefe].v); st.checkin = true; start.splash = false; go(tiefe, {reset:true}); }
else neuStart(true);
/* Alles vorladen, damit Wechsel sofort gehen */
setTimeout(() => { Object.keys(S).reduce((p, id) => p.then(() => holen(id).catch(() => {})), Promise.resolve()); }, 1500);
window.ENTWURF_API = {go, back, holen, neuZeigen: () => show(cur, scrollJetzt()), get cur() { return cur; }, get st() { return st; }, set st(x) { st = x; }, MAP, R, vn, hist: () => hist};
})();
