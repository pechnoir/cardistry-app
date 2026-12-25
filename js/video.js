// Videos in der App ansehen. Erst beim Antippen wird etwas von YouTube geladen.
import { sicher } from './text.js';
import { symbol, entwurf } from './bausteine.js';

const ABSPIELEN = symbol('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>');

// Erkennt youtube.com/watch?v=..., youtu.be/..., /shorts/... und eine Startzeit wie &t=312.
export function videoVon(adresse) {
  let url;
  try {
    url = new URL(adresse);
  } catch {
    return null;
  }
  const seite = url.hostname.replace(/^(www|m)\./, '');
  const id = seite === 'youtu.be' ? url.pathname.slice(1)
    : ['youtube.com', 'youtube-nocookie.com'].includes(seite) ? url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1] : null;
  if (!/^[\w-]{11}$/.test(id ?? '')) return null;
  return { id, start: parseInt(url.searchParams.get('t') ?? url.searchParams.get('start'), 10) || 0 };
}

const beiYoutube = ({ id, start }) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}` : ''}`;

export function videoBereich(skill) {
  const videos = (skill.tutorials ?? []).map((t) => ({ ...videoVon(t.url), titel: t.titel })).filter((v) => v.id);
  if (!videos.length) return '';
  const [erstes] = videos;
  const daten = (v) => `data-video="${v.id}" data-start="${v.start}" data-titel="${sicher(v.titel)}"`;
  return `<section class="videos"><h2>Video</h2>
    <div class="buehne"><button type="button" class="vorhang" ${daten(erstes)}><span class="spielknopf">${ABSPIELEN}</span><b>${sicher(erstes.titel)}</b><small>Antippen lädt das Video von YouTube</small></button></div>
    <p class="nur-vorlesen" role="status"></p>
    <div class="video-leiste"><button type="button" class="leise" data-spiegeln aria-pressed="false" hidden>Spiegeln</button><a class="text-link" data-beiyoutube href="${sicher(beiYoutube(erstes))}" target="_blank" rel="noopener">Bei YouTube öffnen</a></div>
    ${videos.length > 1 ? `<ul class="liste videoliste">${videos.map((v, i) => `<li><button type="button" class="auswahl" ${daten(v)} aria-pressed="${i === 0}"><span>${sicher(v.titel)}</span>${ABSPIELEN}</button></li>`).join('')}</ul>` : ''}
    <p class="neben">Tipp: Über das Zahnrad im Video kannst du es langsamer abspielen.</p>${skill.geprueft?.videos ? '' : entwurf('Videoauswahl: Entwurf, bitte prüfen')}</section>`;
}

export function spieleAb(knopf) {
  const bereich = knopf.closest('.videos');
  const { video, start, titel } = knopf.dataset;
  const buehne = bereich.querySelector('.buehne');
  const melde = (t) => { bereich.querySelector('[role=status]').textContent = t; };
  bereich.querySelector('[data-beiyoutube]').href = beiYoutube({ id: video, start: Number(start) });
  for (const b of bereich.querySelectorAll('.videoliste button')) b.setAttribute('aria-pressed', b.dataset.video === video);
  if (!navigator.onLine) {
    buehne.innerHTML = `<button type="button" class="vorhang" data-video="${sicher(video)}" data-start="${sicher(start)}" data-titel="${sicher(titel)}"><b>Du bist offline</b><small>Für Videos brauchst du Internet. Antippen versucht es noch einmal.</small></button>`;
    melde('Du bist offline. Für Videos brauchst du Internet.');
    return;
  }
  const rahmen = document.createElement('iframe');
  rahmen.src = `https://www.youtube-nocookie.com/embed/${video}?autoplay=1&playsinline=1&rel=0${Number(start) ? `&start=${Number(start)}` : ''}`;
  rahmen.title = titel;
  rahmen.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  rahmen.allowFullscreen = true;
  rahmen.referrerPolicy = 'strict-origin-when-cross-origin'; // Ohne Herkunft verweigert YouTube das Abspielen.
  buehne.replaceChildren(rahmen);
  buehne.classList.remove('gespiegelt');
  const spiegel = bereich.querySelector('[data-spiegeln]');
  spiegel.hidden = false;
  spiegel.setAttribute('aria-pressed', 'false');
  melde(`Video geöffnet: ${titel}`);
  if (knopf.closest('.videoliste')) buehne.scrollIntoView({ block: 'nearest' });
  rahmen.focus({ preventScroll: true });
}

export function spiegle(knopf) {
  const an = knopf.closest('.videos').querySelector('.buehne').classList.toggle('gespiegelt');
  knopf.setAttribute('aria-pressed', an);
}
