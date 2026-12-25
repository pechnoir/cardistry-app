// Fehlerhilfe: Symptom -> Rückfragen -> Ursache -> Übung. Die Antworten stehen
// in der Adresse (#/hilfe/symptom/cc-klemmt/0), damit "Zurück" überall funktioniert.
import { sicher } from './text.js';
import { zustand, vorTagen } from './speicher.js';
import { text, textMitLinks, skillName, PFEIL, entwurf, leer, zurueck, bildFassung } from './bausteine.js';
import { haeufigeFehler } from './fehler.js';
import { finde, suchen, suchfeld, anzahl, nichts } from './suche.js';

const pruefen = (x) => (x.geprueft ? '' : entwurf('Entwurf, bitte prüfen'));
const kopf = (titel) => `<header class="kopf"><h1 tabindex="-1">${titel}</h1></header>`;
const zeile = (ziel, inhalt, klein = '') =>
  `<li><a class="auswahl" href="${sicher(ziel)}"><span>${inhalt}${klein ? `<small>${klein}</small>` : ''}</span>${PFEIL}</a></li>`;

const wegListe = (weg) => (weg ? weg.split('-').map(Number) : []);

export function fehlerListe(ursachen) {
  const liste = haeufigeFehler(ursachen).slice(0, 5);
  if (!liste.length) return '';
  return `<section><h2>Meine häufigen Fehler</h2><ul class="liste">${liste.map((u) =>
    zeile(`#/hilfe/ursache/${u.id}`, text(u.name), `${u.skill ? `${sicher(skillName(u.skill))} · ` : ''}${u.anzahl}-mal gemerkt, zuletzt ${vorTagen(u.zuletzt)}`)).join('')}</ul></section>`;
}

function deckZeile({ deckcheck }) {
  const { deck } = zustand;
  let stand = 'Ist es verbogen, abgenutzt oder klebrig?';
  if (deck) {
    const namen = deckcheck.filter((d) => deck.befunde.includes(d.id)).map((d) => sicher(d.name.toLowerCase()));
    stand = `Zuletzt ${vorTagen(deck.datum)}: ${namen.join(', ') || 'alles in Ordnung'}`;
  }
  return `<ul class="liste">${zeile('#/hilfe/deck', 'Deck-Check', stand)}</ul>`;
}

// Auch Rückfragen und Ursachen durchsuchen: Man nennt ein Problem oft anders als die App.
const alleWorte = (knoten, ursachen) => knoten.antworten.flatMap((a) =>
  [knoten.frage, a.text, ursachen.find((u) => u.id === a.ursache)?.name, ...(a.weiter ? alleWorte(a.weiter, ursachen) : [])]).join(' ');

// Sucht in Tricks und Problemen. Ohne Suchtext bleibt die normale Startseite stehen.
export function hilfeTreffer({ skills, symptome, ursachen }) {
  if (!suchen.hilfe.trim()) return '';
  const tricks = skills.filter((s) => symptome.some((x) => x.skill === s.id)).map((s) => ({ ...s, ziel: `#/hilfe/skill/${s.id}`, klein: 'Alle Probleme bei diesem Trick' }));
  const probleme = symptome.map((s) => ({ ...s, name: text(s.name), trick: s.skill ? skillName(s.skill) : '', ziel: `#/hilfe/symptom/${s.id}`, klein: s.skill ? sicher(skillName(s.skill)) : 'Bei allen Tricks' }));
  const liste = finde([...tricks, ...probleme], suchen.hilfe, (x) => ({ name: x.name, auch: x.trick, sonst: x.trick === undefined ? '' : text(alleWorte(x.start, ursachen)) }));
  return liste.length ? `${anzahl(liste.length, 'Treffer', 'Treffer')}<ul class="liste">${liste.map((x) => zeile(x.ziel, x.trick === undefined ? sicher(x.name) : x.name, x.klein)).join('')}</ul>` : nichts;
}

function start(daten, skillId) {
  const skill = daten.skills.find((s) => s.id === skillId);
  if (skillId && !skill) return null;
  const probleme = (liste) => `<ul class="liste">${liste.map((s) => zeile(`#/hilfe/symptom/${s.id}`, text(s.name))).join('')}</ul>`;
  const allgemein = daten.symptome.filter((s) => !s.skill);
  const eigene = daten.symptome.filter((s) => skill && s.skill === skillId);
  const auswahl = daten.kategorien.map((k) => {
    const liste = daten.skills.filter((s) => s.kategorie === k.id && daten.symptome.some((x) => x.skill === s.id));
    return liste.length ? `<h3>${sicher(k.name)}</h3><ul class="liste">${liste.map((s) => zeile(`#/hilfe/skill/${s.id}`, sicher(s.name))).join('')}</ul>` : '';
  }).join('');
  return {
    titel: skill ? `Fehlerhilfe: ${skill.name}` : 'Fehlerhilfe',
    html: `${skill ? zurueck(`#/skill/${skillId}`, skill.name) : ''}${kopf('Fehlerhilfe')}${skill ? '' : `${suchfeld('hilfe', 'Problem oder Trick')}<div id="treffer">${hilfeTreffer(daten)}</div>`}<div class="abschnitte filter"${!skill && suchen.hilfe.trim() ? ' hidden' : ''}>
      ${skill
        ? `<section><h2>${sicher(skill.name)}: Was klappt nicht?</h2>${eigene.length ? probleme(eigene) : leer('Für diesen Skill gibt es noch keine eigenen Probleme.')}</section>`
        : `${fehlerListe(daten.ursachen)}<section><h2>Bei welchem Trick hakt es?</h2>${auswahl}</section>`}
      <section><h2>${skill ? 'Oder ganz allgemein' : 'Bei allen Tricks'}</h2>${probleme(allgemein)}</section>
      <section><h2>Liegt es am Deck?</h2>${deckZeile(daten)}</section>
      ${skill ? '<p><a class="text-link" href="#/hilfe">Anderen Trick wählen</a></p>' : ''}</div>`,
  };
}

function symptomSeite(daten, id, weg, gemerkt) {
  const symptom = daten.symptome.find((s) => s.id === id);
  if (!symptom) return null;
  const schritte = wegListe(weg);
  let knoten = symptom.start;
  let ursache;
  for (const i of schritte) {
    const antwort = knoten?.antworten[i];
    if (!antwort) return null;
    ursache = antwort.ursache;
    knoten = antwort.weiter;
  }
  const basis = `#/hilfe/symptom/${id}`;
  const start = symptom.skill ? `#/hilfe/skill/${symptom.skill}` : '#/hilfe';
  const vorher = schritte.length ? zurueck([basis, schritte.slice(0, -1).join('-')].filter(Boolean).join('/'), 'Vorherige Frage') : zurueck(start, symptom.skill ? `Probleme: ${skillName(symptom.skill)}` : 'Fehlerhilfe');
  if (ursache) return ursacheSeite(daten, ursache, vorher, gemerkt, symptom.skill, start);
  return {
    titel: symptom.name,
    html: `<article class="detail">${vorher}<p class="neben">${symptom.skill ? `${sicher(skillName(symptom.skill))}: ` : ''}${text(symptom.name)} · Frage ${schritte.length + 1}</p>
      <h1 class="frage" tabindex="-1">${text(knoten.frage)}</h1><ul class="liste">${knoten.antworten.map((a, i) =>
        zeile(`${basis}/${[...schritte, i].join('-')}`, text(a.text), a.hinweis && text(a.hinweis))).join('')}</ul>
      <p>${pruefen(symptom)}</p></article>`,
  };
}

function bildpaar({ richtig, falsch }, beispiel) {
  const bild = (b, art, zeichen) => {
    const { datei, klasse, unangepasst } = bildFassung(b);
    return `<figure class="${art}"><img src="${sicher(datei)}"${klasse} alt=""><figcaption><b>${zeichen}</b> ${text(b.beschreibung)}${unangepasst ? ' <em>Zeigt die Rechtshänder-Fassung.</em>' : ''}</figcaption></figure>`;
  };
  return `${beispiel ? `<p class="neben bildtitel">Am Beispiel ${sicher(skillName(beispiel))}</p>` : ''}<section class="vergleich" aria-label="Richtig und falsch im Vergleich">${bild(richtig, 'richtig', '✓ Richtig')}${bild(falsch, 'falsch', '✕ Falsch')}</section>`;
}

// skill ist bekannt, wenn man über die Fragen zu einem bestimmten Trick kam.
function ursacheSeite(daten, id, vorher, gemerkt, skill, start = '#/hilfe') {
  const u = daten.ursachen.find((x) => x.id === id);
  if (!u) return null;
  const eintrag = zustand.fehler[id];
  const trick = skill ?? eintrag?.skill;
  // Bilder, die nur zu bestimmten Tricks passen, bei anderen weglassen.
  const passt = !u.bilderFuer || !trick || u.bilderFuer.includes(trick);
  const merker = gemerkt || (vorher === null && eintrag)
    ? `<p class="neben">Gemerkt: ${eintrag.anzahl}-mal, zuletzt ${vorTagen(eintrag.zuletzt)}.</p><button type="button" class="leise" data-vergessen="${sicher(id)}">Aus meiner Liste entfernen</button>`
    : `<p class="neben">${eintrag ? `Diesen Fehler hast du schon ${eintrag.anzahl}-mal gemerkt.` : 'Merke dir den Fehler. Du findest ihn dann bei „Fehlerhilfe“ und „Üben“ wieder.'}</p><button type="button" class="knopf" data-merken="${sicher(id)}" data-skill="${sicher(skill ?? '')}">Das war mein Fehler</button>`;
  return {
    titel: u.name,
    html: `<article class="detail">${vorher ?? zurueck('#/hilfe', 'Fehlerhilfe')}
      <p class="neben">Wahrscheinliche Ursache${trick ? ` beim ${sicher(skillName(trick))}` : ''}</p><h1 class="frage" tabindex="-1">${text(u.name)}</h1>${pruefen(u)}
      <p class="vorspann">${textMitLinks(u.erklaerung)}</p>
      ${u.bilder && passt ? bildpaar(u.bilder, trick ? null : u.bilderFuer?.[0]) : ''}
      <section><h2>${id === 'pause' ? 'Das hilft jetzt' : `Übung: ${text(u.uebung.titel)}`}</h2><ol class="schritte">${u.uebung.schritte.map((s) => `<li>${textMitLinks(s)}</li>`).join('')}</ol>
        <p class="hinweis"><b>Ziel:</b> ${text(u.uebung.ziel)}</p></section>
      <section class="flaeche merker">${merker}</section>
      ${u.deck ? `<section>${deckZeile(daten)}</section>` : ''}
      ${vorher === null ? '' : `<p><a class="text-link" href="${sicher(start)}">Passt nicht? Anderes Problem wählen</a></p>`}</article>`,
  };
}

export function deckBefunde(weg, { deckcheck }) {
  return deckcheck.filter((_, i) => wegListe(weg)[i] === 1).map((d) => d.id);
}

function deckSeite(daten, weg) {
  const { deckcheck } = daten;
  const antworten = wegListe(weg);
  if (antworten.length > deckcheck.length || antworten.some((a) => a !== 0 && a !== 1)) return null;
  const vorher = antworten.length ? zurueck(['#/hilfe/deck', antworten.slice(0, -1).join('-')].filter(Boolean).join('/'), 'Vorherige Frage') : zurueck('#/hilfe', 'Fehlerhilfe');
  const d = deckcheck[antworten.length];
  if (d) {
    const antwort = (wert, name) => {
      const neu = [...antworten, wert].join('-');
      const fertig = antworten.length === deckcheck.length - 1 ? ` data-deckfertig="${neu}"` : '';
      return `<li><a class="auswahl" href="#/hilfe/deck/${neu}"${fertig}><span>${text(name)}</span>${PFEIL}</a></li>`;
    };
    return {
      titel: 'Deck-Check',
      html: `<article class="detail">${vorher}<p class="neben">Deck-Check · ${antworten.length + 1} von ${deckcheck.length}</p>
        <h1 class="frage" tabindex="-1">${text(d.frage)}</h1><p class="vorspann">${text(d.test)}</p>
        <ul class="liste">${antwort(1, d.ja)}${antwort(0, d.nein)}</ul><p>${pruefen(d)}</p></article>`,
    };
  }
  const befunde = deckcheck.filter((x) => deckBefunde(weg, daten).includes(x.id));
  return {
    titel: 'Deck-Check: Ergebnis',
    html: `<article class="detail">${vorher}<h1 class="frage" tabindex="-1">${befunde.length ? 'Dein Deck bremst dich' : 'Dein Deck ist in Ordnung'}</h1>
      ${befunde.map((x) => `<section class="flaeche"><h2>${sicher(x.name)}</h2><p>${text(x.tipp)}</p>${pruefen(x)}</section>`).join('')
        || leer('Dann liegt es wahrscheinlich an der Technik. Suche dein Problem in der Fehlerhilfe.')}
      <p><a class="knopf" href="#/hilfe">Zur Fehlerhilfe</a></p></article>`,
  };
}

export function hilfe([art, id, weg], daten, gemerkt) {
  if (!art) return start(daten);
  if (art === 'skill') return start(daten, id);
  if (art === 'symptom') return symptomSeite(daten, id, weg, gemerkt);
  if (art === 'ursache') return ursacheSeite(daten, id, null, gemerkt);
  if (art === 'deck') return deckSeite(daten, id);
  return null;
}
