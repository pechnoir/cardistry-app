// Einstellungen und Fortschritt, nur lokal in diesem Browser.
const SCHLUESSEL = 'cardistry.v1';
const STANDARD = {
  linkshaender: false, kategorie: 'alle', sortierung: 'schwierigkeit', absteigend: false,
  lohnt: false,
  lexikonArt: 'alle',
  lernen: {}, // je Skill: { status: 'will' | 'uebe' | 'kann', stufe: 1–4, geuebt: Zeitpunkt, abstand: 0–5 (siehe plan.js) }
  kombos: [], // { id, name, skills: [ids] }
  fehler: {}, // je Ursache: { anzahl, zuletzt }
  deck: null, // letzter Deck-Check: { datum, befunde }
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
  for (const k of ['linkshaender', 'absteigend', 'lohnt']) neu[k] = roh[k] === true;
  if (istId(roh.kategorie)) neu.kategorie = roh.kategorie;
  if (roh.sortierung === 'effekt') neu.sortierung = 'effekt';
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
  neu.gesichert = zeit(roh.gesichert) ?? null;
  return neu;
}

export function tageSeit(zeitpunkt) {
  const tag = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((tag(new Date()) - tag(new Date(zeitpunkt))) / 86400000));
}

export function vorTagen(zeitpunkt) {
  const tage = tageSeit(zeitpunkt);
  return tage === 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`;
}
