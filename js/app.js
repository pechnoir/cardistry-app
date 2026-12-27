import { zustand, merke } from './speicher.js';
import { setzeOrt, setzeEintraege } from './bausteine.js';
import { uebergangsSeite } from './uebergang.js';
import { lexikonSeite, trefferListe, eintragSeite } from './lexikon.js';
import * as kombos from './kombos.js';
import { suchen } from './suche.js';
import { hilfe, hilfeTreffer, deckBefunde } from './hilfe.js';
import { ueben, setzeStatus, setzeStufe, heuteGeuebt } from './lernen.js';
import { plan, bewerte, nimmZurueck } from './plan.js';
import { sichere, pruefe, uebernimm, ladeFrage } from './sicherung.js';
import * as video from './video.js';
import * as bild from './bewegung.js';
import * as schritt from './schrittmodus.js';
import * as baum from './baum.js';
import * as quiz from './quiz.js';
import * as wuerfel from './wuerfel.js';
import * as show from './show.js';
import * as decks from './decks.js';
import { setzePunkte, ergaenzeTagebuch, trageKombo, punkte, rang } from './punkte.js';
import { setzePfade, pfadSeite, fertigeEtappen } from './pfad.js';
import { setzeLernzeiten } from './lernzeit.js';
import * as runden from './runde.js';
import { wischen } from './wischen.js';
import { profilSeite, profilBlatt, setzeProfil, setzeFarbe, zahl } from './profil.js';
import { merkeFehler, vergissFehler, merkeDeck } from './fehler.js';
import { TABS, uebersicht, skillListe, detail, meldung, einstellungen } from './ansichten.js';

// Eigenständige Seiten. Jede hat seite() und tat(), dazu nach Bedarf nach(), verlasse(), sichtbar() und groesse().
const SEITEN = { schritt, baum, quiz, wuerfel, show, decks };
const TATEN = { ...SEITEN, video, bild };
let offeneSeite = null;

const inhalt = document.getElementById('inhalt');
const tabs = document.getElementById('tabs');
const blatt = document.getElementById('einstellungen');
let daten;
let ladefehler;
let sicherungsMeldung = '';
let gezeichnetAm;
let gemerktHier = false; // Verhindert, dass ein Fehler beim selben Besuch doppelt zählt.
let vorherige;
const positionen = new Map();

async function ladeJson(datei) {
  const antwort = await fetch(datei);
  if (!antwort.ok) throw new Error(`${datei} konnte nicht geladen werden (${antwort.status}).`);
  try {
    return await antwort.json();
  } catch (fehler) {
    throw new Error(`In ${datei} steckt ein Tippfehler, oft ein fehlendes Komma oder Anführungszeichen. Details: ${fehler.message}`);
  }
}

// Läuft gerade ein Video, bleibt es beim Auffrischen stehen. Nur der Rest wird neu gezeichnet.
function zeigeDetail(html, auffrischen) {
  const video = auffrischen && inhalt.querySelector('.videos iframe')?.closest('.videos');
  const vorlage = document.createElement('template');
  vorlage.innerHTML = html;
  const platz = video && vorlage.content.querySelector('.videos');
  if (!platz) {
    inhalt.replaceChildren(vorlage.content);
    return;
  }
  const neu = [...platz.parentElement.childNodes];
  const stelle = neu.indexOf(platz);
  for (const alt of [...video.parentElement.childNodes]) if (alt !== video) alt.remove();
  video.before(...neu.slice(0, stelle));
  video.after(...neu.slice(stelle + 1));
}

const app = { neu: () => zeigeNeu(), auffrischen: () => aktualisiere() };
function zeigeNeu() {
  zeichne();
  window.scrollTo(0, 0);
  inhalt.querySelector('h1')?.focus({ preventScroll: true });
}

function zeichne(auffrischen = false) {
  gezeichnetAm = new Date().toDateString();
  const [weg, von] = location.hash.replace(/^#\/?/, '').split('/von/');
  const [bereich = 'skills', id, ...rest] = (weg || 'skills').split('/');
  let kette = [];
  try {
    kette = von ? von.split('+').map(decodeURIComponent) : [];
  } catch {
    // Beschädigte Adresse: Dann gibt es eben keinen Rückweg.
  }
  setzeOrt({ pfad: weg || 'skills', kette });
  const skill = bereich === 'skill' && daten?.skills.find((s) => s.id === id);
  const tab = TABS.find((t) => t.id === ({ skill: 'skills', uebergang: 'skills', pfad: 'ueben', runde: 'ueben', schritt: 'skills', baum: 'ueben', quiz: 'ueben', wuerfel: 'kombos', show: 'kombos' }[bereich] ?? bereich));
  let titel = tab?.name ?? 'Nicht gefunden';

  const eigene = daten && SEITEN[bereich]?.seite([id, ...rest].filter(Boolean), daten);
  if (offeneSeite && offeneSeite !== (eigene && SEITEN[bereich])) offeneSeite.verlasse?.();
  offeneSeite = eigene ? SEITEN[bereich] : null;
  document.body.classList.toggle('vollbild', Boolean(offeneSeite?.vollbild));

  if (ladefehler) inhalt.innerHTML = meldung('Das hat nicht geklappt', ladefehler);
  else if (eigene) {
    inhalt.innerHTML = eigene.html;
    titel = eigene.titel;
  } else if (skill) {
    zeigeDetail(detail(skill, daten), auffrischen);
    titel = skill.name;
  } else if (bereich === 'uebergang' && daten.uebergaenge.some((u) => u.id === id)) {
    const seite = uebergangsSeite(daten.uebergaenge.find((u) => u.id === id));
    inhalt.innerHTML = seite.html;
    titel = seite.titel;
  } else if (bereich === 'lexikon' && !id) inhalt.innerHTML = lexikonSeite(daten);
  else if (bereich === 'lexikon' && daten.lexikon.some((e) => e.id === id)) {
    const eintrag = daten.lexikon.find((e) => e.id === id);
    inhalt.innerHTML = eintragSeite(eintrag, daten);
    titel = eintrag.name;
  } else if (bereich === 'kombos' && !id) inhalt.innerHTML = kombos.kombosSeite(daten);
  else if (bereich === 'kombos' && id === 'vorlage' && daten.vorlagen.some((v) => v.id === rest[0])) {
    const vorlage = daten.vorlagen.find((v) => v.id === rest[0]);
    inhalt.innerHTML = kombos.komboSeite(vorlage, daten, true);
    titel = vorlage.name;
  }
  else if (bereich === 'kombos' && kombos.finde(id)) {
    const kombo = kombos.finde(id);
    inhalt.innerHTML = rest[0] === 'bearbeiten' ? kombos.komboBearbeiten(kombo, daten) : kombos.komboSeite(kombo, daten);
    titel = kombo.name.trim() || 'Kombo';
  } else if (bereich === 'hilfe') {
    const seite = hilfe([id, ...rest].filter(Boolean), daten, gemerktHier);
    inhalt.innerHTML = seite?.html ?? meldung('Nicht gefunden', 'Diese Seite gibt es nicht.');
    titel = seite?.titel ?? 'Nicht gefunden';
  } else if (bereich === 'ueben') inhalt.innerHTML = ueben(daten, sicherungsMeldung);
  else if (bereich === 'profil') {
    inhalt.innerHTML = profilSeite(daten, sicherungsMeldung);
    titel = 'Profil';
  } else if (bereich === 'pfad') {
    inhalt.innerHTML = pfadSeite(daten);
    titel = 'Lernpfad';
  } else if (bereich === 'runde') {
    inhalt.innerHTML = runden.rundenSeite();
    titel = 'Übungsrunde';
  } else if (bereich === 'skills') inhalt.innerHTML = uebersicht(daten);
  else inhalt.innerHTML = meldung('Nicht gefunden', 'Diese Seite gibt es nicht.');

  document.title = `${titel} – Cardistry`;
  const dran = daten ? plan(daten.skills).heute.length : 0;
  tabs.innerHTML = TABS.map((t) =>
    `<a href="#/${t.id}"${t === tab ? ' aria-current="page"' : ''}>${t.bild}<span>${t.kurz ?? t.name}</span>${t.id === 'ueben' && dran
      ? `<b class="marke" aria-hidden="true">${dran}</b><span class="nur-vorlesen">, heute ${dran} dran</span>` : ''}</a>`).join('');
  offeneSeite?.nach?.(app);
}

function wechsle() {
  if (vorherige !== undefined) positionen.set(vorherige, letzteHoehe);
  const start = vorherige === undefined;
  // Bei "Zurück" (im Browser oder in der App) an die alte Stelle springen.
  const zurueck = history.state?.besucht || zurueckGetippt;
  zurueckGetippt = false;
  if (!history.state?.besucht) history.replaceState({ besucht: true }, '');
  const verlassen = vorherige?.match(/^#\/kombos\/([^/]+)\/bearbeiten$/)?.[1];
  vorherige = location.hash;
  if (verlassen && !vorherige.startsWith(`#/kombos/${verlassen}`)) kombos.raeumeAuf(verlassen);
  if (!/^#\/runde(\/|$)/.test(vorherige)) runden.halteAn(); // Nachschlagen soll keine Zeit kosten
  gemerktHier = false;
  sicherungsMeldung = '';
  if (!zurueck) { // frisch geöffnet, nicht zurückgekehrt
    const frisch = vorherige.match(/^#\/(skills|kombos|hilfe|lexikon|decks)$/)?.[1] ?? (vorherige.endsWith('/bearbeiten') ? 'hinzu' : null);
    if (frisch) suchen[frisch] = '';
  }
  zeichne();
  inhalt.classList.remove('auftritt', 'von-rechts', 'von-links');
  void inhalt.offsetWidth; // startet die Animation neu
  inhalt.classList.add(wischRichtung ? (wischRichtung > 0 ? 'von-rechts' : 'von-links') : 'auftritt');
  wischRichtung = 0;
  const hoehe = zurueck ? positionen.get(vorherige) ?? 0 : 0;
  window.scrollTo(0, hoehe);
  if (hoehe) haltePosition(hoehe);
  letzteHoehe = window.scrollY;
  if (!start) inhalt.querySelector('h1')?.focus({ preventScroll: true });
}

// Bilder laden erst nach dem Zeichnen und verschieben die Seite. Danach noch
// einmal an die alte Stelle springen, außer man hat schon selbst gescrollt.
async function haltePosition(hoehe) {
  const seite = vorherige;
  selbstGescrollt = false;
  await Promise.all([...inhalt.querySelectorAll('img')].map((b) => b.decode().catch(() => {})));
  if (seite === vorherige && !selbstGescrollt) window.scrollTo(0, hoehe);
}

// Neu zeichnen, ohne Position, offene Klappen oder Fokus zu verlieren.
function aktualisiere(fokus) {
  const offen = [...inhalt.querySelectorAll('details[open]')].map((d) => d.dataset.klappe);
  const chips = inhalt.querySelector('.chips')?.scrollLeft ?? 0;
  const hoehe = window.scrollY;
  zeichne(true);
  for (const d of inhalt.querySelectorAll('details')) d.open = offen.includes(d.dataset.klappe);
  if (inhalt.querySelector('.chips')) inhalt.querySelector('.chips').scrollLeft = chips;
  window.scrollTo(0, hoehe);
  if (fokus) document.querySelector(fokus)?.focus({ preventScroll: true });
}

// Kurze Rückmeldung, wenn Punkte dazukommen.
let jubelEnde;
function juble(vorher, etappen) {
  const jetzt = punkte();
  const etappe = fertigeEtappen() > etappen;
  if (jetzt <= vorher && !etappe) return;
  const [alt, neu] = [rang(vorher), rang(jetzt)];
  const feld = document.getElementById('jubel');
  const gross = neu.nr > alt.nr || etappe;
  feld.textContent = [jetzt > vorher && `+${zahl(jetzt - vorher)} Punkte`, etappe && 'Etappe geschafft', neu.nr > alt.nr && `Neuer Rang: ${neu.name}`].filter(Boolean).join('. ');
  feld.classList.add('sichtbar');
  clearTimeout(jubelEnde);
  jubelEnde = setTimeout(() => feld.classList.remove('sichtbar'), gross ? 4500 : 2200);
}

function aendereKombo(knopf) {
  const { kombo } = knopf.closest('[data-kombo]').dataset;
  const { hinzu, hoch, runter, entfernen } = knopf.dataset;
  const name = knopf.closest('li')?.querySelector('span > span')?.firstChild.textContent ?? knopf.textContent.trim();
  const vorher = knopf.getBoundingClientRect().top;
  let fokus;
  let text;
  if (hinzu) {
    kombos.fuegeHinzu(kombo, hinzu);
    fokus = [`[data-hinzu="${CSS.escape(hinzu)}"]`];
    text = `${name} hinzugefügt`;
  } else if (entfernen) {
    kombos.entferne(kombo, Number(entfernen));
    fokus = [`[data-entfernen="${entfernen}"]`, `[data-entfernen="${entfernen - 1}"]`, '[data-hinzu]'];
    text = `${name} entfernt`;
  } else {
    const stelle = Number(hoch ?? runter);
    const neu = stelle + (hoch ? -1 : 1);
    kombos.verschiebe(kombo, stelle, neu - stelle);
    fokus = [`[data-${hoch ? 'hoch' : 'runter'}="${neu}"]:enabled`, `[data-${hoch ? 'runter' : 'hoch'}="${neu}"]`];
    text = `${name} ist jetzt an Stelle ${neu + 1}`;
  }
  aktualisiere();
  const neuerKnopf = fokus.map((f) => inhalt.querySelector(f)).find(Boolean);
  neuerKnopf?.focus({ preventScroll: true });
  // Die Liste oben wächst: Der getippte Knopf soll unter dem Finger bleiben.
  if (hinzu) window.scrollBy(0, neuerKnopf.getBoundingClientRect().top - vorher);
  document.getElementById('meldung').textContent = text;
}

let letzteHoehe = 0;
let zurueckGetippt = false;
let wischRichtung = 0;
let selbstGescrollt = false;
for (const art of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
  addEventListener(art, () => { selbstGescrollt = true; }, { passive: true });
}
addEventListener('scroll', () => {
  if (location.hash === vorherige) letzteHoehe = window.scrollY;
}, { passive: true });

document.addEventListener('click', (e) => {
  const ziel = e.target.closest('button, a');
  if (!ziel) {
    if (e.target === blatt) blatt.close();
    return;
  }
  if ('zurueck' in ziel.dataset && !e.ctrlKey && !e.metaKey && !e.shiftKey) zurueckGetippt = true;
  const { kategorie, sortierung } = ziel.dataset;
  const punkteVorher = punkte();
  const etappenVorher = fertigeEtappen();
  if (kategorie) {
    merke({ kategorie });
    aktualisiere(`[data-kategorie="${CSS.escape(kategorie)}"]`);
  } else if (sortierung) {
    // Erster Tipp: sinnvolle Startrichtung (leicht zuerst, großer Effekt zuerst). Zweiter Tipp: umdrehen.
    merke({
      sortierung,
      absteigend: zustand.sortierung === sortierung ? !zustand.absteigend : sortierung === 'effekt',
    });
    aktualisiere(`[data-sortierung="${sortierung}"]`);
  } else if (ziel.dataset.kombosortierung) {
    const { kombosortierung: nach } = ziel.dataset;
    merke({ komboSortierung: nach, komboAbsteigend: zustand.komboSortierung === nach ? !zustand.komboAbsteigend : nach === 'effekt' });
    aktualisiere(`[data-kombosortierung="${nach}"]`);
  } else if (ziel.dataset.komboart) {
    merke({ komboArt: ziel.dataset.komboart });
    aktualisiere(`[data-komboart="${ziel.dataset.komboart}"]`);
  } else if ('lohnt' in ziel.dataset) {
    merke({ lohnt: !zustand.lohnt, krone: false });
    aktualisiere('[data-lohnt]');
  } else if ('krone' in ziel.dataset) {
    merke({ krone: !zustand.krone, lohnt: false });
    aktualisiere('[data-krone]');
  } else if ('nurfavoriten' in ziel.dataset) {
    merke({ nurFavoriten: !zustand.nurFavoriten });
    aktualisiere('[data-nurfavoriten]');
  } else if (ziel.dataset.favorit) {
    const { favorit } = ziel.dataset;
    const dabei = zustand.favoriten.includes(favorit);
    merke({ favoriten: dabei ? zustand.favoriten.filter((id) => id !== favorit) : [...zustand.favoriten, favorit] });
    aktualisiere('[data-favorit]');
  } else if (ziel.dataset.tat) {
    const [bereich, was, wert] = ziel.dataset.tat.split(':');
    const danach = TATEN[bereich].tat(was, wert, app, ziel);
    if (danach && !danach.gehe) vorherige = location.hash; // Der Stammbaum merkt sich die Auswahl in der Adresse.
    if (danach?.gehe) location.hash = danach.gehe;
    else if (danach?.neu) zeigeNeu();
    else if (danach) {
      aktualisiere(danach.fokus);
      if (danach.zeige) inhalt.querySelector(danach.zeige).scrollIntoView({ block: 'center', behavior: bild.ruhig() ? 'auto' : 'smooth' });
    }
  } else if (ziel.dataset.video) video.spieleAb(ziel);
  else if ('spiegeln' in ziel.dataset) video.spiegle(ziel);
  else if ('anpassen' in ziel.dataset) {
    blatt.innerHTML = profilBlatt();
    blatt.showModal();
  } else if (ziel.dataset.symbol || ziel.dataset.farbe || ziel.dataset.ziel) {
    const { symbol, farbe, ziel: schritt } = ziel.dataset;
    if (schritt) merke({ ziel: Math.min(8, Math.max(1, zustand.ziel + Number(schritt))) });
    else setzeProfil(symbol ? { symbol } : { farbe });
    aktualisiere();
    blatt.innerHTML = profilBlatt();
    const wieder = symbol ? `[data-symbol="${symbol}"]` : farbe ? `[data-farbe="${farbe}"]` : `[data-ziel="${schritt}"]:enabled`;
    (blatt.querySelector(wieder) ?? blatt.querySelector('[data-ziel]:enabled')).focus({ preventScroll: true });
  } else if (ziel.dataset.kombogeuebt) {
    trageKombo(kombos.finde(ziel.dataset.kombogeuebt));
    aktualisiere('[data-kombogeuebt]');
  } else if (ziel.dataset.geschafft) {
    const { geschafft: id } = ziel.dataset;
    const da = zustand.geschafft.includes(id);
    if (!da) trageKombo(daten.vorlagen.find((v) => v.id === id));
    merke({ geschafft: da ? zustand.geschafft.filter((x) => x !== id) : [...zustand.geschafft, id] });
    aktualisiere('[data-geschafft]');
  } else if (ziel.dataset.pfad) {
    merke({ pfad: ziel.dataset.pfad });
    const { scrollLeft } = inhalt.querySelector('.chips');
    zeichne();
    inhalt.querySelector('.chips').scrollLeft = scrollLeft;
    inhalt.querySelector('[data-pfad][aria-pressed=true]').focus({ preventScroll: true });
  } else if (ziel.dataset.dauer) {
    merke({ runde: Number(ziel.dataset.dauer) });
    aktualisiere(`[data-dauer="${ziel.dataset.dauer}"]`);
  } else if ('rundestart' in ziel.dataset || ziel.dataset.rundeteil) {
    if ('rundestart' in ziel.dataset) runden.starteRunde();
    else runden.rundenTeil(ziel.dataset.rundeteil);
    zeichne();
    window.scrollTo(0, 0);
    inhalt.querySelector('h1').focus({ preventScroll: true });
  } else if ('rundepause' in ziel.dataset) {
    runden.pausiere();
    aktualisiere('[data-rundepause]');
  } else if ('rundeende' in ziel.dataset) {
    const lief = runden.laeuftRunde();
    runden.beendeRunde();
    if (lief && !runden.rundeOffen()) location.hash = '#/ueben';
    else if (lief) {
      zeichne();
      inhalt.querySelector('h1').focus({ preventScroll: true });
    } else location.hash = '#/ueben';
  } else if (ziel.dataset.lexikonart) {
    merke({ lexikonArt: ziel.dataset.lexikonart });
    aktualisiere(`[data-lexikonart="${ziel.dataset.lexikonart}"]`);
  } else if ('neuekombo' in ziel.dataset) {
    location.hash = `#/kombos/${kombos.neueKombo()}/bearbeiten`;
  } else if (ziel.dataset.hinzu || ziel.dataset.hoch || ziel.dataset.runter || ziel.dataset.entfernen) {
    aendereKombo(ziel);
  } else if ('komboweg' in ziel.dataset) {
    blatt.innerHTML = kombos.loeschFrage(kombos.finde(ziel.closest('[data-kombo]').dataset.kombo));
    blatt.showModal();
  } else if (ziel.dataset.wirklichweg) {
    blatt.close();
    kombos.loescheKombo(ziel.dataset.wirklichweg);
    location.replace('#/kombos');
  } else if (ziel.dataset.status) {
    setzeStatus(ziel.dataset.skill, ziel.dataset.status);
    aktualisiere(`[data-status="${ziel.dataset.status}"]`);
  } else if (ziel.dataset.stufe) {
    setzeStufe(ziel.dataset.skill, Number(ziel.dataset.stufe));
    aktualisiere(`[data-stufe="${ziel.dataset.stufe}"]`);
  } else if (ziel.dataset.geuebt) {
    heuteGeuebt(ziel.dataset.geuebt);
    aktualisiere(`[data-geuebt="${CSS.escape(ziel.dataset.geuebt)}"]`);
  } else if (ziel.dataset.klappt || ziel.dataset.hakt) {
    const id = ziel.dataset.klappt ?? ziel.dataset.hakt;
    bewerte(id, 'klappt' in ziel.dataset);
    aktualisiere(`[data-planzurueck="${CSS.escape(id)}"]`);
  } else if (ziel.dataset.planzurueck) {
    nimmZurueck(ziel.dataset.planzurueck);
    aktualisiere(`[data-klappt="${CSS.escape(ziel.dataset.planzurueck)}"]`);
  } else if (ziel.dataset.vorlage) {
    const { name, skills } = daten.vorlagen.find((v) => v.id === ziel.dataset.vorlage);
    location.hash = `#/kombos/${kombos.neueKombo({ name, skills: [...skills] })}`;
  } else if ('sichern' in ziel.dataset) {
    sichere().then((fertig) => {
      if (fertig) zeigeSicherung('Datei erstellt. Bewahre sie gut auf.', '[data-sichern]');
    });
  } else if ('uebernehmen' in ziel.dataset) {
    uebernimm();
    ergaenzeTagebuch();
    setzeFarbe();
    blatt.close();
    sicherungsMeldung = 'Sicherung geladen.';
    aktualisiere('#sicherungsdatei');
  } else if (ziel.dataset.merken) {
    merkeFehler(ziel.dataset.merken, ziel.dataset.skill);
    gemerktHier = true;
    aktualisiere('[data-vergessen]');
  } else if (ziel.dataset.vergessen) {
    vergissFehler(ziel.dataset.vergessen);
    gemerktHier = false;
    aktualisiere('[data-merken]');
  } else if (ziel.dataset.deckfertig) {
    merkeDeck(deckBefunde(ziel.dataset.deckfertig, daten));
  } else if ('einstellungen' in ziel.dataset) {
    blatt.innerHTML = einstellungen();
    blatt.showModal();
  } else if ('schliessen' in ziel.dataset) blatt.close();
  if (!('uebernehmen' in ziel.dataset || 'pfad' in ziel.dataset)) juble(punkteVorher, etappenVorher);
});

const TREFFER = { skills: skillListe, kombos: kombos.komboListe, hilfe: hilfeTreffer, lexikon: trefferListe, hinzu: kombos.hinzuListe, decks: decks.deckListe };
document.addEventListener('input', (e) => {
  if (e.target.id === 'komboname') kombos.benenne(e.target.closest('[data-kombo]').dataset.kombo, e.target.value);
  if (e.target.id === 'profilname') {
    setzeProfil({ name: e.target.value });
    zeichne();
  }
  if (e.target.dataset.notiz) {
    const { [e.target.dataset.notiz]: alt, ...rest } = zustand.notizen;
    merke({ notizen: e.target.value.trim() ? { ...rest, [e.target.dataset.notiz]: e.target.value } : rest });
  }
  const { suche } = e.target.dataset;
  if (!suche) return;
  suchen[suche] = e.target.value;
  document.getElementById('treffer').innerHTML = TREFFER[suche](daten);
  const filter = inhalt.querySelector('.filter');
  if (filter) filter.hidden = Boolean(e.target.value.trim());
});
document.addEventListener('keydown', (e) => {
  if (['suche', 'komboname', 'profilname'].includes(e.target.id) && e.key === 'Enter') e.target.blur(); // blendet die Handy-Tastatur aus
});

function zeigeSicherung(meldung, fokus) {
  sicherungsMeldung = meldung;
  const imBlatt = blatt.open;
  aktualisiere();
  if (imBlatt) blatt.innerHTML = einstellungen(meldung);
  (imBlatt ? blatt : inhalt).querySelector(fokus)?.focus({ preventScroll: true });
}

document.addEventListener('change', async (e) => {
  if (e.target.id === 'sicherungsdatei' && e.target.files[0]) {
    try {
      await pruefe(e.target.files[0]);
    } catch (fehler) {
      zeigeSicherung(fehler.message, '#sicherungsdatei');
      return;
    }
    e.target.value = ''; // dieselbe Datei soll sich noch einmal wählen lassen
    blatt.innerHTML = ladeFrage();
    if (!blatt.open) blatt.showModal();
    return;
  }
  if (e.target.matches('[data-ton]')) merke({ ton: e.target.checked });
  if (!e.target.matches('[data-hand]')) return;
  const { id } = e.target;
  merke({ linkshaender: e.target.checked });
  aktualisiere();
  if (blatt.open) blatt.innerHTML = einstellungen();
  document.getElementById(id)?.focus({ preventScroll: true });
});

setzeFarbe();
try {
  history.scrollRestoration = 'manual';
  const [skills, kategorien, stufen, fehlerhilfe, uebergaenge, lexikon, vorlagen, raenge, lernpfad, sammlung] = await Promise.all(
    ['skills', 'kategorien', 'lernstufen', 'fehlerhilfe', 'uebergaenge', 'lexikon', 'kombos', 'raenge', 'lernpfad', 'decks'].map((name) => ladeJson(`data/${name}.json`)));
  daten = { skills, kategorien, stufen, uebergaenge, lexikon, vorlagen, ...fehlerhilfe, ...sammlung };
  setzeEintraege(skills, lexikon);
  setzePunkte({ skills, raenge });
  setzePfade(lernpfad);
  setzeLernzeiten(skills);
  runden.setzeRundenDaten(daten);
} catch (fehler) {
  ladefehler = fehler.message;
}
// Der Tab daneben, aber nur auf der Startseite eines Tabs.
function nachbar(richtung) {
  if (!daten) return null;
  if (offeneSeite === schritt) return schritt.nachbar(richtung) ? 'schritt' : null;
  const hier = TABS.findIndex((t) => `#/${t.id}` === (location.hash.replace(/^#?\/?$/, '#/skills')));
  return hier < 0 ? null : TABS[hier + richtung]?.id ?? null;
}
wischen(inhalt, { nachbar, gehe: (id, richtung) => {
  if (id === 'schritt') {
    schritt.blaettere(richtung);
    zeigeNeu();
    return;
  }
  wischRichtung = richtung;
  location.hash = `#/${id}`;
} });
addEventListener('resize', () => offeneSeite?.groesse?.());
addEventListener('hashchange', wechsle);
wechsle();
// Die App bleibt am Handy oft tagelang offen. Am neuen Tag den Plan auffrischen.
document.addEventListener('visibilitychange', () => {
  offeneSeite?.sichtbar?.(!document.hidden);
  const tippt = ['suche', 'komboname', 'profilname', 'notiz'].includes(document.activeElement?.id);
  if (!document.hidden && !tippt && gezeichnetAm !== new Date().toDateString()) aktualisiere();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// Lädt ein Deckfoto nicht (offline oder beim Shop gelöscht), steht dort der Name des Decks.
inhalt.addEventListener('error', (e) => { if (e.target.matches?.('[data-foto]')) e.target.remove(); }, true);
