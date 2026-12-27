// Gemeinsame Suche für Skills, Kombos, Fehlerhilfe, Lexikon und Decks.
import { sicher } from './text.js';

// Der getippte Text je Bereich. Bleibt nur, solange die App offen ist.
export const suchen = { skills: '', kombos: '', hilfe: '', lexikon: '', hinzu: '', decks: '' };

// "Fächer" soll man auch mit "faecher" oder "facher" finden.
function varianten(t) {
  const klein = t.toLowerCase().replace(/ß/g, 'ss');
  const ohne = klein.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const mitE = klein.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  return `${klein} ${ohne} ${mitE}`.replace(/[’']/g, '');
}

// Sortiert Treffer im Namen vor Treffer in anderen Namen (auch) und im übrigen Text (sonst).
export function finde(liste, suche, felder) {
  const woerter = suche.toLowerCase().normalize('NFC').replace(/ß/g, 'ss').replace(/[’']/g, '').split(/\s+/).filter(Boolean);
  if (!woerter.length) return liste;
  const alle = (t) => woerter.every((w) => varianten(t).includes(w));
  const rang = (x) => {
    const { name, auch = '', sonst = '' } = felder(x);
    if (alle(name)) return varianten(name).startsWith(woerter[0]) ? 0 : 1;
    if (alle(`${name} ${auch}`)) return 2;
    return alle(`${name} ${auch} ${sonst}`) ? 3 : -1;
  };
  return liste.map((x) => [rang(x), x]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}

export const suchfeld = (bereich, was) =>
  `<input class="suche" id="suche" data-suche="${bereich}" type="search" placeholder="${was} suchen" aria-label="${was} durchsuchen" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${sicher(suchen[bereich])}">`;

export const anzahl = (n, eins, viele) => `<p class="neben gefunden" role="status">${n === 1 ? `1 ${eins}` : `${n} ${viele}`}</p>`;
export const nichts = '<p class="leer" role="status">Nichts gefunden. Versuche ein kürzeres Wort.</p>';
