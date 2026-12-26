// Geschätzte Lernzeit: reine Übungszeit, bis ein Trick zum ersten Mal sauber klappt.
// Sie steht je Skill als [von, bis] in Minuten in data/skills.json. Kombos rechnet die App selbst aus.
import { zustand } from './speicher.js';
import { symbol } from './bausteine.js';

const UHR = symbol('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>');
const PRO_TAG = 15; // Minuten, für die Angabe in Tagen
// Zwei Tricks flüssig verbinden dauert je Übergang so lange, mal Schwierigkeit der Kombo.
const VERBINDEN = [5, 10];

let skills = new Map();
export const setzeLernzeiten = (liste) => { skills = new Map(liste.map((s) => [s.id, s])); };

const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
const kann = (id) => zustand.lernen[id]?.status === 'kann';
export const summe = (ids) => ids.reduce((z, id) => plus(z, skills.get(id)?.lernzeit ?? [0, 0]), [0, 0]);

// Alles, was für diese Skills noch fehlt, samt Grundlagen.
export function fehlende(ids) {
  const alle = new Set();
  const nimm = (id) => {
    if (alle.has(id) || kann(id) || !skills.has(id)) return;
    alle.add(id);
    (skills.get(id).voraussetzungen ?? []).forEach(nimm);
  };
  ids.forEach(nimm);
  return [...alle];
}
export const verbinden = (k) => VERBINDEN.map((m) => m * Math.max(0, k.skills.length - 1) * k.schwierigkeit);
export const komboZeit = (k) => plus(verbinden(k), summe(fehlende(k.skills)));

// Lange Zeiten in halben oder ganzen Stunden, damit sie nicht genauer wirken, als sie sind.
function runde(min) {
  if (min < 60) return { zahl: Math.max(5, Math.round(min / 5) * 5), einheit: 'Min.' };
  const std = min / 60;
  return { zahl: std < 5 ? Math.round(std * 2) / 2 : Math.round(std), einheit: 'Std.' };
}
const zahl = (n) => String(n).replace('.', ',');
function spanne([von, bis], fn) {
  const [a, b] = [fn(von), fn(bis)];
  if (a.einheit !== b.einheit) return `${zahl(a.zahl)} ${a.einheit} bis ${zahl(b.zahl)} ${b.einheit}`;
  return a.zahl === b.zahl ? `${zahl(a.zahl)} ${a.einheit}` : `${zahl(a.zahl)}–${zahl(b.zahl)} ${b.einheit}`;
}
export const dauer = (z) => `ca. ${spanne(z, runde)}`;

export function inTagen(z) {
  const tage = (min) => Math.max(1, Math.ceil(min / PRO_TAG));
  if (tage(z[1]) === 1) return 'Das schaffst du an einem Tag.';
  const wochen = tage(z[0]) >= 14;
  const [a, b] = z.map((m) => (wochen ? Math.round(tage(m) / 7) : tage(m)));
  return `Mit ${PRO_TAG} Minuten am Tag sind das etwa ${a === b ? a : `${a} bis ${b}`} ${wochen ? 'Wochen' : 'Tage'}.`;
}

export const zeitZeile = (z, name = 'Lernzeit') => (z?.[1] ? `<p class="lernzeit">${UHR}<span>${name}: <b>${dauer(z)}</b></span></p>` : '');
