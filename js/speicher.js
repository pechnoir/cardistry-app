// Einstellungen und (ab Etappe 2) Fortschritt, nur lokal in diesem Browser.
const SCHLUESSEL = 'cardistry.v1';
const STANDARD = { linkshaender: false, kategorie: 'alle', sortierung: 'schwierigkeit', absteigend: false };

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
