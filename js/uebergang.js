// Übergänge: wie die Hände vom Ende eines Skills in den Griff des nächsten kommen.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { text, textMitLinks, PFEIL, entwurf, zurueck, ziel, herkunft, bildFassung, skillName } from './bausteine.js';

const name = (u) => `${sicher(skillName(u.von))} → ${sicher(skillName(u.nach))}`;

export function uebergangsListe(skill, uebergaenge) {
  const gruppe = (titel, liste) => (liste.length ? `<h3>${titel}</h3><ul class="liste">${liste.map((u) =>
    `<li><a class="auswahl" href="${sicher(ziel(`uebergang/${u.id}`))}"><span>${name(u)}<small>${text(u.kurz)}</small></span>${PFEIL}</a></li>`).join('')}</ul>` : '');
  const inhalt = gruppe('So kommst du hierher', uebergaenge.filter((u) => u.nach === skill.id))
    + gruppe('So geht es weiter', uebergaenge.filter((u) => u.von === skill.id));
  return inhalt && `<section class="uebergaenge"><h2>Übergänge</h2>${inhalt}</section>`;
}

export function uebergangsSeite(u) {
  // Die Angaben stehen für Rechtshänder im JSON. Für Linkshänder tauschen die Hände.
  const haende = (s) => (zustand.linkshaender
    ? [['Linke Hand', s.rechte], ['Rechte Hand', s.linke]]
    : [['Linke Hand', s.linke], ['Rechte Hand', s.rechte]]);
  const bild = (b) => {
    if (!b) return '';
    const { datei, klasse, unangepasst } = bildFassung(b);
    return `<figure><img src="${sicher(datei)}"${klasse} alt="">${unangepasst ? '<figcaption>Zeigt die Rechtshänder-Fassung.</figcaption>' : ''}</figure>`;
  };
  return {
    titel: `${skillName(u.von)} → ${skillName(u.nach)}`,
    html: `<article class="detail">${herkunft() ?? zurueck(`#/skill/${u.von}`, skillName(u.von))}
      <p class="neben">Übergang</p><h1 class="frage" tabindex="-1">${name(u)}</h1>${u.geprueft ? '' : entwurf('Text und Skizzen: Entwurf, bitte prüfen')}
      <p class="vorspann">${textMitLinks(u.kurz)}</p>
      <ol class="phasen">${u.schritte.map((s, i) => `<li class="flaeche"><p class="neben">Schritt ${i + 1} von ${u.schritte.length}</p>
        ${bild(s.bild)}<p>${textMitLinks(s.text)}</p>
        <dl>${haende(s).map(([hand, was]) => `<div><dt>${hand}</dt><dd>${textMitLinks(was)}</dd></div>`).join('')}
        ${s.halt ? `<div class="halt"><dt>Das hält die Karten</dt><dd>${text(s.halt)}</dd></div>` : ''}</dl></li>`).join('')}</ol>
      ${u.achtung ? `<p class="hinweis"><b>Tipp:</b> ${textMitLinks(u.achtung)}</p>` : ''}
      <p><a class="knopf" href="${sicher(ziel(`skill/${u.nach}`))}">Weiter zu ${sicher(skillName(u.nach))}</a></p></article>`,
  };
}
