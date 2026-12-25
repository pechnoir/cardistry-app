// Profil: Rang, Punkte, gelernte Skills und persönliche Einstellungen.
import { sicher } from './text.js';
import { zustand, merke, FARBEN, SYMBOLE } from './speicher.js';
import { symbol, PFEIL, leer, zurueck } from './bausteine.js';
import { punkte, rang, serie, besteSerie, tagebuchTag } from './punkte.js';
import { sicherungBereich } from './sicherung.js';

const FARBNAMEN = { orange: 'Orange', gelb: 'Gelb', gruen: 'Grün', blau: 'Blau', lila: 'Lila', rosa: 'Rosa' };
const SYMBOLNAMEN = { '♠': 'Pik', '♥': 'Herz', '♦': 'Karo', '♣': 'Kreuz', '★': 'Stern', '∞': 'Unendlich' };
const HAKEN = symbol('<path d="m5.5 12.5 4 4 9-9.5"/>');
const SCHLOSS = symbol('<rect x="6" y="11" width="12" height="8.5" rx="2"/><path d="M8.5 11V8.5a3.5 3.5 0 0 1 7 0V11"/>');

export const zahl = (n) => n.toLocaleString('de-DE');
export function setzeFarbe() {
  document.documentElement.style.setProperty('--orange', FARBEN[zustand.profil.farbe] ?? FARBEN.orange);
}
export function setzeProfil(aenderung) {
  merke({ profil: { ...zustand.profil, ...aenderung } });
  setzeFarbe();
}

export const zeichen = (klasse = '') => `<span class="zeichen ${klasse}" aria-hidden="true">${sicher(zustand.profil.symbol)}\uFE0E</span>`;

function leiste() {
  const summe = punkte();
  const r = rang(summe);
  const text = r.naechster ? `Noch ${zahl(r.fehlen)} bis ${sicher(r.naechster.name)}` : 'Höchster Rang erreicht';
  return `<div class="xp" role="progressbar" aria-label="Fortschritt bis zum nächsten Rang" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(r.anteil * 100)}"><i style="width:${r.anteil * 100}%"></i></div>
    <p class="xp-text"><b>${zahl(summe)} Punkte</b><span>${text}</span></p>`;
}

// Kleine Fassung für den Tab "Üben".
export function profilKarte() {
  return `<a class="flaeche profil-karte" href="#/profil"><span class="profil-kopf">${zeichen()}<span><strong>${sicher(zustand.profil.name || 'Mein Profil')}</strong><small>${sicher(rang().name)}</small></span>${PFEIL}</span>${leiste()}</a>`;
}

function abzeichen(skills, kategorien) {
  const kann = skills.filter((s) => zustand.lernen[s.id]?.status === 'kann');
  const eintraege = Object.values(zustand.tagebuch ?? {});
  const geuebt = new Set(eintraege.flatMap(Object.keys));
  const beste = besteSerie();
  return [
    ['Erste Runde', 'Einmal geübt', eintraege.length, 1],
    ['Dranbleiben', '3 Tage in Folge geübt', beste, 3],
    ['Eine Woche', '7 Tage in Folge geübt', beste, 7],
    ['Erster Trick', 'Einen Skill auf „Kann ich“', kann.length, 1],
    ['Kleines Repertoire', '10 Skills auf „Kann ich“', kann.length, 10],
    ['Großes Repertoire', '25 Skills auf „Kann ich“', kann.length, 25],
    ['Allrounder', 'Aus jeder Kategorie einen Skill können', new Set(kann.map((s) => s.kategorie)).size, kategorien.length],
    ['Luftikus', 'Drei Würfe geübt', skills.filter((s) => s.kategorie === 'wuerfe' && geuebt.has(s.id)).length, 3],
    ['Im Fluss', 'Eine eigene Kombo geübt', [...geuebt].filter((id) => id.startsWith('kombo-')).length, 1],
    ['Mutprobe', 'Einen Skill mit Schwierigkeit 5 können', kann.filter((s) => s.schwierigkeit === 5).length, 1],
  ].map(([name, wofuer, stand, noetig]) => ({ name, wofuer, stand: Math.min(stand, noetig), noetig, da: stand >= noetig }));
}

const ZAHLWORT = (n, eins, viele) => `<b>${zahl(n)}</b><small>${n === 1 ? eins : viele}</small>`;

export function profilSeite({ skills, kategorien }, sicherungsMeldung) {
  const r = rang();
  const kann = skills.filter((s) => zustand.lernen[s.id]?.status === 'kann');
  const lieblinge = skills.filter((s) => zustand.favoriten.includes(s.id));
  const liste = abzeichen(skills, kategorien);
  const tage = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return { name: n ? d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '') : 'Heute', lang: n ? d.toLocaleDateString('de-DE', { weekday: 'long' }) : 'Heute', da: tagebuchTag(n) };
  });
  const chips = (l) => `<div class="verweise">${l.map((s) => `<a class="chip" href="#/skill/${sicher(s.id)}/von/profil">${sicher(s.name)}</a>`).join('')}</div>`;
  return `${zurueck('#/ueben', 'Üben')}<header class="kopf"><h1 tabindex="-1">Profil</h1><button type="button" class="text-knopf" data-anpassen>Anpassen</button></header>
    <div class="abschnitte profil">
    <section class="flaeche"><div class="profil-kopf">${zeichen('gross')}<div><strong>${sicher(zustand.profil.name || 'Mein Profil')}</strong><small>${sicher(r.name)} · Rang ${r.nr} von ${r.von}</small></div></div>${leiste()}</section>
    <section class="kennzahlen">${[ZAHLWORT(kann.length, 'Skill gelernt', 'Skills gelernt'), ZAHLWORT(serie(), 'Tag in Folge', 'Tage in Folge'), ZAHLWORT(Object.keys(zustand.tagebuch ?? {}).length, 'Übungstag', 'Übungstage')].map((z) => `<div class="flaeche">${z}</div>`).join('')}</section>
    <section><h2>Letzte 7 Tage</h2><ul class="woche flaeche">${tage.map((t) => `<li${t.da ? ' class="da"' : ''}><i aria-hidden="true">${t.da ? HAKEN : ''}</i><span aria-hidden="true">${t.name}</span><span class="nur-vorlesen">${t.lang}: ${t.da ? 'geübt' : 'nicht geübt'}</span></li>`).join('')}</ul></section>
    <section><h2>Gelernte Skills</h2>${kann.length ? '' : leer('Sobald du einen Skill auf „Kann ich“ stellst, erscheint er hier.')}
      ${kategorien.map((k) => {
        const alle = skills.filter((s) => s.kategorie === k.id);
        const davon = kann.filter((s) => s.kategorie === k.id);
        return `<div class="flaeche bereich"><p><strong>${sicher(k.name)}</strong><span class="neben">${davon.length} von ${alle.length}</span></p><div class="fortschritt" aria-hidden="true"><i style="width:${alle.length ? (davon.length / alle.length) * 100 : 0}%"></i></div>${davon.length ? chips(davon) : ''}</div>`;
      }).join('')}</section>
    ${lieblinge.length ? `<section><h2>Favoriten</h2>${chips(lieblinge)}</section>` : ''}
    <section><h2>Abzeichen</h2><p class="neben unter">${liste.filter((a) => a.da).length} von ${liste.length} geschafft</p><ul class="abzeichen">${liste.map((a) =>
      `<li class="flaeche${a.da ? ' da' : ''}"><i aria-hidden="true">${a.da ? HAKEN : SCHLOSS}</i><b>${a.name}</b><small>${a.wofuer}</small><small>${a.da ? 'Geschafft' : `${a.stand} von ${a.noetig}`}</small></li>`).join('')}</ul></section>
    <details class="klappe allein" data-klappe="punkte"><summary>So bekommst du Punkte${PFEIL}</summary><div class="klappe-inhalt"><ul class="punkte-liste">
      <li><b>15 bis 35</b> für jeden geübten Skill, einmal pro Tag. Schwere bringen mehr.</li><li><b>20 bis 100</b> für jeden Skill auf „Kann ich“. Stellst du ihn zurück, gehen diese Punkte wieder weg.</li><li><b>20 bis 60</b> für eine geübte eigene Kombo, einmal pro Tag.</li></ul>
      <p class="neben">Es zählt, dass du übst. Ob es klappt oder noch hakt, macht keinen Unterschied.</p></div></details>
    ${sicherungBereich(sicherungsMeldung)}</div>`;
}

export function profilBlatt() {
  const { name, symbol: gewaehlt, farbe } = zustand.profil;
  const wahl = (art, werte, aktiv, inhalt, namen) => `<div class="wahl" role="group" aria-label="${art === 'symbol' ? 'Symbol' : 'Farbe'}">${werte.map((w) =>
    `<button type="button" data-${art}="${w}" aria-pressed="${w === aktiv}" aria-label="${namen[w]}">${inhalt(w)}</button>`).join('')}</div>`;
  return `<header class="blatt-kopf"><h2 id="einstellungen-titel">Profil anpassen</h2><button type="button" class="text-knopf" data-schliessen>Fertig</button></header>
    <label class="feld"><span class="neben">Name</span><input class="suche" id="profilname" type="text" maxlength="30" autocomplete="off" enterkeyhint="done" placeholder="Wie heißt du?" value="${sicher(name)}"></label>
    <h3>Symbol</h3>${wahl('symbol', SYMBOLE, gewaehlt, (w) => `${w}\uFE0E`, SYMBOLNAMEN)}
    <h3>Farbe der App</h3>${wahl('farbe', Object.keys(FARBEN), farbe, (w) => `<i style="background:${FARBEN[w]}"></i>`, FARBNAMEN)}
    <h3 id="ziel-titel">Tagesziel</h3><div class="ziel" role="group" aria-labelledby="ziel-titel"><button type="button" class="klein" data-ziel="-1" aria-label="Weniger"${zustand.ziel <= 1 ? ' disabled' : ''}>−</button><span role="status"><b>${zustand.ziel}</b> ${zustand.ziel === 1 ? 'Skill' : 'Skills'} pro Tag</span><button type="button" class="klein" data-ziel="1" aria-label="Mehr"${zustand.ziel >= 8 ? ' disabled' : ''}>+</button></div>
    <p class="neben">Dein Profil bleibt nur auf diesem Gerät.</p>`;
}
