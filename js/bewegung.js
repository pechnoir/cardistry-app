// Bewegte Skizzen: Die Zeichnung wird in die Seite geholt und ihre Teile laufen den Weg ab.
// Den Weg legt tools/skizzen.mjs fest: data-b = Drehpunkt und Bilder [Zeit, x, y, Winkel, Streckung, Sichtbarkeit].
const DAUER = 4200;

export const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function bilder({ c: [x, y], a = 0, f }) {
  return f.map(([offset, dx = 0, dy = 0, w = 0, s = 1, sichtbar = 1]) => ({
    offset,
    opacity: sichtbar,
    transform: `translate(${x + dx}px,${y + dy}px) rotate(${w + a}deg) scale(1,${s}) rotate(${-a}deg) translate(${-x}px,${-y}px)`,
    easing: 'ease-in-out',
  }));
}

export async function spiele(figur) {
  if (!figur || figur.querySelector('svg.laeuft')) return;
  const bild = figur.querySelector('img');
  const knopf = figur.querySelector('[data-tat^="bild:"]');
  try {
    const antwort = await fetch(bild.getAttribute('src'));
    if (!antwort.ok) throw new Error();
    const svg = document.importNode(new DOMParser().parseFromString(await antwort.text(), 'image/svg+xml').documentElement, true);
    if (svg.nodeName !== 'svg' || !figur.isConnected || figur.querySelector('svg.laeuft')) return;
    svg.setAttribute('class', 'laeuft');
    svg.setAttribute('aria-hidden', 'true');
    bild.hidden = true;
    bild.after(svg);
    for (const g of svg.querySelectorAll('[data-b]')) g.animate(bilder(JSON.parse(g.dataset.b)), { duration: DAUER, iterations: Infinity });
    // Weiches Ausblenden, bevor die Bewegung von vorne beginnt.
    svg.querySelector('g').animate([{ opacity: 0.15 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.93 }, { opacity: 0.15 }], { duration: DAUER, iterations: Infinity });
    knopf.textContent = 'Anhalten';
  } catch {
    knopf.textContent = 'Gerade nicht verfügbar';
  }
}

export function tat(was, wert, app, knopf) {
  const figur = knopf.closest('figure');
  const svg = figur.querySelector('svg.laeuft');
  if (svg) {
    svg.remove();
    figur.querySelector('img').hidden = false;
    knopf.textContent = 'Bewegung zeigen';
  } else spiele(figur);
  return false;
}
