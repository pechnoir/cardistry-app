// Showmodus: führt groß und im Takt durch eine Kombo.
import { sicher } from './text.js';
import { zustand, merke } from './speicher.js';
import { herkunft, zurueck, eintragName } from './bausteine.js';
import { finde } from './kombos.js';
import { gewuerfelt } from './wuerfel.js';
import { weckeTon, piepe, halteWach } from './geraet.js';

export const vollbild = true;
const VORLAUF = 4;
let show = { key: null };
let uhr;
let app;

const anzahlSchlaege = () => show.skills.length * zustand.schlaege;

export function seite(rest, daten) {
  const { vorlagen, skills } = daten;
  const k = rest[0] === 'wuerfel' ? gewuerfelt(daten) : rest[0] === 'vorlage' ? vorlagen.find((v) => v.id === rest[1]) : finde(rest[0]);
  const liste = (k?.skills ?? []).filter((id) => skills.some((s) => s.id === id));
  if (!liste.length) return null;
  const key = `${rest.join('/')}|${liste.join()}`;
  if (show.key !== key) show = { key, skills: liste, phase: 'bereit', schlag: -VORLAUF };
  const name = k.name.trim() || 'Ohne Namen';
  const heim = rest[0] === 'wuerfel' ? ['#/wuerfel', 'Würfel'] : [`#/kombos/${rest.join('/')}`, name];
  const { phase } = show;
  const kopf = `${herkunft() ?? zurueck(...heim)}`;
  if (phase === 'bereit' || phase === 'ende') {
    return { titel: 'Showmodus', html: `<article class="detail modus">${kopf}
      <h1 tabindex="-1">${phase === 'ende' ? 'Applaus!' : sicher(name)}</h1>
      <p class="vorspann">${phase === 'ende' ? `Du hast „${sicher(name)}“ gezeigt. Noch einmal, vielleicht etwas schneller?` : 'Lege das Handy gut sichtbar hin. Nach vier Schlägen geht es los.'}</p>
      <ol class="liste show-liste">${liste.map((id, i) => `<li><b class="nummer">${i + 1}</b><span class="breit">${sicher(eintragName(id))}</span></li>`).join('')}</ol>
      <section class="flaeche tempo"><div class="zaehler"><span><b>Tempo</b><small>${zustand.tempo} Schläge pro Minute</small></span><span class="knoepfe"><button type="button" class="klein" data-tat="show:tempo:-10" aria-label="Langsamer"${zustand.tempo <= 40 ? ' disabled' : ''}>−</button><button type="button" class="klein" data-tat="show:tempo:10" aria-label="Schneller"${zustand.tempo >= 160 ? ' disabled' : ''}>+</button></span></div>
        <p class="neben" id="schlag-text">Schläge pro Trick, zusammen etwa ${Math.round((anzahlSchlaege() * 60) / zustand.tempo)} Sekunden</p>
        <div class="segment drei" role="group" aria-labelledby="schlag-text">${[4, 8, 16].map((n) => `<button type="button" data-tat="show:schlaege:${n}" aria-pressed="${n === zustand.schlaege}">${n}</button>`).join('')}</div></section>
      <section class="flaeche"><label class="schalter-zeile" for="showton"><span><b>Ton</b><small>Leiser Klick bei jedem Schlag.</small></span><input id="showton" class="schalter" type="checkbox" role="switch" data-ton ${zustand.ton ? 'checked' : ''}></label></section>
      <div class="fussleiste"><button type="button" class="knopf" data-tat="show:los">${phase === 'ende' ? 'Noch einmal' : 'Los geht’s'}</button></div></article>` };
  }
  return { titel: 'Showmodus', html: `<article class="detail modus buehne-gross">${kopf}<h1 class="nur-vorlesen" tabindex="-1">Showmodus: ${sicher(name)}</h1>
    <div class="show-mitte"><p class="neben" id="show-nr"></p><p id="show-trick" aria-live="polite"></p><div class="takt" id="takt" aria-hidden="true">${'<i></i>'.repeat(4)}</div><p class="neben" id="show-danach"></p></div>
    <div class="fussleiste"><button type="button" class="leise" data-tat="show:stopp">Beenden</button><button type="button" class="knopf" data-tat="show:pause">${phase === 'pause' ? 'Weiter' : 'Pause'}</button></div></article>` };
}

function male() {
  const feld = (id) => document.getElementById(id);
  if (!feld('show-trick')) return;
  const { schlag, skills } = show;
  const vor = schlag < 0;
  const nr = Math.floor(schlag / zustand.schlaege);
  const setze = (id, text) => { if (feld(id).textContent !== text) feld(id).textContent = text; };
  setze('show-nr', vor ? 'Gleich geht es los' : `${nr + 1} von ${skills.length}`);
  setze('show-trick', vor ? String(-schlag) : eintragName(skills[nr]));
  const danach = vor ? skills[0] : skills[nr + 1];
  setze('show-danach', danach ? `Danach: ${eintragName(danach)}` : 'Letzter Trick');
  const imTakt = ((schlag % 4) + 4) % 4;
  [...feld('takt').children].forEach((p, i) => p.classList.toggle('an', i === imTakt));
}

// Jeder Schlag wird vom Anfang aus gerechnet. So wird die Uhr nicht langsam ungenau.
function plane() {
  clearTimeout(uhr);
  uhr = setTimeout(() => {
    show.schlag += 1;
    if (show.schlag >= anzahlSchlaege()) {
      show.phase = 'ende';
      halteWach(false);
      piepe([[660, 0], [880, 0.16], [1100, 0.32]]);
      app.neu();
      return;
    }
    schlage();
    plane();
  }, Math.max(0, show.beginn + (show.schlag + 1 - show.ab) * (60000 / zustand.tempo) - performance.now()));
}
function schlage() {
  male();
  const neu = show.schlag >= 0 && show.schlag % zustand.schlaege === 0;
  piepe([[neu ? 1320 : 880, 0]], 0.06, neu ? 0.3 : 0.12);
}
function laufe() {
  show.phase = 'laeuft';
  show.ab = show.schlag;
  show.beginn = performance.now();
  halteWach(true);
}
function halte() {
  if (show.phase !== 'laeuft') return;
  show.phase = 'pause';
  clearTimeout(uhr);
  halteWach(false);
}

export function nach(neueApp) {
  app = neueApp;
  male();
  if (show.phase === 'laeuft') plane();
}
export const verlasse = halte;
export function sichtbar(da) {
  if (da) return;
  halte();
  app.auffrischen();
}

export function tat(was, wert) {
  if (was === 'tempo') merke({ tempo: Math.min(160, Math.max(40, zustand.tempo + Number(wert))) });
  if (was === 'schlaege') merke({ schlaege: Number(wert) });
  if (was === 'tempo' || was === 'schlaege') return { fokus: `[data-tat="show:${was}:${wert}"]:enabled` };
  if (was === 'pause') {
    if (show.phase === 'laeuft') halte();
    else laufe();
    return { fokus: '[data-tat="show:pause"]' };
  }
  if (was === 'stopp') {
    halte();
    Object.assign(show, { phase: 'bereit', schlag: -VORLAUF });
    return { neu: true };
  }
  weckeTon();
  show.schlag = -VORLAUF;
  laufe();
  piepe([[880, 0]], 0.06, 0.12);
  return { neu: true };
}
