// Lernstand: "Will ich lernen", "Übe ich" mit vier Stufen, "Kann ich".
import { sicher } from './text.js';
import { zustand, merke, vorTagen } from './speicher.js';
import { PFEIL, leer } from './bausteine.js';
import { fehlerListe } from './hilfe.js';
import { planBereich, wiederDran, vergissVorher } from './plan.js';
import { sicherungBereich } from './sicherung.js';

const STATUS = [['will', 'Will ich'], ['uebe', 'Übe ich'], ['kann', 'Kann ich']];
const STUFEN = 4;

const stand = (id) => zustand.lernen[id];

function setze(id, aenderung) {
  vergissVorher(id);
  merke({ lernen: { ...zustand.lernen, [id]: { stufe: 1, ...stand(id), ...aenderung } } });
}

export function setzeStatus(id, status) {
  if (stand(id)?.status !== status) return setze(id, { status, abstand: undefined });
  // Nochmal tippen hebt die Auswahl auf. Stufe und Übungsdatum bleiben erhalten.
  setze(id, { status: null, abstand: undefined });
}

export const setzeStufe = (id, stufe) => setze(id, { stufe, abstand: undefined });
export const heuteGeuebt = (id) => setze(id, { geuebt: new Date().toISOString() });

export function standKurz(id) {
  const s = stand(id);
  if (!s?.status) return '';
  const name = STATUS.find(([k]) => k === s.status)[1];
  return ` <span class="stand">· ${name}${s.status === 'uebe' ? ` ${s.stufe}/${STUFEN}` : ''}</span>`;
}

function geuebtKnopf(id, name) {
  const wann = stand(id)?.geuebt && vorTagen(stand(id).geuebt);
  const heute = wann === 'heute';
  return `<div class="geuebt"><button type="button" class="leise" data-geuebt="${sicher(id)}"${heute ? ' aria-disabled="true"' : ''}${name ? ` aria-label="${sicher(name)}: ${heute ? 'Heute geübt, eingetragen' : 'Als heute geübt eintragen'}"` : ''}>${heute ? '✓ Heute geübt' : 'Heute geübt'}</button>
    <span class="neben">${[wann ? (heute ? '' : `Zuletzt ${wann}`) : 'Noch nicht eingetragen', wiederDran(id)].filter(Boolean).join(' · ')}</span></div>`;
}

export function standBereich(id, stufen) {
  const s = stand(id);
  const knoepfe = STATUS.map(([k, name]) =>
    `<button type="button" data-status="${k}" data-skill="${sicher(id)}" aria-pressed="${s?.status === k}">${name}</button>`).join('');
  const leiter = s?.status !== 'uebe' ? '' : `<p class="neben">Wie weit bist du?</p><div class="stufen" role="group" aria-label="Lernstufe">${stufen.map((name, i) =>
    `<button type="button" data-stufe="${i + 1}" data-skill="${sicher(id)}" aria-pressed="${s.stufe === i + 1}"><i${i < s.stufe ? ' class="voll"' : ''}>${i + 1}</i>${sicher(name)}</button>`).join('')}</div>`;
  return `<section class="flaeche"><h2>Mein Stand</h2><div class="segment drei" role="group" aria-label="Mein Stand">${knoepfe}</div>
    ${leiter}${s?.status === 'uebe' || s?.status === 'kann' ? geuebtKnopf(id) : ''}</section>`;
}

export function ueben({ skills, stufen, ursachen }, sicherungsMeldung) {
  const mit = (status) => skills.filter((s) => stand(s.id)?.status === status);
  const kann = mit('kann');
  const zeile = (s) => {
    const { status, stufe } = stand(s.id);
    return `<li class="flaeche"><a class="zeile" href="#/skill/${sicher(s.id)}"><strong>${sicher(s.name)}</strong>${PFEIL}</a>
      ${status === 'uebe' ? `<div class="balken" role="img" aria-label="Stufe ${stufe} von ${STUFEN}">${stufen.map((_, i) => `<i${i < stufe ? ' class="voll"' : ''}></i>`).join('')}</div><p class="neben">${sicher(stufen[stufe - 1])}</p>` : ''}
      ${status === 'will' ? '' : geuebtKnopf(s.id, s.name)}</li>`;
  };
  const gruppe = (titel, liste) => (liste.length ? `<section><h2>${titel}</h2><ul class="karten">${liste.map(zeile).join('')}</ul></section>` : '');
  const [uebe, will] = [mit('uebe'), mit('will')];
  const inhalt = gruppe('Übe ich', uebe) + gruppe('Will ich lernen', will) + gruppe('Kann ich', kann);
  const anteil = skills.length ? (kann.length / skills.length) * 100 : 0;
  return `<header class="kopf"><h1 tabindex="-1">Üben</h1></header><div class="abschnitte">
    <section class="flaeche"><p><strong>${kann.length} von ${skills.length}</strong> Skills kannst du schon.</p>
      <div class="fortschritt" aria-hidden="true"><i style="width:${anteil}%"></i></div></section>
    ${planBereich({ skills, ursachen })}
    ${inhalt || `<section>${leer('Öffne einen Skill und wähle unter „Mein Stand“, wie weit du bist. Dann erscheint er hier.')}<a class="knopf" href="#/skills">Skill aussuchen</a></section>`}
    ${fehlerListe(ursachen)}
    ${sicherungBereich(sicherungsMeldung)}</div>`;
}
