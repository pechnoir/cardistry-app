import { zustand, merke } from './speicher.js';
import { TABS, uebersicht, detail, bald, meldung, einstellungen } from './ansichten.js';

const inhalt = document.getElementById('inhalt');
const tabs = document.getElementById('tabs');
const blatt = document.getElementById('einstellungen');
let daten;
let ladefehler;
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

function zeichne() {
  const [, bereich = 'skills', id] = location.hash.split('/');
  const skill = bereich === 'skill' && daten?.skills.find((s) => s.id === id);
  const tab = TABS.find((t) => t.id === (bereich === 'skill' ? 'skills' : bereich));
  let titel = tab?.name ?? 'Nicht gefunden';

  if (tab?.bald) inhalt.innerHTML = bald(tab);
  else if (ladefehler) inhalt.innerHTML = meldung('Das hat nicht geklappt', ladefehler);
  else if (skill) {
    inhalt.innerHTML = detail(skill, daten);
    titel = skill.name;
  } else if (bereich === 'skills') inhalt.innerHTML = uebersicht(daten);
  else inhalt.innerHTML = meldung('Nicht gefunden', 'Diese Seite gibt es nicht.');

  document.title = `${titel} – Cardistry`;
  tabs.innerHTML = TABS.map((t) =>
    `<a href="#/${t.id}"${t === tab ? ' aria-current="page"' : ''}>${t.bild}<span>${t.name}</span></a>`).join('');
}

function wechsle() {
  if (vorherige !== undefined) positionen.set(vorherige, letzteHoehe);
  const start = vorherige === undefined;
  const zurUebersicht = /^(#\/skills)?$/.test(location.hash) && vorherige?.startsWith('#/skill/');
  vorherige = location.hash;
  zeichne();
  inhalt.classList.remove('auftritt');
  void inhalt.offsetWidth; // startet die Animation neu
  inhalt.classList.add('auftritt');
  window.scrollTo(0, zurUebersicht ? positionen.get(vorherige) ?? 0 : 0);
  letzteHoehe = window.scrollY;
  if (!start) inhalt.querySelector('h1')?.focus({ preventScroll: true });
}

// Neu zeichnen, ohne Position, offene Klappen oder Fokus zu verlieren.
function aktualisiere(fokus) {
  const offen = [...inhalt.querySelectorAll('details[open]')].map((d) => d.dataset.klappe);
  const chips = inhalt.querySelector('.chips')?.scrollLeft ?? 0;
  const hoehe = window.scrollY;
  zeichne();
  for (const d of inhalt.querySelectorAll('details')) d.open = offen.includes(d.dataset.klappe);
  if (inhalt.querySelector('.chips')) inhalt.querySelector('.chips').scrollLeft = chips;
  window.scrollTo(0, hoehe);
  if (fokus) document.querySelector(fokus)?.focus({ preventScroll: true });
}

let letzteHoehe = 0;
addEventListener('scroll', () => {
  if (location.hash === vorherige) letzteHoehe = window.scrollY;
}, { passive: true });

document.addEventListener('click', (e) => {
  const ziel = e.target.closest('button, a');
  if (!ziel) {
    if (e.target === blatt) blatt.close();
    return;
  }
  const { kategorie, sortierung } = ziel.dataset;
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
  } else if ('einstellungen' in ziel.dataset) {
    blatt.innerHTML = einstellungen();
    blatt.showModal();
  } else if ('schliessen' in ziel.dataset) blatt.close();
});

document.addEventListener('change', (e) => {
  if (!e.target.matches('[data-hand]')) return;
  const { id } = e.target;
  merke({ linkshaender: e.target.checked });
  aktualisiere();
  if (blatt.open) blatt.innerHTML = einstellungen();
  document.getElementById(id)?.focus({ preventScroll: true });
});

try {
  history.scrollRestoration = 'manual';
  const [skills, kategorien] = await Promise.all([ladeJson('data/skills.json'), ladeJson('data/kategorien.json')]);
  daten = { skills, kategorien };
} catch (fehler) {
  ladefehler = fehler.message;
}
addEventListener('hashchange', wechsle);
wechsle();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
