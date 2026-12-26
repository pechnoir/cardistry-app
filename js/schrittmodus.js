// Übungsmodus: ein Schritt pro Bildschirm, weiter per Tipp, Wischen oder von selbst.
import { sicher } from './text.js';
import { zustand, merke } from './speicher.js';
import { textMitLinks, herkunft, zurueck, schrittbild } from './bausteine.js';
import { setzeStatus } from './lernen.js';
import { bewerte } from './plan.js';
import { halteWach } from './geraet.js';
import { spiele, ruhig } from './bewegung.js';

export const vollbild = true;
const ZEITEN = [[0, 'Von Hand'], [15, '15 s'], [30, '30 s'], [60, '60 s']];
let wo = { id: null, nr: 0, pause: false };
let skill;
let uhr;

export function seite([id], { skills }) {
  skill = skills.find((s) => s.id === id && s.schritte.length);
  if (!skill) return null;
  if (wo.id !== id || wo.nr >= skill.schritte.length) wo = { id, nr: 0, pause: false };
  const anzahl = skill.schritte.length;
  const { nr } = wo;
  const auto = zustand.autoSchritt;
  const notiz = zustand.notizen[id];
  return { titel: `${skill.name}: Schritt ${nr + 1}`, html: `<article class="detail modus">${herkunft() ?? zurueck(`#/skill/${id}`, skill.name)}
    <p class="neben">${sicher(skill.name)}</p><h1 tabindex="-1">Schritt ${nr + 1} <small>von ${anzahl}</small></h1>
    <div class="schritt-balken" aria-hidden="true">${skill.schritte.map((_, i) => `<i${i < nr ? ' class="voll"' : i === nr ? ` class="${auto && !wo.pause ? 'jetzt' : 'voll'}" style="--dauer:${auto}s"` : ''}></i>`).join('')}</div>
    <div class="schritt-gross"><p>${textMitLinks(skill.schritte[nr])}</p>${schrittbild(skill.schrittbilder?.[nr + 1])}</div>
    ${nr === 0 && notiz ? `<p class="hinweis notiz-zeigen"><b>Deine Notiz:</b> ${sicher(notiz)}</p>` : ''}
    ${nr === anzahl - 1 ? `<section class="flaeche"><p>Übe jetzt den ganzen Trick am Stück. Wie lief es?</p><div class="bewerten"><button type="button" class="leise" data-tat="schritt:hakt">Hakt noch</button><button type="button" class="leise gut" data-tat="schritt:klappt">Klappt</button></div></section>` : ''}
    <section class="auto"><p class="neben" id="auto-text">Automatisch weiter</p><div class="segment vier" role="group" aria-labelledby="auto-text">${ZEITEN.map(([s, name]) => `<button type="button" data-tat="schritt:auto:${s}" aria-pressed="${s === auto}">${name}</button>`).join('')}</div></section>
    <div class="fussleiste"><button type="button" class="leise" data-tat="schritt:zurueck"${nr ? '' : ' disabled'}>Zurück</button>
      ${auto && nr < anzahl - 1 ? `<button type="button" class="leise" data-tat="schritt:pause">${wo.pause ? 'Weiterlaufen' : 'Pause'}</button>` : ''}
      ${nr < anzahl - 1 ? '<button type="button" class="knopf" data-tat="schritt:weiter">Weiter</button>' : '<button type="button" class="knopf" data-tat="schritt:nochmal">Von vorn</button>'}</div></article>` };
}

let appHier;
export function nach(app) {
  appHier = app;
  clearTimeout(uhr);
  halteWach(true);
  if (!ruhig()) spiele(document.querySelector('.modus figure.bewegt'));
  if (zustand.autoSchritt && !wo.pause && wo.nr < skill.schritte.length - 1) {
    uhr = setTimeout(() => {
      wo.nr += 1;
      app.neu();
    }, zustand.autoSchritt * 1000);
  }
}
export function verlasse() {
  clearTimeout(uhr);
  halteWach(false);
}
// Im Hintergrund läuft nichts weiter. Beim Zurückkommen beginnt die Zeit des Schritts neu.
export function sichtbar(da) {
  if (da) appHier.neu();
  else clearTimeout(uhr);
}
export const nachbar = (richtung) => Boolean(skill?.schritte[wo.nr + richtung]);
export function blaettere(richtung) {
  wo.nr += richtung;
}

export function tat(was, wert) {
  if (was === 'auto') {
    merke({ autoSchritt: Number(wert) });
    wo.pause = false;
    return { fokus: `[data-tat="schritt:auto:${wert}"]` };
  }
  if (was === 'pause') {
    wo.pause = !wo.pause;
    return { fokus: '[data-tat="schritt:pause"]' };
  }
  if (was === 'klappt' || was === 'hakt') {
    if (!['uebe', 'kann'].includes(zustand.lernen[wo.id]?.status)) setzeStatus(wo.id, 'uebe');
    bewerte(wo.id, was === 'klappt');
    const { id } = wo;
    wo = { id: null, nr: 0, pause: false };
    return { gehe: was === 'klappt' ? `#/skill/${id}` : `#/hilfe/skill/${id}` };
  }
  if (was === 'nochmal') wo.nr = 0;
  else if (nachbar(was === 'weiter' ? 1 : -1)) wo.nr += was === 'weiter' ? 1 : -1;
  return { neu: true };
}
