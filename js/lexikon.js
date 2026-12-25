// Lexikon: Griffe, Begriffe und alle Skills an einem Ort, mit Suche.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { text, textMitLinks, eintragName, entwurf, herkunft, zurueck, ziel, PFEIL } from './bausteine.js';
import { finde, suchen, suchfeld } from './suche.js';

const ARTEN = [['alle', 'Alle'], ['griff', 'Griffe'], ['begriff', 'Begriffe'], ['skill', 'Skills']];
const ART_NAME = { griff: 'Griff', begriff: 'Begriff', skill: 'Skill' };

function alle({ skills, lexikon }) {
  return [
    ...lexikon.map((e) => ({ ...e, arten: [e.art], pfad: `lexikon/${e.id}` })),
    // Griffe, die auch Skills sind, stehen in beiden Gruppen.
    ...skills.map((s) => ({ ...s, arten: s.kategorie === 'fundamentals' ? ['griff', 'skill'] : ['skill'], pfad: `skill/${s.id}` })),
  ];
}

export function treffer(daten, suche) {
  const liste = alle(daten)
    .filter((e) => zustand.lexikonArt === 'alle' || e.arten.includes(zustand.lexikonArt))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return finde(liste, suche, (e) => ({ name: e.name, auch: (e.auch ?? []).join(' '), sonst: text(e.kurz) }));
}

export function trefferListe(daten) {
  const liste = treffer(daten, suchen.lexikon);
  if (!liste.length) {
    return `<p class="leer">Nichts gefunden.${zustand.lexikonArt === 'alle' ? ' Versuche ein kürzeres Wort.' : ' Versuche es mit „Alle“ oder einem kürzeren Wort.'}</p>`;
  }
  return `<p class="neben" role="status">${liste.length === 1 ? '1 Eintrag' : `${liste.length} Einträge`}</p>
    <ul class="liste">${liste.map((e) => `<li><a class="auswahl" href="${sicher(ziel(e.pfad))}"><span>${sicher(e.name)}<small>${ART_NAME[e.arten[0]]} · ${text(e.kurz)}</small></span>${PFEIL}</a></li>`).join('')}</ul>`;
}

export function lexikonSeite(daten) {
  return `<header class="kopf"><h1 tabindex="-1">Lexikon</h1></header>
    ${suchfeld('lexikon', 'Lexikon')}
    <div class="chips" role="group" aria-label="Art">${ARTEN.map(([id, name]) =>
      `<button type="button" class="chip" data-lexikonart="${id}" aria-pressed="${zustand.lexikonArt === id}">${name}</button>`).join('')}</div>
    <div id="treffer">${trefferListe(daten)}</div>`;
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
