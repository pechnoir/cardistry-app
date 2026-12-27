import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { zeitZeile, inTagen } from './lernzeit.js';
import { text, textMitLinks, ziel, herkunft, symbol, PFEIL, ZAHNRAD, wertungen, sortiere, sortierung, entwurf, istEntwurf, leer, zurueck, bildFassung, schrittbild } from './bausteine.js';
import { uebergangsListe } from './uebergang.js';
import { standKurz, standBereich } from './lernen.js';
import { erinnerung } from './plan.js';
import { sicherungBereich } from './sicherung.js';
import { videoBereich, videoVon } from './video.js';
import { kombosMit } from './kombos.js';
import { finde, suchen, suchfeld, anzahl, nichts } from './suche.js';

export const TABS = [
  { id: 'skills', name: 'Skills', bild: symbol('<rect x="8.5" y="4" width="11" height="15" rx="2" transform="rotate(10 14 11.5)"/><path d="M6.8 6.2 4.6 7a1.6 1.6 0 0 0-1 2l3.2 9.6a1.6 1.6 0 0 0 1.7 1.1"/>') },
  { id: 'hilfe', name: 'Fehlerhilfe', kurz: 'Hilfe', bild: symbol('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.1"/>') },
  { id: 'ueben', name: 'Üben', bild: symbol('<path d="M20 12a8 8 0 1 1-2.4-5.7M20 3.5v4h-4"/><path d="m9 12.2 2.2 2.2 4-4.4"/>') },
  { id: 'kombos', name: 'Kombos', bild: symbol('<circle cx="5.5" cy="12" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M8 11 16 7M8 13l8 4"/>') },
  { id: 'lexikon', name: 'Lexikon', bild: symbol('<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5v13"/>') },
  { id: 'decks', name: 'Decks', bild: symbol('<rect x="6" y="3.5" width="12" height="17" rx="2.2"/><circle cx="12" cy="12" r="2.8"/><path d="M9 6.5v.1M15 17.4v.1"/>') },
  { id: 'profil', name: 'Profil', bild: symbol('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 19.5c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/>') },
];

const HERZ = symbol('<path d="M12 19.5S4.5 15 4.5 9.6A4 4 0 0 1 12 7.7a4 4 0 0 1 7.5 1.9C19.5 15 12 19.5 12 19.5z"/>');
const STERN = symbol('<path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>');

function kategorieName(s, kategorien) {
  const name = kategorien.find((k) => k.id === s.kategorie)?.name ?? s.kategorie;
  return sicher(s.gruppe ? `${name} · ${s.gruppe}` : name);
}

export function handSchalter(id) {
  return `<label class="schalter-zeile" for="${id}">
    <span><b>Linkshänder</b><small>${zustand.linkshaender ? 'Texte und Skizzen sind für Linkshänder.' : 'Texte und Skizzen sind für Rechtshänder.'}</small></span>
    <input id="${id}" class="schalter" type="checkbox" role="switch" data-hand ${zustand.linkshaender ? 'checked' : ''}></label>`;
}

// Leicht zu lernen und trotzdem eindrucksvoll.
export const KRONE = symbol('<path d="M4 17.5 3 7.5l5 3.8L12 5l4 6.3 5-3.8-1 10zM5 20.5h14"/>');
const krone = (s) => (s.krone ? `<span class="krone" role="img" aria-label="Krone: Top aller Zeiten">${KRONE}</span>` : '');
const lohntSich = (s) => s.schwierigkeit <= 2 && s.effekt >= 4;

const skillKarte = (s, kategorien) => `<li><a class="karte" href="#/skill/${sicher(s.id)}">
      <span class="karte-kopf"><strong>${sicher(s.name)}${krone(s)}</strong>${istEntwurf(s) ? entwurf() : ''}</span>
      <span class="neben">${kategorieName(s, kategorien)}${s.nurVideo ? ' · Video' : ''}${standKurz(s.id)}</span>${wertungen(s)}${zeitZeile(s.lernzeit)}</a></li>`;

// Beim Suchen zählen die Filter nicht, damit man nichts übersieht.
export function skillListe({ skills, kategorien }) {
  const reihe = (liste) => sortiere(liste, zustand.sortierung, zustand.absteigend);
  if (suchen.skills.trim()) {
    const liste = finde(reihe(skills), suchen.skills, (s) => ({ name: s.name, auch: `${kategorieName(s, kategorien)} ${(s.auch ?? []).join(' ')}${s.krone ? ' Krone Top aller Zeiten of all time' : ''}`, sonst: text(s.kurz) }));
    return liste.length ? `${anzahl(liste.length, 'Skill', 'Skills')}<ul class="karten">${liste.map((s) => skillKarte(s, kategorien)).join('')}</ul>` : nichts;
  }
  const gewaehlt = gewaehlteKategorie(kategorien);
  const liste = reihe(skills.filter((s) => (gewaehlt === 'alle' || s.kategorie === gewaehlt) && (!zustand.lohnt || lohntSich(s)) && (!zustand.krone || s.krone) && (!zustand.nurFavoriten || zustand.favoriten.includes(s.id))));
  if (!liste.length && zustand.krone && !zustand.nurFavoriten) {
    return `<p class="neben unter">In dieser Kategorie trägt noch kein Skill eine Krone. Hier sind die Kronen der anderen Kategorien:</p>
      <ul class="karten">${reihe(skills.filter((s) => s.krone)).map((s) => skillKarte(s, kategorien)).join('')}</ul>`;
  }
  // "Lohnt sich" endet nie leer: Passt hier nichts, kommen die Vorschläge der anderen Kategorien.
  if (!liste.length && zustand.lohnt && !zustand.nurFavoriten) {
    const { name } = kategorien.find((k) => k.id === gewaehlt) ?? { name: 'Alle' };
    return `<p class="neben unter">${gewaehlt === 'fundamentals' ? 'Griffe und Grundlagen sind die Basis für alles andere, sehen für sich aber unauffällig aus.' : `In „${sicher(name)}“ ist gerade nichts leicht und zugleich eindrucksvoll.`} Das lohnt sich in den anderen Kategorien:</p>
      <ul class="karten">${reihe(skills.filter(lohntSich)).map((s) => skillKarte(s, kategorien)).join('')}</ul>`;
  }
  return `<ul class="karten">${liste.map((s) => skillKarte(s, kategorien)).join('')
      || `<li class="leer">${zustand.nurFavoriten ? `${zustand.krone ? 'Von den Skills mit Krone ist hier noch keiner dein Favorit.' : 'Hier ist noch kein Favorit.'} Öffne einen Skill und tippe auf das Herz.` : 'In dieser Kategorie gibt es noch keine Skills.'}</li>`}</ul>`;
}

const gewaehlteKategorie = (kategorien) => (kategorien.some((k) => k.id === zustand.kategorie) ? zustand.kategorie : 'alle');

export function uebersicht(daten) {
  const { skills, kategorien } = daten;
  const gewaehlt = gewaehlteKategorie(kategorien);
  const chips = [{ id: 'alle', name: 'Alle' }, ...kategorien].map((k) =>
    `<button type="button" class="chip" data-kategorie="${sicher(k.id)}" aria-pressed="${k.id === gewaehlt}">${sicher(k.name)}</button>`).join('');
  return `<header class="kopf"><h1 tabindex="-1">Skills</h1>
      <span class="kopf-knoepfe"><button type="button" class="rund" data-einstellungen aria-label="Einstellungen">${ZAHNRAD}</button></span></header>
    ${suchfeld('skills', 'Skills')}
    <div class="filter"${suchen.skills.trim() ? ' hidden' : ''}>${erinnerung(skills)}
    <div class="chips" role="group" aria-label="Kategorie">${chips}</div>
    ${sortierung('sortierung', zustand.sortierung, zustand.absteigend)}
    <div class="lohnt"><button type="button" class="chip" data-krone aria-pressed="${zustand.krone}">${KRONE}Top aller Zeiten</button><button type="button" class="chip" data-lohnt aria-pressed="${zustand.lohnt}">${STERN}Lohnt sich</button><button type="button" class="chip" data-nurfavoriten aria-pressed="${zustand.nurFavoriten}">${HERZ}Favoriten</button>
      ${zustand.lohnt ? '<p class="neben">Leicht und eindrucksvoll: Schwierigkeit bis 2, Effekt ab 4.</p>' : ''}${zustand.krone ? `<p class="neben">Die Spitze der Spitze: berühmt, prägend oder besonders schwer. Warum, steht beim Skill. ${entwurf('Auswahl: Entwurf, bitte prüfen')}</p>` : ''}</div></div>
    <div id="treffer">${skillListe(daten)}</div>`;
}

function medium(m) {
  const { datei, klasse, unangepasst } = bildFassung(m);
  const beschreibung = text(m.beschreibung);
  const bild = m.typ === 'clip'
    ? `<video src="${sicher(datei)}"${klasse} controls playsinline preload="metadata" aria-label="${beschreibung}"></video>`
    : `<img src="${sicher(datei)}"${klasse} alt="${beschreibung}">`;
  return `<figure>${bild}<figcaption>${beschreibung}${unangepasst ? ' <em>Zeigt die Rechtshänder-Fassung.</em>' : ''}${m.geprueft === false ? ` ${entwurf('Skizze: Entwurf')}` : ''}</figcaption></figure>`;
}

const klappe = (titel, inhalt) =>
  `<details class="klappe" data-klappe="${titel}"><summary>${titel}${PFEIL}</summary><div class="klappe-inhalt">${inhalt}</div></details>`;

export function detail(skill, { skills, kategorien, stufen, uebergaenge, vorlagen }) {
  const medien = skill.medien ?? [];
  const zeige = (typ) => medien.filter((m) => m.typ === typ).map(medium).join('');
  const vor = (skill.voraussetzungen ?? []).map((id) => skills.find((s) => s.id === id)).filter(Boolean);
  const links = (skill.tutorials ?? []).filter((t) => /^https?:\/\//.test(t.url) && !videoVon(t.url));
  const lieb = zustand.favoriten.includes(skill.id);
  return `<article class="detail">
    ${herkunft() ?? zurueck('#/skills', 'Skills')}
    <div class="titel"><h1 tabindex="-1">${sicher(skill.name)}${krone(skill)}</h1><button type="button" class="rund herz" data-favorit="${sicher(skill.id)}" aria-pressed="${lieb}" aria-label="Favorit">${HERZ}</button></div>
    <p class="neben">${kategorieName(skill, kategorien)}${(skill.auch ?? []).length ? ` · auch: ${sicher(skill.auch.join(', '))}` : ''}</p>
    <p class="vorspann">${textMitLinks(skill.kurz)}</p>
    ${skill.krone ? `<p class="hinweis krone-text"><b>Top aller Zeiten:</b> ${textMitLinks(skill.krone)}</p>` : ''}
    ${skill.offen ? `<p class="hinweis"><b>Noch offen:</b> ${textMitLinks(skill.offen)}</p>` : ''}
    ${vor.length ? `<section class="braucht"><h2>Das brauchst du dafür</h2><div class="verweise">${vor.map((s) => `<a class="chip" href="${sicher(ziel(`skill/${s.id}`))}">${sicher(s.name)}${PFEIL}</a>`).join('')}</div></section>` : ''}
    <section class="flaeche">${wertungen(skill)}${zeitZeile(skill.lernzeit)}${skill.lernzeit ? `<p class="neben zeit-text">Reine Übungszeit, bis es zum ersten Mal sauber klappt${vor.length ? ', wenn du die Grundlagen kannst' : ''}. ${inTagen(skill.lernzeit)}</p>` : ''}${skill.geprueft?.wertung ? '' : entwurf('Wertung und Zeit: Entwurf, bitte prüfen')}</section>
    ${standBereich(skill.id, stufen)}
    ${skill.nurVideo ? videoBereich(skill) : ''}
    ${zeige('infografik')}
    ${!skill.schritte.length ? '' : `<section class="flaeche">${handSchalter('hand-detail')}</section>`}
    ${skill.linkshaenderHinweis && zustand.linkshaender ? `<p class="hinweis">${text(skill.linkshaenderHinweis)}${skill.geprueft?.erklaerung ? '' : ` ${entwurf()}`}</p>` : ''}
    <section><h2>${skill.nurVideo ? 'Worum es geht' : 'So funktioniert’s'}</h2>${skill.geprueft?.erklaerung ? '' : entwurf(`Alle Texte${skill.schrittbilder ? ' und Bilder' : ''}: Entwurf, bitte prüfen`)}
      <p>${textMitLinks(skill.erklaerung)}</p></section>
    ${skill.schritte.length ? `<section><h2>${skill.offen ? 'Vorübungen' : skill.uebungsweg ? 'Übungsweg zum Video' : 'Schritte'}</h2>${skill.uebungsweg ? `<p class="hinweis weg">${skill.offen ? 'Diese Schritte sind eine Vorbereitung, noch keine genaue Anleitung.' : 'Diese Schritte bringen dich zur Grundform. Die genaue Fingerfolge zeigt dir das Video oben.'}</p>` : ''}<p><a class="knopf" href="${sicher(ziel(`schritt/${skill.id}`))}">Schritt für Schritt üben</a></p>${skill.schrittbilder ? '<p class="neben legende">In den Bildern: <b>Orange</b> arbeitet, Grau hält nur.</p>' : ''}<ol class="schritte">${skill.schritte.map((s, i) => `<li>${textMitLinks(s)}${schrittbild(skill.schrittbilder?.[i + 1])}</li>`).join('')}</ol></section>`
      : '<p class="hinweis">Diesen Trick lernst du hier mit dem Video. Eine geschriebene Anleitung fehlt noch.</p>'}
    ${skill.nurVideo ? '' : videoBereich(skill)}
    <section class="notiz"><h2 id="notiz-titel">Meine Notizen</h2><textarea id="notiz" aria-labelledby="notiz-titel" class="suche" data-notiz="${sicher(skill.id)}" rows="3" maxlength="1000" placeholder="Was hilft dir bei diesem Trick?">${sicher(zustand.notizen[skill.id] ?? '')}</textarea><p class="neben">Bleibt nur auf diesem Gerät.</p></section>
    ${uebergangsListe(skill, uebergaenge)}
    <p><a class="text-link" href="${sicher(ziel(`baum/${skill.id}`))}">Im Stammbaum zeigen${PFEIL}</a></p>
    <section class="klappen">
      ${klappe('Kombos mit diesem Trick', kombosMit(skill.id, vorlagen) || leer('Noch keine Kombo mit diesem Trick.'))}
      ${(skill.fehler ?? []).length || !skill.nurVideo ? klappe('Typische Fehler', (skill.fehler ?? []).map((f) => `<div class="fehler"><b>${text(f.fehler)}</b><p>${textMitLinks(f.tipp)}</p></div>`).join('') || leer('Noch keine Fehler eingetragen.')) : ''}
      ${links.length || !(skill.tutorials ?? []).length ? klappe('Mehr im Netz', links.map((t) => `<a class="zeile" href="${sicher(t.url)}" target="_blank" rel="noopener noreferrer">${sicher(t.titel)}${PFEIL}</a>`).join('') || leer('Noch kein Tutorial eingetragen.')) : ''}
      ${klappe('Eigene Bilder und Clips', zeige('bild') + zeige('clip') || leer('Hier ist Platz für deine Bilder und Clips.'))}
    </section>
    <p><a class="knopf" href="#/hilfe/skill/${sicher(skill.id)}">Etwas klappt nicht?</a></p></article>`;
}

export function meldung(titel, inhalt) {
  return `<header class="kopf"><h1 tabindex="-1">${sicher(titel)}</h1></header><p class="hinweis">${sicher(inhalt)}</p><p><a class="knopf" href="#/skills">Zu den Skills</a></p>`;
}

export function einstellungen(sicherungsMeldung) {
  return `<header class="blatt-kopf"><h2 id="einstellungen-titel">Einstellungen</h2><button type="button" class="text-knopf" data-schliessen>Fertig</button></header>
    <section class="flaeche">${handSchalter('hand-einstellung')}</section>
    ${sicherungBereich(sicherungsMeldung)}
    <p class="neben">Profil, Lernstand, Notizen, Kombos und gemerkte Fehler bleiben nur in diesem Browser. Wenn du die Browserdaten löschst, gehen sie verloren. Eine Sicherung schützt davor.</p>`;
}
