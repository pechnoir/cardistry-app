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
function pruefeText(s, t) {
  for (const [, wort] of t.matchAll(/\{([^{}]*)\}/g)) if (!istSeitenwort(wort)) melde(s, `unbekanntes Seitenwort {${wort}}`);
  const lose = t.replace(/\{[^{}]*\}/g, '').match(/\b(links|rechts|linke[nrsm]?|rechte[nrsm]?)\b/i);
  if (lose) melde(s, `"${lose[0]}" steht ohne geschweifte Klammern: ${t}`);
}
function pruefeDatei(s, d) {
  if (!fs.existsSync(new URL(d, wurzel))) melde(s, `Datei fehlt: ${d}`);
}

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
    for (const d of [m.datei, m.dateiLinkshaender].filter(Boolean)) pruefeDatei(s, d);
  }
  const texte = [s.kurz, s.erklaerung, ...s.schritte, ...(s.fehler ?? []).flatMap((f) => [f.fehler, f.tipp]),
    ...(s.medien ?? []).map((m) => m.beschreibung)];
  for (const t of texte) pruefeText(s, t);
}

const { symptome, ursachen, deckcheck } = lies('data/fehlerhilfe.json');
const ursachenIds = new Set(ursachen.map((u) => u.id));
const benutzt = new Set();
function pruefeFrage(s, knoten) {
  if (!knoten.frage || !(knoten.antworten?.length > 1)) return melde(s, 'jede Rückfrage braucht einen Text und mindestens zwei Antworten');
  pruefeText(s, knoten.frage);
  for (const a of knoten.antworten) {
    pruefeText(s, a.text);
    if (!a.weiter === !a.ursache) melde(s, `"${a.text}" braucht entweder "weiter" oder "ursache"`);
    if (a.weiter) pruefeFrage(s, a.weiter);
    if (a.ursache && !ursachenIds.has(a.ursache)) melde(s, `Ursache "${a.ursache}" gibt es nicht`);
    benutzt.add(a.ursache);
  }
}
for (const s of symptome) {
  pruefeFrage(s, s.start);
  if (s.skills !== 'alle') for (const id of s.skills) if (!ids.has(id)) melde(s, `Skill "${id}" gibt es nicht`);
}
for (const u of ursachen) {
  if (!benutzt.has(u.id)) melde(u, 'wird von keinem Symptom erreicht');
  for (const t of [u.name, u.erklaerung, u.uebung.titel, u.uebung.ziel, ...u.uebung.schritte]) pruefeText(u, t);
  for (const b of Object.values(u.bilder ?? {})) {
    pruefeText(u, b.beschreibung);
    for (const d of [b.datei, b.dateiLinkshaender].filter(Boolean)) pruefeDatei(u, d);
  }
}
if (lies('data/lernstufen.json').length !== 4) probleme.push('Es müssen genau vier Lernstufen sein.');
for (const d of deckcheck) for (const t of [d.frage, d.test, d.ja, d.nein, d.tipp]) pruefeText(d, t);
if (probleme.length) {
  console.error(probleme.join('\n'));
  process.exit(1);
}
console.log(`Alles in Ordnung: ${skills.length} Skills, ${symptome.length} Symptome und ${ursachen.length} Ursachen geprüft.`);
