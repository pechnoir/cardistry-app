import { fuerHand, sicher } from './text.js';
import { zustand } from './speicher.js';

const text = (t) => sicher(fuerHand(t, zustand.linkshaender));

const symbol = (pfad) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${pfad}</svg>`;

export const TABS = [
  { id: 'skills', name: 'Skills', bild: symbol('<rect x="8.5" y="4" width="11" height="15" rx="2" transform="rotate(10 14 11.5)"/><path d="M6.8 6.2 4.6 7a1.6 1.6 0 0 0-1 2l3.2 9.6a1.6 1.6 0 0 0 1.7 1.1"/>') },
  { id: 'hilfe', name: 'Fehlerhilfe', bild: symbol('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.1"/>'),
    bald: 'Hier findest du bald vom Problem zur Ursache und zur passenden Übung.' },
  { id: 'ueben', name: 'Üben', bild: symbol('<path d="M20 12a8 8 0 1 1-2.4-5.7M20 3.5v4h-4"/><path d="m9 12.2 2.2 2.2 4-4.4"/>'),
    bald: 'Hier siehst du bald, was du gerade lernst und was eine Wiederholung braucht.' },
  { id: 'kombos', name: 'Kombos', bild: symbol('<circle cx="5.5" cy="12" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M8 11 16 7M8 13l8 4"/>'),
    bald: 'Hier reihst du bald Skills zu eigenen Abläufen aneinander.' },
  { id: 'lexikon', name: 'Lexikon', bild: symbol('<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5v13"/>'),
    bald: 'Hier schlägst du bald Griffe und Begriffe nach.' },
];

const PFEIL = symbol('<path d="m9 5 7 7-7 7"/>');
const ZURUECK = symbol('<path d="m15 5-7 7 7 7"/>');
const ZAHNRAD = symbol('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>');

function wertung(name, wert) {
  const punkte = [1, 2, 3, 4, 5].map((i) => `<i${i <= wert ? ' class="voll"' : ''}></i>`).join('');
  return `<div class="wertung"><span class="wertung-name">${name}</span>
    <span class="punkte" role="img" aria-label="${wert} von 5">${punkte}<b aria-hidden="true">${wert}</b></span></div>`;
}

const wertungen = (s) =>
  `<div class="wertungen">${wertung('Schwierigkeit', s.schwierigkeit)}${wertung('Effekt', s.effekt)}</div>`;

const entwurf = (wort = 'Entwurf') => `<span class="entwurf">${wort}</span>`;
const istEntwurf = (s) => !s.geprueft?.wertung || !s.geprueft?.erklaerung;

function kategorieName(s, kategorien) {
  const name = kategorien.find((k) => k.id === s.kategorie)?.name ?? s.kategorie;
  return sicher(s.gruppe ? `${name} · ${s.gruppe}` : name);
}

export function handSchalter(id) {
  return `<label class="schalter-zeile" for="${id}">
    <span><b>Linkshänder</b><small>${zustand.linkshaender ? 'Texte und Skizzen sind für Linkshänder.' : 'Texte und Skizzen sind für Rechtshänder.'}</small></span>
    <input id="${id}" class="schalter" type="checkbox" role="switch" data-hand ${zustand.linkshaender ? 'checked' : ''}></label>`;
}

export function sortiert(skills) {
  const { sortierung, absteigend } = zustand;
  // Bei Gleichstand: erst das andere Kriterium zu deinen Gunsten, dann der Name.
  return [...skills].sort((a, b) =>
    (a[sortierung] - b[sortierung]) * (absteigend ? -1 : 1)
    || (sortierung === 'effekt' ? a.schwierigkeit - b.schwierigkeit : b.effekt - a.effekt)
    || a.name.localeCompare(b.name, 'de'));
}

function sortierKnopf(id, name) {
  const aktiv = zustand.sortierung === id;
  const richtung = zustand.absteigend ? 'hoch zuerst' : 'niedrig zuerst';
  return `<button type="button" data-sortierung="${id}" aria-pressed="${aktiv}" aria-label="Nach ${name} sortieren${aktiv ? `, ${richtung}` : ''}">
    ${name}<span aria-hidden="true">${aktiv ? (zustand.absteigend ? ' ↓' : ' ↑') : ''}</span></button>`;
}

export function uebersicht({ skills, kategorien }) {
  const gewaehlt = kategorien.some((k) => k.id === zustand.kategorie) ? zustand.kategorie : 'alle';
  const liste = sortiert(skills.filter((s) => gewaehlt === 'alle' || s.kategorie === gewaehlt));
  const chips = [{ id: 'alle', name: 'Alle' }, ...kategorien].map((k) =>
    `<button type="button" class="chip" data-kategorie="${sicher(k.id)}" aria-pressed="${k.id === gewaehlt}">${sicher(k.name)}</button>`).join('');
  return `<header class="kopf"><h1 tabindex="-1">Skills</h1>
      <button type="button" class="rund" data-einstellungen aria-label="Einstellungen">${ZAHNRAD}</button></header>
    <div class="chips" role="group" aria-label="Kategorie">${chips}</div>
    <div class="segment" role="group" aria-label="Sortierung">${sortierKnopf('schwierigkeit', 'Schwierigkeit')}${sortierKnopf('effekt', 'Effekt')}</div>
    <ul class="karten">${liste.map((s) => `<li><a class="karte" href="#/skill/${sicher(s.id)}">
      <span class="karte-kopf"><strong>${sicher(s.name)}</strong>${istEntwurf(s) ? entwurf() : ''}</span>
      <span class="neben">${kategorieName(s, kategorien)}</span>${wertungen(s)}</a></li>`).join('')
      || '<li class="leer">In dieser Kategorie gibt es noch keine Skills.</li>'}</ul>`;
}

function medium(m) {
  const links = zustand.linkshaender;
  const datei = links && m.dateiLinkshaender ? m.dateiLinkshaender : m.datei;
  const spiegeln = links && !m.dateiLinkshaender && m.spiegeln;
  const unangepasst = links && !m.dateiLinkshaender && !m.spiegeln;
  const klasse = spiegeln ? ' class="gespiegelt"' : '';
  const beschreibung = text(m.beschreibung);
  const bild = m.typ === 'clip'
    ? `<video src="${sicher(datei)}"${klasse} controls playsinline preload="metadata" aria-label="${beschreibung}"></video>`
    : `<img src="${sicher(datei)}"${klasse} alt="${beschreibung}">`;
  return `<figure>${bild}<figcaption>${beschreibung}${unangepasst ? ' <em>Zeigt die Rechtshänder-Fassung.</em>' : ''}${m.geprueft === false ? ` ${entwurf('Skizze: Entwurf')}` : ''}</figcaption></figure>`;
}

const klappe = (titel, inhalt) =>
  `<details class="klappe" data-klappe="${titel}"><summary>${titel}${PFEIL}</summary><div class="klappe-inhalt">${inhalt}</div></details>`;

const leer = (t) => `<p class="leer">${t}</p>`;

export function detail(skill, { skills, kategorien }) {
  const medien = skill.medien ?? [];
  const zeige = (typ) => medien.filter((m) => m.typ === typ).map(medium).join('');
  const vor = (skill.voraussetzungen ?? []).map((id) => skills.find((s) => s.id === id)).filter(Boolean);
  const links = (skill.tutorials ?? []).filter((t) => /^https?:\/\//.test(t.url));
  return `<article class="detail">
    <a class="zurueck" href="#/skills" data-zurueck>${ZURUECK}Skills</a>
    <h1 tabindex="-1">${sicher(skill.name)}</h1>
    <p class="neben">${kategorieName(skill, kategorien)}</p>
    <p class="vorspann">${text(skill.kurz)}</p>
    <section class="flaeche">${wertungen(skill)}${skill.geprueft?.wertung ? '' : entwurf('Wertung: Entwurf, bitte prüfen')}</section>
    ${zeige('infografik')}
    <section class="flaeche">${handSchalter('hand-detail')}</section>
    ${skill.linkshaenderHinweis && zustand.linkshaender ? `<p class="hinweis">${text(skill.linkshaenderHinweis)}${skill.geprueft?.erklaerung ? '' : ` ${entwurf()}`}</p>` : ''}
    <section><h2>So funktioniert’s</h2>${skill.geprueft?.erklaerung ? '' : entwurf('Alle Texte: Entwurf, bitte prüfen')}
      <p>${text(skill.erklaerung)}</p></section>
    <section><h2>Schritte</h2><ol class="schritte">${skill.schritte.map((s) => `<li>${text(s)}</li>`).join('')}</ol></section>
    <section class="klappen">
      ${klappe('Voraussetzungen', vor.length ? vor.map((s) => `<a class="zeile" href="#/skill/${sicher(s.id)}">${sicher(s.name)}${PFEIL}</a>`).join('') : leer('Keine. Du kannst direkt loslegen.'))}
      ${klappe('Typische Fehler', (skill.fehler ?? []).map((f) => `<div class="fehler"><b>${text(f.fehler)}</b><p>${text(f.tipp)}</p></div>`).join('') || leer('Noch keine Fehler eingetragen.'))}
      ${klappe('Tutorials', links.map((t) => `<a class="zeile" href="${sicher(t.url)}" target="_blank" rel="noopener noreferrer">${sicher(t.titel)}${PFEIL}</a>`).join('') || leer('Noch kein Tutorial eingetragen.'))}
      ${klappe('Eigene Bilder und Clips', zeige('bild') + zeige('clip') || leer('Hier ist Platz für deine Bilder und Clips.'))}
    </section></article>`;
}

export function bald(tab) {
  return `<header class="kopf"><h1 tabindex="-1">${tab.name}</h1></header>
    <div class="bald">${tab.bild}<h2>Kommt bald</h2><p>${tab.bald}</p></div>`;
}

export function meldung(titel, inhalt) {
  return `<header class="kopf"><h1 tabindex="-1">${sicher(titel)}</h1></header><p class="hinweis">${sicher(inhalt)}</p><p><a class="knopf" href="#/skills">Zu den Skills</a></p>`;
}

export function einstellungen() {
  return `<header class="blatt-kopf"><h2 id="einstellungen-titel">Einstellungen</h2><button type="button" class="text-knopf" data-schliessen>Fertig</button></header>
    <section class="flaeche">${handSchalter('hand-einstellung')}</section>
    <p class="neben">Deine Einstellungen bleiben nur in diesem Browser. Wenn du die Browserdaten löschst, gehen sie verloren.</p>`;
}
