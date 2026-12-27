// Decks: Liste mit Ansichten, Filtern und Sortierung, dazu eine Seite je Deck mit Preisvergleich.
import { sicher } from './text.js';
import { zustand, merke } from './speicher.js';
import { textMitLinks, herkunft, zurueck, symbol, wertung, entwurf, PFEIL, HERZ } from './bausteine.js';
import { finde, suchen, suchfeld, anzahl, nichts } from './suche.js';
import { videoBereich } from './video.js';

export const ARTEN = { trip: 'Trip-Gefühl', loch: 'Schwarzes Loch', illusion: 'Optische Täuschung', holo: 'Regenbogenglanz' };
export const STILE = { meme: 'Meme & Quatsch', y2k: 'Y2K & Retro', archiv: 'Streetwear & Archiv' };
const SELTENHEIT = ['', 'Überall zu haben', 'Gut zu bekommen', 'Nicht überall', 'Selten', 'Sammlerstück'];
const ANSICHTEN = [
  ['liste', 'Liste', symbol('<path d="M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1"/>')],
  ['zwei', '2 Kacheln nebeneinander', symbol('<rect x="4" y="5" width="7" height="14" rx="1.5"/><rect x="13" y="5" width="7" height="14" rx="1.5"/>')],
  ['vier', '4 Kacheln nebeneinander', symbol('<path d="M4 5v6M9.3 5v6M14.7 5v6M20 5v6M4 14v5M9.3 14v5M14.7 14v5M20 14v5" stroke-width="3"/>')],
];
const SORTIERUNGEN = [['preis', 'Preis', 'günstig', 'teuer'], ['seltenheit', 'Seltenheit', 'häufig', 'selten'], ['optik', 'Optik', 'schlicht', 'auffällig'], ['name', 'Name', 'A', 'Z']];

const geld = (wert, waehrung) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: waehrung }).format(wert);
const datum = (tag) => tag.split('-').reverse().map(Number).join('.');

// Was ein Kunde in Deutschland etwa zahlt. Ohne bekannten Versand zählt die Annahme des Shops, Dollar zählt wie Euro. Andere Währungen brauchen beim Shop einen kurs.
export function gesamt(angebot, shops) {
  const { versand, annahme, freiAb, kurs = 1 } = shops[angebot.shop];
  return angebot.preis * kurs + (angebot.preis >= (freiAb ?? Infinity) ? 0 : versand ?? annahme);
}

// Lieferbare zuerst, darin das voraussichtlich günstigste.
export const vergleiche = (deck, shops) => [...deck.angebote].sort((a, b) =>
  Boolean(a.ausverkauft) - Boolean(b.ausverkauft) || gesamt(a, shops) - gesamt(b, shops));

const istLieb = (d) => zustand.deckFavoriten.includes(d.id);
const lieferbar = (deck) => deck.angebote.some((a) => !a.ausverkauft);

export function sortiereDecks(liste, nach, absteigend, shops) {
  const richtung = absteigend ? -1 : 1;
  const name = (a, b) => a.name.localeCompare(b.name, 'de', { numeric: true });
  const summe = new Map(liste.map((d) => [d, gesamt(vergleiche(d, shops)[0], shops)]));
  return [...liste].sort((a, b) => {
    if (nach === 'name') return name(a, b) * richtung;
    // Beim Preis stehen ausverkaufte Decks immer hinten: Ihr Preis ist von früher.
    if (nach === 'preis') return lieferbar(b) - lieferbar(a) || (summe.get(a) - summe.get(b)) * richtung || name(a, b);
    return (a[nach] - b[nach]) * richtung || name(a, b);
  });
}

function preis(deck, shops) {
  const [erstes] = vergleiche(deck, shops);
  const betrag = geld(erstes.preis, shops[erstes.shop].waehrung);
  return lieferbar(deck) ? `<span class="preis">${betrag}</span>` : `<span class="preis weg">Ausverkauft<small>zuletzt ${betrag}</small></span>`;
}

// Die Fotos liegen beim Shop und werden nur von dort angezeigt. Fehlt eins, bleibt der Name darunter stehen.
const foto = (d, f) => `<span class="deck-foto${f?.frei ? ' frei' : ''}"><span class="deck-ersatz" aria-hidden="true">${sicher(d.name)}</span>${f ? `<img src="${sicher(f.url)}" alt="" width="400" height="400" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-foto>` : ''}</span>`;

function karte(d, shops) {
  return `<li><a class="deck" href="#/decks/${sicher(d.id)}">${foto(d, d.fotos[0])}${istLieb(d) ? `<span class="deck-lieb">${HERZ}</span>` : ''}
    <span class="deck-text"><strong>${sicher(d.name)}${istLieb(d) ? '<span class="nur-vorlesen">, Favorit</span>' : ''}</strong><span class="neben">${sicher(d.marke)}</span>${preis(d, shops)}</span></a></li>`;
}

const MINDESTENS = 3; // Marken mit weniger Decks stehen unter "Weitere".
function marken(decks) {
  const zahl = new Map();
  for (const d of decks) zahl.set(d.marke, (zahl.get(d.marke) ?? 0) + 1);
  return [...zahl].filter(([, n]) => n >= MINDESTENS).map(([m]) => m).sort((a, b) => a.localeCompare(b, 'de'));
}
function gewaehlteMarke(decks) {
  return zustand.deckMarke === 'weitere' || marken(decks).includes(zustand.deckMarke) ? zustand.deckMarke : 'alle';
}

export function deckListe({ decks, shops }) {
  const reihe = (liste) => sortiereDecks(liste, zustand.deckSortierung, zustand.deckAbsteigend, shops);
  const kacheln = (liste) => `${anzahl(liste.length, 'Deck', 'Decks')}<ul class="decks ${zustand.deckAnsicht}">${liste.map((d) => karte(d, shops)).join('')}</ul>`;
  if (suchen.decks.trim()) {
    const liste = finde(reihe(decks), suchen.decks, (d) => ({ name: d.name, auch: `${d.marke} ${d.angebote.map((a) => shops[a.shop].name).join(' ')} ${(d.visuell ?? []).map((v) => ARTEN[v]).join(' ')} ${(d.stil ?? []).map((s) => STILE[s]).join(' ')}`, sonst: d.kurz }));
    return liste.length ? kacheln(liste) : nichts;
  }
  const marke = gewaehlteMarke(decks);
  const grosse = marken(decks);
  const liste = reihe(decks.filter((d) => (marke === 'alle' || (marke === 'weitere' ? !grosse.includes(d.marke) : d.marke === marke))
    && (!zustand.deckVisuell || (zustand.deckVisuell === 'alle' ? d.visuell : d.visuell?.includes(zustand.deckVisuell)))
    && (!zustand.deckStil || (zustand.deckStil === 'alle' ? d.stil : d.stil?.includes(zustand.deckStil)))
    && (!zustand.deckLieferbar || lieferbar(d))
    && (!zustand.deckNurFavoriten || istLieb(d))));
  if (!liste.length && zustand.deckNurFavoriten) return `<p class="leer" role="status">${zustand.deckFavoriten.length ? 'Von deinen Favoriten passt hier keiner. Wähle eine andere Marke oder schalte einen Filter aus.' : 'Noch kein Favorit. Öffne ein Deck und tippe auf das Herz.'}</p>`;
  return liste.length ? kacheln(liste) : '<p class="leer" role="status">Dazu passt kein Deck. Schalte einen Filter aus oder wähle eine andere Marke.</p>';
}

function uebersicht(daten) {
  const { decks, stand } = daten;
  const marke = gewaehlteMarke(decks);
  const { deckSortierung: nach, deckAbsteigend: ab, deckVisuell: visuell, deckStil: stil, deckAnsicht } = zustand;
  const chip = (tat, wert, name, an) => `<button type="button" class="chip" data-tat="decks:${tat}:${sicher(wert)}" aria-pressed="${an}">${sicher(name)}</button>`;
  return `<header class="kopf"><h1 tabindex="-1">Decks</h1>
      <span class="ansicht-wahl" role="group" aria-label="Ansicht">${ANSICHTEN.map(([id, name, bild]) => `<button type="button" data-tat="decks:ansicht:${id}" aria-pressed="${id === deckAnsicht}" aria-label="${name}">${bild}</button>`).join('')}</span></header>
    ${suchfeld('decks', 'Decks')}
    <div class="filter"${suchen.decks.trim() ? ' hidden' : ''}>
    <div class="chips" role="group" aria-label="Marke">${chip('marke', 'alle', 'Alle', marke === 'alle')}${marken(decks).map((m) => chip('marke', m, m, m === marke)).join('')}${chip('marke', 'weitere', 'Weitere', marke === 'weitere')}</div>
    <div class="segment sortierung vier" role="group" aria-label="Sortierung">${SORTIERUNGEN.map(([id, name, klein, gross]) => `<button type="button" data-tat="decks:sortierung:${id}" aria-pressed="${id === nach}" aria-label="Nach ${name} sortieren${id === nach ? `, ${ab ? gross : klein} zuerst` : ''}">${name}<span aria-hidden="true">${id === nach ? (ab ? ' ↓' : ' ↑') : ''}</span></button>`).join('')}</div>
    <div class="lohnt">${chip('visuell', 'alle', 'Visuell anspruchsvoll', Boolean(visuell))}${chip('lieferbar', 'ja', 'Lieferbar', zustand.deckLieferbar)}${chip('stil', 'alle', 'Meme, Y2K, Archiv', Boolean(stil))}<button type="button" class="chip lieb" data-tat="decks:favoriten:ja" aria-pressed="${zustand.deckNurFavoriten}">${HERZ}Favoriten</button></div>
    ${visuell ? `<div class="chips arten" role="group" aria-label="Art der Optik">${chip('art', 'alle', 'Alle Arten', visuell === 'alle')}${Object.entries(ARTEN).map(([id, name]) => chip('art', id, name, id === visuell)).join('')}</div>` : ''}
    ${stil ? `<div class="chips arten" role="group" aria-label="Stil">${chip('stilart', 'alle', 'Alle Stile', stil === 'alle')}${Object.entries(STILE).map(([id, name]) => chip('stilart', id, name, id === stil)).join('')}</div>` : ''}</div>
    <div id="treffer">${deckListe(daten)}</div>
    <p class="neben deck-fuss">Fotos: von den Shops, sie werden direkt von dort geladen. Dafür brauchst du Internet. Preise vom ${datum(stand)}, ohne Versand.</p>`;
}

function angebot(a, shops, bestes) {
  const s = shops[a.shop];
  const frei = a.preis >= (s.freiAb ?? Infinity);
  const versand = frei ? 'Versand kostenlos'
    : s.versand ? `mit Versand ${geld(a.preis + s.versand, s.waehrung)}`
      : s.einfuhr ? 'plus Versand, Einfuhrsteuer und eventuell Zoll' : 'plus Versand, siehe Warenkorb';
  return `<li><a class="auswahl" href="${sicher(a.url)}" target="_blank" rel="noopener noreferrer"><span class="breit">${sicher(s.name)}${bestes ? ' <b class="bestes">Am günstigsten</b>' : ''}<small>${s.land} · ${a.ausverkauft ? 'zurzeit ausverkauft' : versand}</small></span><span class="preis${a.ausverkauft ? ' weg' : ''}">${geld(a.preis, s.waehrung)}</span>${PFEIL}</a></li>`;
}

function deckSeite(d, { shops, stand }) {
  const angebote = vergleiche(d, shops);
  const da = angebote.filter((a) => !a.ausverkauft);
  const weg = angebote.filter((a) => a.ausverkauft);
  const einfuhr = da.some((a) => shops[a.shop].einfuhr);
  return `<article class="detail">${herkunft() ?? zurueck('#/decks', 'Decks')}
    <div class="titel"><h1 tabindex="-1">${sicher(d.name)}</h1><button type="button" class="rund herz" data-tat="decks:favorit:${sicher(d.id)}" aria-pressed="${istLieb(d)}" aria-label="Favorit">${HERZ}</button></div><p class="neben">${sicher(d.marke)}</p>
    <figure class="deck-buehne${d.fotos.length > 1 ? ' zwei' : ''}">${d.fotos.map((f) => foto(d, f)).join('')}
      <figcaption>${d.fotos.length > 1 ? 'Fotos' : 'Foto'}: ${[...new Map(d.fotos.map((f) => [f.shop, f])).values()].map((f) => `<a class="verweis" href="${sicher(d.angebote.find((a) => a.shop === f.shop).url)}" target="_blank" rel="noopener noreferrer">${sicher(shops[f.shop].name)}</a>`).join(' und ')}. Farbe und Auflage können beim Kauf abweichen.</figcaption></figure>
    <p class="vorspann">${textMitLinks(d.kurz)}</p><p class="deck-beschreibung">${textMitLinks(d.beschreibung)}</p>
    ${d.visuell || d.stil ? `<p class="merkmale">${[...(d.visuell ?? []).map((v) => ARTEN[v]), ...(d.stil ?? []).map((s) => STILE[s])].map((m) => `<span class="entwurf">${sicher(m)}</span>`).join(' ')}</p>` : ''}
    <section class="flaeche"><div class="wertungen">${wertung('Optik', d.optik)}${wertung('Seltenheit', d.seltenheit)}</div>
      <p class="neben zeit-text">${SELTENHEIT[d.seltenheit]}. Geschätzt nach Auflage, Preis und Verfügbarkeit.</p>${d.geprueft ? '' : entwurf('Text und Wertung: Entwurf, bitte prüfen')}</section>
    <section><h2>Hier kaufen</h2>
      ${da.length ? `<ul class="liste">${da.map((a, i) => angebot(a, shops, i === 0 && da.length > 1)).join('')}</ul>`
    : '<p class="hinweis">Bei allen geprüften Shops ausverkauft. Manchmal taucht so ein Deck gebraucht bei Sammlern auf.</p>'}
      ${weg.length ? `<h3 class="weg-titel">${da.length ? 'Zurzeit ausverkauft' : 'Letzte bekannte Preise'}</h3><ul class="liste">${weg.map((a) => angebot(a, shops)).join('')}</ul>` : ''}
      <p class="neben">Stand ${datum(stand)}. Preise ändern sich, es zählt der Preis im Shop. ${da.length > 1 ? 'Oben steht, was für dich in Deutschland voraussichtlich am wenigsten kostet. Unbekannter Versand ist dabei geschätzt.' : ''}${einfuhr ? ' Von außerhalb der EU kommen Versand und Einfuhrsteuer dazu. Ein einzelnes Deck lohnt sich dort selten.' : ''}</p></section>
    ${videoBereich({ tutorials: d.videos })}</article>`;
}

export function seite([id], daten) {
  if (!id) return { titel: 'Decks', html: uebersicht(daten) };
  const deck = daten.decks.find((d) => d.id === id);
  return deck ? { titel: deck.name, html: deckSeite(deck, daten) } : null;
}

export function tat(was, wert) {
  if (was === 'ansicht') merke({ deckAnsicht: wert });
  if (was === 'marke') merke({ deckMarke: wert });
  if (was === 'visuell') merke({ deckVisuell: zustand.deckVisuell ? '' : 'alle' });
  if (was === 'art') merke({ deckVisuell: wert });
  if (was === 'stil') merke({ deckStil: zustand.deckStil ? '' : 'alle' });
  if (was === 'stilart') merke({ deckStil: wert });
  if (was === 'lieferbar') merke({ deckLieferbar: !zustand.deckLieferbar });
  if (was === 'favoriten') merke({ deckNurFavoriten: !zustand.deckNurFavoriten });
  if (was === 'favorit') merke({ deckFavoriten: zustand.deckFavoriten.includes(wert) ? zustand.deckFavoriten.filter((id) => id !== wert) : [...zustand.deckFavoriten, wert] });
  // Zweiter Tipp auf dieselbe Sortierung dreht sie um. Bei Seltenheit und Optik steht das Spannende zuerst.
  if (was === 'sortierung') merke({ deckSortierung: wert, deckAbsteigend: zustand.deckSortierung === wert ? !zustand.deckAbsteigend : ['seltenheit', 'optik'].includes(wert) });
  return { fokus: `[data-tat="${CSS.escape(`decks:${was}:${wert}`)}"]` };
}
