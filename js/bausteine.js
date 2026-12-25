// Kleine Bausteine, die mehrere Ansichten benutzen.
import { fuerHand, sicher } from './text.js';
import { zustand } from './speicher.js';

export const text = (t) => sicher(fuerHand(t, zustand.linkshaender));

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
  return `<a class="zurueck" href="${sicher(ziel)}">${ZURUECK}${sicher(name)}</a>`;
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
