// Prüft die Inhalte: node tools/pruefen.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fuerHand, istSeitenwort } from '../js/text.js';

const wurzel = new URL('../', import.meta.url);
const lies = (p) => JSON.parse(fs.readFileSync(new URL(p, wurzel), 'utf8'));
const skills = lies('data/skills.json');
const kategorien = new Set(lies('data/kategorien.json').map((k) => k.id));
const ids = new Set(skills.map((s) => s.id));
const probleme = [];
const melde = (s, t) => probleme.push(`${s.id}: ${t}`);

assert.equal(fuerHand('{Linke} Hand nach {rechts}, {im Uhrzeigersinn}', true), 'Rechte Hand nach links, gegen den Uhrzeigersinn');
assert.equal(fuerHand('{linken} Hand', false), 'linken Hand');

if (ids.size !== skills.length) probleme.push('Eine id kommt doppelt vor.');
for (const s of skills) {
  if (!/^[a-z0-9-]+$/.test(s.id)) melde(s, 'id nur aus Kleinbuchstaben, Zahlen und Bindestrichen');
  if (!kategorien.has(s.kategorie)) melde(s, `unbekannte Kategorie "${s.kategorie}"`);
  for (const w of ['schwierigkeit', 'effekt']) {
    if (!Number.isInteger(s[w]) || s[w] < 1 || s[w] > 5) melde(s, `${w} muss 1 bis 5 sein`);
  }
  for (const v of s.voraussetzungen ?? []) if (!ids.has(v)) melde(s, `Voraussetzung "${v}" gibt es nicht`);
  for (const t of s.tutorials ?? []) if (!/^https?:\/\//.test(t.url)) melde(s, 'Tutorial-Link muss mit https:// beginnen');
  for (const m of s.medien ?? []) {
    if (!['bild', 'infografik', 'clip'].includes(m.typ)) melde(s, `unbekannter Medientyp "${m.typ}"`);
    for (const d of [m.datei, m.dateiLinkshaender].filter(Boolean)) {
      if (!fs.existsSync(new URL(d, wurzel))) melde(s, `Datei fehlt: ${d}`);
    }
  }
  const texte = [s.kurz, s.erklaerung, ...s.schritte, ...(s.fehler ?? []).flatMap((f) => [f.fehler, f.tipp]),
    ...(s.medien ?? []).map((m) => m.beschreibung)];
  for (const t of texte) {
    for (const [, wort] of t.matchAll(/\{([^{}]*)\}/g)) if (!istSeitenwort(wort)) melde(s, `unbekanntes Seitenwort {${wort}}`);
    const lose = t.replace(/\{[^{}]*\}/g, '').match(/\b(links|rechts|linke[nrsm]?|rechte[nrsm]?)\b/i);
    if (lose) melde(s, `"${lose[0]}" steht ohne geschweifte Klammern: ${t}`);
  }
}
if (probleme.length) {
  console.error(probleme.join('\n'));
  process.exit(1);
}
console.log(`Alles in Ordnung: ${skills.length} Skills geprüft.`);
