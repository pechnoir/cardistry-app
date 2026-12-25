// Fortschritt als Datei sichern und wieder laden.
import { zustand, merke, bereinige, vorTagen } from './speicher.js';
import { sicher } from './text.js';

let geladen = null; // geprüfte Sicherung, die auf die Bestätigung wartet

export async function sichere() {
  const datum = new Date();
  const tag = `${datum.getFullYear()}-${String(datum.getMonth() + 1).padStart(2, '0')}-${String(datum.getDate()).padStart(2, '0')}`;
  const inhalt = JSON.stringify({ app: 'cardistry', version: 1, datum: datum.toISOString(), daten: zustand }, null, 2);
  const datei = new File([inhalt], `cardistry-sicherung-${tag}.json`, { type: 'application/json' });
  // Am Handy das Teilen-Menü ("In Dateien sichern"), sonst ein normaler Download.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei] });
      merke({ gesichert: datum.toISOString() });
      return true;
    } catch (fehler) {
      if (fehler.name === 'AbortError') return false;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(datei);
  link.download = datei.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  merke({ gesichert: datum.toISOString() });
  return true;
}

export async function pruefe(datei) {
  geladen = null;
  if (datei.size > 2_000_000) throw new Error('Die Datei ist zu groß für eine Sicherung.');
  let roh;
  try {
    roh = JSON.parse(await datei.text());
  } catch {
    throw new Error('Die Datei lässt sich nicht lesen.');
  }
  if (roh?.app !== 'cardistry' || typeof roh.daten !== 'object' || !roh.daten) throw new Error('Das ist keine Sicherung dieser App.');
  if (roh.version !== 1) throw new Error('Diese Sicherung stammt aus einer neueren Fassung der App.');
  geladen = { datum: Number.isNaN(Date.parse(roh.datum)) ? null : roh.datum, daten: bereinige(roh.daten) };
}

export function uebernimm() {
  if (geladen) merke(geladen.daten);
  geladen = null;
}

const zahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const umfang = (d) => `${zahl(Object.values(d.lernen).filter((s) => s.status).length, 'Skill', 'Skills')} mit Lernstand, ${zahl(d.kombos.length, 'Kombo', 'Kombos')}, ${zahl(Object.keys(d.fehler).length, 'gemerkter Fehler', 'gemerkte Fehler')}`;

export const ladeFrage = () => `<header class="blatt-kopf"><h2 id="einstellungen-titel">Sicherung laden?</h2></header>
  <p><b>In der Datei${geladen.datum ? ` (${vorTagen(geladen.datum)} gesichert)` : ''}:</b><br>${umfang(geladen.daten)}</p>
  <p class="unter"><b>Auf diesem Gerät:</b><br>${umfang(zustand)}</p>
  <p class="neben unter">Der Stand auf diesem Gerät wird komplett ersetzt.</p>
  <p class="aktionen"><button type="button" class="knopf" data-uebernehmen>Ersetzen</button><button type="button" class="leise" data-schliessen>Abbrechen</button></p>`;

export const sicherungBereich = (meldung = '') => `<section class="flaeche"><b>Sicherung</b>
  <p class="neben">Speichere deinen Fortschritt als Datei, zum Beispiel vor einem Handywechsel. ${zustand.gesichert ? `Zuletzt ${vorTagen(zustand.gesichert)}.` : 'Noch nie gesichert.'}</p>
  <p class="aktionen"><button type="button" class="leise" data-sichern>Fortschritt sichern</button><label class="leise dateiwahl">Sicherung laden<input type="file" id="sicherungsdatei" accept=".json,application/json"></label></p>
  <p class="neben" role="status">${sicher(meldung)}</p></section>`;
