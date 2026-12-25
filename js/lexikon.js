// Lexikon: Griffe, Begriffe und alle Skills an einem Ort, mit Suche.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { text, textMitLinks, eintragName, entwurf, herkunft, zurueck, ziel, PFEIL } from './bausteine.js';

const ARTEN = [['alle', 'Alle'], ['griff', 'Griffe'], ['begriff', 'Begriffe'], ['skill', 'Skills']];
const ART_NAME = { griff: 'Griff', begriff: 'Begriff', skill: 'Skill' };

// "Fächer" soll man auch mit "faecher" oder "facher" finden.
function varianten(t) {
  const klein = t.toLowerCase().replace(/ß/g, 'ss');
  const ohne = klein.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const mitE = klein.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  return `${klein} ${ohne} ${mitE}`.replace(/[’']/g, '');
}

function alle({ skills, lexikon }) {
  return [
    ...lexikon.map((e) => ({ ...e, arten: [e.art], pfad: `lexikon/${e.id}` })),
    // Griffe, die auch Skills sind, stehen in beiden Gruppen.
    ...skills.map((s) => ({ ...s, arten: s.kategorie === 'fundamentals' ? ['griff', 'skill'] : ['skill'], pfad: `skill/${s.id}` })),
  ];
}

export function treffer(daten, suche) {
  const woerter = suche.toLowerCase().replace(/ß/g, 'ss').replace(/[’']/g, '').split(/\s+/).filter(Boolean);
  const rang = (e) => {
    const name = varianten(e.name);
    if (!woerter.length) return 0;
    if (woerter.every((w) => name.includes(w))) return name.startsWith(woerter[0]) ? 0 : 1;
    if (woerter.every((w) => varianten([e.name, ...(e.auch ?? [])].join(' ')).includes(w))) return 2;
    return woerter.every((w) => varianten([e.name, ...(e.auch ?? []), text(e.kurz)].join(' ')).includes(w)) ? 3 : -1;
  };
  return alle(daten)
    .filter((e) => zustand.lexikonArt === 'alle' || e.arten.includes(zustand.lexikonArt))
    .map((e) => ({ ...e, rang: rang(e) }))
    .filter((e) => e.rang >= 0)
    .sort((a, b) => a.rang - b.rang || a.name.localeCompare(b.name, 'de'));
}

export function trefferListe(daten, suche) {
  const liste = treffer(daten, suche);
  if (!liste.length) {
    return `<p class="leer">Nichts gefunden.${zustand.lexikonArt === 'alle' ? ' Versuche ein kürzeres Wort.' : ' Versuche es mit „Alle“ oder einem kürzeren Wort.'}</p>`;
  }
  return `<p class="neben" role="status">${liste.length === 1 ? '1 Eintrag' : `${liste.length} Einträge`}</p>
    <ul class="liste">${liste.map((e) => `<li><a class="auswahl" href="${sicher(ziel(e.pfad))}"><span>${sicher(e.name)}<small>${ART_NAME[e.arten[0]]} · ${text(e.kurz)}</small></span>${PFEIL}</a></li>`).join('')}</ul>`;
}

export function lexikonSeite(daten, suche) {
  return `<header class="kopf"><h1 tabindex="-1">Lexikon</h1></header>
    <input class="suche" id="suche" type="search" placeholder="Suchen" aria-label="Lexikon durchsuchen" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${sicher(suche)}">
    <div class="chips" role="group" aria-label="Art">${ARTEN.map(([id, name]) =>
      `<button type="button" class="chip" data-lexikonart="${id}" aria-pressed="${zustand.lexikonArt === id}">${name}</button>`).join('')}</div>
    <div id="treffer">${trefferListe(daten, suche)}</div>`;
}

const chips = (ids, pfad) => `<div class="verweise">${ids.map((id) =>
  `<a class="chip" href="${sicher(ziel(pfad(id)))}">${sicher(eintragName(id))}${PFEIL}</a>`).join('')}</div>`;

export function eintragSeite(e, { skills }) {
  const istSkill = (id) => skills.some((s) => s.id === id);
  return `<article class="detail">${herkunft() ?? zurueck('#/lexikon', 'Lexikon')}
    <p class="neben">${ART_NAME[e.art]}</p><h1 tabindex="-1">${sicher(e.name)}</h1>
    ${e.auch?.length ? `<p class="neben">Auch: ${e.auch.map(sicher).join(', ')}</p>` : ''}
    <p class="vorspann">${text(e.kurz)}</p>${e.geprueft ? '' : entwurf('Entwurf, bitte prüfen')}
    <section><p>${textMitLinks(e.text)}</p></section>
    ${e.siehe?.length ? `<section class="braucht"><h2>Siehe auch</h2>${chips(e.siehe, (id) => (istSkill(id) ? `skill/${id}` : `lexikon/${id}`))}</section>` : ''}</article>`;
}
