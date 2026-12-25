// Einstellungen und Fortschritt, nur lokal in diesem Browser.
const SCHLUESSEL = 'cardistry.v1';
const STANDARD = {
  linkshaender: false, kategorie: 'alle', sortierung: 'schwierigkeit', absteigend: false,
  lohnt: false,
  lexikonArt: 'alle',
  lernen: {}, // je Skill: { status: 'will' | 'uebe' | 'kann', stufe: 1–4, geuebt: Zeitpunkt }
  kombos: [], // { id, name, skills: [ids] }
  fehler: {}, // je Ursache: { anzahl, zuletzt }
  deck: null, // letzter Deck-Check: { datum, befunde }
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

export function vorTagen(zeitpunkt) {
  const tag = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const tage = Math.max(0, Math.round((tag(new Date()) - tag(new Date(zeitpunkt))) / 86400000));
  return tage === 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`;
}
