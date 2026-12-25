// Kleine Bausteine, die mehrere Ansichten benutzen.
import { fuerHand, sicher } from './text.js';
import { zustand } from './speicher.js';

// Wo man gerade ist. "kette" sind die Seiten, von denen man über Links kam.
const ort = { pfad: 'skills', kette: [], skills: [] };
export const setzeOrt = (neu) => Object.assign(ort, neu);

export const skillName = (id) => ort.skills.find((s) => s.id === id)?.name ?? id;

// [[biddle-grip]] oder [[biddle-grip|eigener Text]]
const VERWEIS = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

export const text = (t) =>
  sicher(fuerHand(String(t ?? '').replace(VERWEIS, (_, id, wort) => wort ?? skillName(id)), zustand.linkshaender));

// Wie text(), aber Verweise auf andere Skills werden antippbar.
export function textMitLinks(t) {
  return sicher(fuerHand(t, zustand.linkshaender)).replace(VERWEIS, (_, id, wort) => {
    const inhalt = wort ?? sicher(skillName(id));
    const vorhanden = ort.skills.some((s) => s.id === id);
    return vorhanden && ort.pfad !== `skill/${id}` ? `<a class="verweis" href="${sicher(ziel(`skill/${id}`))}">${inhalt}</a>` : inhalt;
  });
}

const adresse = (pfad, kette) =>
  `#/${pfad}${kette.length ? `/von/${kette.map(encodeURIComponent).join('+')}` : ''}`;

// Link, der sich merkt, wohin "Zurück" führen soll.
export function ziel(pfad) {
  const kette = [...ort.kette, ort.pfad];
  const schonDa = kette.indexOf(pfad);
  return adresse(pfad, schonDa < 0 ? kette : kette.slice(0, schonDa));
}

function ortsName(pfad) {
  const [art, id] = pfad.split('/');
  if (art === 'skill') return skillName(id);
  if (art === 'uebergang') return 'Übergang';
  return { hilfe: 'Fehlerhilfe', ueben: 'Üben' }[art] ?? 'Zurück';
}

// "Zurück zu ..." oder null, wenn man nicht über einen Link kam.
export function herkunft() {
  const letzter = ort.kette.at(-1);
  if (!letzter) return null;
  const name = ortsName(letzter);
  return zurueck(adresse(letzter, ort.kette.slice(0, -1)), name === 'Zurück' ? name : `Zurück zu ${name}`);
}

export const symbol = (pfad) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${pfad}</svg>`;

export const PFEIL = symbol('<path d="m9 5 7 7-7 7"/>');
export const ZURUECK = symbol('<path d="m15 5-7 7 7 7"/>');
export const ZAHNRAD = symbol('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>');

export function wertung(name, wert) {
  const punkte = [1, 2, 3, 4, 5].map((i) => `<i${i <= wert ? ' class="voll"' : ''}></i>`).join('');
  return `<div class="wertung"><span class="wertung-name">${name}</span>
    <span class="punkte" role="img" aria-label="${wert} von 5">${punkte}<b aria-hidden="true">${wert}</b></span></div>`;
}

export const wertungen = (s) =>
  `<div class="wertungen">${wertung('Schwierigkeit', s.schwierigkeit)}${wertung('Effekt', s.effekt)}</div>`;

export const entwurf = (wort = 'Entwurf') => `<span class="entwurf">${wort}</span>`;
export const istEntwurf = (s) => !s.geprueft?.wertung || !s.geprueft?.erklaerung;

export const leer = (t) => `<p class="leer">${t}</p>`;

export function zurueck(ziel, name) {
  return `<a class="zurueck" data-zurueck href="${sicher(ziel)}">${ZURUECK}${sicher(name)}</a>`;
}

// Wählt je nach Schalter die passende Bildfassung.
export function bildFassung(m) {
  const links = zustand.linkshaender;
  return {
    datei: links && m.dateiLinkshaender ? m.dateiLinkshaender : m.datei,
    klasse: links && !m.dateiLinkshaender && m.spiegeln ? ' class="gespiegelt"' : '',
    unangepasst: links && !m.dateiLinkshaender && !m.spiegeln,
  };
}
