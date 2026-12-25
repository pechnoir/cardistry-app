// Wiederholungsplan: Was sicher klappt, kommt seltener dran. Was hakt, kommt morgen wieder.
import { sicher } from './text.js';
import { zustand, merke, tageSeit, vorTagen } from './speicher.js';
import { text, eintragName, PFEIL } from './bausteine.js';
import { haeufigeFehler } from './fehler.js';
import { trageSkill, streiche } from './punkte.js';
import { neuImPfad } from './pfad.js';

// Tage bis zur nächsten Wiederholung. "Klappt" geht eine Stufe weiter, "Hakt noch" zurück zum Anfang.
const ABSTAENDE = [1, 2, 4, 7, 14, 30];

const stand = (id) => zustand.lernen[id];
const amUeben = (s) => ['uebe', 'kann'].includes(s?.status);
const abstandNr = (s) => s.abstand ?? (s.status === 'kann' ? 4 : s.stufe - 1);
const heute = (s) => Boolean(s?.geuebt) && tageSeit(s.geuebt) === 0;
const tageBis = (s) => (s.geuebt ? ABSTAENDE[abstandNr(s)] - tageSeit(s.geuebt) : 0);
// Wie überfällig ist etwas, gemessen an seinem Abstand? Noch nie Geübtes kommt recht weit vorne.
const dringend = (s) => (s.geuebt ? tageSeit(s.geuebt) / ABSTAENDE[abstandNr(s)] : s.status === 'uebe' ? 1.5 : 1);

export function plan(skills) {
  const aktive = skills.filter((s) => amUeben(stand(s.id)));
  const geschafft = aktive.filter((s) => heute(stand(s.id)));
  const offen = aktive.filter((s) => !heute(stand(s.id)) && tageBis(stand(s.id)) <= 0)
    .sort((a, b) => dringend(stand(b.id)) - dringend(stand(a.id)) || a.schwierigkeit - b.schwierigkeit);
  const platz = Math.max(0, zustand.ziel - geschafft.length);
  const spaeter = aktive.filter((s) => tageBis(stand(s.id)) > 0)
    .sort((a, b) => tageBis(stand(a.id)) - tageBis(stand(b.id)));
  return { heute: offen.slice(0, platz), weitere: offen.slice(platz), geschafft, spaeter };
}

const inTagen = (n) => (n <= 1 ? 'morgen' : `in ${n} Tagen`);

export function wiederDran(id) {
  const s = stand(id);
  if (!amUeben(s) || !s.geuebt) return '';
  const tage = tageBis(s);
  return tage > 0 ? `Wieder dran: ${inTagen(tage)}` : 'Heute wieder dran';
}

const vorher = new Map(); // für "Rückgängig", nur bis die App geschlossen wird
export function bewerte(id, klappt) {
  const s = stand(id);
  vorher.set(id, { stand: s, neu: trageSkill(id) });
  merke({ lernen: { ...zustand.lernen, [id]: {
    ...s, geuebt: new Date().toISOString(), abstand: klappt ? Math.min(abstandNr(s) + 1, ABSTAENDE.length - 1) : 0,
  } } });
}
export function nimmZurueck(id) {
  if (!vorher.has(id)) return;
  const { stand: alt, neu } = vorher.get(id);
  merke({ lernen: { ...zustand.lernen, [id]: alt } });
  if (neu) streiche(id);
  vorher.delete(id);
}
export const vergissVorher = (id) => vorher.delete(id);

const fehlerZeile = (id, ursachen) => {
  const u = haeufigeFehler(ursachen).find((x) => x.skill === id);
  return u ? `<a class="zeile achte" href="#/hilfe/ursache/${sicher(u.id)}"><span>Achte auf: ${text(u.name)} <small>(${u.anzahl}-mal gemerkt)</small></span>${PFEIL}</a>` : '';
};

function karte(s, ursachen) {
  const { geuebt } = stand(s.id);
  return `<li class="flaeche"><a class="zeile" href="#/skill/${sicher(s.id)}"><strong>${sicher(s.name)}</strong>${PFEIL}</a>
    <p class="neben">${geuebt ? `Zuletzt ${vorTagen(geuebt)} geübt` : 'Noch nicht als geübt eingetragen'}</p>
    ${fehlerZeile(s.id, ursachen)}
    <div class="bewerten"><button type="button" class="leise" data-hakt="${sicher(s.id)}" aria-label="${sicher(s.name)}: Hakt noch">Hakt noch</button><button type="button" class="leise gut" data-klappt="${sicher(s.id)}" aria-label="${sicher(s.name)}: Klappt">Klappt</button></div></li>`;
}

// Vorgemerktes zuerst, dann der nächste Trick im Lernpfad, sonst der leichteste.
// Alles Nötige muss dafür schon geübt werden.
function vorschlag(skills) {
  if (skills.filter((s) => stand(s.id)?.status === 'uebe').length >= Math.max(3, zustand.ziel)) return null;
  const pfad = neuImPfad();
  const platz = (s) => (pfad.includes(s.id) ? pfad.indexOf(s.id) : pfad.length);
  return skills
    .filter((s) => !amUeben(stand(s.id)) && (s.voraussetzungen ?? []).every((v) => amUeben(stand(v))))
    .sort((a, b) => (stand(b.id)?.status === 'will') - (stand(a.id)?.status === 'will')
      || platz(a) - platz(b) || a.schwierigkeit - b.schwierigkeit || b.effekt - a.effekt)[0];
}

export function planBereich({ skills, ursachen }) {
  const p = plan(skills);
  const karten = (liste) => `<ul class="karten">${liste.map((s) => karte(s, ursachen)).join('')}</ul>`;
  const neu = vorschlag(skills);
  const aktiv = p.heute.length + p.weitere.length + p.geschafft.length + p.spaeter.length;
  const naechster = p.spaeter.find((s) => !heute(stand(s.id))) ?? p.spaeter[0];
  const fertig = p.geschafft.length
    ? 'Für heute geschafft. Pausen helfen beim Lernen.'
    : `Heute ist nichts dran.${naechster ? ` ${sicher(naechster.name)} kommt ${inTagen(tageBis(stand(naechster.id)))} wieder.` : ''}`;
  return `${aktiv ? `<section><h2>Heute dran</h2>
      <p class="neben unter">Was klappt, kommt seltener. Was hakt, kommt morgen wieder.</p>
      ${p.heute.length ? karten(p.heute) : `<p class="flaeche" id="planfertig" tabindex="-1">${fertig}</p>`}
      ${p.weitere.length ? `<details class="klappe allein" data-klappe="weitere"><summary>Noch Lust? ${p.weitere.length === 1 ? '1 weiterer Skill' : `${p.weitere.length} weitere Skills`}${PFEIL}</summary><div class="klappe-inhalt">${karten(p.weitere)}</div></details>` : ''}</section>` : ''}
    ${p.geschafft.length ? `<section><h2>Heute geübt</h2><ul class="liste">${p.geschafft.map((s) => {
      const hakt = stand(s.id).abstand === 0;
      return `<li class="geschafft"><span>${sicher(s.name)}<small>${wiederDran(s.id)}</small></span>${hakt ? `<a class="leise" href="#/hilfe/skill/${sicher(s.id)}" aria-label="Fehlerhilfe für ${sicher(s.name)}">Fehlerhilfe</a>` : ''}${vorher.has(s.id)
        ? `<button type="button" class="text-knopf" data-planzurueck="${sicher(s.id)}" aria-label="${sicher(s.name)}: Eintrag rückgängig machen">Rückgängig</button>` : ''}</li>`;
    }).join('')}</ul></section>` : ''}
    ${neu ? `<section><h2>${aktiv ? 'Etwas Neues?' : 'Womit anfangen?'}</h2><ul class="liste"><li><a class="auswahl" href="#/skill/${sicher(neu.id)}"><span>${sicher(neu.name)}<small>${text(neu.kurz)}</small></span>${PFEIL}</a></li></ul></section>` : ''}`;
}

// Die Erinnerung beim Öffnen der App.
export function erinnerung(skills) {
  const { heute: dran } = plan(skills);
  if (!dran.length) return '';
  const rest = dran.length - 1;
  return `<a class="auswahl flaeche-link erinnerung" href="#/ueben"><span><strong>Heute dran</strong><small>${sicher(eintragName(dran[0].id))}${rest ? ` und ${rest} ${rest === 1 ? 'weiterer' : 'weitere'}` : ''}</small></span>${PFEIL}</a>`;
}
