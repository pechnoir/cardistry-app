// Geführte Übungsrunde: Die App stellt den Ablauf zusammen und führt mit einer Uhr hindurch.
import { sicher } from './text.js';
import { zustand, merke, tageSeit } from './speicher.js';
import { eintragName, textMitLinks, ziel, zurueck, PFEIL, leer } from './bausteine.js';
import { plan, bewerte } from './plan.js';
import { setzeStatus, heuteGeuebt } from './lernen.js';
import { neuImPfad, pfadKombo } from './pfad.js';
import { trageKombo, punkte } from './punkte.js';

export const DAUERN = [5, 10, 20];
// Sekunden je Teil und wie viele Tricks wiederholt werden.
const AUFTEILUNG = {
  5: { warm: 60, alt: 90, neu: 90, kombo: 60, wieOft: 1 },
  10: { warm: 60, alt: 120, neu: 180, kombo: 120, wieOft: 2 },
  20: { warm: 120, alt: 150, neu: 300, kombo: 180, wieOft: 4 },
};
const TITEL = { warm: 'Aufwärmen', alt: 'Wiederholen', neu: 'Neues lernen', dran: 'Dranbleiben', kombo: 'Kombo zum Schluss' };

const stand = (id) => zustand.lernen[id];
const aktiv = (id) => ['uebe', 'kann'].includes(stand(id)?.status);
const heuteSchon = (id) => Boolean(stand(id)?.geuebt) && tageSeit(stand(id).geuebt) === 0;

export function stelleZusammen(minuten, { skills, vorlagen }) {
  const a = AUFTEILUNG[minuten] ?? AUFTEILUNG[10];
  const genommen = new Set();
  const nimm = (art, liste, wieviele = 1) => liste.filter((id) => !genommen.has(id)).slice(0, wieviele)
    .map((id) => { genommen.add(id); return { art, id, sek: a[art === 'dran' ? 'neu' : art] }; });
  const p = plan(skills);
  const faellig = [...p.heute, ...p.weitere].map((s) => s.id);
  // Aufwärmen mit etwas Leichtem, das du kannst. Lange nicht Geübtes zuerst.
  const leicht = skills.filter((s) => stand(s.id)?.status === 'kann' && s.schwierigkeit <= 2)
    .sort((x, y) => (stand(x.id).geuebt ?? '').localeCompare(stand(y.id).geuebt ?? '')).map((s) => s.id);
  const warm = nimm('warm', leicht);
  const uebrige = p.spaeter.filter((s) => !heuteSchon(s.id)).map((s) => s.id);
  const alt = nimm('alt', [...faellig, ...uebrige], a.wieOft);
  // Wer schon genug offen hat, bekommt nichts Neues, sondern bleibt an einem Trick dran.
  const inArbeit = skills.filter((s) => stand(s.id)?.status === 'uebe').sort((x, y) => stand(x.id).stufe - stand(y.id).stufe).map((s) => s.id);
  let neu = inArbeit.length >= Math.max(3, zustand.ziel) ? nimm('dran', inArbeit) : [];
  if (!neu.length) neu = nimm('neu', neuImPfad(), alt.length ? 1 : a.wieOft > 1 ? 2 : 1);
  // Kombo nur aus Tricks, die du übst oder kannst. Die Kombo deiner Etappe geht vor.
  const passt = (k) => k.skills.length > 1 && k.skills.every((id) => aktiv(id));
  const kombos = [...vorlagen.filter((k) => k.id === pfadKombo()), ...zustand.kombos, ...vorlagen].filter(passt);
  const tag = Math.floor(Date.now() / 86400000);
  const k = kombos[0]?.id === pfadKombo() ? kombos[0] : kombos[tag % kombos.length];
  const teile = [...warm, ...alt, ...neu, ...(k ? [{ art: 'kombo', id: k.id, sek: a.kombo }] : [])];
  // Fehlt ein Teil, verteilt sich seine Zeit auf die anderen.
  const summe = teile.reduce((s, t) => s + t.sek, 0);
  let rest = minuten * 60;
  teile.forEach((t, i) => {
    t.sek = i === teile.length - 1 ? rest : Math.round((t.sek * minuten * 60) / summe / 10) * 10;
    rest -= t.sek;
  });
  return teile;
}

let runde = null; // läuft nur, solange die App offen ist
let daten;
let takt;
let ton;
let wach;
export function setzeRundenDaten(d) {
  daten = d;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && runde?.ende) halteWach(true); });
}
export const rundeOffen = () => Boolean(runde);
export const laeuftRunde = () => Boolean(runde && !runde.fertig);

const kombo = (id) => zustand.kombos.find((k) => k.id === id) ?? daten.vorlagen.find((k) => k.id === id);
const name = (t) => (t.art === 'kombo' ? kombo(t.id)?.name.trim() || 'Kombo' : eintragName(t.id));
const uhrzeit = (sek) => `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}`;
const uebrig = () => Math.max(0, runde.ende ? runde.ende - Date.now() : runde.rest);

function piepe() {
  if (!zustand.ton || !ton) return;
  try {
    [0, 0.22].forEach((wann, i) => {
      const [o, g] = [ton.createOscillator(), ton.createGain()];
      o.frequency.value = i ? 880 : 660;
      g.gain.setValueAtTime(0.0001, ton.currentTime + wann);
      g.gain.exponentialRampToValueAtTime(0.25, ton.currentTime + wann + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ton.currentTime + wann + 0.2);
      o.connect(g).connect(ton.destination);
      o.start(ton.currentTime + wann);
      o.stop(ton.currentTime + wann + 0.22);
    });
  } catch {
    // Ohne Ton geht es auch.
  }
}

// Bildschirm anlassen, solange die Uhr läuft. Nicht jeder Browser kann das.
async function halteWach(an) {
  try {
    if (!an) {
      const alt = wach;
      wach = null;
      await alt?.release();
    } else if (!wach && !document.hidden) {
      wach = await navigator.wakeLock?.request('screen');
      wach?.addEventListener('release', () => { wach = null; });
      if (!runde?.ende) halteWach(false);
    }
  } catch {
    wach = null;
  }
}

function zeigeUhr() {
  const feld = document.getElementById('uhr');
  if (!runde || !feld) return;
  const sek = Math.ceil(uebrig() / 1000);
  feld.textContent = sek ? uhrzeit(sek) : 'Zeit um';
  document.getElementById('ring').style.strokeDashoffset = 100 * (uebrig() / (runde.teile[runde.nr].sek * 1000)) - 100;
}

function tick() {
  if (!uebrig()) {
    halteAn();
    runde.umgeschlagen = true;
    piepe();
    const hinweis = document.getElementById('runden-hinweis');
    if (hinweis) hinweis.textContent = 'Die Zeit ist um. Wie lief es?';
    document.querySelector('[data-rundepause]')?.remove();
  }
  zeigeUhr();
}

export function halteAn() {
  if (!runde?.ende) return;
  runde.rest = uebrig();
  runde.ende = null;
  clearInterval(takt);
  halteWach(false);
}
export function laufeWeiter() {
  if (!laeuftRunde() || runde.ende || !runde.rest) return;
  runde.ende = Date.now() + runde.rest;
  clearInterval(takt);
  takt = setInterval(tick, 250);
  halteWach(true);
}

function beginne(nr) {
  runde.nr = nr;
  runde.umgeschlagen = false;
  runde.ende = null;
  clearInterval(takt);
  if (nr >= runde.teile.length) {
    runde.fertig = true;
    halteWach(false);
    return;
  }
  runde.rest = runde.teile[nr].sek * 1000;
  laufeWeiter();
}

export function starteRunde() {
  try {
    ton ??= new (window.AudioContext ?? window.webkitAudioContext)();
    ton.resume();
  } catch {
    ton = null;
  }
  const teile = stelleZusammen(zustand.runde, daten);
  if (!teile.length) return;
  runde = { teile, ergebnisse: [], punkte: punkte() };
  beginne(0);
}

// wie: "klappt", "hakt", "weiter" (Aufwärmen) oder "aus" (übersprungen)
export function rundenTeil(wie) {
  if (!laeuftRunde()) return;
  const t = runde.teile[runde.nr];
  if (wie !== 'aus') {
    if (t.art === 'kombo') {
      trageKombo(kombo(t.id));
      if (wie === 'klappt' && daten.vorlagen.some((v) => v.id === t.id) && !zustand.geschafft.includes(t.id)) merke({ geschafft: [...zustand.geschafft, t.id] });
    } else if (wie === 'weiter') heuteGeuebt(t.id);
    else {
      if (!aktiv(t.id)) setzeStatus(t.id, 'uebe');
      bewerte(t.id, wie === 'klappt');
    }
    runde.ergebnisse.push({ ...t, wie });
  }
  beginne(runde.nr + 1);
}
export function beendeRunde() {
  clearInterval(takt);
  halteWach(false);
  if (laeuftRunde() && runde.ergebnisse.length) { // erst noch die Zusammenfassung zeigen
    runde.ende = null;
    runde.fertig = true;
  } else runde = null;
}

export function rundenKarte() {
  if (laeuftRunde()) return `<a class="flaeche runden-karte" href="#/runde"><strong>Deine Runde wartet</strong><small>Teil ${runde.nr + 1} von ${runde.teile.length}: ${sicher(name(runde.teile[runde.nr]))}</small><span class="knopf">Weiterüben</span></a>`;
  return '<a class="flaeche runden-karte" href="#/runde"><strong>Übungsrunde</strong><small>Die App sagt dir, was wann dran ist.</small><span class="knopf">Runde starten</span></a>';
}

function vorschau() {
  const teile = stelleZusammen(zustand.runde, daten);
  return `${zurueck('#/ueben', 'Üben')}<h1 tabindex="-1">Übungsrunde</h1>
    <p class="vorspann">Nimm dein Deck. Die App führt dich Teil für Teil durch.</p>
    <div class="segment drei" role="group" aria-label="Dauer">${DAUERN.map((d) => `<button type="button" data-dauer="${d}" aria-pressed="${d === zustand.runde}">${d} Min.</button>`).join('')}</div>
    ${teile.length ? `<ol class="liste runden-teile">${teile.map((t) => `<li><span>${sicher(name(t))}<small>${TITEL[t.art]}</small></span><span class="neben">${uhrzeit(t.sek)}</span></li>`).join('')}</ol>
    <p class="runden-start"><button type="button" class="knopf" data-rundestart>Los geht’s</button></p>
    <section class="flaeche"><label class="schalter-zeile" for="rundenton"><span><b>Ton</b><small>Kurzes Signal, wenn die Zeit um ist.</small></span><input id="rundenton" class="schalter" type="checkbox" role="switch" data-ton ${zustand.ton ? 'checked' : ''}></label></section>` : `<section>${leer('Für heute ist alles geübt. Mach eine Pause oder probiere eine Kombo.')}</section>`}`;
}

function ende() {
  const plus = punkte() - runde.punkte;
  const WIE = { klappt: 'Klappt', hakt: 'Hakt noch, morgen wieder dran', weiter: 'Aufgewärmt' };
  return `<h1 tabindex="-1">Runde geschafft</h1>
    <p class="vorspann">${plus ? `Du hast ${plus} Punkte gesammelt. ` : ''}Pausen helfen beim Lernen.</p>
    ${runde.ergebnisse.length ? `<ul class="liste">${runde.ergebnisse.map((t) => `<li class="geschafft"><span>${sicher(name(t))}<small>${t.art === 'kombo' && t.wie === 'hakt' ? 'Hakt noch' : WIE[t.wie]}</small></span>${t.wie === 'hakt' && t.art !== 'kombo' ? `<a class="leise" href="${sicher(`#/hilfe/skill/${t.id}`)}" aria-label="Fehlerhilfe für ${sicher(name(t))}">Fehlerhilfe</a>` : ''}</li>`).join('')}</ul>` : `<section>${leer('Diesmal hast du alles übersprungen.')}</section>`}
    <p><button type="button" class="knopf" data-rundeende>Fertig</button></p>`;
}

export function rundenSeite() {
  // Die Kombo kann inzwischen gelöscht sein.
  while (laeuftRunde() && runde.teile[runde.nr].art === 'kombo' && !kombo(runde.teile[runde.nr].id)) beginne(runde.nr + 1);
  if (!runde) return `<article class="detail">${vorschau()}</article>`;
  if (runde.fertig) return `<article class="detail">${ende()}</article>`;
  const t = runde.teile[runde.nr];
  const k = t.art === 'kombo' ? kombo(t.id) : null;
  const skill = !k && daten.skills.find((s) => s.id === t.id);
  const seite = k ? (daten.vorlagen.includes(k) ? `kombos/vorlage/${k.id}` : `kombos/${k.id}`) : `skill/${t.id}`;
  const sek = Math.ceil(uebrig() / 1000);
  return `<article class="detail runde"><p class="neben">${TITEL[t.art]} · Teil ${runde.nr + 1} von ${runde.teile.length}</p>
    <h1 tabindex="-1">${sicher(name(t))}</h1>
    <div class="uhr"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle id="ring" cx="60" cy="60" r="54" pathLength="100" style="stroke-dashoffset:${100 * (uebrig() / (t.sek * 1000)) - 100}"/></svg><b id="uhr" role="timer">${sek ? uhrzeit(sek) : 'Zeit um'}</b></div>
    <p id="runden-hinweis" role="status">${runde.umgeschlagen ? 'Die Zeit ist um. Wie lief es?' : k ? k.skills.map((id) => sicher(eintragName(id))).join(' → ') : textMitLinks(skill.kurz)}</p>
    <a class="text-link" href="${sicher(ziel(seite))}">${k ? 'Ablauf ansehen' : 'Anleitung ansehen'}${PFEIL}</a>
    ${t.art === 'warm' ? '<button type="button" class="knopf breit-knopf" data-rundeteil="weiter">Fertig, weiter</button>'
      : '<div class="bewerten"><button type="button" class="leise" data-rundeteil="hakt">Hakt noch</button><button type="button" class="leise gut" data-rundeteil="klappt">Klappt</button></div>'}
    <p class="runden-leiste">${runde.umgeschlagen ? '' : `<button type="button" class="text-knopf" data-rundepause>${runde.ende ? 'Pause' : 'Weiter'}</button>`}<button type="button" class="text-knopf" data-rundeteil="aus">Überspringen</button><button type="button" class="text-knopf" data-rundeende>Beenden</button></p></article>`;
}
export const pausiere = () => (runde?.ende ? halteAn() : laufeWeiter());
