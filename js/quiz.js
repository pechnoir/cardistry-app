// Griff-Quiz: Skizze ansehen und den Namen erraten.
import { sicher } from './text.js';
import { zustand, merke } from './speicher.js';
import { herkunft, zurueck, ziel, text, bildFassung, eintragName, PFEIL } from './bausteine.js';

const FRAGEN = 8;
let runde = null;
let daten;
const mische = (liste) => liste.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const skizze = (s) => s.medien?.find((m) => m.typ === 'infografik');

// Zuerst kommt, was zuletzt falsch war. Falsche Antworten stammen möglichst aus derselben Kategorie.
export function neueRunde({ skills }) {
  const vorrat = skills.filter(skizze);
  const offen = mische(vorrat.filter((s) => zustand.quiz.offen.includes(s.id))).slice(0, FRAGEN / 2);
  const rest = mische(vorrat.filter((s) => !offen.includes(s))).slice(0, FRAGEN - offen.length);
  const fragen = mische([...offen, ...rest]).map((s) => {
    const andere = mische(vorrat.filter((x) => x !== s));
    const falsch = [...andere.filter((x) => x.kategorie === s.kategorie), ...andere.filter((x) => x.kategorie !== s.kategorie)].slice(0, 3);
    return { id: s.id, antworten: mische([s, ...falsch]).map((x) => x.id), wahl: null };
  });
  return { fragen, nr: 0 };
}
const treffer = () => runde.fragen.filter((f) => f.wahl === f.id).length;

export function seite(rest, d) {
  daten = d;
  const kopf = herkunft() ?? zurueck('#/ueben', 'Üben');
  if (!runde) {
    return { titel: 'Griff-Quiz', html: `<article class="detail">${kopf}<h1 tabindex="-1">Griff-Quiz</h1>
      <p class="vorspann">Du siehst eine Skizze und wählst den passenden Namen. Karten brauchst du dafür nicht.</p>
      <p class="neben">${FRAGEN} Fragen, ohne Zeitdruck.${zustand.quiz.beste ? ` Deine beste Runde: ${zustand.quiz.beste} von ${FRAGEN}.` : ''}</p>
      <p><button type="button" class="knopf" data-tat="quiz:start">Quiz starten</button></p></article>` };
  }
  if (runde.nr >= runde.fragen.length) {
    const falsch = runde.fragen.filter((f) => f.wahl !== f.id);
    return { titel: 'Griff-Quiz', html: `<article class="detail">${kopf}<h1 tabindex="-1">${treffer()} von ${runde.fragen.length} richtig</h1>
      <p class="vorspann">${falsch.length ? 'Das hier lohnt einen zweiten Blick. Es kommt bald noch einmal dran.' : 'Alles richtig. Stark!'}</p>
      ${falsch.length ? `<ul class="liste">${falsch.map((f) => `<li><a class="auswahl" href="${sicher(ziel(`skill/${f.id}`))}"><span>${sicher(eintragName(f.id))}</span>${PFEIL}</a></li>`).join('')}</ul>` : ''}
      <p><button type="button" class="knopf" data-tat="quiz:start">Noch eine Runde</button></p></article>` };
  }
  const f = runde.fragen[runde.nr];
  const s = daten.skills.find((x) => x.id === f.id);
  const bild = bildFassung(skizze(s));
  const fertig = f.wahl !== null;
  return { titel: 'Griff-Quiz', html: `<article class="detail quiz">${kopf}<p class="neben">Frage ${runde.nr + 1} von ${runde.fragen.length}</p><h1 tabindex="-1">Was ist das?</h1>
    <figure><img src="${sicher(bild.datei)}"${bild.klasse} alt="${fertig ? text(skizze(s).beschreibung) : 'Skizze zur Frage'}"></figure>
    <div class="antworten">${f.antworten.map((id) => {
      const art = fertig && id === f.id ? 'richtig' : fertig && id === f.wahl ? 'falsch' : '';
      return `<button type="button" class="antwort ${art}" data-tat="quiz:antwort:${sicher(id)}"${fertig ? ' disabled' : ''}>${sicher(eintragName(id))}${art ? `<span>${art === 'richtig' ? '✓ Richtig' : '✗ Deine Wahl'}</span>` : ''}</button>`;
    }).join('')}</div>
    <div role="status">${fertig ? `<p><b>${f.wahl === f.id ? 'Genau!' : `Das ist: ${sicher(s.name)}.`}</b> ${text(s.kurz)}</p>` : ''}</div>
    ${fertig ? `<p class="aktionen"><button type="button" class="knopf" data-tat="quiz:weiter">${runde.nr + 1 < runde.fragen.length ? 'Nächste Frage' : 'Ergebnis'}</button><a class="leise" href="${sicher(ziel(`skill/${s.id}`))}">Anleitung</a></p>` : ''}</article>` };
}

export function tat(was, wert) {
  if (was === 'antwort') {
    const f = runde.fragen[runde.nr];
    if (f.wahl !== null) return false;
    f.wahl = wert;
    const offen = zustand.quiz.offen.filter((id) => id !== f.id);
    merke({ quiz: { ...zustand.quiz, offen: wert === f.id ? offen : [...offen, f.id] } });
    return { fokus: '[data-tat="quiz:weiter"]' };
  }
  if (was === 'start') runde = neueRunde(daten);
  else {
    runde.nr += 1;
    if (runde.nr >= runde.fragen.length) merke({ quiz: { ...zustand.quiz, beste: Math.max(zustand.quiz.beste, treffer()) } });
  }
  return { neu: true };
}
