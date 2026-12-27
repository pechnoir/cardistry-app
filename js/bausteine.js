// Kleine Bausteine, die mehrere Ansichten benutzen.
import { fuerHand, sicher } from './text.js';
import { zustand } from './speicher.js';

// Wo man gerade ist. "kette" sind die Seiten, von denen man über Links kam.
const ort = { pfad: 'skills', kette: [] };
let schonVerlinkt = new Set();
export function setzeOrt(neu) {
  Object.assign(ort, neu);
  schonVerlinkt = new Set();
}

// Alle Skills und Lexikon-Einträge, auf die Texte verweisen können.
const eintraege = new Map();
const wortformen = new Map();
let suchmuster;
export function setzeEintraege(skills, lexikon) {
  for (const s of skills) eintraege.set(s.id, { name: s.name, pfad: `skill/${s.id}`, formen: [s.name, ...(s.formen ?? [])] });
  for (const e of lexikon) eintraege.set(e.id, { name: e.name, pfad: `lexikon/${e.id}`, formen: [e.name, ...(e.formen ?? [])] });
  for (const [id, e] of eintraege) for (const form of e.formen) wortformen.set(sicher(form), id);
  // Längere Wörter zuerst, damit "Swing Cut" vor "Cut" gefunden wird.
  const worte = [...wortformen.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  suchmuster = new RegExp(`(^|[^\\p{L}\\d-])(${worte.join('|')})(?![\\p{L}\\d-])`, 'gu');
}

export const eintragName = (id) => eintraege.get(id)?.name ?? id;
export const skillName = eintragName;

// [[biddle-grip]] oder [[biddle-grip|eigener Text]]
const VERWEIS = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

export const text = (t) =>
  sicher(fuerHand(String(t ?? '').replace(VERWEIS, (_, id, wort) => wort ?? skillName(id)), zustand.linkshaender));

// Verlinkt bekannte Begriffe von selbst, jeden nur einmal pro Seite.
function begriffeVerlinken(html) {
  if (!suchmuster) return html;
  return html.split(/(<a .*?<\/a>)/).map((teil) => (teil.startsWith('<a ') ? teil : teil.replace(suchmuster, (alles, davor, wort) => {
    const id = wortformen.get(wort);
    const { pfad } = eintraege.get(id);
    if (pfad === ort.pfad || schonVerlinkt.has(id)) return alles;
    schonVerlinkt.add(id);
    return `${davor}<a class="${pfad.startsWith('skill/') ? 'verweis' : 'verweis begriff'}" href="${sicher(ziel(pfad))}">${wort}</a>`;
  }))).join('');
}

// Wie text(), aber Skills und Begriffe werden antippbar.
export function textMitLinks(t) {
  const html = sicher(fuerHand(t, zustand.linkshaender)).replace(VERWEIS, (_, id, wort) => {
    const inhalt = wort ?? sicher(skillName(id));
    const pfad = eintraege.get(id)?.pfad;
    if (!pfad || pfad === ort.pfad) return inhalt;
    schonVerlinkt.add(id);
    return `<a class="verweis" href="${sicher(ziel(pfad))}">${inhalt}</a>`;
  });
  return begriffeVerlinken(html);
}

const adresse = (pfad, kette) =>
  `#/${pfad}${kette.length ? `/von/${kette.map(encodeURIComponent).join('+')}` : ''}`;

// Link, der sich merkt, wohin "Zurück" führen soll.
export function ziel(pfad) {
  const kette = [...ort.kette, ort.pfad];
  const schonDa = kette.indexOf(pfad);
  return adresse(pfad, schonDa < 0 ? kette : kette.slice(0, schonDa));
}

// Ändert die Adresse der Seite, ohne sie zu wechseln. Der Rückweg bleibt gleich.
export function versetze(pfad) {
  ort.pfad = pfad;
  history.replaceState(history.state, '', adresse(pfad, ort.kette));
}

function ortsName(pfad) {
  const [art, id] = pfad.split('/');
  if (art === 'skill') return skillName(id);
  if (art === 'lexikon' && id) return eintragName(id);
  if (art === 'kombos') return (id && zustand.kombos.find((k) => k.id === id)?.name.trim()) || 'Kombo';
  if (art === 'uebergang') return 'Übergang';
  if (art === 'decks') return id ? 'Deck' : 'Decks';
  return { hilfe: 'Fehlerhilfe', ueben: 'Üben', profil: 'Profil', pfad: 'Lernpfad', runde: 'Übungsrunde', schritt: 'Schritt für Schritt', baum: 'Stammbaum', quiz: 'Griff-Quiz', wuerfel: 'Würfel', show: 'Showmodus', lexikon: 'Lexikon' }[art] ?? 'Zurück';
}

// "Zurück zu ..." oder null, wenn man nicht über einen Link kam.
export function herkunft() {
  const letzter = ort.kette.at(-1);
  if (!letzter) return null;
  const name = ortsName(letzter);
  return zurueck(adresse(letzter, ort.kette.slice(0, -1)), name === 'Zurück' ? name : `Zurück zu ${name}`);
}

export const symbol = (pfad) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${pfad}</svg>`;

export const PFEIL = symbol('<path d="m9 5 7 7-7 7"/>');
export const ZURUECK = symbol('<path d="m15 5-7 7 7 7"/>');
export const ZAHNRAD = symbol('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>');

export function wertung(name, wert) {
  const punkte = [1, 2, 3, 4, 5].map((i) => `<i${i <= wert ? ' class="voll"' : ''}></i>`).join('');
  return `<div class="wertung"><span class="wertung-name">${name}</span>
    <span class="punkte" role="img" aria-label="${wert} von 5">${punkte}<b aria-hidden="true">${wert}</b></span></div>`;
}

export const wertungen = (s) =>
  `<div class="wertungen">${wertung('Schwierigkeit', s.schwierigkeit)}${wertung('Effekt', s.effekt)}</div>`;

// Bei Gleichstand: erst das andere Kriterium zu deinen Gunsten, dann der Name.
// Bei der Lernzeit zählt die Mitte zwischen "von" und "bis". Kombos geben ihre eigene Berechnung mit.
export function sortiere(liste, nach, absteigend, zeit = (s) => s.lernzeit) {
  const wert = new Map(liste.map((s) => [s, nach === 'lernzeit' ? zeit(s)[0] + zeit(s)[1] : s[nach]]));
  return [...liste].sort((a, b) => (wert.get(a) - wert.get(b)) * (absteigend ? -1 : 1)
  || (nach !== 'schwierigkeit' ? a.schwierigkeit - b.schwierigkeit : b.effekt - a.effekt)
  || a.name.localeCompare(b.name, 'de'));
}

// Umschalter "Schwierigkeit | Effekt | Lernzeit". feld ist "sortierung" (Skills) oder "kombosortierung".
export function sortierung(feld, aktuell, absteigend) {
  const knopf = (id, name) => {
    const aktiv = aktuell === id;
    return `<button type="button" data-${feld}="${id}" aria-pressed="${aktiv}" aria-label="Nach ${name} sortieren${aktiv ? `, ${id === 'lernzeit' ? (absteigend ? 'lang' : 'kurz') : (absteigend ? 'hoch' : 'niedrig')} zuerst` : ''}">
    ${name}<span aria-hidden="true">${aktiv ? (absteigend ? ' ↓' : ' ↑') : ''}</span></button>`;
  };
  return `<div class="segment sortierung" role="group" aria-label="Sortierung">${knopf('schwierigkeit', 'Schwierigkeit')}${knopf('effekt', 'Effekt')}${knopf('lernzeit', 'Lernzeit')}</div>`;
}

export const entwurf = (wort = 'Entwurf') => `<span class="entwurf">${wort}</span>`;
export const istEntwurf = (s) => !s.geprueft?.wertung || !s.geprueft?.erklaerung;

export const leer = (t) => `<p class="leer">${t}</p>`;

export function zurueck(ziel, name) {
  return `<a class="zurueck" data-zurueck href="${sicher(ziel)}">${ZURUECK}${sicher(name)}</a>`;
}

// Wählt je nach Schalter die passende Bildfassung.
export function bildFassung(m) {
  const links = zustand.linkshaender;
  return {
    datei: links && m.dateiLinkshaender ? m.dateiLinkshaender : m.datei,
    klasse: links && !m.dateiLinkshaender && m.spiegeln ? ' class="gespiegelt"' : '',
    unangepasst: links && !m.dateiLinkshaender && !m.spiegeln,
  };
}

// Kleine Skizze direkt unter einem Schritt. Hat sie einen Bewegungsablauf, gibt es einen Knopf dafür.
export function schrittbild(b) {
  if (!b) return '';
  const { datei, klasse, unangepasst } = bildFassung(b);
  return `<figure${b.bewegt ? ' class="bewegt"' : ''}><img src="${sicher(datei)}"${klasse} alt="" width="360" height="230" loading="lazy">${b.bewegt ? '<button type="button" class="text-knopf" data-tat="bild:spiele">Bewegung zeigen</button>' : ''}<figcaption>${text(b.beschreibung)}${unangepasst ? ' <em>Zeigt die Rechtshänder-Fassung.</em>' : ''}</figcaption></figure>`;
}
export const HERZ = symbol('<path d="M12 19.5S4.5 15 4.5 9.6A4 4 0 0 1 12 7.7a4 4 0 0 1 7.5 1.9C19.5 15 12 19.5 12 19.5z"/>');
