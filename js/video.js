// Videos in der App ansehen. Erst beim Antippen wird etwas von YouTube geladen.
import { sicher } from './text.js';
import { zustand, merke } from './speicher.js';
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
    <div class="flaeche schleife" hidden></div>
    ${videos.length > 1 ? `<ul class="liste videoliste">${videos.map((v, i) => `<li><button type="button" class="auswahl" ${daten(v)} aria-pressed="${i === 0}"><span>${sicher(v.titel)}</span>${ABSPIELEN}</button></li>`).join('')}</ul>` : ''}
    <p class="neben">Tipp: Läuft das Video, kannst du es verlangsamen und eine Stelle wiederholen lassen.</p>${skill.geprueft?.videos ? '' : entwurf('Videoauswahl: Entwurf, bitte prüfen')}</section>`;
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
  rahmen.src = `https://www.youtube-nocookie.com/embed/${video}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${Number(start) ? `&start=${Number(start)}` : ''}`;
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
  verbinde(rahmen, video, bereich.querySelector('.schleife'));
  if (knopf.closest('.videoliste')) buehne.scrollIntoView({ block: 'nearest' });
  rahmen.focus({ preventScroll: true });
}

export function spiegle(knopf) {
  const an = knopf.closest('.videos').querySelector('.buehne').classList.toggle('gespiegelt');
  knopf.setAttribute('aria-pressed', an);
}

// Schleife und Tempo. Gesteuert wird über YouTubes eigene Schnittstelle, sie lädt erst mit dem Video.
let schnittstelle = null;
let spieler = null; // { yt, id, feld, an, tempo, meldung }
let wache;

function ladeSchnittstelle() {
  schnittstelle ??= new Promise((fertig, fehler) => {
    window.onYouTubeIframeAPIReady = () => fertig(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => {
      schnittstelle = null; // beim nächsten Video noch einmal versuchen
      s.remove();
      fehler(new Error('YouTube-Schnittstelle fehlt'));
    };
    document.head.append(s);
  });
  return schnittstelle;
}

async function verbinde(rahmen, id, feld) {
  clearInterval(wache);
  spieler = null;
  feld.hidden = true;
  try {
    const YT = await ladeSchnittstelle();
    if (!rahmen.isConnected) return;
    const yt = new YT.Player(rahmen, { events: {
      onReady: () => {
        if (!rahmen.isConnected) return;
        spieler = { yt, id, feld, rahmen, an: false, tempo: 1, meldung: '' };
        feld.hidden = false;
        zeigeSchleife();
        clearInterval(wache);
        wache = setInterval(pruefeSchleife, 150);
      },
      // Liegt das Ende der Schleife ganz am Schluss, hält YouTube sonst an.
      onStateChange: (e) => {
        if (e.data === 0 && spieler?.yt === yt && spieler.an) springe();
      },
    } });
  } catch {
    // Ohne Schnittstelle läuft das Video trotzdem, nur ohne Schleife.
  }
}

const minuten = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stelle = () => ({ ...zustand.schleifen[spieler.id], ...spieler.entwurf });

function springe() {
  spieler.yt.seekTo(stelle().von, true);
  spieler.yt.playVideo();
}
function pruefeSchleife() {
  if (!spieler?.rahmen.isConnected) {
    clearInterval(wache);
    spieler = null;
    return;
  }
  const { von, bis } = stelle();
  if (spieler.an && spieler.yt.getCurrentTime() >= bis) springe();
  else if (spieler.an && spieler.yt.getCurrentTime() < von - 1.5) springe();
}

function zeigeSchleife(fokus) {
  const { von, bis } = stelle();
  const { feld, an, tempo, meldung } = spieler;
  const ganz = von !== undefined && bis !== undefined;
  feld.innerHTML = `<h3>Stelle wiederholen</h3>
    <div class="schleife-knoepfe"><button type="button" class="leise" data-tat="video:anfang">Anfang ${von === undefined ? 'setzen' : minuten(von)}</button><button type="button" class="leise" data-tat="video:ende">Ende ${bis === undefined ? 'setzen' : minuten(bis)}</button></div>
    ${ganz ? `<div class="schleife-knoepfe"><button type="button" class="leise gut" data-tat="video:an" aria-pressed="${an}">${an ? 'Schleife anhalten' : 'Schleife starten'}</button><button type="button" class="text-knopf" data-tat="video:weg">Löschen</button></div>` : ''}
    <p class="neben" role="status">${meldung || (ganz ? 'Diese Stelle ist gemerkt. Tippe auf Anfang oder Ende, um sie neu zu setzen.' : 'Lass das Video laufen und tippe am Anfang und am Ende der Stelle.')}</p>
    <h3 id="tempo-titel">Tempo</h3><div class="segment drei" role="group" aria-labelledby="tempo-titel">${[[0.25, '¼'], [0.5, '½'], [1, 'Normal']].map(([t, name]) => `<button type="button" data-tat="video:tempo:${t}" aria-pressed="${t === tempo}">${name}</button>`).join('')}</div>`;
  if (fokus) feld.querySelector(fokus)?.focus({ preventScroll: true });
}

export function tat(was, wert) {
  if (!spieler) return false;
  const jetzt = Math.round(spieler.yt.getCurrentTime() * 10) / 10;
  const { von, bis } = stelle();
  spieler.meldung = '';
  const behalte = (neu) => {
    spieler.entwurf = neu;
    const { [spieler.id]: alt, ...rest } = zustand.schleifen;
    merke({ schleifen: neu.von !== undefined && neu.bis !== undefined ? { ...rest, [spieler.id]: neu } : rest });
  };
  if (was === 'anfang') {
    const passt = bis !== undefined && bis > jetzt + 0.4;
    behalte({ von: jetzt, bis: passt ? bis : undefined });
    if (!passt) spieler.an = false;
  } else if (was === 'ende') {
    if (von === undefined) spieler.meldung = 'Setze zuerst den Anfang.';
    else if (jetzt < von + 0.5) spieler.meldung = 'Das Ende muss nach dem Anfang liegen.';
    else {
      behalte({ von, bis: jetzt });
      spieler.an = true;
      springe();
    }
  } else if (was === 'an') {
    spieler.an = !spieler.an;
    if (spieler.an) springe();
  } else if (was === 'weg') {
    behalte({});
    spieler.an = false;
  } else if (was === 'tempo') {
    spieler.tempo = Number(wert);
    spieler.yt.setPlaybackRate(spieler.tempo);
  }
  zeigeSchleife(`[data-tat="video:${was}${wert ? `:${wert}` : ''}"]`);
  return false;
}
