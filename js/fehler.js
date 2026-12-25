// Merkt sich häufige Fehler und den letzten Deck-Check.
import { zustand, merke } from './speicher.js';

const jetzt = () => new Date().toISOString();

export function merkeFehler(id, skill) {
  const anzahl = (zustand.fehler[id]?.anzahl ?? 0) + 1;
  merke({ fehler: { ...zustand.fehler, [id]: { anzahl, zuletzt: jetzt(), skill: skill || undefined } } });
}

export function vergissFehler(id) {
  const { [id]: _, ...rest } = zustand.fehler;
  merke({ fehler: rest });
}

export function haeufigeFehler(ursachen) {
  return ursachen.filter((u) => zustand.fehler[u.id])
    .map((u) => ({ ...u, ...zustand.fehler[u.id] }))
    .sort((a, b) => b.anzahl - a.anzahl || b.zuletzt.localeCompare(a.zuletzt));
}

export function merkeDeck(befunde) {
  merke({ deck: { datum: jetzt(), befunde } });
}
