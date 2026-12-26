// Trick-Stammbaum: zeigt, welcher Trick auf welchem aufbaut und was als Nächstes möglich ist.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { herkunft, zurueck, ziel, versetze, eintragName, PFEIL } from './bausteine.js';

let gewaehlt = null;
let daten;
const status = (id) => zustand.lernen[id]?.status;
const aktiv = (id) => ['uebe', 'kann'].includes(status(id));
const vor = (id) => daten.skills.find((s) => s.id === id)?.voraussetzungen ?? [];
const danach = (id) => daten.skills.filter((s) => s.voraussetzungen?.includes(id)).map((s) => s.id);
const bereit = (id) => !aktiv(id) && vor(id).every(aktiv);

// Ebene = längster Weg bis zu einem Trick ohne Voraussetzung.
export function ebenen(skills) {
  const map = new Map(skills.map((s) => [s.id, s.voraussetzungen ?? []]));
  const tiefe = new Map();
  const miss = (id, unterwegs = []) => {
    if (tiefe.has(id)) return tiefe.get(id);
    if (unterwegs.includes(id)) return 0;
    const t = Math.max(-1, ...map.get(id).filter((v) => map.has(v)).map((v) => miss(v, [...unterwegs, id]))) + 1;
    tiefe.set(id, t);
    return t;
  };
  const reihen = [];
  for (const s of skills) (reihen[miss(s.id)] ??= []).push(s);
  return reihen;
}
function alleVor(id, menge = new Set()) {
  for (const v of vor(id)) {
    if (!menge.has(v)) {
      menge.add(v);
      alleVor(v, menge);
    }
  }
  return menge;
}

const EBENEN = ['Die Wurzeln', 'Die ersten Äste', 'Darauf aufbauend', 'Fortgeschritten', 'Die Krone'];
const zeichen = (id) => (status(id) === 'kann' ? ['kann', '✓', 'Kann ich'] : status(id) === 'uebe' ? ['uebe', '◐', 'Übe ich'] : bereit(id) ? ['bereit', '★', 'Jetzt möglich'] : ['', '', '']);

export function seite([id], d) {
  daten = d;
  gewaehlt = daten.skills.some((s) => s.id === id) ? id : null;
  const wurzeln = gewaehlt ? alleVor(gewaehlt) : new Set();
  const aeste = gewaehlt ? danach(gewaehlt) : [];
  const zahl = daten.skills.filter((s) => bereit(s.id)).length;
  const knopf = (s) => {
    const [klasse, bild, wort] = zeichen(s.id);
    const rolle = !gewaehlt ? '' : s.id === gewaehlt ? 'mitte' : wurzeln.has(s.id) ? 'vor' : 'danach';
    return `<button type="button" class="blatt-knopf ${klasse} ${rolle}" data-tat="baum:waehle:${sicher(s.id)}" data-knoten="${sicher(s.id)}" aria-pressed="${s.id === gewaehlt}">${bild ? `<i aria-hidden="true">${bild}</i>` : ''}${sicher(s.name)}${wort ? `<span class="nur-vorlesen">, ${wort}</span>` : ''}</button>`;
  };
  // Mit Auswahl bleibt nur stehen, was dazugehört. So sind die Äste gut zu erkennen.
  const reihen = ebenen(daten.skills).map((reihe, i) => [EBENEN[i] ?? `Ebene ${i + 1}`, reihe.filter((s) => !gewaehlt || s.id === gewaehlt || wurzeln.has(s.id) || aeste.includes(s.id))]).filter(([, reihe]) => reihe.length);
  return { titel: 'Stammbaum', html: `<article class="stammbaum">${herkunft() ?? zurueck('#/ueben', 'Üben')}<h1 tabindex="-1">Stammbaum</h1>
    ${gewaehlt ? `<div class="baum-karte"><a class="zeile" href="${sicher(ziel(`skill/${gewaehlt}`))}"><span><strong>${sicher(eintragName(gewaehlt))}</strong><small>Anleitung öffnen</small></span>${PFEIL}</a></div>
      <p class="neben">${wurzeln.size ? 'Orange: Darauf baut er auf.' : 'Dafür brauchst du keinen anderen Trick.'} ${aeste.length ? 'Gestrichelt: Dahin führt er.' : 'Hier endet der Ast.'}</p>
      <p><button type="button" class="leise" data-tat="baum:alle">Alle Tricks zeigen</button></p>`
      : '<p class="vorspann">Tippe auf einen Trick. Du siehst, worauf er aufbaut und wohin er führt.</p>'}
    <p class="neben baum-legende"><span>✓ Kann ich</span><span>◐ Übe ich</span><span>★ Jetzt möglich${gewaehlt ? '' : ` (${zahl})`}</span></p>
    <div class="baum${gewaehlt ? ' auswahl-da' : ''}" id="baum"><svg class="aeste" id="aeste" aria-hidden="true"></svg>
    ${reihen.map(([name, reihe]) => `<section><h2>${name}</h2><div class="reihe">${[...reihe].sort((a, b) => a.schwierigkeit - b.schwierigkeit || a.name.localeCompare(b.name, 'de')).map(knopf).join('')}</div></section>`).join('')}</div></article>` };
}

function zeichneAeste() {
  const svg = document.getElementById('aeste');
  if (!svg) return;
  const feld = svg.parentElement.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${feld.width} ${feld.height}`);
  const punkt = (id, unten) => {
    const r = document.querySelector(`[data-knoten="${id}"]`).getBoundingClientRect();
    return [r.left + r.width / 2 - feld.left, (unten ? r.bottom : r.top) - feld.top];
  };
  const linie = (von, nach, klasse) => {
    const [[x1, y1], [x2, y2]] = [punkt(von, true), punkt(nach, false)];
    const m = (y1 + y2) / 2;
    return `<path class="${klasse}" d="M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}"/>`;
  };
  svg.innerHTML = !gewaehlt ? '' : [...alleVor(gewaehlt), gewaehlt].flatMap((id) => vor(id).map((v) => linie(v, id, 'vor'))).join('')
    + danach(gewaehlt).map((id) => linie(gewaehlt, id, 'danach')).join('');
}
export const nach = zeichneAeste;
export const groesse = zeichneAeste;

export function tat(was, id) {
  const vorher = gewaehlt;
  gewaehlt = was === 'alle' || gewaehlt === id ? null : id;
  // Die Auswahl steht in der Adresse, damit "Zurück" sie wiederfindet.
  versetze(gewaehlt ? `baum/${gewaehlt}` : 'baum');
  if (gewaehlt) return { neu: true };
  return { fokus: `[data-knoten="${vorher}"]`, zeige: `[data-knoten="${vorher}"]` };
}
