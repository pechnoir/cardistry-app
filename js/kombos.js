// Kombos: Skills zu Abläufen aneinanderreihen. Gespeichert wird nach jeder Änderung.
import { sicher } from './text.js';
import { zustand, merke } from './speicher.js';
import { zeitZeile, komboZeit, fehlende, verbinden, summe, dauer } from './lernzeit.js';
import { text, textMitLinks, eintragName, symbol, PFEIL, entwurf, leer, zurueck, ziel, herkunft, wertungen, sortiere, sortierung } from './bausteine.js';
import { standKurz } from './lernen.js';
import { komboHeute } from './punkte.js';
import { komboGeschafft } from './pfad.js';
import { finde as sucheIn, suchen, suchfeld, anzahl, nichts } from './suche.js';

const PLUS = symbol('<path d="M12 5v14M5 12h14"/>');
const HOCH = symbol('<path d="m6 14.5 6-6 6 6"/>');
const RUNTER = symbol('<path d="m6 9.5 6 6 6-6"/>');
const WEG = symbol('<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>');

export const finde = (id) => zustand.kombos.find((k) => k.id === id);
const speichere = (id, aenderung) =>
  merke({ kombos: zustand.kombos.map((k) => (k.id === id ? { ...k, ...aenderung } : k)) });

export function neueKombo(vorlage) {
  const id = Date.now().toString(36);
  // Eine übernommene Vorlage bringt Namen und Skills schon mit.
  let nr = zustand.kombos.length + 1;
  while (zustand.kombos.some((k) => k.name === `Kombo ${nr}`)) nr += 1;
  merke({ kombos: [...zustand.kombos, { id, name: `Kombo ${nr}`, skills: [], ...vorlage }] });
  return id;
}
export const loescheKombo = (id) => merke({ kombos: zustand.kombos.filter((k) => k.id !== id) });
export const benenne = (id, name) => speichere(id, { name });
export const fuegeHinzu = (id, skill) => speichere(id, { skills: [...finde(id).skills, skill] });
export const entferne = (id, stelle) => speichere(id, { skills: finde(id).skills.filter((_, i) => i !== stelle) });
export function verschiebe(id, stelle, richtung) {
  const skills = [...finde(id).skills];
  const [skill] = skills.splice(stelle, 1);
  skills.splice(stelle + richtung, 0, skill);
  speichere(id, { skills });
}
// Leere Kombos, die man nur aus Versehen angelegt hat, wieder entfernen.
export function raeumeAuf(id) {
  const k = finde(id);
  if (k && !k.skills.length && /^(Kombo \d+)?$/.test(k.name.trim())) loescheKombo(id);
}

const anzeigeName = (k) => sicher(k.name.trim() || 'Ohne Namen');

// Sucht den kürzesten Weg von einem Skill zum nächsten. Unterwegs sind nur
// Griffe erlaubt. Ergebnis: Liste von Übergängen, leer = passt direkt, null = fehlt.
export function findeWeg(von, nach, { skills, uebergaenge }) {
  const skill = (id) => skills.find((s) => s.id === id);
  const [a, b] = [skill(von), skill(nach)];
  if (!a || !b) return null;
  const suche = (start, zielId) => {
    const offen = [[start, []]];
    const besucht = new Set([start]);
    while (offen.length) {
      const [hier, weg] = offen.shift();
      for (const u of uebergaenge.filter((x) => x.von === hier)) {
        if (u.nach === zielId) return [...weg, u];
        if (!besucht.has(u.nach) && skill(u.nach)?.kategorie === 'fundamentals') {
          besucht.add(u.nach);
          offen.push([u.nach, [...weg, u]]);
        }
      }
    }
    return null;
  };
  if (a.ende === b.id) return []; // Der nächste "Skill" ist genau der Griff, in dem man schon ist.
  const wege = [];
  const merkeWeg = (weg) => weg && wege.push(weg);
  // Direkt vom Skill aus und vom Griff aus, in dem er endet.
  for (const start of new Set([a.id, a.ende].filter(Boolean))) {
    merkeWeg(suche(start, b.id));
  }
  // Gibt es keinen eigenen Übergang in den Skill, reicht sein Startgriff.
  if (!wege.length && b.start) {
    for (const start of new Set([a.id, a.ende].filter(Boolean))) merkeWeg(start === b.start ? [] : suche(start, b.start));
  }
  return wege.sort((x, y) => x.length - y.length)[0] ?? null;
}

function wegAnzeige(von, nach, daten) {
  const weg = findeWeg(von, nach, daten);
  if (weg?.length) {
    return `<div class="verbindung"><p class="neben">So greifst du um</p>${weg.map((u) =>
      `<a class="zeile" href="${sicher(ziel(`uebergang/${u.id}`))}"><span>${sicher(eintragName(u.von))} → ${sicher(eintragName(u.nach))}</span>${PFEIL}</a>`).join('')}
      ${weg.every((u) => u.geprueft) ? '' : entwurf()}</div>`;
  }
  if (weg) {
    const griff = daten.skills.find((s) => s.id === von).ende;
    return `<div class="verbindung"><p>Passt direkt: Du bist schon im ${textMitLinks(`[[${griff}]]`)}.</p></div>`;
  }
  const [a, b] = [von, nach].map((id) => daten.skills.find((s) => s.id === id));
  const hinweis = b?.startHinweis ?? (a?.nurVideo || b?.nurVideo ? 'Für dieses Umgreifen gibt es noch keine Anleitung. Schließe zur Sicherheit erst das Deck und starte neu aus dem [[mechanics-grip]].' : null);
  return `<div class="verbindung fehlt"><p>${hinweis ? textMitLinks(hinweis) : 'Für dieses Umgreifen fehlt noch eine Anleitung.'}</p></div>`;
}

const ablaufText = (k) => k.skills.map((s) => sicher(eintragName(s))).join(' → ');

// Eigene Kombos bekommen ihre Wertung aus den Skills, fertige haben eine eigene.
export function mitWertung(k, skills) {
  if (k.schwierigkeit) return k;
  const drin = skills.filter((s) => k.skills.includes(s.id));
  const hoechste = (feld) => Math.max(0, ...drin.map((s) => s[feld]));
  return { ...k, schwierigkeit: hoechste('schwierigkeit'), effekt: hoechste('effekt') };
}

const FUER_DICH = 'Lernzeit für dich';
const karte = (k) => `<li><a class="karte" href="#/kombos/${k.art ? 'vorlage/' : ''}${sicher(k.id)}">
    <span class="karte-kopf"><strong>${anzeigeName(k)}</strong>${k.art && !k.geprueft ? entwurf() : ''}</span>
    <span class="neben">${ablaufText(k) || 'Noch leer'}</span>${k.skills.length ? wertungen(k) + zeitZeile(komboZeit(k), FUER_DICH) : ''}</a></li>`;
const karten = (liste) => `<ul class="karten">${liste.map(karte).join('')}</ul>`;

// Für die Seite eines Skills: alle fertigen Kombos, in denen er vorkommt.
export const kombosMit = (id, vorlagen) => sortiere(vorlagen.filter((v) => v.skills.includes(id)), 'schwierigkeit', false).map((v) =>
  `<a class="zeile" href="${sicher(ziel(`kombos/vorlage/${v.id}`))}"><span>${sicher(v.name)}<small>${ablaufText(v)}</small></span>${PFEIL}</a>`).join('');

const ARTEN = [['alle', 'Alle'], ['klassiker', 'Klassiker'], ['vorschlag', 'Zum Ausprobieren']];

export function komboListe({ vorlagen, skills }) {
  const eigene = zustand.kombos.map((k) => mitWertung(k, skills));
  const reihe = (liste) => sortiere(liste, zustand.komboSortierung, zustand.komboAbsteigend, komboZeit);
  if (suchen.kombos.trim()) {
    const liste = sucheIn([...eigene, ...reihe(vorlagen)], suchen.kombos, (k) => ({ name: k.name, auch: k.skills.map(eintragName).join(' '), sonst: text(k.kurz) }));
    return liste.length ? `${anzahl(liste.length, 'Kombo', 'Kombos')}${karten(liste)}` : nichts;
  }
  return `${eigene.length ? `<section><h2>Meine Kombos</h2>${karten(eigene)}</section>`
      : `<div class="bald kompakt">${symbol('<circle cx="5.5" cy="12" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M8 11 16 7M8 13l8 4"/>')}<h2>Deine erste Kombo</h2>
        <p>Reihe Skills aneinander. Die App zeigt dir, wie du dazwischen umgreifst.</p><button type="button" class="knopf" data-neuekombo>Kombo anlegen</button></div>`}
    <section class="vorlagen"><h2>Fertige Kombos</h2>
      <div class="chips" role="group" aria-label="Art">${ARTEN.map(([id, name]) => `<button type="button" class="chip" data-komboart="${id}" aria-pressed="${zustand.komboArt === id}">${name}</button>`).join('')}</div>
      ${sortierung('kombosortierung', zustand.komboSortierung, zustand.komboAbsteigend)}
      ${karten(reihe(vorlagen.filter((v) => zustand.komboArt === 'alle' || v.art === zustand.komboArt)))}</section>`;
}

export function kombosSeite(daten) {
  return `<header class="kopf"><h1 tabindex="-1">Kombos</h1>
      <button type="button" class="rund" data-neuekombo aria-label="Neue Kombo">${PLUS}</button></header>
    ${suchfeld('kombos', 'Kombos')}
    <a class="auswahl flaeche-link wuerfel-link" href="#/wuerfel"><span><strong>Kombo-Würfel</strong><small>Lass dir eine Kombo zusammenstellen</small></span>${PFEIL}</a>
    <div id="treffer">${komboListe(daten)}</div>`;
}

export function komboSeite(k, daten, istVorlage) {
  const bekannt = (id) => daten.skills.some((s) => s.id === id);
  const kann = k.skills.filter((id) => zustand.lernen[id]?.status === 'kann').length;
  return `<article class="detail">${herkunft() ?? zurueck('#/kombos', 'Kombos')}
    <h1 tabindex="-1">${anzeigeName(k)}</h1>
    ${istVorlage ? `<p class="vorspann">${sicher(k.kurz)}</p>${k.geprueft ? '' : entwurf('Entwurf, bitte prüfen')}` : ''}
    ${k.skills.length ? `<section class="flaeche">${wertungen(mitWertung(k, daten.skills))}${komboZeitText(mitWertung(k, daten.skills))}${istVorlage ? '' : '<p class="neben wertung-text">Geschätzt: So schwer wie dein schwerster Trick, so eindrucksvoll wie dein stärkster.</p>'}</section>
    <p class="neben">${k.skills.length === 1 ? '1 Skill' : `${k.skills.length} Skills`}, davon ${kann} als „Kann ich“ markiert</p>
    <ol class="ablauf">${k.skills.map((id, i) => `<li>${i ? wegAnzeige(k.skills[i - 1], id, daten) : ''}
      ${bekannt(id) ? `<a class="auswahl flaeche-link" href="${sicher(ziel(`skill/${id}`))}"><b class="nummer">${i + 1}</b><span><strong>${sicher(eintragName(id))}</strong>${standKurz(id)}</span>${PFEIL}</a>`
        : `<p class="flaeche">${i + 1}. Dieser Skill ist nicht mehr vorhanden.</p>`}</li>`).join('')}</ol>`
      : `<section>${leer('Noch keine Skills in dieser Kombo.')}</section>`}
    ${k.skills.some(bekannt) ? `<p><a class="text-link" href="${sicher(ziel(`show/${istVorlage ? 'vorlage/' : ''}${k.id}`))}">Im Showmodus vorführen${PFEIL}</a></p>` : ''}
    <p class="aktionen">${istVorlage ? `<button type="button" class="knopf" data-vorlage="${sicher(k.id)}">Zu meinen Kombos</button><button type="button" class="leise" data-geschafft="${sicher(k.id)}" aria-pressed="${komboGeschafft(k.id)}">${komboGeschafft(k.id) ? '✓ Geschafft' : 'Geschafft'}</button>` : `${k.skills.length > 1 ? `<button type="button" class="knopf" data-kombogeuebt="${sicher(k.id)}"${komboHeute(k.id) ? ' aria-disabled="true"' : ''}>${komboHeute(k.id) ? '✓ Heute geübt' : 'Heute geübt'}</button>` : ''}<a class="leise" href="#/kombos/${sicher(k.id)}/bearbeiten">Bearbeiten</a>`}</p></article>`;
}

function komboZeitText(k) {
  const fehlen = fehlende(k.skills);
  const dazu = verbinden(k);
  const teile = [fehlen.length && `${fehlen.length === 1 ? 'Ein Skill fehlt' : `${fehlen.length} Skills samt Grundlagen fehlen`} dir noch: ${dauer(summe(fehlen))}`, dazu[1] && `Alles flüssig verbinden: ${dauer(dazu)}`].filter(Boolean);
  return `${zeitZeile(komboZeit(k), FUER_DICH)}${teile.length ? `<p class="neben zeit-text">${teile.join('<br>')}</p>` : ''}`;
}

export function hinzuListe({ skills, kategorien }) {
  const chips = (liste) => `<div class="verweise">${liste.map((s) =>
    `<button type="button" class="chip" data-hinzu="${sicher(s.id)}">${PLUS}${sicher(s.name)}</button>`).join('')}</div>`;
  if (suchen.hinzu.trim()) {
    const liste = sucheIn(skills, suchen.hinzu, (s) => ({ name: s.name, auch: kategorien.find((k) => k.id === s.kategorie)?.name }));
    return liste.length ? chips(liste) : nichts;
  }
  return kategorien.map((kat) => {
    const liste = skills.filter((s) => s.kategorie === kat.id);
    return liste.length ? `<h3>${sicher(kat.name)}</h3>${chips(liste)}` : '';
  }).join('');
}

export function komboBearbeiten(k, daten) {
  const knopf = (art, i, bild, was, aus) =>
    `<button type="button" class="klein" data-${art}="${i}" aria-label="${sicher(eintragName(k.skills[i]))} ${was}"${aus ? ' disabled' : ''}>${bild}</button>`;
  const lage = (i) => {
    const weg = findeWeg(k.skills[i - 1], k.skills[i], daten);
    return weg ? '' : '<small class="achtung">Umgreifen davor noch ohne Anleitung</small>';
  };
  return `<article class="detail" data-kombo="${sicher(k.id)}">${zurueck(`#/kombos/${k.id}`, 'Fertig')}
    <h1 tabindex="-1">Bearbeiten</h1>
    <label class="feld"><span class="neben">Name</span><input class="suche" id="komboname" type="text" maxlength="60" autocomplete="off" enterkeyhint="done" value="${sicher(k.name)}"></label>
    <section><h2>Ablauf</h2>${k.skills.length ? `<ol class="liste ordnen">${k.skills.map((id, i) =>
      `<li><span><b class="nummer">${i + 1}</b><span>${sicher(eintragName(id))}${i ? lage(i) : ''}</span></span>
        <span class="knoepfe">${knopf('hoch', i, HOCH, 'nach oben', i === 0)}${knopf('runter', i, RUNTER, 'nach unten', i === k.skills.length - 1)}${knopf('entfernen', i, WEG, 'entfernen')}</span></li>`).join('')}</ol>`
      : leer('Tippe unten auf einen Skill, um ihn hinzuzufügen.')}</section>
    <section><h2>Skill hinzufügen</h2>${suchfeld('hinzu', 'Skill')}<div id="treffer">${hinzuListe(daten)}</div></section>
    <p class="neben">Änderungen werden sofort auf diesem Gerät gespeichert.</p>
    <p class="aktionen"><a class="knopf" href="#/kombos/${sicher(k.id)}">Fertig</a><button type="button" class="leise" data-komboweg>Kombo löschen</button></p>
    <p class="nur-vorlesen" role="status" id="meldung"></p></article>`;
}

export const loeschFrage = (k) => `<header class="blatt-kopf"><h2 id="einstellungen-titel">„${anzeigeName(k)}“ löschen?</h2></header>
  <p class="neben">Das lässt sich nicht rückgängig machen. Die Skills selbst bleiben erhalten.</p>
  <p class="aktionen"><button type="button" class="knopf" data-wirklichweg="${sicher(k.id)}">Löschen</button><button type="button" class="leise" data-schliessen>Abbrechen</button></p>`;
