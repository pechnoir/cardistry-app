// Ton und "Bildschirm anlassen". Übungsrunde, Schrittmodus und Showmodus benutzen beides.
import { zustand } from './speicher.js';

let ton = null;
let wach = null;
let soll = false;
let lauscht = false;

// Browser erlauben Ton erst nach einem Tipp. Deshalb beim Start-Knopf aufrufen.
export function weckeTon() {
  try {
    ton ??= new (window.AudioContext ?? window.webkitAudioContext)();
    ton.resume();
  } catch {
    ton = null;
  }
}

// toene: [[Tonhöhe, Beginn in Sekunden], ...]
export function piepe(toene, dauer = 0.2, laut = 0.25) {
  if (!zustand.ton || !ton) return;
  try {
    for (const [hoehe, wann] of toene) {
      const [o, g] = [ton.createOscillator(), ton.createGain()];
      const ab = ton.currentTime + wann;
      o.frequency.value = hoehe;
      g.gain.setValueAtTime(0.0001, ab);
      g.gain.exponentialRampToValueAtTime(laut, ab + dauer / 10);
      g.gain.exponentialRampToValueAtTime(0.0001, ab + dauer);
      o.connect(g).connect(ton.destination);
      o.start(ab);
      o.stop(ab + dauer + 0.02);
    }
  } catch {
    // Ohne Ton geht es auch.
  }
}

// Bildschirm anlassen. Nicht jeder Browser kann das.
export async function halteWach(an) {
  soll = an;
  if (an && !lauscht) {
    lauscht = true;
    document.addEventListener('visibilitychange', () => { if (!document.hidden && soll) halteWach(true); });
  }
  try {
    if (!an) {
      const alt = wach;
      wach = null;
      await alt?.release();
    } else if (!wach && !document.hidden) {
      wach = await navigator.wakeLock?.request('screen');
      wach?.addEventListener('release', () => { wach = null; });
      if (!soll) halteWach(false);
    }
  } catch {
    wach = null;
  }
}
