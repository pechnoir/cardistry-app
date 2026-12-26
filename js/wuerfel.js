// Kombo-Würfel: stellt aus passenden Tricks eine zufällige Kombo zusammen.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { herkunft, zurueck, ziel, eintragName, wertungen, symbol, PFEIL } from './bausteine.js';
import { findeWeg, mitWertung, neueKombo } from './kombos.js';
import { standKurz } from './lernen.js';

export const WUERFEL = symbol('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5v.1M15.5 8.5v.1M12 12v.1M8.5 15.5v.1M15.5 15.5v.1" stroke-width="2.6"/>');
let wahl = { laenge: 3, quelle: 'meine', skills: [], art: '' };
let rollt = false;
let daten;
export function gewuerfelt(d) {
  daten = d;
  if (!wahl.skills.length) wuerfle();
  return { id: 'wuerfel', name: 'Gewürfelte Kombo', skills: wahl.skills };
}

const mische = (liste) => liste.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

// Sucht eine zufällige Kette, in der jedes Umgreifen eine Anleitung hat.
export function kette(vorrat, laenge, d) {
  let beste = [];
  let versuche = 0;
  const gehe = (weg) => {
    if (weg.length > beste.length) beste = weg;
    if (weg.length === laenge) return true;
    for (const s of mische(vorrat)) {
      versuche += 1;
      if (versuche > 4000) return false;
      if (!weg.includes(s.id) && (!weg.length || findeWeg(weg[weg.length - 1], s.id, d)) && gehe([...weg, s.id])) return true;
    }
    return false;
  };
  gehe([]);
  return beste;
}

function wuerfle() {
  const tricks = daten.skills.filter((s) => s.kategorie !== 'fundamentals');
  const meine = tricks.filter((s) => ['uebe', 'kann'].includes(zustand.lernen[s.id]?.status));
  const vorher = wahl.skills.join();
  let vorrat = wahl.quelle === 'alle' ? tricks : meine;
  wahl.art = '';
  if (vorrat.length < 2) {
    vorrat = tricks.filter((s) => s.schwierigkeit <= 2);
    wahl.art = 'leicht';
  }
  for (let i = 0; i < 6; i += 1) { // möglichst nicht zweimal dasselbe
    wahl.skills = kette(vorrat, wahl.laenge, daten);
    if (wahl.skills.join() !== vorher) break;
  }
  if (wahl.skills.length < 2) {
    wahl.skills = mische(vorrat).slice(0, wahl.laenge).map((s) => s.id);
    wahl.art = 'ohneweg';
  } else if (wahl.skills.length < wahl.laenge) wahl.art ||= 'kurz';
  rollt = true;
}

const HINWEIS = {
  leicht: 'Du übst noch keine zwei Tricks. Deshalb kommen hier leichte zum Ausprobieren.',
  kurz: 'Mehr passende Tricks hast du noch nicht. Deshalb ist die Kombo kürzer.',
  ohneweg: 'Für dieses Umgreifen gibt es noch keine Anleitung. Schließe zwischen den Tricks das Deck.',
};

export function seite(rest, d) {
  const k = mitWertung(gewuerfelt(d), d.skills);
  const segment = (art, werte, aktiv) => `<div class="segment ${werte.length === 4 ? 'vier' : ''}" role="group" aria-label="${art === 'laenge' ? 'Anzahl der Tricks' : 'Welche Tricks'}">${werte.map(([w, name]) => `<button type="button" data-tat="wuerfel:${art}:${w}" aria-pressed="${w === aktiv}">${name}</button>`).join('')}</div>`;
  const html = `<article class="detail">${herkunft() ?? zurueck('#/kombos', 'Kombos')}
    <h1 tabindex="-1">Kombo-Würfel</h1><p class="vorspann">Lass dich überraschen und probiere eine neue Reihenfolge.</p>
    <div class="wuerfel-wahl">${segment('quelle', [['meine', 'Meine Tricks'], ['alle', 'Alle Tricks']], wahl.quelle)}
    ${segment('laenge', [[2, '2'], [3, '3'], [4, '4'], [5, '5']], wahl.laenge)}</div>
    ${wahl.art ? `<p class="hinweis">${HINWEIS[wahl.art]}</p>` : ''}
    <ol class="liste gewuerfelt${rollt ? ' rollt' : ''}" aria-live="polite">${wahl.skills.map((id, i) => `<li><a class="auswahl" href="${sicher(ziel(`skill/${id}`))}"><b class="nummer">${i + 1}</b><span class="breit">${sicher(eintragName(id))}<small>${standKurz(id).replace('· ', '')}</small></span>${PFEIL}</a></li>`).join('')}</ol>
    <section class="flaeche">${wertungen(k)}</section>
    <p class="aktionen"><button type="button" class="knopf" data-tat="wuerfel:los">${WUERFEL}Neu würfeln</button><a class="leise" href="${sicher(ziel('show/wuerfel'))}">Vorführen</a><button type="button" class="leise" data-tat="wuerfel:behalten">Zu meinen Kombos</button></p></article>`;
  rollt = false;
  return { titel: 'Kombo-Würfel', html };
}

export function tat(was, wert) {
  if (was === 'behalten') {
    let name = 'Würfel-Kombo';
    for (let nr = 2; zustand.kombos.some((k) => k.name === name); nr += 1) name = `Würfel-Kombo ${nr}`;
    return { gehe: `#/kombos/${neueKombo({ name, skills: [...wahl.skills] })}` };
  }
  if (was === 'laenge') wahl.laenge = Number(wert);
  if (was === 'quelle') wahl.quelle = wert;
  wuerfle();
  return { fokus: `[data-tat="wuerfel:${was}${wert ? `:${wert}` : ''}"]` };
}
