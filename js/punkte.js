// Punkte und Rang. Alles wird aus dem Trainings-Tagebuch und dem Lernstand
// berechnet, damit nichts doppelt zählt und "Rückgängig" sauber funktioniert.
import { zustand, merke, tagName } from './speicher.js';

// So viele Punkte gibt es. Schwere Skills bringen mehr.
const UEBEN = (s) => 10 + 5 * s.schwierigkeit; // einmal je Skill und Tag
const KANN = (s) => 20 * s.schwierigkeit; // solange der Skill auf "Kann ich" steht
const KOMBO = (k) => Math.min(60, 10 + 10 * k.skills.length); // einmal je Kombo und Tag

let skills = [];
let raenge = [{ name: 'Neuling', ab: 0 }];

export function setzePunkte(daten) {
  skills = daten.skills;
  raenge = daten.raenge;
  ergaenzeTagebuch();
}

// Wer die App schon vor den Punkten benutzt hat: Das letzte Übungsdatum je Skill zählt mit.
export function ergaenzeTagebuch() {
  if (zustand.tagebuch) return;
  const tagebuch = {};
  for (const s of skills) {
    const { geuebt } = zustand.lernen[s.id] ?? {};
    if (geuebt) (tagebuch[tagName(new Date(geuebt))] ??= {})[s.id] = UEBEN(s);
  }
  merke({ tagebuch });
}

// Liefert true, wenn der Eintrag neu ist.
function trage(id, punkte) {
  const tag = tagName(new Date());
  if (zustand.tagebuch?.[tag]?.[id]) return false;
  merke({ tagebuch: { ...zustand.tagebuch, [tag]: { ...zustand.tagebuch?.[tag], [id]: punkte } } });
  return true;
}
export function trageSkill(id) {
  const s = skills.find((x) => x.id === id);
  return s ? trage(id, UEBEN(s)) : false;
}
export const trageKombo = (k) => trage(`kombo-${k.id}`, KOMBO(k));
export const komboHeute = (id) => Boolean(zustand.tagebuch?.[tagName(new Date())]?.[`kombo-${id}`]);

export function streiche(id) {
  const tag = tagName(new Date());
  const { [id]: weg, ...rest } = zustand.tagebuch?.[tag] ?? {};
  const { [tag]: heute, ...andere } = zustand.tagebuch ?? {};
  if (weg) merke({ tagebuch: Object.keys(rest).length ? { ...andere, [tag]: rest } : andere });
}

export function punkte() {
  const geuebt = Object.values(zustand.tagebuch ?? {}).flatMap(Object.values).reduce((a, b) => a + b, 0);
  return geuebt + skills.filter((s) => zustand.lernen[s.id]?.status === 'kann').reduce((a, s) => a + KANN(s), 0);
}

export const alleRaenge = () => raenge;

export function rang(summe = punkte()) {
  const nr = raenge.findLastIndex ? raenge.findLastIndex((r) => r.ab <= summe) : raenge.filter((r) => r.ab <= summe).length - 1;
  const [hier, naechster] = [raenge[nr], raenge[nr + 1]];
  return {
    nr: nr + 1, von: raenge.length, name: hier.name, naechster, fehlen: naechster ? naechster.ab - summe : 0,
    anteil: naechster ? (summe - hier.ab) / (naechster.ab - hier.ab) : 1,
  };
}

const zurueckTage = (n) => {
  const d = new Date();
  return tagName(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
};
export const tagebuchTag = (n) => Object.keys(zustand.tagebuch?.[zurueckTage(n)] ?? {}).length;

// Tage hintereinander. Heute darf noch offen sein.
export function serie() {
  let n = tagebuchTag(0) ? 0 : 1;
  const start = n;
  while (tagebuchTag(n)) n += 1;
  return n - start;
}

export function besteSerie() {
  let [beste, lauf, vorher] = [0, 0, null];
  for (const tag of Object.keys(zustand.tagebuch ?? {}).sort()) {
    const nr = Date.parse(tag) / 86400000;
    lauf = nr - vorher === 1 ? lauf + 1 : 1;
    vorher = nr;
    beste = Math.max(beste, lauf);
  }
  return beste;
}
