// Stärkenkarte: ein eigener Rang für jeden Bereich, berechnet aus dem Lernstand.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { ziel, text, PFEIL } from './bausteine.js';

const RAENGE = [['Neuling', 0], ['Lehrling', 0.1], ['Könner', 0.3], ['Virtuose', 0.6], ['Meister', 0.9]];
const status = (id) => zustand.lernen[id]?.status;
// "Kann ich" zählt ganz, "Übe ich" je nach Lernstufe ein Fünftel bis vier Fünftel.
const koennen = (id) => (status(id) === 'kann' ? 1 : status(id) === 'uebe' ? zustand.lernen[id].stufe / 5 : 0);

export function staerken({ skills, kategorien }) {
  return kategorien.map((k) => {
    const alle = skills.filter((s) => s.kategorie === k.id);
    // Schwere Tricks zählen mehr.
    const voll = alle.reduce((a, s) => a + s.schwierigkeit, 0);
    const anteil = voll ? alle.reduce((a, s) => a + s.schwierigkeit * koennen(s.id), 0) / voll : 0;
    return { ...k, alle, anteil, rang: RAENGE.filter(([, ab]) => anteil >= ab - 1e-9).pop()[0], kann: alle.filter((s) => status(s.id) === 'kann') };
  });
}

const punkt = (i, n, r) => {
  const w = (Math.PI * 2 * i) / n - Math.PI / 2;
  return [160 + Math.cos(w) * r, 130 + Math.sin(w) * r];
};
const linie = (liste) => liste.map((p) => p.map((x) => x.toFixed(1)).join(',')).join(' ');

function karte(liste) {
  const n = liste.length;
  const netz = [0.25, 0.5, 0.75, 1].map((f) => `<polygon class="netz" points="${linie(liste.map((_, i) => punkt(i, n, 90 * f)))}"/>`).join('');
  const schrift = liste.map((b, i) => {
    const [x, y] = punkt(i, n, 104);
    const seite = Math.abs(x - 160) < 5 ? 'middle' : x > 160 ? 'start' : 'end';
    // Seitliche Namen über die Ecke setzen, damit auch lange Wörter ins Bild passen.
    const [tx, ty] = seite === 'middle' ? [x, y + (y > 130 ? 10 : 0)] : [seite === 'start' ? 318 : 2, y > 130 ? y + 18 : y - 10];
    return `<text x="${tx}" y="${ty.toFixed(1)}" text-anchor="${seite === 'start' ? 'end' : seite === 'end' ? 'start' : 'middle'}">${sicher(b.name)}</text>`;
  }).join('');
  // Die Wurzel macht auch kleine Fortschritte sichtbar.
  const form = liste.map((b, i) => punkt(i, n, 90 * Math.max(0.05, Math.sqrt(b.anteil))));
  return `<svg class="netzkarte" viewBox="0 0 320 262" aria-hidden="true">${netz}${liste.map((_, i) => `<line class="netz" x1="160" y1="130" x2="${punkt(i, n, 90)[0].toFixed(1)}" y2="${punkt(i, n, 90)[1].toFixed(1)}"/>`).join('')}<polygon class="form" points="${linie(form)}"/>${form.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`).join('')}${schrift}</svg>`;
}

// Leichtester neuer Trick aus dem schwächsten Bereich, für den die Grundlagen da sind.
function tipp(liste) {
  for (const b of [...liste].sort((x, y) => x.anteil - y.anteil)) {
    const s = b.alle.filter((x) => !['uebe', 'kann'].includes(status(x.id)) && (x.voraussetzungen ?? []).every((v) => ['uebe', 'kann'].includes(status(v))))
      .sort((x, y) => x.schwierigkeit - y.schwierigkeit || y.effekt - x.effekt)[0];
    if (s) return `<ul class="liste tipp"><li><a class="auswahl" href="${sicher(ziel(`skill/${s.id}`))}"><span>Tipp: ${sicher(s.name)}<small>${sicher(b.name)} ist gerade dein kleinster Bereich. ${text(s.kurz)}</small></span>${PFEIL}</a></li></ul>`;
  }
  return '';
}

export function staerkenBereich(daten) {
  const liste = staerken(daten);
  return `<section class="staerken"><h2>Stärken</h2><p class="neben unter">Jeder Bereich hat einen eigenen Rang. Je weiter außen, desto stärker.</p>
    <div class="flaeche">${karte(liste)}</div>${tipp(liste)}
    ${liste.map((b) => `<div class="flaeche bereich"><p><strong>${sicher(b.name)}</strong><span class="neben">${b.rang}</span></p><div class="fortschritt" aria-hidden="true"><i style="width:${b.anteil * 100}%"></i></div><p class="neben">${b.kann.length} von ${b.alle.length} gelernt</p>${b.kann.length
      ? `<div class="verweise">${b.kann.map((s) => `<a class="chip" href="${sicher(ziel(`skill/${s.id}`))}">${sicher(s.name)}</a>`).join('')}</div>` : ''}</div>`).join('')}</section>`;
}
