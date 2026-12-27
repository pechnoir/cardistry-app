// Einstellungen und Fortschritt, nur lokal in diesem Browser.
const SCHLUESSEL = 'cardistry.v1';
export const FARBEN = { orange: '#ff9f0a', gelb: '#ffd60a', gruen: '#30d158', blau: '#64d2ff', lila: '#c79bff', rosa: '#ff8fa8' };
export const SYMBOLE = ['♠', '♥', '♦', '♣', '★', '∞'];
const STANDARD = {
  linkshaender: false, kategorie: 'alle', sortierung: 'schwierigkeit', absteigend: false,
  lohnt: false,
  krone: false,
  lexikonArt: 'alle',
  komboArt: 'alle', komboSortierung: 'schwierigkeit', komboAbsteigend: false,
  lernen: {}, // je Skill: { status: 'will' | 'uebe' | 'kann', stufe: 1–4, geuebt: Zeitpunkt, abstand: 0–5 (siehe plan.js) }
  kombos: [], // { id, name, skills: [ids] }
  fehler: {}, // je Ursache: { anzahl, zuletzt }
  deck: null, // letzter Deck-Check: { datum, befunde }
  profil: { name: '', symbol: '♠', farbe: 'orange' },
  ziel: 3, // so viele Skills pro Tag schlägt der Plan vor
  favoriten: [], // ids
  nurFavoriten: false,
  pfad: 'gemischt', // gewählter Lernpfad
  geschafft: [], // fertige Kombos, die sitzen (ids aus kombos.json)
  runde: 10, ton: true, // Übungsrunde: Minuten und Signal
  tagebuch: null, // je Tag: { skill-id oder "kombo-…": Punkte }, siehe punkte.js
  notizen: {}, // je Skill ein eigener Text
  schleifen: {}, // je Video: { von, bis } in Sekunden
  quiz: { beste: 0, offen: [] }, // beste Runde und zuletzt falsch Geratenes
  autoSchritt: 0, // Schrittmodus: Sekunden je Schritt, 0 = von Hand
  tempo: 80, schlaege: 8, // Showmodus: Schläge pro Minute und pro Trick
  deckAnsicht: 'zwei', deckMarke: 'alle', deckSortierung: 'preis', deckAbsteigend: false,
  deckVisuell: '', deckStil: '', deckLieferbar: false, deckNurFavoriten: false, // Filter: '' = aus, sonst 'alle' oder eine Art
  deckFavoriten: [], // ids
  gesichert: null, // Zeitpunkt der letzten Sicherung
};

function lade() {
  try {
    return { ...STANDARD, ...JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}') };
  } catch {
    return { ...STANDARD };
  }
}

export const zustand = lade();

export function merke(aenderung) {
  Object.assign(zustand, aenderung);
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(zustand));
  } catch {
    // Privater Modus oder voller Speicher: App läuft weiter, merkt sich aber nichts.
  }
}

// Übernimmt aus einer Sicherungsdatei nur, was die App kennt und was gültig ist.
export function bereinige(roh) {
  const istId = (x) => typeof x === 'string' && /^[a-z0-9-]{1,60}$/.test(x);
  const objekt = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const zeit = (x) => (typeof x === 'string' && !Number.isNaN(Date.parse(x)) ? new Date(Math.min(Date.parse(x), Date.now())).toISOString() : undefined);
  const ganz = (x, von, bis) => (Number.isInteger(x) && x >= von && x <= bis ? x : undefined);
  const paare = (x, fn) => Object.fromEntries(Object.entries(objekt(x)).filter(([id]) => istId(id)).map(([id, w]) => [id, fn(objekt(w))]).filter(([, w]) => w));
  const neu = JSON.parse(JSON.stringify(STANDARD));
  for (const k of ['linkshaender', 'absteigend', 'lohnt', 'krone', 'nurFavoriten', 'komboAbsteigend', 'deckAbsteigend', 'deckLieferbar', 'deckNurFavoriten']) neu[k] = roh[k] === true;
  if (istId(roh.kategorie)) neu.kategorie = roh.kategorie;
  if (['effekt', 'lernzeit'].includes(roh.sortierung)) neu.sortierung = roh.sortierung;
  if (['effekt', 'lernzeit'].includes(roh.komboSortierung)) neu.komboSortierung = roh.komboSortierung;
  if (['klassiker', 'vorschlag'].includes(roh.komboArt)) neu.komboArt = roh.komboArt;
  if (['griff', 'begriff', 'skill'].includes(roh.lexikonArt)) neu.lexikonArt = roh.lexikonArt;
  neu.lernen = paare(roh.lernen, (s) => ({
    status: ['will', 'uebe', 'kann'].includes(s.status) ? s.status : null,
    stufe: ganz(s.stufe, 1, 4) ?? 1, geuebt: zeit(s.geuebt), abstand: ganz(s.abstand, 0, 5),
  }));
  neu.fehler = paare(roh.fehler, (f) => zeit(f.zuletzt) && {
    anzahl: ganz(f.anzahl, 1, 1e6) ?? 1, zuletzt: zeit(f.zuletzt), skill: istId(f.skill) ? f.skill : undefined,
  });
  const gesehen = new Set(['vorlage']);
  for (const k of Array.isArray(roh.kombos) ? roh.kombos.map(objekt) : []) {
    if (!istId(k.id) || gesehen.has(k.id) || !Array.isArray(k.skills)) continue;
    gesehen.add(k.id);
    neu.kombos.push({ id: k.id, name: String(k.name ?? '').slice(0, 60), skills: k.skills.filter(istId).slice(0, 200) });
  }
  const deck = objekt(roh.deck);
  if (zeit(deck.datum) && Array.isArray(deck.befunde)) neu.deck = { datum: zeit(deck.datum), befunde: deck.befunde.filter(istId) };
  const profil = objekt(roh.profil);
  neu.profil = {
    name: typeof profil.name === 'string' ? profil.name.slice(0, 30) : '',
    symbol: SYMBOLE.includes(profil.symbol) ? profil.symbol : '♠',
    farbe: Object.keys(FARBEN).includes(profil.farbe) ? profil.farbe : 'orange',
  };
  neu.ziel = ganz(roh.ziel, 1, 8) ?? 3;
  for (const k of ['favoriten', 'deckFavoriten']) neu[k] = [...new Set(Array.isArray(roh[k]) ? roh[k].filter(istId) : [])];
  if (istId(roh.pfad)) neu.pfad = roh.pfad;
  neu.geschafft = [...new Set(Array.isArray(roh.geschafft) ? roh.geschafft.filter(istId) : [])];
  if ([5, 10, 20].includes(roh.runde)) neu.runde = roh.runde;
  neu.ton = roh.ton !== false;
  if (roh.tagebuch && typeof roh.tagebuch === 'object') { // Ältere Sicherungen haben noch keins.
    neu.tagebuch = {};
    for (const [tag, was] of Object.entries(objekt(roh.tagebuch))) {
      if (!/^\d{4}-\d\d-\d\d$/.test(tag) || Number.isNaN(Date.parse(tag)) || tag > tagName(new Date())) continue;
      const gut = Object.entries(objekt(was)).filter(([id, p]) => istId(id) && ganz(p, 1, 100));
      if (gut.length) neu.tagebuch[tag] = Object.fromEntries(gut);
    }
  }
  for (const [id, t] of Object.entries(objekt(roh.notizen))) if (istId(id) && typeof t === 'string' && t.trim()) neu.notizen[id] = t.slice(0, 1000);
  for (const [id, s] of Object.entries(objekt(roh.schleifen))) {
    const { von, bis } = objekt(s);
    if (/^[\w-]{11}$/.test(id) && Number.isFinite(von) && Number.isFinite(bis) && von >= 0 && bis > von && bis < 86400) neu.schleifen[id] = { von, bis };
  }
  const quiz = objekt(roh.quiz);
  neu.quiz = { beste: ganz(quiz.beste, 0, 8) ?? 0, offen: Array.isArray(quiz.offen) ? [...new Set(quiz.offen.filter(istId))] : [] };
  if ([15, 30, 60].includes(roh.autoSchritt)) neu.autoSchritt = roh.autoSchritt;
  neu.tempo = ganz(roh.tempo, 40, 160) ?? 80;
  if ([4, 16].includes(roh.schlaege)) neu.schlaege = roh.schlaege;
  if (['liste', 'vier'].includes(roh.deckAnsicht)) neu.deckAnsicht = roh.deckAnsicht;
  if (['seltenheit', 'optik', 'name'].includes(roh.deckSortierung)) neu.deckSortierung = roh.deckSortierung;
  if (['alle', 'trip', 'loch', 'illusion', 'holo'].includes(roh.deckVisuell)) neu.deckVisuell = roh.deckVisuell;
  if (['alle', 'meme', 'y2k', 'archiv'].includes(roh.deckStil)) neu.deckStil = roh.deckStil;
  if (typeof roh.deckMarke === 'string') neu.deckMarke = roh.deckMarke.slice(0, 60);
  neu.gesichert = zeit(roh.gesichert) ?? null;
  return neu;
}

export const tagName = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function tageSeit(zeitpunkt) {
  const tag = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((tag(new Date()) - tag(new Date(zeitpunkt))) / 86400000));
}

export function vorTagen(zeitpunkt) {
  const tage = tageSeit(zeitpunkt);
  return tage === 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`;
}
