// Nach links oder rechts wischen, um zwischen den Tabs zu wechseln.
// Nur auf den Startseiten der Tabs. Die Ränder gehören der Zurück-Geste des Handys.
const RAND = 24;

export function wischen(inhalt, { nachbar, gehe }) {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let start = null;
  let gewischt = 0;
  const seitlich = (el) => {
    for (let e = el; e && e !== inhalt; e = e.parentElement) {
      if (e.matches('input, textarea, iframe')) return true;
      if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
    }
    return false;
  };
  const verschiebe = (px, sanft) => {
    inhalt.style.transition = sanft ? 'transform .2s ease-out' : '';
    inhalt.style.transform = px && !ruhig.matches ? `translateX(${px}px)` : '';
  };
  const schluss = () => {
    start = null;
    document.documentElement.classList.remove('wischt');
  };
  inhalt.addEventListener('touchstart', (e) => {
    if (start?.waagerecht) verschiebe(0);
    schluss();
    const t = e.touches[0];
    if (e.touches.length > 1 || t.clientX < RAND || t.clientX > innerWidth - RAND || seitlich(e.target) || (!nachbar(1) && !nachbar(-1))) return;
    start = { x: t.clientX, y: t.clientY, zeit: e.timeStamp, dx: 0 };
  }, { passive: true });
  inhalt.addEventListener('touchmove', (e) => {
    if (!start) return;
    if (e.touches.length > 1) {
      verschiebe(0);
      schluss();
      return;
    }
    const [dx, dy] = [e.touches[0].clientX - start.x, e.touches[0].clientY - start.y];
    if (!start.waagerecht) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) {
        start = null;
        return;
      }
      start.waagerecht = true;
      document.documentElement.classList.add('wischt');
    }
    start.dx = dx;
    verschiebe(nachbar(dx < 0 ? 1 : -1) ? dx : dx * 0.2);
  }, { passive: true });
  inhalt.addEventListener('touchend', (e) => {
    if (!start?.waagerecht) {
      start = null;
      return;
    }
    const { dx, zeit } = start;
    const richtung = dx < 0 ? 1 : -1;
    const tempo = Math.abs(dx) / Math.max(1, e.timeStamp - zeit);
    const ziel = nachbar(richtung);
    gewischt = Date.now();
    schluss();
    if (ziel && (Math.abs(dx) > Math.min(110, innerWidth * 0.28) || (tempo > 0.4 && Math.abs(dx) > 35))) {
      verschiebe(0);
      gehe(ziel, richtung);
    } else verschiebe(0, true);
  });
  inhalt.addEventListener('touchcancel', () => {
    if (start?.waagerecht) verschiebe(0, true);
    schluss();
  });
  // Nach dem Wischen soll nichts unter dem Finger ausgelöst werden.
  inhalt.addEventListener('click', (e) => {
    if (Date.now() - gewischt > 80) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
}
