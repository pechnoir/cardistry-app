// Lernpfad: Etappen aus wenigen Tricks mit einer Kombo als Abschluss. Nichts ist gesperrt.
import { sicher } from './text.js';
import { zustand } from './speicher.js';
import { eintragName, entwurf, ziel, zurueck, symbol, PFEIL } from './bausteine.js';
import { standKurz } from './lernen.js';
import { summe, verbinden, dauer } from './lernzeit.js';

const HAKEN = symbol('<path d="m5.5 12.5 4 4 9-9.5"/>');
const STERN = symbol('<path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>');

let pfade = [];
export const setzePfade = (neu) => { pfade = neu; };

const status = (id) => zustand.lernen[id]?.status;
export const komboGeschafft = (id) => zustand.geschafft.includes(id);
const aktuell = () => pfade.find((p) => p.id === zustand.pfad) ?? pfade[0];
const offen = (e) => e.skills.filter((id) => status(id) !== 'kann');
const fertig = (e) => !offen(e).length && komboGeschafft(e.kombo);

export const fertigeEtappen = () => (aktuell()?.etappen ?? []).filter(fertig).length;
// Erste Etappe, in der noch etwas fehlt. -1, wenn alles geschafft ist.
const stelle = () => aktuell().etappen.findIndex((e) => !fertig(e));
export const pfadKombo = () => aktuell()?.etappen[stelle()]?.kombo;
// Tricks, die im Pfad als Nächstes kommen und noch nicht geübt werden.
export const neuImPfad = () => (aktuell()?.etappen ?? []).flatMap((e) => e.skills).filter((id) => !['uebe', 'kann'].includes(status(id)));

const anteil = (e) => (e.skills.length - offen(e).length + Number(komboGeschafft(e.kombo))) / (e.skills.length + 1);

export function pfadKarte() {
  const p = aktuell();
  const i = stelle();
  const e = p.etappen[i];
  const naechster = e && (offen(e)[0] ? eintragName(offen(e)[0]) : 'Abschluss-Kombo');
  return `<a class="flaeche pfad-karte" href="#/pfad"><span class="profil-kopf"><span class="kreis${e ? '' : ' voll'}">${e ? i + 1 : HAKEN}</span><span><strong>Lernpfad</strong><small>${e ? `${sicher(e.name)} · Als Nächstes: ${sicher(naechster)}` : 'Alle Etappen geschafft'}</small></span>${PFEIL}</span>
    <span class="fortschritt" aria-hidden="true"><i style="width:${(e ? anteil(e) : 1) * 100}%"></i></span></a>`;
}

export function pfadSeite({ vorlagen }) {
  const p = aktuell();
  const hier = stelle();
  const zeile = (pfad, kreis, name, klein, da) => `<li><a class="auswahl" href="${sicher(ziel(pfad))}"><span class="kreis${da ? ' voll' : ''}">${da ? `${HAKEN}<span class="nur-vorlesen">Geschafft: </span>` : kreis}</span><span class="breit">${name}<small>${klein}</small></span>${PFEIL}</a></li>`;
  return `${zurueck('#/ueben', 'Üben')}<header class="kopf"><h1 tabindex="-1">Lernpfad</h1></header>
    <div class="chips" role="group" aria-label="Richtung">${pfade.map((x) => `<button type="button" class="chip" data-pfad="${sicher(x.id)}" aria-pressed="${x === p}">${sicher(x.name)}</button>`).join('')}</div>
    <p class="pfad-text">${sicher(p.kurz)}</p>
    <p class="neben">${fertigeEtappen()} von ${p.etappen.length} Etappen geschafft. Nichts ist gesperrt, du kannst jederzeit springen.</p>
    ${p.geprueft ? '' : entwurf('Reihenfolge: Entwurf, bitte prüfen')}
    <div class="etappen">${p.etappen.map((e, i) => {
      const kann = e.skills.length - offen(e).length;
      const jetzt = i === hier;
      const kombo = vorlagen.find((v) => v.id === e.kombo);
      const [a, b] = summe(offen(e));
      const [c, d] = kombo && !komboGeschafft(kombo.id) ? verbinden(kombo) : [0, 0];
      return `<details class="klappe allein${jetzt ? ' jetzt' : ''}" data-klappe="etappe-${sicher(p.id)}-${i}"${jetzt ? ' open' : ''}><summary><span class="kreis${fertig(e) ? ' voll' : ''}">${fertig(e) ? HAKEN : i + 1}</span><span class="breit">${sicher(e.name)}<small>${fertig(e) ? 'Geschafft' : `${jetzt ? 'Du bist hier · ' : ''}${kann} von ${e.skills.length} Tricks<br>Noch ${dauer([a + c, b + d])}`}</small></span>${PFEIL}</summary>
        <ul>${e.skills.map((id, n) => zeile(`skill/${id}`, n + 1, sicher(eintragName(id)), standKurz(id).replace('· ', '') || 'Noch nicht angefangen', status(id) === 'kann')).join('')}
        ${kombo ? zeile(`kombos/vorlage/${kombo.id}`, STERN, `Abschluss: ${sicher(kombo.name)}`, kombo.skills.map((s) => sicher(eintragName(s))).join(' → '), komboGeschafft(kombo.id)) : ''}</ul></details>`;
    }).join('')}</div>
    <p class="neben">Ein Trick zählt, wenn du ihn auf „Kann ich“ stellst. Die Kombo zählt, wenn du auf ihrer Seite „Geschafft“ antippst.</p>`;
}
