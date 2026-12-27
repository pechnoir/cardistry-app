// Prüft die Inhalte: node tools/pruefen.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { findeWeg } from '../js/kombos.js';
import { videoVon } from '../js/video.js';
import { ARTEN, STILE } from '../js/decks.js';
import { fuerHand, istSeitenwort } from '../js/text.js';

const wurzel = new URL('../', import.meta.url);
const lies = (p) => JSON.parse(fs.readFileSync(new URL(p, wurzel), 'utf8'));
const skills = lies('data/skills.json');
const kategorien = new Set(lies('data/kategorien.json').map((k) => k.id));
const ids = new Set(skills.map((s) => s.id));
const lexikon = lies('data/lexikon.json');
const alleIds = new Set([...ids, ...lexikon.map((e) => e.id)]);
const probleme = [];
const hinweise = [];
const melde = (s, t) => probleme.push(`${s.id}: ${t}`);

assert.equal(fuerHand('{Linke} Hand nach {rechts}, {im Uhrzeigersinn}', true), 'Rechte Hand nach links, gegen den Uhrzeigersinn');
assert.equal(fuerHand('{linken} Hand', false), 'linken Hand');

if (ids.size !== skills.length) probleme.push('Eine id kommt doppelt vor.');
const verweise = (t) => [...t.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1]);
function pruefeText(s, t) {
  for (const id of verweise(t)) if (!alleIds.has(id)) melde(s, `Verweis [[${id}]] führt ins Leere`);
  if (/\[\[|\]\]/.test(t.replace(/\[\[[a-z0-9-]+(\|[^\]]+)?\]\]/g, ''))) melde(s, `Verweis falsch geschrieben: ${t}`);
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
  if (!(s.lernzeit?.length === 2 && s.lernzeit.every(Number.isInteger) && s.lernzeit[0] >= 5 && s.lernzeit[0] <= s.lernzeit[1])) melde(s, 'lernzeit braucht zwei ganze Zahlen in Minuten, zum Beispiel [30, 60]');
  for (const g of [s.start, s.ende].filter(Boolean)) {
    if (skills.find((x) => x.id === g)?.kategorie !== 'fundamentals') melde(s, `start und ende müssen ein Griff sein, "${g}" passt nicht`);
  }
  if (s.nurVideo && !s.tutorials?.length && !s.offen) melde(s, 'ein Video-Trick braucht mindestens einen Eintrag bei tutorials (oder "offen" mit einer Erklärung)');
  for (const feld of ['krone', 'offen']) if (feld in s && !(typeof s[feld] === 'string' && s[feld].trim())) melde(s, `"${feld}" braucht einen kurzen Text`);
  if (!s.nurVideo && !s.schritte.length) melde(s, 'hat keine Schritte. Schreibe welche oder setze "nurVideo": true');
  for (const b of Object.values(s.schrittbilder ?? {})) {
    const hat = fs.existsSync(new URL(b.datei, wurzel)) && fs.readFileSync(new URL(b.datei, wurzel), 'utf8').includes('data-b=');
    if (hat !== Boolean(b.bewegt)) melde(s, `${b.datei}: "bewegt" passt nicht zur Zeichnung`);
  }
  if (s.uebungsweg && !(s.nurVideo && s.schritte.length)) melde(s, 'uebungsweg braucht nurVideo und Schritte');
  if (s.startHinweis) pruefeText(s, s.startHinweis);
  for (const v of s.voraussetzungen ?? []) if (!ids.has(v)) melde(s, `Voraussetzung "${v}" gibt es nicht`);
  for (const t of s.tutorials ?? []) if (!/^https?:\/\//.test(t.url)) melde(s, 'Tutorial-Link muss mit https:// beginnen');
  if (s.tutorials?.some((t) => /youtu\.?be/.test(t.url) && !videoVon(t.url))) melde(s, 'YouTube-Link nicht erkannt, nimm die Adresse aus „Teilen“');
  if (!s.tutorials?.some((t) => videoVon(t.url))) hinweise.push(`${s.id}: hat noch kein Video`);
  for (const m of s.medien ?? []) {
    if (!['bild', 'infografik', 'clip'].includes(m.typ)) melde(s, `unbekannter Medientyp "${m.typ}"`);
    for (const d of [m.datei, m.dateiLinkshaender].filter(Boolean)) pruefeDatei(s, d);
  }
  for (const [nr, b] of Object.entries(s.schrittbilder ?? {})) {
    if (!s.schritte[nr - 1]) melde(s, `schrittbilder: Schritt ${nr} gibt es nicht`);
    if (!b.beschreibung) melde(s, `schrittbilder: Schritt ${nr} braucht eine beschreibung`);
    for (const d of [b.datei, b.dateiLinkshaender].filter(Boolean)) pruefeDatei(s, d);
  }
  const texte = [s.krone ?? '', s.offen ?? '', ...Object.values(s.schrittbilder ?? {}).map((b) => b.beschreibung), s.kurz, s.erklaerung, ...s.schritte, ...(s.fehler ?? []).flatMap((f) => [f.fehler, f.tipp]),
    ...(s.medien ?? []).map((m) => m.beschreibung)];
  for (const t of texte) pruefeText(s, t);
  for (const t of [s.kurz, s.erklaerung, ...s.schritte, ...(s.fehler ?? []).map((f) => f.tipp)]) {
    const ohneVerweise = t.replace(/\[\[[^\]]*\]\]/g, '');
    for (const x of skills) if (x.id !== s.id && ohneVerweise.includes(x.name)) melde(s, `"${x.name}" ist nicht verlinkt, schreibe [[${x.id}]]`);
  }
  const verlinkt = new Set([s.erklaerung, ...s.schritte].flatMap(verweise));
  for (const v of s.voraussetzungen ?? []) if (!verlinkt.has(v)) melde(s, `Voraussetzung "${v}" ist im Text nicht verlinkt, schreibe dort [[${v}]]`);
  for (const v of verlinkt) if (ids.has(v) && !s.voraussetzungen?.includes(v)) hinweise.push(`${s.id}: [[${v}]] steht im Text, aber nicht bei den Voraussetzungen`);
}

if (alleIds.size !== skills.length + lexikon.length) probleme.push('Eine id kommt im Lexikon doppelt oder schon bei den Skills vor.');
const formen = new Map(skills.flatMap((s) => [s.name, ...(s.formen ?? [])].map((f) => [f, s.id])));
for (const e of lexikon) {
  if (!/^[a-z0-9-]+$/.test(e.id)) melde(e, 'id nur aus Kleinbuchstaben, Zahlen und Bindestrichen');
  if (!['griff', 'begriff'].includes(e.art)) melde(e, 'art muss "griff" oder "begriff" sein');
  for (const f of [e.name, ...(e.formen ?? [])]) {
    if (formen.has(f)) melde(e, `Wortform "${f}" gehört schon zu ${formen.get(f)}`);
    formen.set(f, e.id);
  }
  for (const id of e.siehe ?? []) if (!alleIds.has(id) || id === e.id) melde(e, `"siehe": "${id}" gibt es nicht`);
  for (const t of [e.kurz, e.text]) pruefeText(e, t);
}

for (const u of lies('data/uebergaenge.json')) {
  for (const id of [u.von, u.nach]) if (!ids.has(id)) melde(u, `Skill "${id}" gibt es nicht`);
  for (const t of [u.kurz, u.achtung, ...u.schritte.flatMap((s) => [s.text, s.linke, s.rechte, s.halt])].filter(Boolean)) pruefeText(u, t);
  for (const b of u.schritte.map((s) => s.bild).filter(Boolean)) for (const d of [b.datei, b.dateiLinkshaender].filter(Boolean)) pruefeDatei(u, d);
}

// Zwischen welchen Skills fehlt noch ein erklärter Weg?
const uebergaenge = lies('data/uebergaenge.json');
for (const b of skills) {
  const ohne = skills.filter((a) => findeWeg(a.id, b.id, { skills, uebergaenge }) === null).map((a) => a.name);
  if (ohne.length && !b.startHinweis) hinweise.push(`${b.id}: Umgreifen fehlt von ${ohne.join(', ')}`);
}

const kombos = lies('data/kombos.json');
if (new Set(kombos.map((k) => k.id)).size !== kombos.length) probleme.push('Eine id kommt bei den Kombos doppelt vor.');
for (const s of skills) if (s.kategorie !== 'fundamentals' && !kombos.some((k) => k.skills.includes(s.id))) hinweise.push(`${s.id}: kommt in keiner Kombo vor`);
for (const k of kombos) {
  for (const w of ['schwierigkeit', 'effekt']) if (!Number.isInteger(k[w]) || k[w] < 1 || k[w] > 5) melde(k, `${w} muss eine ganze Zahl von 1 bis 5 sein`);
  if (!/^[a-z0-9-]+$/.test(k.id)) melde(k, 'id nur aus Kleinbuchstaben, Zahlen und Bindestrichen');
  if (!['klassiker', 'vorschlag'].includes(k.art)) melde(k, 'art muss "klassiker" oder "vorschlag" sein');
  for (const id of k.skills) if (!ids.has(id)) melde(k, `Skill "${id}" gibt es nicht`);
  k.skills.slice(1).forEach((id, i) => {
    if (skills.find((s) => s.id === id)?.startHinweis) return;
    if (findeWeg(k.skills[i], id, { skills, uebergaenge }) === null) melde(k, `zwischen ${k.skills[i]} und ${id} fehlt ein Übergang`);
  });
}

// Lernpfad: Jeder Trick kommt nach seinen Voraussetzungen, jede Kombo nach ihren Tricks.
for (const p of lies('data/lernpfad.json')) {
  const bekannt = new Set();
  for (const e of p.etappen) {
    for (const id of e.skills) {
      if (!ids.has(id)) melde(p, `Skill "${id}" gibt es nicht`);
      if (bekannt.has(id)) melde(p, `"${id}" kommt doppelt vor`);
      for (const v of skills.find((s) => s.id === id)?.voraussetzungen ?? []) if (!bekannt.has(v)) hinweise.push(`Lernpfad ${p.id}: ${id} kommt vor seiner Voraussetzung ${v}`);
      bekannt.add(id);
    }
    const k = kombos.find((x) => x.id === e.kombo);
    if (!k) melde(p, `Kombo "${e.kombo}" gibt es nicht`);
    for (const id of k?.skills ?? []) if (!bekannt.has(id)) melde(p, `Etappe "${e.name}": Kombo braucht ${id}, das kommt erst später`);
  }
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
  if (s.skill && !ids.has(s.skill)) melde(s, `Skill "${s.skill}" gibt es nicht`);
}
for (const s of skills) if (!s.nurVideo && !symptome.some((x) => x.skill === s.id)) hinweise.push(`${s.id}: hat noch keine eigenen Probleme in der Fehlerhilfe`);
for (const u of ursachen) {
  for (const id of u.bilderFuer ?? []) if (!ids.has(id)) melde(u, `Skill "${id}" gibt es nicht`);
  if (!benutzt.has(u.id)) melde(u, 'wird von keinem Symptom erreicht');
  for (const t of [u.name, u.erklaerung, u.uebung.titel, u.uebung.ziel, ...u.uebung.schritte]) pruefeText(u, t);
  for (const b of Object.values(u.bilder ?? {})) {
    pruefeText(u, b.beschreibung);
    for (const d of [b.datei, b.dateiLinkshaender].filter(Boolean)) pruefeDatei(u, d);
  }
}
const { shops, decks, stand } = lies('data/decks.json');
if (new Set(decks.map((d) => d.id)).size !== decks.length) probleme.push('Eine id kommt bei den Decks doppelt vor.');
if (Number.isNaN(Date.parse(stand))) probleme.push('Decks: "stand" muss ein Datum sein, zum Beispiel "2026-12-27"');
for (const d of decks) {
  if (!/^[a-z0-9-]+$/.test(d.id)) melde(d, 'id nur aus Kleinbuchstaben, Zahlen und Bindestrichen');
  for (const w of ['seltenheit', 'optik']) if (!Number.isInteger(d[w]) || d[w] < 1 || d[w] > 5) melde(d, `${w} muss eine ganze Zahl von 1 bis 5 sein`);
  if (d.visuell && (!d.visuell.length || d.optik < 4)) melde(d, '"visuell" braucht mindestens eine Art und optik ab 4');
  for (const v of d.visuell ?? []) if (!ARTEN[v]) melde(d, `unbekannte Art "${v}"`);
  if (d.stil && !d.stil.length) melde(d, '"stil" braucht mindestens einen Eintrag, sonst weglassen');
  for (const s of d.stil ?? []) if (!STILE[s]) melde(d, `unbekannter Stil "${s}"`);
  if (!d.marke) melde(d, 'marke fehlt');
  for (const t of [d.kurz, d.beschreibung]) pruefeText(d, t);
  if (!d.fotos?.length) hinweise.push(`${d.id}: hat noch kein Foto`);
  for (const f of d.fotos ?? []) if (!/^https:\/\//.test(f.url) || !d.angebote.some((a) => a.shop === f.shop)) melde(d, 'jedes Foto braucht eine https-Adresse und einen Shop aus den Angeboten');
  if (!d.angebote.length) melde(d, 'braucht mindestens ein Angebot');
  for (const a of d.angebote) {
    if (!shops[a.shop]) melde(d, `Shop "${a.shop}" gibt es nicht`);
    if (!(a.preis > 0)) melde(d, 'preis muss eine Zahl über 0 sein');
    if (!/^https:\/\//.test(a.url)) melde(d, 'Kauflink muss mit https:// beginnen');
  }
  for (const v of d.videos) if (!videoVon(v.url)) melde(d, `YouTube-Link nicht erkannt: ${v.url}`);
}
for (const [id, s] of Object.entries(shops)) if ((!['EUR', 'USD'].includes(s.waehrung) && !(s.kurs > 0)) || !Number.isFinite(s.versand ?? s.annahme)) probleme.push(`Shop ${id}: braucht waehrung (EUR, USD oder eine andere mit kurs) und versand oder annahme`);
const raenge = lies('data/raenge.json');
if (raenge[0]?.ab !== 0 || raenge.some((r, i) => !r.name || !Number.isInteger(r.ab) || (i && r.ab <= raenge[i - 1].ab))) probleme.push('Ränge: Der erste beginnt bei 0, danach muss "ab" immer größer werden.');
if (lies('data/lernstufen.json').length !== 4) probleme.push('Es müssen genau vier Lernstufen sein.');
for (const d of deckcheck) for (const t of [d.frage, d.test, d.ja, d.nein, d.tipp]) pruefeText(d, t);
if (probleme.length) {
  console.error(probleme.join('\n'));
  process.exit(1);
}
if (hinweise.length) console.log(`Hinweise:\n${hinweise.join('\n')}`);
console.log(`Alles in Ordnung: ${skills.length} Skills, ${kombos.length} Kombos, ${lexikon.length} Lexikon-Einträge, ${symptome.length} Symptome, ${ursachen.length} Ursachen und ${decks.length} Decks geprüft.`);
