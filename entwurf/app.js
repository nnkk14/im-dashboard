/* Klickbarer Entwurf: Ablauf zwischen den Canvas-Tafeln (Stand 08.12.2026).
   Jeder Bildschirm ist eine Tafel aus dem Canvas (s/<ID>.html). Diese Datei legt fest,
   welche Stelle wohin führt. Alle Werte sind Beispiele, nichts geht an intervals.icu. */
(() => {
'use strict';
const D = window.ENTWURF, S = D.screens;
const has = id => Object.prototype.hasOwnProperty.call(S, id);

/* ---------- Zustand ---------- */
const NEU = () => ({v:'E', abo:'plus', checkin:false, krank:false, krankSeen:0, ki:true, rb:true, done:false,
  onb:false, goal:'wk', ps:'triathlon', pz:'wk', ci:'normal', saetze:0, fragen:0});
let st = NEU();
let hist = [], cur = null, timer = null, storyT = null;

const vn = t => {
  if (!t.includes('*')) return t;
  const a = t.replace('*', st.v); if (has(a)) return a;
  const b = t.replace('*', 'E'); return has(b) ? b : a;
};
const partner = (id, v) => {
  const c = id.replace(/GE[EG]-/, 'GE' + v + '-').replace(/NB[EG]-/, 'NB' + v + '-')
    .replace(/^EX-[EG]/, 'EX-' + v).replace(/([0-9a-z])[EG]$/, '$1' + v);
  return has(c) ? c : null;
};

/* ---------- Wurzeln der Bereiche ---------- */
const R = {
  heute() {
    if (st.krank) return st.krankSeen++ > 0 ? vn('HE-2*') : vn('ST-NB*-5');
    if (!st.checkin) return vn('ST-GE*-0');
    if (st.done) return vn('ST-GE*-2');
    if (st.rb && st.v === 'E') return 'RB-1-Heute';
    return vn('ST-Q1*');
  },
  training: () => st.abo === 'free' ? vn('BS-1*') : vn('KA-1*'),
  plan: () => st.abo === 'free' ? vn('BS-1*') : vn('ST-GE*-6'),
  fortschritt: () => vn('ST-NB*-0'),
  verlauf: () => st.v === 'E' ? 'RB-0-Verlauf' : 'ST-NBG-1',
  erholung: () => vn('ER-0*'),
  coach: () => st.ki ? vn('ST-GE*-9') : vn('BS-4*'),
  einst: () => vn('ES-0*'),
  gestern: () => st.v === 'E' ? 'EI-1E' : 'DE-1G',
  planStart() { st.onb = st.onb || false; return st.v === 'G' ? 'PL-1G' : 'PL-0E'; },
  planErgebnis() {
    if (st.v === 'G') return st.pz === 'kraft' ? 'PL-5kG' : 'PL-5G';
    return ({wk:'PL-5E', dist:'PL-5cE', schnell:'PL-5dE', fit:'PL-5eE', kraft:'PL-5kE'})[st.pz] || 'PL-5E';
  },
  zurWoche() { if (st.onb) return vn('EN-7*'); return R.training(); }
};
const TAB = new Set(['heute','training','plan','fortschritt','verlauf','erholung','coach','einst']);

/* ---------- Regeln: Beschriftung -> Ziel ----------
   'text' = genau diese Beschriftung, '~text' = enthält den Text (auch in umgebenden Karten).
   Ziel: Bildschirm (mit * für eckig oder Glas), '@bereich', 'back', 'toast:…', 'chip', 'switch'
   oder eine Funktion, die eines davon zurückgibt. */
const GL = {
  'heute':'@heute', 'training':'@training', 'erholung':'@erholung', 'coach':'@coach',
  'woche':'@training', 'plan':'@plan', 'fortschritt':'@fortschritt', 'verlauf':'@verlauf',
  'einstellungen':'@einst', 'zurück':'back', 'schließen':'back', 'abbrechen':'back', 'verstanden':'back',
  'frag den coach':'@coach', 'liste':'repl:KA-1*', 'monat':'repl:KA-2*', 'schnellaktionen':'KA-8*', 'bereiche':'none'
};
const T_OFFEN = 'Im Entwurf nicht verbunden';
const TAGE = [
  ['~ruhetag', 'toast:Ruhetag. Hier ist nichts geplant.'],
  ['~kraft', 'DE-4*'], ['~ganzkörper', 'DE-4*'],
  ['~lauf', 'ST-GE*-3'], ['~rad', 'ST-GE*-3'], ['~schwimmen', 'ST-GE*-3'], ['~gehen', 'ST-GE*-3'],
  ['~spaziergang', 'ST-GE*-3'], ['~steigerungen', 'ST-GE*-3'], ['~test', 'FO-3bE']
];
const HEUTE = [
  ['details', 'ST-GE*-3'], ['anders', 'ST-GE*-1'],
  ['~wochenrückblick', () => { st.rb = false; return '@story'; }],
  ['~wie war es', '@gestern'],
  ['~ansehen', () => st.v === 'G' ? 'toast:Morgen ist Ruhetag.' : 'ST-GEE-3'],
  ['mehr', 'toast:Mehr zur Karte, im Entwurf nicht gestaltet'],
  ['~nach dem marathon', 'DE-2E'], ['~erholung', '@erholung'], ['~woche', '@training'],
  ['~zone 2', 'TR-2*'], ['~zügig', 'TR-2*']
];
const ZUR_WOCHE = ['zur woche', () => '@zurWoche'];
const PLAN_KOPF = [['~zielprüfung', 'toast:Erklärung zur Zielprüfung, im Entwurf nicht gestaltet'],
  ['~wann schaffst du es', 'toast:Erklärung der Schätzung, im Entwurf nicht gestaltet'],
  ['~woran du es merkst', 'toast:Erklärung zum Test, im Entwurf nicht gestaltet'],
  ['~phasen', 'toast:Ansicht der Phasen, im Entwurf nicht gestaltet']];
const weiterPlan = (n) => ['weiter', n];
const TAGWAHL = [['mo','tag'],['di','tag'],['mi','tag'],['do','tag'],['fr','tag'],['sa','tag'],['so','tag'],['sa lang','tag'],['so lang','tag'],['mo lang','tag'],['di lang','tag'],['mi lang','tag'],['do lang','tag'],['fr lang','tag']];
const wahl = (key, werte) => werte.map(([p, w]) => [p, () => { st[key] = w; return 'chip'; }]);

const M = {
  /* Einstieg */
  'EN-0E': [['~los geht', () => { st.onb = true; return 'EN-1E'; }],
    ['~mit beispieldaten', () => { st.onb = false; st.checkin = false; return '@heute'; }],
    ['~anmelden', 'EN-AE']],
  'EN-AE': [['~anmelden', () => { st.onb = false; st.checkin = false; toast('Angemeldet. Der Weg dafür ist noch offen.'); return '@heute'; }]],
  'EN-1E': [...wahl('goal', [['~wettkampf','wk'],['~fitter werden','fit'],['~gesund bleiben','gesund'],['~kraft aufbauen','kraft']]),
    ['weiter', () => { setV(st.goal === 'gesund' ? 'G' : 'E'); return 'EN-2*'; }]],
  'EN-2*': [['weiter', 'EN-3*']],
  'EN-3*': [['~mit intervals.icu anmelden', () => { toast('Verbunden (Beispiel)'); return 'EN-4*'; }],
    ['später verbinden', 'EN-4*'], ['öffnen', 'toast:Öffnet intervals.icu, im Entwurf nicht verbunden']],
  'EN-4*': [['weiter', 'EN-5*'], ...TAGWAHL],
  'EN-5*': [['einwilligen und weiter', () => { st.ki = true; return 'EN-5b*'; }],
    ['ohne ki weiter', () => { st.ki = false; return 'EN-5b*'; }],
    ['datenschutz lesen', 'toast:Text zum Datenschutz folgt'], ['code einlösen', 'ES-6*']],
  'EN-5b*': [['ziel einrichten', () => { st.onb = true; return R.planStart(); }], ['später', 'EN-7*']],
  'EN-6*': [['zu heute', 'EN-7*']],
  'EN-7*': [['~kurz durch die app', 'chip'], ['~direkt starten', 'chip'],
    ['weiter', () => { st.onb = false; st.checkin = false; st.rb = true; return '@heute'; }]],

  /* Heute und Check-in */
  'ST-GE*-0': [...wahl('ci', [['fit','fit'],['normal','normal'],['müde','müde'],['krank','krank']]),
    ['weiter', () => st.ci === 'krank' ? 'KA-10*' : 'ST-GE*-1'],
    ['überspringen', () => { st.checkin = true; return '@heute'; }], ['~deine nacht', '@erholung']],
  'ST-GE*-1': [['passt so', () => { st.checkin = true; return '@heute'; }],
    ['überspringen', () => { st.checkin = true; return '@heute'; }], ['~ablauf', 'TR-2*']],
  'ST-Q1*': HEUTE, 'HK-1*': HEUTE, 'RB-1-Heute': HEUTE,
  'ST-GE*-2': [['~morgen', () => st.v === 'G' ? 'toast:Morgen ist Ruhetag.' : 'ST-GEE-3'], ['~puls im verlauf', 'DE-1*']],
  'ST-GE*-3': [['~warum heute', 'HE-3*'], ['~ablauf', 'TR-2*']],
  'HE-1*': [['~rumpf', 'DE-4*'], ['~kraft zu hause', 'DE-4*'], ['~dehnen', 'toast:Dehnen, im Entwurf nicht gestaltet'],
    ['nein danke', 'toast:Ausgeblendet']],
  'HE-2*': [['noch krank', 'toast:Gute Besserung. Die App fragt morgen wieder.'],
    ['wieder gesund', () => { st.krank = false; toast('Schön, dass du wieder fit bist.'); return '@heute'; }]],
  'ST-NB*-5': [['wieder gesund', () => { st.krank = false; return '@heute'; }]],
  'ST-NB*-6': [['eintragen', 'KA-9*'], ['uhr verbinden', 'ES-2*']],
  'ST-NB*-8': [['erneut versuchen', 'toast:Lädt neu …'], ['verbindungen prüfen', 'ES-2*']],
  'TR-2*': [['pause', 'toast:Pausiert'],
    ['nächster abschnitt', () => { st.done = true; toast('Einheit geschafft'); return '@heute'; }]],

  /* Training */
  'KA-1*': [['~nächste woche', 'toast:Die Woche klappt auf.'], ...TAGE],
  'KA-2*': [['voriger monat', 'toast:' + T_OFFEN], ['nächster monat', 'toast:' + T_OFFEN], ...TAGE],
  'KA-3*': [['~nächste woche', 'toast:Die Woche klappt auf.'], ...TAGE],
  'KA-4*': [['~passt die woche noch', 'KA-5*'], ['rückgängig', () => { toast('Rückgängig gemacht'); return 'repl:KA-1*'; }], ...TAGE],
  'KA-5*': [['vorschlag übernehmen', () => { toast('Übernommen'); return '@training'; }],
    ['so lassen', '@training'], ['gut', '@training'], ...TAGE],
  'KA-6*': [['einheit ansehen', 'ST-GE*-3'], ['~mit einem anderen tag tauschen', 'KA-4*'],
    ['~in die nächste woche', 'KA-4*'], ['einheit löschen', 'KA-7*'], ...TAGE],
  'KA-7*': [['löschen', () => { toast('Einheit gelöscht'); return '@training'; }]],
  'KA-8*': [['einheit eintragen', 'repl:KA-9*'], ['krank oder pause eintragen', 'repl:KA-10*'], ['wettkampf eintragen', 'repl:KA-11*'], ...TAGE],
  'KA-9*': [['andere', 'repl:KA-9b*'], ['speichern', () => { toast('Gespeichert'); return 'repl:EI-4*'; }]],
  'KA-9b*': [['übernehmen', 'repl:KA-9*'], ['speichern', () => { toast('Gespeichert'); return 'repl:EI-4*'; }]],
  'KA-10*': [['~pause', 'repl:KA-10b*'],
    ['eintragen', () => { st.krank = true; st.krankSeen = 0; st.checkin = true; return '@heute'; }]],
  'KA-10b*': [['~krank, nur', 'repl:KA-10*'], ['~krank, auch', 'repl:KA-10*'], ['verletzt', 'repl:KA-10*'],
    ['eintragen', () => { toast('Pause eingetragen'); return '@heute'; }]],
  'KA-11*': [['~auf den wettkampf hin trainieren', () => { setV('E'); st.onb = false; return 'PL-0E'; }],
    ['eintragen', () => { toast('Wettkampf eingetragen'); return st.v === 'E' ? 'repl:WZ-2E' : 'back'; }]],
  'KA-12*': [['löschen', () => { toast('Plan gelöscht (im Entwurf nur zum Ansehen)'); return '@training'; }], ...PLAN_KOPF],
  'ST-GE*-6': [['plan ändern', () => { st.onb = false; return R.planStart(); }], ['plan löschen', 'KA-12*'], ...PLAN_KOPF, ...TAGE],
  'TR-1*': [...PLAN_KOPF, ['~kraft', 'DE-4*'], ['~stabi', 'DE-4*'], ['~gleichgewicht', 'DE-4*'],
    ['~beweglichkeit', 'toast:Beweglichkeit, im Entwurf nicht gestaltet']],
  'BS-1*': [['plus ansehen', 'ES-6*']],
  'BS-2*': [['plan neu erstellen', 'toast:Wieder möglich ab Donnerstag.'], ...PLAN_KOPF],
  'BS-4*': [['~ich willige', 'haken'], ['~mindestens 18', 'haken'], ['zustimmen', () => { st.ki = true; return 'repl:ST-GE*-9'; }], ['nicht jetzt', '@heute']],

  /* Plan erstellen */
  'PL-0E': [...wahl('ps', [['laufen','laufen'],['rad','rad'],['schwimmen','schwimmen'],['triathlon','triathlon'],['kraft','kraft']]),
    ['weiter', () => st.ps === 'kraft' ? (st.pz = 'kraft', 'PL-K1E') : 'PL-1E']],
  'PL-1E': [...wahl('pz', [['~ein wettkampf','wk'],['~eine distanz','dist'],['~schneller werden','schnell'],['~einfach fitter','fit']]),
    ['weiter', () => ({wk: ({rad:'PL-1dE', schwimmen:'PL-1eE'})[st.ps] || 'PL-1bE', dist:'PL-1cE', schnell:'PL-1gE', fit:'PL-2E'})[st.pz] || 'PL-1bE']],
  'PL-1G': [['weiter', () => { st.pz = 'gesund'; return 'PL-2G'; }]],
  'PL-1bE': [weiterPlan('PL-2E'), ['~noch einen wettkampf', 'KA-11E']],
  'PL-1cE': [weiterPlan('PL-2E')], 'PL-1fE': [weiterPlan('PL-2E')], 'PL-1gE': [weiterPlan('PL-2E')],
  'PL-1dE': [weiterPlan('PL-2E'), ['~noch einen wettkampf', 'KA-11E']],
  'PL-1eE': [weiterPlan('PL-2E'), ['~noch einen wettkampf', 'KA-11E']],
  'PL-2*': [weiterPlan('PL-3*'), ['ändern', 'ES-1*']],
  'PL-3*': [['kraft einplanen', 'PL-4*'], ['ohne kraft planen', 'PL-4*']],
  'PL-K1*': [weiterPlan('PL-K2*')], 'PL-K2*': [weiterPlan('PL-K3*')], 'PL-K3*': [weiterPlan('PL-K4*'), ['ändern', 'ES-1*']],
  'PL-K4*': [['ausdauer einplanen', () => { st.pz = 'kraft'; return 'PL-4*'; }], ['ohne ausdauer planen', () => { st.pz = 'kraft'; return 'PL-4*'; }]],
  'PL-5*': [ZUR_WOCHE, ...PLAN_KOPF, ...TAGE], 'PL-5cE': [ZUR_WOCHE, ...PLAN_KOPF, ...TAGE], 'PL-5dE': [ZUR_WOCHE, ...PLAN_KOPF, ...TAGE],
  'PL-5eE': [ZUR_WOCHE, ...PLAN_KOPF, ...TAGE], 'PL-5k*': [ZUR_WOCHE, ...PLAN_KOPF, ...TAGE],
  'PL-5bE': [ZUR_WOCHE, ['~so machst du den test', 'FO-3bE'], ['test heute machen', 'FO-3bE'], ...TAGE],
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
  'DE-4*': [['starten', () => { st.saetze = 0; return 'DE-4b*'; }]],
  'DE-4b*': [['satz geschafft', () => { st.saetze++; return 'repl:DE-4c*'; }], ['~anders gemacht', 'toast:Wiederholungen und Gewicht ändern'],
    ['~figur', 'toast:Video zur Übung, im Entwurf nicht verbunden']],
  'DE-4c*': [['weiter', () => naechsterSatz()], ['pause überspringen', () => naechsterSatz()]],
  'EI-2*': [['von der ki bewerten lassen', 'toast:Die KI bewertet die Einheit. Das dauert ein paar Sekunden.']],
  'EI-3E': [['ja, triathlon', 'repl:DE-3E'], ['nein, einzeln', 'back']],
  'EI-4*': [['löschen', 'toast:Eintrag gelöscht'], ['einheit eintragen', 'KA-9*']],

  /* Verlauf und Fortschritt */
  'RB-0-Verlauf': [['~woche 48', () => '@story'], ['~november', 'toast:Monatsrückblick noch offen'],
    ['~oktober', 'toast:Monatsrückblick noch offen'], ['alle', 'chip'], ['laufen', 'VE-1E'], ['rad', 'VE-1E'],
    ['schwimmen', 'VE-1E'], ['kraft', 'VE-1E'], ['~schwimmen, technik', 'EI-1E'], ['~lauf, lang', 'DE-1E'],
    ['~intervalle', 'DE-1E'], ['~rad, locker', 'EI-2E'], ['~kraft, ganzkörper', 'toast:' + T_OFFEN]],
  'ST-NBE-1': [['alle', 'chip'], ['laufen', 'VE-1E'], ['rad', 'VE-1E'], ['schwimmen', 'VE-1E'], ['kraft', 'VE-1E'],
    ['~schwimmen, technik', 'EI-1E'], ['~lauf, lang', 'DE-1E'], ['~intervalle', 'DE-1E'], ['~rad, locker', 'EI-2E']],
  'ST-NBG-1': [['alle', 'chip'], ['laufen', 'VE-1G'], ['gehen', 'VE-1G'], ['kraft', 'VE-1G'],
    ['~spaziergang', 'DE-1G'], ['~zügig gehen', 'DE-1G'], ['~lauf, locker', 'EI-2G']],
  'VE-1*': [['alle', 'back'], ['~intervalle', 'DE-1E'], ['~spaziergang', 'DE-1G']],
  'ST-NBE-0': [['~bestzeiten', 'FO-1E'], ['~zonen', 'ZO-1E'], ['~geschätzte zeiten', 'FO-2E'], ['~stunden pro woche', 'FO-5E']],
  'ST-NBG-0': [['~rekorde', 'FO-1G'], ['~ruhepuls', 'FO-6G'], ['~bewegung pro woche', 'FO-4G'], ['~diese woche', 'FO-2G']],
  'FO-3E': [['~so geht der test', 'FO-3bE'], ['werte ändern', 'toast:' + T_OFFEN]], 'FO-3G': [['werte ändern', 'toast:' + T_OFFEN]],
  'FO-3bE': [['test in den plan legen', () => { toast('Test für Dienstag eingeplant'); return 'back'; }]],
  'ZO-1E': [['zonen erklärt', 'EX-E4']],

  /* Erholung */
  'ER-0*': [['~erholung 71', 'EX-*1'], ['~herzvariabilität', () => st.v === 'E' ? 'EX-E2' : 'toast:' + T_OFFEN],
    ['~62 ms', () => st.v === 'E' ? 'EX-E2' : 'toast:' + T_OFFEN], ['~ruhepuls', () => st.v === 'E' ? 'EX-E3' : 'toast:' + T_OFFEN],
    ['~dein check-in', () => { st.checkin = false; return vn('ST-GE*-0'); }], ['~belastung', 'toast:' + T_OFFEN], ['~schlaf', 'toast:' + T_OFFEN]],
  'EX-E0': [['~erholung 71', 'EX-E1'], ['~dein check-in', () => { st.checkin = false; return vn('ST-GE*-0'); }]],
  'ER-1*': [['krank oder pause eintragen', 'KA-10*']],

  /* Coach */
  'ST-GE*-9': [['~statt', 'CO-1*'], ['~was mache ich morgen', 'CO-1*'], ['~knie tut weh', 'CO-2*'], ['~essen vor dem', 'WZ-1*'],
    ['senden', 'CO-1*']],
  'CO-1*': [['~für heute übernehmen', () => { toast('Für heute übernommen'); return '@heute'; }],
    ['neues gespräch', 'repl:ST-GE*-9'], ['senden', 'BS-3*']],
  'CO-2*': [['eintragen', () => { st.krank = true; st.krankSeen = 0; st.checkin = true; return '@heute'; }],
    ['nein', 'toast:Nicht eingetragen'], ['neues gespräch', 'repl:ST-GE*-9'], ['senden', 'BS-3*']],

  /* Einstellungen */
  'ES-0*': [['~über dich', 'ES-1*'], ['~ziel und sportarten', 'toast:Ziel ändern läuft über „Plan ändern“. Hier im Entwurf nicht verbunden.'],
    ['~garmin', 'ES-2*'], ['~apple health', 'ES-2*'], ['~einheiten der app auf die uhr', 'switch'], ['~check-in am morgen', 'switch'],
    ['~bewegung reduzieren', 'switch'], ['~einwilligung', 'ES-5*'], ['~code einlösen', 'ES-6*'], ['~abo', 'ES-6*'],
    ['~sicherung', 'ES-3*'], ['~deine daten', 'ES-4*'], ['~feedback geben', 'ES-7*'], ['~hilfe und begriffe', 'ES-8*'],
    ['~datenschutz und impressum', 'toast:Texte folgen']],
  'ES-1*': [['speichern', () => { toast('Gespeichert'); return 'back'; }], ...TAGWAHL],
  'ES-2*': [['trennen', 'toast:Trennen fragt vorher nach (nicht gestaltet).'], ['~einheiten der app auf die uhr', 'switch'],
    ['~apple health', 'toast:Anbindung offen'], ['~garmin', 'toast:Anbindung offen'], ['~coros', 'toast:Anbindung offen'],
    ['~polar', 'toast:Anbindung offen'], ['~whoop', 'toast:Anbindung offen'], ['~oura', 'toast:Anbindung offen'],
    ['~andere über intervals.icu', 'toast:Anbindung offen']],
  'ES-3*': [['jetzt sichern', 'toast:Gesichert'], ['~automatisch sichern', 'switch'], ['sicherung löschen', 'toast:Fragt vorher nach (nicht gestaltet).']],
  'ES-4*': [['alle daten löschen', 'ES-4b*'], ['~meine daten herunterladen', 'toast:Die Datei wird erstellt.']],
  'ES-4b*': [['löschen', () => { neuStart(); return 'none'; }], ['~meine daten herunterladen', 'toast:Die Datei wird erstellt.']],
  'ES-5*': [['einwilligung widerrufen', () => { st.ki = false; toast('Einwilligung widerrufen. Der Coach fragt jetzt danach.'); return 'back'; }],
    ['datenschutz lesen', 'toast:Text zum Datenschutz folgt']],
  'ES-6*': [['einlösen', 'toast:Code eingelöst (Beispiel)'], ['abo ändern', 'toast:Abo-Auswahl noch offen'],
    ['abo kündigen', 'toast:Kündigen ist noch offen']],
  'ES-7*': [['senden', () => { toast('Danke für dein Feedback'); return 'back'; }]],
  'ES-8*': [['~begriffe erklärt', 'WZ-4*'], ['~führung durch die app', 'EN-7*'], ['~anleitung für die testphase', 'toast:' + T_OFFEN],
    ['datenschutz', 'toast:Text folgt'], ['impressum', 'toast:Text folgt'], ['~lizenzen', 'toast:Liste der Lizenzen folgt']],

  /* Werkzeuge */
  'WZ-2E': [['wettkampf eintragen', 'KA-11E'], ['~ironman frankfurt', 'WZ-3E'], ['~halbmarathon freiburg', 'WZ-3E'],
    ['~silvesterlauf', 'WZ-3E'], ['~frankfurt marathon', 'toast:Vergangener Wettkampf']],
  'WZ-3E': [['wettkampf bearbeiten', 'KA-11E'], ['neu suchen', 'toast:Die KI sucht neu.']],
  'WZ-5*': [['auf sonntag legen', 'KA-4*']],

  /* Rückblick */
  'RB-C4-Teilen-Auswahl': [['~seite teilen', () => { toast('Hier öffnet sich das Teilen-Menü des Handys.'); return 'back'; }],
    ['~seiten teilen', () => { toast('Hier öffnet sich das Teilen-Menü des Handys.'); return 'back'; }]],
  'LG-1-Home': [['~l1', 'LG-2-Start-eckig'], ['~l2', 'LG-2-Start-eckig'], ['~l7', 'LG-2-Start-eckig']]
};
/* * in Schlüsseln für eckig und Glas auflösen */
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
const LANG_DRUECKEN = new Set(['KA-1E','KA-1G','KA-2E','KA-2G','KA-5E','KA-5G','ST-GEE-6','ST-GEG-6']);

function naechsterSatz() {
  if (st.saetze >= 3) { toast('Krafteinheit geschafft'); while (hist.length > 1 && /^DE-4/.test(hist[hist.length - 1])) hist.pop(); show(hist[hist.length - 1]); return 'none'; }
  return 'repl:DE-4b*';
}

/* ---------- Anzeige ---------- */
const frames = [document.getElementById('fa'), document.getElementById('fb')];
let aktiv = 0;
const cache = new Map();
async function holen(id) {
  if (cache.has(id)) return cache.get(id);
  const r = await fetch('s/' + id + '.html'); const t = await r.text(); cache.set(id, t); return t;
}
function go(id, o = {}) {
  if (!id || id === 'none') return;
  if (o.reset) hist = [id]; else if (o.replace && hist.length) hist[hist.length - 1] = id; else hist.push(id);
  show(id);
}
function back() {
  if (hist.length > 1) { hist.pop(); show(hist[hist.length - 1]); }
  else go(R.heute(), {reset:true});
}
let ladeNr = 0;
async function show(id) {
  if (!has(id)) { toast('Bildschirm fehlt: ' + id); return; }
  const nr = ++ladeNr; clearTimeout(timer); clearTimeout(storyT);
  const html = await holen(id); if (nr !== ladeNr) return;
  const neu = frames[1 - aktiv], alt = frames[aktiv];
  neu.onload = () => {
    if (nr !== ladeNr) return;
    verbinden(neu, id);
    neu.classList.add('an'); alt.classList.remove('an'); aktiv = 1 - aktiv; cur = id;
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
    nachLaden(id); melden(id);
  };
  neu.srcdoc = html;
}
function nachLaden(id) {
  if (/^PL-4/.test(id)) timer = setTimeout(() => { if (cur === id) go(R.planErgebnis(), {replace:true}); }, 6500);
  if (id === 'LG-2-Start-eckig' || id === 'LG-3-Start-Glas') { if (hist.length === 1 && start.splash) timer = setTimeout(() => { start.splash = false; go('EN-0E', {reset:true}); }, 1800); }
  const seq = STORY[st.v === 'G' ? 'G' : 'E'], i = seq.indexOf(id);
  if (i >= 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) storyT = setTimeout(() => storyWeiter(1), 7000);
  document.getElementById('ort').textContent = id + ' · ' + S[id].t;
}
function melden(id) { if (window.ENTWURF_LOG) window.ENTWURF_LOG.push(id); }

/* ---------- Tippen ---------- */
const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/ß/g, 'ss');
const lab = el => norm(el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder);
const CTL = 'button,a,[role=tab],[role=button],[role=switch],input,textarea,select,[aria-label]';

function verbinden(f, id) {
  const d = f.contentDocument; if (!d) return;
  let druck = null, lang = false;
  d.addEventListener('click', e => tippen(e, d, id, lang && (lang = false, true)), true);
  d.addEventListener('pointerdown', e => {
    if (!LANG_DRUECKEN.has(id)) return;
    const z = e.target.closest('button,a'); if (!z || !/^(mo|di|mi|do|fr|sa|so)\b/i.test(norm(z.innerText))) return;
    druck = setTimeout(() => { lang = true; go(vn('KA-6*')); }, 450);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => d.addEventListener(t, () => clearTimeout(druck)));
  d.addEventListener('contextmenu', e => e.preventDefault());
  d.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input,textarea')) { e.preventDefault(); const r = (MAP[id] || []).find(([p]) => p === 'senden'); if (r) act(r[1], e.target); }
  });
  d.querySelectorAll('a[href]').forEach(a => a.removeAttribute('href'));
}
function tippen(e, d, id, nachLang) {
  if (nachLang) { e.preventDefault(); e.stopPropagation(); return; }
  const t = e.target, ctl = t.closest(CTL);
  if (ctl && ctl.matches('input,textarea,select')) return;
  e.preventDefault();
  const L = ctl ? lab(ctl) : '';
  if (istStory(id) && !/^(schließen|teilen)$/.test(L)) return storyTippen(e, d, id);
  if (istStory(id) && L === 'teilen') return go('RB-C4-Teilen-Auswahl');
  const regeln = MAP[id] || [];
  if (ctl) {
    for (const [p, a] of regeln) if (p[0] !== '~' && p === L) return act(a, ctl);
    if (Object.prototype.hasOwnProperty.call(GL, L)) return act(GL[L], ctl);
    if (/^schritt \d/.test(L)) return;
    for (const [p, a] of regeln) if (p[0] === '~' && L.includes(p.slice(1))) return act(a, ctl);
  }
  const H = d.defaultView.innerHeight;
  const knopf = ctl && ctl.matches('button,a,[role=tab],[role=button],[role=switch]');
  for (let n = t; n && n.nodeType === 1 && !n.classList.contains('scr'); n = n.parentElement) {
    if (n.getBoundingClientRect().height > H * 0.55) break;
    if (knopf && !ctl.contains(n)) break;
    const tx = norm(n.getAttribute('aria-label') || n.innerText);
    for (const [p, a] of regeln) if (p[0] === '~' && tx.includes(p.slice(1))) return act(a, n);
  }
  if (!ctl) return;
  if (ctl.getAttribute('role') === 'switch' || ctl.querySelector('[role=switch]')) return schalter(ctl);
  if (/^(button|a)$/i.test(ctl.tagName) || /tab|button/.test(ctl.getAttribute('role') || '')) {
    if (chip(ctl)) return;
    toast(T_OFFEN); offen(id, L);
  }
}
function offen(id, L) { if (window.ENTWURF_OFFEN) window.ENTWURF_OFFEN.push([id, L]); }
function act(a, el) {
  if (typeof a === 'function') a = a(el);
  if (!a || a === 'none') return;
  if (a === 'back') return back();
  if (a === 'chip') return void chip(el.closest('button,a,[role=tab]') || el);
  if (a === 'switch') return schalter(el);
  if (a === 'tag') return tag(el);
  if (a === 'haken') return haken(el);
  if (a.startsWith('toast:')) return toast(a.slice(6));
  if (a === '@story') return storyStart();
  if (a[0] === '@') { const k = a.slice(1); return go(R[k](), {reset: TAB.has(k)}); }
  if (a.startsWith('repl:')) return go(vn(a.slice(5)), {replace:true});
  go(vn(a));
}

/* Auswahl: gleichartige Knöpfe in einer Gruppe tauschen ihr Aussehen */
const PROPS = ['backgroundColor', 'backgroundImage', 'color', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle', 'fontWeight', 'boxShadow'];
function bild(x) { const c = x.ownerDocument.defaultView.getComputedStyle(x); return PROPS.map(k => c[k]); }
function setzen(x, werte) { PROPS.forEach((k, i) => { x.style[k] = werte[i]; }); }
function aussehen(x) { return [bild(x), [...x.querySelectorAll('*')].map(y => { const c = y.ownerDocument.defaultView.getComputedStyle(y); return [c.color, c.backgroundColor]; })]; }
function anwenden(x, a) {
  setzen(x, a[0]); const k = [...x.querySelectorAll('*')];
  if (k.length === a[1].length) k.forEach((y, i) => { y.style.color = a[1][i][0]; y.style.backgroundColor = a[1][i][1]; });
}
function chip(el) {
  const p = el.parentElement; if (!p) return false;
  const sib = [...p.children].filter(x => x.tagName === el.tagName);
  if (sib.length < 2) return false;
  const sig = x => { const c = x.ownerDocument.defaultView.getComputedStyle(x); return [c.backgroundColor, c.borderTopColor, c.borderTopWidth].join('|'); };
  const gr = new Map(); sib.forEach(x => { const k = sig(x); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(x); });
  if (gr.size === 1) return true;
  const gruppen = [...gr.values()].sort((a, b) => a.length - b.length), A = gruppen[0];
  const B = gruppen.find(g => g !== A && !g.includes(el)) || gruppen[gruppen.length - 1];
  if (A.length === 1 && gr.size === 2 || A.length === 1 && !A.includes(el) && gruppen.filter(g => g.length === 1).length === 1) {
    if (A[0] === el) return true;                       // genau eine Wahl: tauschen
    const sel = aussehen(A[0]), uns = aussehen(el);
    anwenden(el, sel); anwenden(A[0], uns); return true;
  }
  const ziel = A.includes(el) ? (gruppen.find(g => g !== A) || A)[0] : A[0];   // mehrere Wahlen: umschalten
  anwenden(el, aussehen(ziel)); return true;
}
/* Häkchen der Einwilligung, Zustimmen erst mit beiden */
function haken(el) {
  const zeile = el.closest('div'), box = zeile && zeile.querySelector('span'); if (!box) return;
  const d = box.ownerDocument, an = box.dataset.an === '1';
  const acc = st.v === 'E' ? '#FFD60A' : '#E2B12A';
  box.dataset.an = an ? '0' : '1';
  box.style.background = an ? 'transparent' : acc; box.style.borderColor = an ? '#4A4C53' : acc;
  box.innerHTML = an ? '' : '<svg width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const alle = [...d.querySelectorAll('[data-an]')], btn = d.querySelector('button[disabled]') || d.querySelector('button[data-war-aus]');
  if (!btn) return;
  const fertig = alle.length >= 2 && alle.every(x => x.dataset.an === '1');
  if (fertig) { btn.removeAttribute('disabled'); btn.dataset.warAus = '1'; btn.style.background = acc; btn.style.color = '#000'; }
  else { btn.setAttribute('disabled', ''); btn.style.background = '#3A3C42'; btn.style.color = '#8E8E93'; }
}
/* Trainingstage: frei, Training, lange Einheit */
function tag(el) {
  const b = el.closest('button'); if (!b) return;
  const c = b.ownerDocument.defaultView.getComputedStyle(b), bg = c.backgroundColor, lang = b.querySelector('span');
  const acc = st.v === 'E' ? '#FFD60A' : '#E2B12A';
  const frei = bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent', weiss = bg === 'rgb(255, 255, 255)';
  if (frei) { Object.assign(b.style, {background:'#FFFFFF', color:'#000', border:'0', fontWeight:'700'}); }
  else if (weiss) {
    Object.assign(b.style, {background:acc, color:'#000', border:'0', fontWeight:'700', lineHeight:'1.05'});
    if (!lang) { const sp = b.ownerDocument.createElement('span'); sp.textContent = 'lang';
      sp.setAttribute('style', 'display:block;font-size:11px;font-weight:600;text-transform:none;letter-spacing:0'); b.appendChild(sp); }
  } else {
    Object.assign(b.style, {background:'transparent', color:'#FFFFFF', border:'1px solid #4A4C53', fontWeight:'500'});
    if (lang) lang.remove();
  }
}
function schalter(el) {
  const s = el.getAttribute('role') === 'switch' ? el : el.querySelector('[role=switch]'); if (!s) return;
  const an = s.getAttribute('aria-checked') === 'true', k = s.firstElementChild;
  if (an) s.dataset.akzent = s.style.background;
  s.setAttribute('aria-checked', String(!an));
  s.style.background = an ? '#3A3C42' : (s.dataset.akzent || (st.v === 'E' ? '#FFD60A' : '#E2B12A'));
  if (k) k.style.left = an ? '3px' : '23px';
}

/* Geschichte (Wochenrückblick) */
function storyStart() {
  const seq = STORY[st.v === 'G' ? 'G' : 'E'];
  go(seq[0]);
}
function storyWeiter(r) {
  const seq = STORY[st.v === 'G' ? 'G' : 'E'], i = seq.indexOf(cur);
  if (i < 0) return back();
  const j = i + r;
  if (j < 0) return;
  if (j >= seq.length) {
    while (hist.length > 1 && istStory(hist[hist.length - 1])) hist.pop();
    if (hist[hist.length - 1] === 'RB-1-Heute' || hist.length === 1 && istStory(hist[0])) return go(R.heute(), {reset:true});
    return show(hist[hist.length - 1]);
  }
  go(seq[j], {replace:true});
}
function storyTippen(e, d, id) {
  const w = d.defaultView.innerWidth;
  if (STORY.E.includes(id) || STORY.G.includes(id)) return storyWeiter(e.clientX < w / 3 ? -1 : 1);
  back();
}

/* ---------- Hinweis ---------- */
let toastT = null;
function toast(t) {
  const el = document.getElementById('toast'); el.textContent = t; el.classList.add('an');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('an'), 2600);
}

/* ---------- Steuerung neben dem Handy ---------- */
function setV(v) {
  st.v = v;
  document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
}
document.getElementById('seg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.v === st.v) return;
  setV(b.dataset.v);
  const p = cur && partner(cur, st.v);
  if (p) { hist = hist.map(h => partner(h, st.v) || h); show(p); } else go(R.heute(), {reset:true});
});
document.getElementById('abo').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  st.abo = b.dataset.a;
  document.querySelectorAll('#abo button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  if (cur && /^(KA-1|ST-GE[EG]-6|BS-1)/.test(cur)) go(R.training(), {reset:true});
});
const SPRUNG = {
  einstieg: () => { neuStart(false); return 'EN-0E'; },
  checkin: () => { st.checkin = false; st.krank = false; st.done = false; return R.heute(); },
  heute: () => { st.checkin = true; st.krank = false; st.done = false; st.rb = false; return R.heute(); },
  erledigt: () => { st.checkin = true; st.krank = false; st.done = true; return R.heute(); },
  woche: () => R.training(), planen: () => { st.onb = false; return R.planStart(); },
  krank: () => { st.krank = true; st.krankSeen = 0; st.checkin = true; return R.heute(); },
  rueckblick: () => { st.rb = false; return STORY[st.v === 'G' ? 'G' : 'E'][0]; },
  erholung: () => R.erholung(), coach: () => R.coach(), einst: () => R.einst()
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
const start = {splash:true};
function neuStart(mitSplash = true) {
  const v = st.v, abo = st.abo; st = NEU(); st.v = v; st.abo = abo; start.splash = mitSplash;
  if (mitSplash) go(v === 'G' ? 'LG-3-Start-Glas' : 'LG-2-Start-eckig', {reset:true}); else return 'EN-0E';
}
document.getElementById('neu').addEventListener('click', () => neuStart(true));
window.addEventListener('resize', passen); passen();
function passen() {
  const schmal = innerWidth <= 560;
  document.body.classList.toggle('schmal', schmal);
  const s = schmal ? innerWidth / 390 : Math.min(1, (innerHeight - 40) / 844, (innerWidth - 40) / 390);
  document.documentElement.style.setProperty('--s', s.toFixed(4));
  document.documentElement.style.setProperty('--ph', schmal ? Math.floor((innerHeight - 44) / s) + 'px' : '844px');
}
const tiefe = decodeURIComponent(location.hash.slice(1));
if (tiefe && has(tiefe)) { setV(S[tiefe].v); st.checkin = true; start.splash = false; go(tiefe, {reset:true}); }
else neuStart(true);
/* Alles vorladen, damit Wechsel sofort gehen */
setTimeout(() => { Object.keys(S).reduce((p, id) => p.then(() => holen(id).catch(() => {})), Promise.resolve()); }, 1500);
window.ENTWURF_API = {go, back, holen, get cur() { return cur; }, get st() { return st; }, set st(x) { st = x; }, MAP, R, vn, hist: () => hist};
})();
