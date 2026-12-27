// Zeichnet die Deckbilder: node tools/decks.mjs
// Eigene, vereinfachte Zeichnungen. Es sind keine Fotos und keine Nachbildungen der echten Kunst.
import fs from 'node:fs';

const ordner = new URL('../media/decks/', import.meta.url);
const [B, H, X, Y] = [200, 280, 100, 140];
const r = (z) => Math.round(z * 10) / 10;
let zahl = 1;
const zufall = () => { zahl = (zahl * 16807) % 2147483647; return zahl / 2147483647; };
const zw = (a, b) => a + zufall() * (b - a);
const p = (rad, grad, x = X, y = Y) => `${r(x + rad * Math.cos(grad * Math.PI / 180))} ${r(y + rad * Math.sin(grad * Math.PI / 180))}`;
const reihe = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const flaeche = (f) => `<path fill="${f}" d="M0 0h${B}v${H}H0z"/>`;
const kreis = (rad, f, x = X, y = Y, mehr = '') => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${f}"${mehr}/>`;
const ring = (rad, f, b, mehr = '') => kreis(rad, 'none', X, Y, ` stroke="${f}" stroke-width="${b}"${mehr}`);
const linie = (d, f, b, mehr = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${b}"${mehr}/>`;
const viel = (d, f, mehr = '') => `<path d="${d}" fill="${f}"${mehr}/>`;
// Weicher Fleck. Farbverläufe bekommen je Bild eine eigene Nummer.
let verlaeufe = [];
const verlauf = (stufen, art = 'radial', mehr = '') => {
  const id = `v${verlaeufe.length}`;
  verlaeufe.push(`<${art}Gradient id="${id}"${mehr}>${stufen.map(([wo, f, o = 1]) => `<stop offset="${wo}" stop-color="${f}"${o < 1 ? ` stop-opacity="${o}"` : ''}/>`).join('')}</${art}Gradient>`);
  return `url(#${id})`;
};
const fleck = (f, x, y, rad, o = 0.8) => kreis(rad, verlauf([[0, f, o], [1, f, 0]]), x, y);
const rahmen = (f, b = 12) => `<path fill="${f}" fill-rule="evenodd" d="M0 0h${B}v${H}H0zM${b + 5} ${b}h${B - 2 * b - 10}a5 5 0 0 1 5 5v${H - 2 * b - 10}a5 5 0 0 1-5 5h-${B - 2 * b - 10}a5 5 0 0 1-5-5v-${H - 2 * b - 10}a5 5 0 0 1 5-5z"/>`;
const spiegel = (inhalt) => `${inhalt}<g transform="rotate(180 ${X} ${Y})">${inhalt}</g>`;
const drehe = (n, inhalt) => reihe(n, (i) => `<g transform="rotate(${r(i * 360 / n)} ${X} ${Y})">${inhalt}</g>`);

const M = {
  // Weltraumnebel, auf Wunsch mit dunklem Loch oder heller Sonne in der Mitte
  nebel: (grund, farben, mitte) => flaeche(grund) + reihe(14, (i) => fleck(farben[i % farben.length], zw(0, B), zw(0, H), zw(40, 90), 0.65))
    + reihe(60, () => kreis(zw(0.4, 1.3), '#fff', zw(0, B), zw(0, H), ` opacity="${r(zw(0.3, 1))}"`))
    + (mitte === 'loch' ? kreis(74, verlauf([[0, '#000'], [0.5, '#000'], [0.62, farben[0], 0.9], [1, farben[0], 0]])) + ring(38, '#fff', 1.4, ' opacity=".85"') : '')
    + (mitte === 'sonne' ? kreis(80, verlauf([[0, '#fff6c8'], [0.35, '#ffb52e'], [0.55, '#ff5a00'], [0.6, '#c22a00', 0.6], [1, '#400', 0]])) : ''),
  // Spiralarme, die in die Mitte laufen
  strudel: (grund, farben, arme, drehung, loch, breit = 1) => flaeche(grund) + reihe(arme, (i) => {
    const a = i * 360 / arme;
    const w = 180 / arme * breit;
    const aussen = [];
    const innen = [];
    for (let k = 0; k <= 16; k += 1) {
      const rad = 4 + (k / 16) ** 1.25 * 176;
      const g = a + drehung * (1 - k / 16) ** 1.3;
      aussen.push(p(rad, g - w / 2));
      innen.unshift(p(rad, g + w / 2));
    }
    return viel(`M${aussen.join('L')}L${innen.join('L')}z`, farben[i % farben.length]);
  }) + (loch ? kreis(loch, '#000') : ''),
  // Verzerrtes Gitter, das in ein Loch stürzt
  loch: (hell, dunkel) => {
    let s = flaeche(hell);
    const radien = Array.from({ length: 13 }, (_, i) => 20 * 1.2 ** i);
    for (let i = 0; i < 12; i += 1) for (let k = 0; k < 24; k += 2) {
      const a = (k + (i % 2)) * 15 + i * 6;
      s += viel(`M${p(radien[i], a)}L${p(radien[i + 1], a + 6)}L${p(radien[i + 1], a + 21)}L${p(radien[i], a + 15)}z`, dunkel);
    }
    return s + kreis(22, dunkel);
  },
  ringe: (farben, breit, versatz = 0) => {
    let s = flaeche(farben[0]);
    const n = Math.ceil(176 / breit);
    for (let i = n; i > 0; i -= 1) s += kreis(i * breit, farben[i % farben.length], X + versatz * Math.cos(i * 0.7) * i / n * 10, Y + versatz * Math.sin(i * 0.7) * i / n * 10);
    return s;
  },
  wellen: (grund, farben, zahlen, hoch, b, schraeg = 0) => flaeche(grund) + `<g transform="rotate(${schraeg} ${X} ${Y})">${reihe(zahlen, (i) => {
    const y = -60 + i * (H + 120) / zahlen;
    let d = `M-60 ${r(y)}`;
    for (let x = -60; x < 260; x += 40) d += `q10 ${r(-hoch * Math.cos((i / zahlen) * 6.3 + x))} 20 0t20 0`;
    return linie(d, farben[i % farben.length], b);
  })}</g>`,
  schach: (farben, n, dreh = 0) => {
    const g = B / n;
    let s = flaeche(farben[0]);
    for (let y = 0; y < H / g; y += 1) for (let x = 0; x < n; x += 1) if ((x + y) % 2) s += viel(`M${r(x * g)} ${r(y * g)}h${r(g)}v${r(g)}h${r(-g)}z`, farben[1 + ((x + y * 2 + dreh) % (farben.length - 1))]);
    return s;
  },
  hahnentritt: (a, b) => {
    let s = flaeche(a);
    for (let y = 0; y < 12; y += 1) for (let x = 0; x < 8; x += 1) s += viel(`M${x * 25} ${y * 25}h12.5l12.5-12.5v12.5h-6l-6.500 6.500v6h-6.500l-6 6v-6z`, b);
    return s;
  },
  // Fliesen aus Blütenblättern
  fliesen: (grund, a, b, g = 40) => {
    let s = flaeche(grund);
    for (let y = 0; y <= H / g; y += 1) for (let x = 0; x <= B / g; x += 1) {
      const [mx, my] = [x * g, y * g];
      s += viel(reihe(4, (i) => `M${mx} ${my}Q${p(g * 0.42, i * 90 + 15, mx, my)} ${p(g * 0.68, i * 90 + 45, mx, my)}Q${p(g * 0.42, i * 90 + 75, mx, my)} ${mx} ${my}`), a) + kreis(g * 0.1, b, mx, my) + kreis(g * 0.16, 'none', mx + g / 2, my + g / 2, ` stroke="${b}" stroke-width="1.6"`);
    }
    return s;
  },
  rauten: (grund, a, g = 14, b = 1.6) => flaeche(grund) + linie(reihe(Math.ceil((B + H) / g), (i) => `M${i * g} 0L${i * g - H} ${H}M${i * g - H} 0L${i * g} ${H}`), a, b),
  // Klassischer Kartenrücken: Ornament, oben und unten gleich
  klassik: (grund, a, mitte = 26) => {
    const blatt = (x, y, g, d) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${g})">${linie('M0 0c12-22 34-14 28 2s-22 8-16-2M0 0c-12-22-34-14-28 2s22 8 16-2M0 4v18M0 22c8-10 20-6 16 4M0 22c-8-10-20-6-16 4', a, 2.6, ' stroke-linecap="round"')}${kreis(3.4, a, 0, 0)}</g>`;
    return flaeche(grund) + spiegel(blatt(X, 46, 1.3, 0) + blatt(48, 84, 1, -40) + blatt(152, 84, 1, 40) + blatt(X, 104, 0.8, 180) + blatt(40, 130, 0.7, 90))
      + kreis(mitte, grund) + ring(mitte, a, 3) + ring(mitte - 6, a, 1.4) + drehe(8, viel(`M${X} ${Y - 3}q5-7 0-${mitte - 10}q-5 ${mitte - 17} 0 ${mitte - 10}`, a));
  },
  // Kreisornament aus Blütenblättern
  mandala: (grund, farben, n = 12) => flaeche(grund) + [150, 118, 88, 60, 34].map((rad, i) => `<g transform="rotate(${i * 180 / n} ${X} ${Y})">${drehe(n, viel(`M${X} ${Y}Q${p(rad * 0.62, -90 - 220 / n)} ${p(rad, -90)}Q${p(rad * 0.62, -90 + 220 / n)} ${X} ${Y}`, farben[i % farben.length], ` stroke="${grund}" stroke-width="1.4"`))}</g>`).join('') + kreis(8, farben[1 % farben.length]),
  // Splitter um die Mitte, gespiegelt wie im Kaleidoskop
  splitter: (farben, n = 8, stufen = 6) => {
    const mitten = [...Array(stufen + 1)].map((_, i) => (i ? 14 + i * 170 / stufen * zw(0.85, 1.05) : 0));
    const keil = [...Array(stufen)].map((_, i) => {
      const [a, b, w] = [mitten[i], mitten[i + 1], 180 / n];
      const m = zw(0.3, 0.7) * w;
      const f = () => farben[Math.floor(zufall() * farben.length)];
      return viel(`M${p(a, 0)}L${p(b, 0)}L${p((a + b) / 2, m)}z`, f()) + viel(`M${p(b, 0)}L${p(b, w)}L${p((a + b) / 2, m)}z`, f()) + viel(`M${p(b, w)}L${p(a, w)}L${p((a + b) / 2, m)}z`, f()) + viel(`M${p(a, 0)}L${p(a, w)}L${p((a + b) / 2, m)}z`, f());
    }).join('');
    return flaeche(farben[0]) + drehe(n, `${keil}<g transform="matrix(1 0 0 -1 0 ${H})">${keil}</g>`);
  },
  // Freie Vielecke, spiegelbildlich
  vielecke: (farben, n = 7) => {
    const m = Math.ceil(n * 0.75);
    const punkte = [...Array(m + 1)].map((_, y) => [...Array(n + 1)].map((__, x) => [(x + (x && x < n ? zw(-0.32, 0.32) : 0)) * B / n, y === m ? Y : (y + (y ? zw(-0.32, 0.32) : 0)) * Y / m]));
    // Die Mittellinie ist gerade und beide Hälften passen zusammen.
    const f = () => farben[Math.floor(zufall() * farben.length)];
    const o = (a, b, c) => viel(`M${[a, b, c].map((q) => q.map(r).join(' ')).join('L')}z`, f());
    let s = '';
    for (let y = 0; y < m; y += 1) for (let x = 0; x < n; x += 1) s += o(punkte[y][x], punkte[y][x + 1], punkte[y + 1][x]) + o(punkte[y][x + 1], punkte[y + 1][x + 1], punkte[y + 1][x]);
    return flaeche(farben[0]) + spiegel(s);
  },
  orbit: (grund, a, ringfarbe, mitte, art = 'bahn') => flaeche(grund)
    + (art === 'berg' ? spiegel(viel(`M0 60L30 34L52 58L84 20L112 56L140 30L168 60L200 36V${Y}H0z`, a, ' opacity=".55"') + viel(`M0 92L40 62L70 94L104 56L146 96L176 70L200 90V${Y}H0z`, a)) : '')
    + (art === 'wirbel' ? spiegel(reihe(9, (i) => linie(`M-10 ${i * 16 - 4}c50 ${zw(-34, 34).toFixed(0)} 60 ${zw(-34, 34).toFixed(0)} 110 0s70 ${zw(-30, 30).toFixed(0)} 110 0`, Array.isArray(a) ? a[i % a.length] : a, r(zw(5, 14)), ' opacity=".8"'))) : '')
    + (art === 'bahn' ? [58, 78, 100, 124, 150].map((w, i) => ring(w, a, 1.4, ` opacity="${r(1 - i * 0.14)}"`) + kreis(3.4 - i * 0.3, a, ...p(w, i * 77 + 20).split(' ').map(Number))).join('') : '')
    + kreis(40, mitte) + ring(40, ringfarbe, 9),
  // Echtes Loch: Die Mitte bleibt leer
  ausgestanzt: () => {
    const f = verlauf([[0, '#ffd27a'], [0.3, '#ff7a1a'], [0.42, '#5b1608'], [0.7, '#120608'], [1, '#050507']], 'radial', ` gradientUnits="userSpaceOnUse" cx="${X}" cy="${Y}" r="170"`);
    return `<path fill="${f}" fill-rule="evenodd" d="M0 0h${B}v${H}H0zM${X - 40} ${Y}a40 40 0 1 0 80 0a40 40 0 1 0-80 0"/>` + ring(43, '#ffe9b8', 3) + ring(56, '#ff9a3c', 1.2, ' opacity=".7"') + ring(72, '#ff7a1a', 1, ' opacity=".45"');
  },
  windrad: (farben, n = 8, mitte = 10) => flaeche(farben[0]) + drehe(n, viel(`M${X} ${Y}L${p(190, -90)}L${p(190, -90 + 200 / n)}z`, farben[1]) + viel(`M${X} ${Y}L${p(100, -90 + 200 / n)}L${p(150, -90 + 360 / n)}z`, farben[2 % farben.length]) + viel(`M${p(44, -90)}L${p(100, -90 + 90 / n)}L${p(60, -90 + 300 / n)}z`, farben[3 % farben.length])) + kreis(mitte + 5, farben[0]) + kreis(mitte, farben[1]),
  // Einfarbig mit einem senkrechten Strich
  strich: (grund, a, muster = '') => flaeche(grund) + muster + viel(`M${X - 9} 88q9-10 18 0v104q-9 10-18 0z`, a) + kreis(5, grund),
  glatt: (grund, rand, mitte = '') => flaeche(grund) + mitte + (rand ? rahmen(rand, 14) : ''),
  holo: (dunkel, muster = '') => {
    const f = verlauf(['#ff5f8f', '#ffb84d', '#f7ff6a', '#5dffa9', '#55c8ff', '#a874ff', '#ff5f8f', '#ffb84d', '#7dffd0', '#8a8cff'].map((c, i) => [r(i / 9), c]), 'linear', ' x1="0" y1="0" x2="1" y2="1"');
    return flaeche(dunkel ? '#0b0b12' : '#fff') + `<path fill="${f}" opacity="${dunkel ? 0.8 : 0.95}" d="M0 0h${B}v${H}H0z"/>` + muster + viel('M20 0h36L-40 220v-70zM150 0h20L-10 330v-40zM200 60v36L70 280H50z', '#fff', ' opacity=".28"');
  },
  // Fließende Farbe
  marmor: (farben) => flaeche(farben[0]) + reihe(16, (i) => {
    const y = -20 + i * 20;
    const [a, b, c] = [zw(-70, 70), zw(-70, 70), zw(-50, 50)].map(Math.round);
    return viel(`M-10 ${y}C50 ${y + a} 80 ${y + b} 120 ${y + c}S190 ${y - a} 210 ${y}V${y + 30}C160 ${y + 30 + b} 110 ${y + 30 - a} 80 ${y + 26 + c}S10 ${y + 40 + a} -10 ${y + 24}z`, farben[(i + 1) % farben.length], ' opacity=".85"');
  }),
  waben: (grund, a) => {
    let s = flaeche(grund);
    for (let y = -1; y < 13; y += 1) for (let x = 0; x < 9; x += 1) {
      const [mx, my] = [x * 26 + (y % 2 ? 13 : 0), y * 22.5];
      const o = Math.max(0.15, 1 - Math.hypot(mx - X, my - Y) / 170);
      s += viel(`M${[0, 1, 2, 3, 4, 5].map((i) => p(12.5, i * 60 + 30, mx, my)).join('L')}z`, a, ` opacity="${r(o)}"`);
    }
    return s;
  },
  spritzer: (grund, farben, n = 70) => flaeche(grund) + reihe(n, (i) => kreis(zw(1, 6), farben[i % farben.length], zw(0, B), zw(0, H))) + reihe(14, (i) => linie(`M${r(zw(0, B))} ${r(zw(0, H))}q${r(zw(-80, 80))} ${r(zw(-60, 60))} ${r(zw(-60, 60))} ${r(zw(-80, 80))}t${r(zw(-60, 60))} ${r(zw(-40, 40))}`, farben[i % farben.length], r(zw(1, 4)), ' stroke-linecap="round"')),
  streifen: (farben, b = 14, grad = 45) => flaeche(farben[0]) + `<g transform="rotate(${grad} ${X} ${Y})">${reihe(Math.ceil(360 / b), (i) => viel(`M-90 ${-40 + i * b}h380v${b}h-380z`, farben[i % farben.length]))}</g>`,
  strahlen: (farben, n = 28) => flaeche(farben[0]) + reihe(n, (i) => viel(`M${X} ${Y}L${p(190, i * 360 / n)}L${p(190, (i + 1) * 360 / n)}z`, farben[i % farben.length])),
  punkte: (grund, a) => {
    let s = flaeche(grund);
    for (let y = 0; y < 20; y += 1) for (let x = 0; x < 14; x += 1) s += kreis(1.4 + 4.4 * Math.abs(Math.sin(x * 0.45) * Math.cos(y * 0.32)), a, 7 + x * 14.3, 7 + y * 14);
    return s;
  },
  labyrinth: (grund, a) => {
    let d = '';
    for (let y = 0; y < 14; y += 1) for (let x = 0; x < 10; x += 1) d += zufall() < 0.5 ? `M${x * 20} ${y * 20}l20 20` : `M${x * 20 + 20} ${y * 20}l-20 20`;
    return flaeche(grund) + linie(d, a, 6, ' stroke-linecap="round"');
  },
  wuerfel: (a, b, c, g = 20) => {
    let s = flaeche(a);
    const h = g * 0.866;
    for (let y = -1; y < H / (g * 1.5) + 1; y += 1) for (let x = 0; x < B / (2 * h) + 1; x += 1) {
      const [mx, my] = [x * 2 * h + (y % 2 ? h : 0), y * g * 1.5];
      s += viel(`M${r(mx)} ${r(my)}l${r(h)} ${-g / 2}v${g}l${r(-h)} ${g / 2}z`, b) + viel(`M${r(mx)} ${r(my)}l${r(-h)} ${-g / 2}v${g}l${r(h)} ${g / 2}z`, c);
    }
    return s;
  },
};

const wirr = (farben) => reihe(26, (i) => linie(`M${r(zw(-20, 200))} ${r(zw(-20, 270))}q20-26 40 0t-6 34`, farben[i % farben.length], 5, ' stroke-linecap="round"'));
const auge = kreis(20, '#fff') + kreis(11, '#1f6fd0') + kreis(5, '#000');
const W = '#f7f5f0';
const D = {
  'bicycle-rider-back': () => M.klassik('#c1272d', W) + rahmen(W),
  'tally-ho-circle': () => M.klassik('#1f4f9c', W, 40) + rahmen(W),
  'bee-standard': () => M.rauten('#1f4f9c', W, 12, 3),
  'bicycle-stargazer': () => M.nebel('#050a1c', ['#2f7dff', '#123a8f', '#6ec6ff'], 'loch'),
  'stargazer-201': () => M.nebel('#22062e', ['#d6246e', '#7a2bd0', '#ff6a9a']),
  'stargazer-202': () => M.nebel('#1c0a03', ['#ff8a1f', '#c23c00', '#ffd166'], 'loch'),
  'stargazer-204': () => M.nebel('#160a2c', ['#e6e04a', '#7a3bd8', '#4fd08a', '#b04be0']),
  'stargazer-sunspot': () => M.nebel('#0a0302', ['#5a1500', '#2a0800'], 'sonne'),
  'bicycle-stellar': () => M.nebel('#060912', ['#0f2a55', '#2b0f4a']) + spiegel(kreis(16, '#ff4fa0', 52, 58) + kreis(9, '#4fe3d0', 144, 40) + kreis(12, '#ffd24a', 150, 102) + linie('M26 68q26 6 52-20', '#ffd24a', 3)) + kreis(26, '#5b7bff') + ring(36, '#4fe3d0', 3) + rahmen('#c9a24a', 7),
  'bicycle-nyx': () => M.mandala('#071332', ['#1d4f9e', '#3f86d8', '#0f2f6b', '#8cc0f0'], 10),
  'bicycle-neon-cardistry': () => M.wuerfel('#07130c', '#0d2a18', '#39ff88', 22),
  'bicycle-psychedelic': () => M.wellen('#ff2f8e', ['#ffd400', '#00c2b8', '#7a2bff', '#ff6a00', '#ff2f8e'], 26, 60, 13, 12),
  'starlight-black-hole': () => M.strudel('#120733', ['#5b2fd0', '#2a63e8', '#a45cff', '#1b2a80'], 16, 150, 34) + reihe(40, () => kreis(zw(0.5, 1.5), '#fff', zw(0, B), zw(0, H))) + ring(35, '#d9c6ff', 2),
  'bicycle-charming': () => M.schach(['#c1272d', '#7d0f14', '#f1b9b0'], 9) + ring(60, W, 2) + rahmen(W),
  hypnosis: () => M.ringe(['#fff', '#c8102e', '#fff', '#111'], 9, 1),
  kaleidoscope: () => M.splitter(['#1d63c9', '#7fc4ff', '#ffffff', '#0b2f73', '#bfe4ff'], 6),
  'orbit-v3': () => M.orbit('#5b3a86', '#cbb4e6', W, '#5b3a86'),
  'orbit-v4': () => M.orbit('#0d0d10', '#e8e8ea', W, '#0d0d10'),
  'orbit-v5': () => M.orbit('#8fc3e8', '#3f7fb5', W, '#8fc3e8', 'berg'),
  'orbit-v6': () => M.orbit('#0f3b2c', '#5fa287', W, '#0f3b2c'),
  'orbit-v7': () => M.orbit('#2a1b45', '#59407f', W, '#ff8fb8', 'berg'),
  'orbit-v8': () => M.orbit('#f07a1c', '#3a3a3e', W, '#f07a1c', 'berg'),
  'orbit-v9': () => M.orbit('#0f8f94', ['#7fe0d6', '#0a5c73', '#e6fff8', '#26b3b0'], W, '#0a4a5c', 'wirbel') + rahmen(W, 10),
  'orbit-v9-parallel': () => M.orbit('#5a0d12', ['#a3161e', '#2a0508', '#d6473f', '#7c1016'], '#1a0507', '#0a0506', 'wirbel'),
  'orbit-black-hole': () => M.ausgestanzt() + '<rect x="1" y="1" width="198" height="278" rx="12" fill="none" stroke="#6b3a1c" stroke-width="2"/>',
  'orbit-chroma-key': () => M.orbit('#00b140', '#00d850', W, '#00b140', 'bahn'),
  'orbit-squintz': () => M.orbit('#4a1a7a', ['#ff3f6e', '#8d3bd8', '#ff8a3c', '#c22bd0'], '#ffe14a', '#c4224f', 'wirbel'),
  'virtuoso-p1': () => M.windrad(['#f4f4f4', '#141416', '#8a8a90', '#c8c8cc']),
  'virtuoso-ss15': () => M.windrad(['#eceef0', '#e0383e', '#2d6bb4', '#a9b0b8'], 6),
  'virtuoso-ss16': () => M.windrad(['#ffffff', '#ffd21f', '#17171a', '#e8e8e8'], 6),
  'virtuoso-fw17': () => M.windrad(['#17191a', '#14523f', '#6f7a78', '#2f8a68'], 7),
  'virtuoso-open-court': () => M.windrad(['#ffffff', '#1f8a5b', '#a8d8c0', '#0f4f36'], 5),
  'fontaine-blue': () => M.strich('#2455a4', W),
  'fontaine-carrots-v2': () => M.strich('#d9331f', W, reihe(26, (i) => `<g transform="translate(${14 + (i % 5) * 43 + (Math.floor(i / 5) % 2) * 18} ${22 + Math.floor(i / 5) * 48}) rotate(35)">${viel('M-5-9h10l-5 24z', '#ff9a3c')}${linie('M0-9v-7M-3-9l-3-5M3-9l3-5', '#2f7a3a', 2)}</g>`)),
  'fontaine-chinatown': () => M.strich('#ffd21f', '#17171a', spiegel(kreis(24, '#17171a', 46, 50) + kreis(3, '#ffd21f', 38, 44) + kreis(3, '#ffd21f', 54, 44) + linie('M34 54q12 14 24 0', '#ffd21f', 3))),
  'fontaine-chocolate': () => M.strich('#5a3523', '#e8d2b8'),
  'fontaine-holo': () => M.holo(false, viel(`M${X - 9} 88q9-10 18 0v104q-9 10-18 0z`, '#fff')),
  'fontaine-spiral-holo': () => M.schach(['#111', '#f4f4f4'], 4) + reihe(24, (i) => { const [x, y] = [25 + (i % 4) * 50, 25 + Math.floor(i / 4) * 50]; return linie(`M${x} ${y}q9-9 13 2t-14 15t-20-17t21-22`, (i + Math.floor(i / 4)) % 2 ? '#111' : '#8fdcff', 4); }),
  'fontaine-pink-panther': () => M.strich('#f58fb6', W),
  'fontaine-good-company': () => M.strich('#f2701d', W, M.wellen('#f2701d', ['#ffa15c'], 14, 20, 2)),
  'noc-pro-2021': () => M.glatt('#16161a', W, kreis(5, '#3c3c42')),
  'noc-v3-blue': () => M.glatt('#2b62b8', W),
  'noc-original': () => M.glatt('#1f4b94', W, spiegel(kreis(4, W, 30, 30))),
  'noc-cardistry-con': () => { let s = flaeche('#c6e03a'); for (let i = 0; i < 260; i += 1) s += viel(`M${Math.floor(zufall() * 20) * 10} ${Math.floor(zufall() * 28) * 10}h10v10h-10z`, ['#7fb51e', '#f2ee4c', '#3f8a2a'][i % 3]); return s; },
  'fort-noc': () => M.glatt(verlauf([[0, '#8a6414'], [0.4, '#f3d37a'], [0.6, '#d5a53a'], [1, '#7a5610']], 'linear', ' x1="0" y1="0" x2="1" y2="1"'), W, spiegel(linie('M40 60h120M40 74h120', '#7a5610', 2))),
  'smoke-mirrors-v8': () => M.klassik('#1f6b45', W, 48) + rahmen(W),
  'smoke-mirrors-v9': () => M.klassik('#5b2f8e', W, 48) + rahmen(W),
  'smoke-mirrors-private': () => M.streifen(['#caa24a', '#b38a34'], 7, 0) + kreis(48, '#caa24a') + ring(48, '#6b4c12', 3) + ring(38, '#6b4c12', 1.5) + rahmen(W),
  'demon-vengeance': () => flaeche('#0c0a0a') + spiegel(viel('M100 130C70 110 60 60 16 40c10 20 6 32 0 46c18-2 26 6 30 20c12-6 22 0 28 14c8-4 18 0 26 10z', '#c99a3a') + viel('M100 130C130 110 140 60 184 40c-10 20-6 32 0 46c-18-2-26 6-30 20c-12-6-22 0-28 14c-8-4-18 0-26 10z', '#c99a3a')) + kreis(14, '#a11616') + rahmen('#c99a3a', 6),
  'cosmo-voyager': () => M.nebel('#07080d', ['#1a2036']) + spiegel(linie('M100 100V30M100 30l-22 34v30M100 30l22 34v30M30 30h30l14 20M170 30h-30l-14 20M24 80h36M176 80h-36', '#d9b45a', 2.6)) + ring(34, '#d9b45a', 3) + ring(24, '#d9b45a', 1.4) + kreis(9, '#d9b45a') + rahmen('#d9b45a', 5),
  trident: () => M.strahlen(['#1a1210', '#d9601a'], 36) + kreis(50, '#1a1210') + ring(50, '#f2b45a', 3) + linie('M100 178V106M82 112v14q0 14 18 14t18-14v-14M94 114l6-10 6 10M77 118l5-9 5 9M113 118l5-9 5 9', '#f2b45a', 4, ' stroke-linejoin="round"'),
  'classic-sword': () => M.strahlen(['#0c1518', '#1f9aa0'], 36) + kreis(50, '#0c1518') + ring(50, '#bfeff0', 3) + viel('M94 104l6-10 6 10v52h-12z', '#bfeff0') + linie('M80 158h40M100 158v24', '#bfeff0', 5),
  'anyone-black-dot': () => M.glatt('#c9cbce', '', kreis(30, '#0b0b0d')),
  'anyone-multicolor': () => M.schach(['#fff', '#ff4b3e', '#2f7bff', '#ffc928', '#22a861', '#f07ab8'], 8),
  'anyone-bomb': () => M.glatt('#e9e9e6', '', spiegel(kreis(24, '#d9291c', 54, 62) + linie('M68 44q8-14 20-6', '#17171a', 4) + viel('M88 28l4 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1z', '#ffb52e') + kreis(5, '#fff', 46, 54))),
  'anyone-houndstooth': () => M.hahnentritt('#f6f6f4', '#111'),
  offworld: () => flaeche('#f6f8f8') + spiegel(viel('M0 40h70l30 40H0zM200 0v60l-50 26-20-40z', '#23b8b5') + viel('M0 96h54l20 26H0z', '#0f6f78') + kreis(16, '#ff7a4a', 150, 108)) + ring(18, '#0f6f78', 6),
  glisk: () => flaeche('#07293f') + drehe(6, viel(`M${X} ${Y}L${p(170, 0)}L${p(170, 30)}z`, '#27b8d6') + viel(`M${p(50, 0)}L${p(170, 30)}L${p(90, 45)}z`, '#1467a8') + viel(`M${p(30, 10)}L${p(80, 30)}L${p(40, 55)}z`, '#ffe066') + viel(`M${p(90, 5)}L${p(130, 20)}L${p(110, 34)}z`, '#d8fbff')),
  'scene-dealersgrip': () => flaeche('#f7f5f2') + spiegel(reihe(18, (i) => linie(`M${r(zw(0, 190))} ${r(zw(0, 130))}q${r(zw(-30, 30))} ${r(zw(-30, 30))} ${r(zw(-20, 30))} ${r(zw(-10, 30))}`, ['#ff3d8b', '#ff8fc0', '#5a3bd0', '#17171a', '#ffb52e'][i % 5], r(zw(3, 9)), ' stroke-linecap="round"'))),
  'jerrys-nugget-original': () => M.rauten('#1f4b94', '#4f7cc4', 10, 1) + M_schild('#1f4b94', W) + rahmen(W),
  'jerrys-vintage-steel': () => M.rauten('#6f7a84', '#98a3ad', 10, 1) + M_schild('#6f7a84', W) + rahmen(W),
  'jerrys-purple': () => M.rauten('#5b2f8e', '#8a60bd', 10, 1) + M_schild('#5b2f8e', W) + rahmen(W),
  'black-hole-riffle': () => M.loch('#fff', '#0a0a0a'),
  soundboard: () => flaeche('#a81f24') + spiegel(viel('M30 34h140v62H30z', '#2a0d0e') + kreis(18, W, 66, 65) + kreis(18, W, 134, 65) + kreis(7, '#a81f24', 66, 65) + kreis(7, '#a81f24', 134, 65) + reihe(12, (i) => viel(`M${36 + i * 11} 124v${-6 - Math.round(zufall() * 14)}h6V124z`, '#f1b34a'))) + rahmen(W),
  'babylon-riffle': () => M.klassik('#9d1b26', '#f0c978', 34) + spiegel(viel('M60 40h12v-14h10v14h10v-22h16v22h10v-14h10v14h12v16H60z', '#f0c978')) + rahmen('#f0c978', 6),
  'sinful-silver': () => M.mandala('#08080a', ['#5c6068', '#c9ced6', '#34373d', '#8f959e'], 16) + rahmen('#c9ced6', 5),
  hypnotik: () => M.strudel('#fff', ['#0a0a0a'], 14, 210, 0),
  'le-cercle': () => flaeche('#0f2350') + [18, 34, 50, 66, 82].map((w) => ring(w, '#d5b56a', 2)).join('') + drehe(12, linie(`M${X} ${Y - 18}V${Y - 82}`, '#4f70b8', 1.4)) + rahmen('#d5b56a', 6),
  waves: () => M.wellen('#0a0a0c', ['#f4f4f4'], 34, 34, 4),
  'royal-vortex': () => M.strudel('#0d0a04', ['#e3b94f', '#8a6414'], 18, 170, 10, 0.9),
  oblique: () => flaeche('#fbfaf6') + `<g transform="rotate(-18 ${X} ${Y})">${wirr(['#ff3d6e', '#00b5d8', '#ffc928', '#4a2bd0', '#17171a'])}${viel('M20 60l60-20 10 40-60 20zM120 170l50-30 14 44-50 20z', '#ff3d6e')}${kreis(24, '#ffc928', 140, 70)}</g>`,
  'fluid-art-blue': () => M.marmor(['#0f4fae', '#eaf4ff', '#3f8fe0', '#0a2f73', '#bfe0ff']) + kreis(20, '#0a2f73') + ring(24, '#eaf4ff', 4),
  'rainbow-holo': () => M.holo(false),
  'venus-onyx': () => M.holo(true, viel(`M0 0h${B}v${H}H0z`, '#08080c', ' opacity=".62"') + spiegel(linie('M100 120c-40-10-60-50-30-80s60 0 30 30M100 120c40-10 60-50 30-80M30 120c10-20 30-20 40-6M170 120c-10-20-30-20-40-6', '#dfe6ff', 2.4))) + rahmen('#9fa6c4', 6),
  'mirage-v3': () => [[X, 100], [X, 180]].reduce((s, [x, y]) => s + reihe(9, (i) => kreis(10 + i * 12, 'none', x, y, ' stroke="#8a8a92" stroke-width="1.6"')), flaeche('#0c0c0e')) + rahmen('#1c1c20', 8),
  'mirage-v2': () => [[80, 120], [120, 160]].reduce((s, [x, y]) => s + reihe(10, (i) => kreis(8 + i * 12, 'none', x, y, ' stroke="#e6b8b0" stroke-width="2"')), flaeche('#6a1426')) + rahmen(W),
  wonder: () => M.strudel('#17171a', ['#ffd21f', '#e0383e', '#2d6bd8', '#ffffff'], 24, 110, 0, 0.95) + auge,
  'broken-borders': () => M.streifen(['#111', '#ffd21f'], 22, 45) + viel('M14 14h80l-20 30H14zM110 14h76v70l-30-20zM14 120l40 20-10 60H14zM186 130v60l-36-10zM30 266l20-40h70l-14 40zM186 266h-50l30-50h20z', W),
  'jaspas-eggplant': () => M.glatt('#3d1f4d', '', spiegel(kreis(5, '#b48fd0', 32, 34)) + linie('M82 140a18 18 0 1 1 36 0v24', '#b48fd0', 6)),
  'school-of-cardistry-v3': () => M.ringe(['#0f8f7a', '#b8f0c8', '#23b88f', '#eafff2'], 11, 1.4),
  'school-of-cardistry-v4': () => M.strudel('#5b2fae', ['#ff9a2e', '#8d5be0', '#ffc46b', '#3d1a86'], 12, 260, 0),
  'cardistry-con-2019': () => flaeche('#12744a') + `<g transform="rotate(-30 ${X} ${Y})">${reihe(20, (i) => viel(`M${-60 + (i % 2) * 16} ${-40 + i * 19}${reihe(8, () => 'h26v9h14v-9')}v12${reihe(8, () => 'h-14v9h-26v-9')}z`, '#d9f5df'))}</g>`,
  'materia-deep-sea': () => M.wellen('#062b46', ['#0f5f86', '#1c8aa8', '#0a4466'], 12, 44, 16, -20),
  derive: () => M.wellen('#f8f4ef', ['#e0483a', '#2f5fae'], 17, 40, 5),
  selflesshands: () => flaeche('#ff6a1f') + spiegel(viel('M30 130V80q0-8 8-8t8 8V46q0-8 8-8t8 8v24V36q0-8 8-8t8 8v34V46q0-8 8-8t8 8v54q12-22 20-14t-8 30l-14 24z', '#1fb8b0')),
  'lost-deer': () => flaeche('#f3f7f2') + drehe(6, linie(`M${X} ${Y - 8}q30-26 20-60t24-60M${X + 20} ${Y - 60}q22 4 34-14M${X + 20} ${Y - 86}q-20-6-22-26`, '#1f7a4f', 6, ' stroke-linecap="round"')) + ring(8, '#1f7a4f', 5),
  'art-of-cardistry': () => M.vielecke(['#e0244e', '#ff7a5c', '#ffb0a0', '#a3185e', '#ff4f7a', '#6a1a6e'], 7),
  'love-dream': () => M.strudel('#ffe3ef', ['#ff3f8e', '#ff9ec6', '#c4226a'], 15, 220, 0) + viel('M100 150q-16-12-10-20 6-6 10 2 4-8 10-2 6 8-10 20z', '#fff'),
  'modern-times': () => M.splitter(['#17171a', '#e0382e', '#ffc928', '#1f9a5b', '#ff8a1f', '#f7efd8'], 4, 7),
  psychonauts: () => M.wellen('#b3201c', ['#ff8a1f', '#1f8a4a', '#ffd21f', '#e0382e'], 22, 80, 11, 35) + drehe(6, linie(`M${X} ${Y}c30-20 10-50 36-60`, '#ffe9b0', 8, ' stroke-linecap="round"')),
  'illusion-optique': () => M.labyrinth('#1a1b1f', '#c9ced6'),
  varius: () => M.fliesen('#3d1f63', '#b9a6d6', '#e8e4f0', 40),
  'prism-dusk': () => M.strahlen(['#14255e', '#2f63c9', '#ff8a3c', '#ffc46b', '#5a2f8e'], 40) + kreis(12, '#fff1d6'),
  vertigo: () => M.nebel('#f0541e', ['#f0541e']).replace(/<circle.*$/s, '') + reihe(24, (i) => `<ellipse cx="${X}" cy="${Y}" rx="82" ry="26" fill="none" stroke="#fff4e6" stroke-width="1.4" transform="rotate(${i * 7.5} ${X} ${Y})"/>`),
  'ace-fultons': () => M.rauten('#0e0e11', '#34343a', 16, 1.2) + kreis(44, '#0e0e11') + ring(44, '#c9ced6', 3) + ring(36, '#c9ced6', 1) + viel('M100 112c22 22 34 30 26 42-7 9-18 6-24-2 1 10 4 16 10 20H88c6-4 9-10 10-20-6 8-17 11-24 2-8-12 4-20 26-42z', '#c9ced6') + rahmen(W),
  'cherry-casino-v3': () => M.rauten('#1fa8a5', '#7fd6d2', 16, 1.2) + spiegel(kreis(15, '#d9291c', 84, 104) + kreis(15, '#d9291c', 118, 108) + linie('M84 90q8-30 26-36M118 94q0-26-8-40', '#1f6b3a', 4)) + rahmen(W),
  'gemini-casino': () => M.rauten('#0f6b45', '#4fa07c', 12, 1.4) + kreis(36, '#0f6b45') + ring(36, W, 3) + linie('M86 118h28M86 162h28M92 118v44M108 118v44', W, 5) + rahmen(W),
  'prototype-v3': () => M.streifen(['#00b8e6', '#ffffff', '#ff2f92', '#ffffff', '#ffe11f', '#ffffff'], 8, 35) + `<g opacity=".55">${M.streifen(['#00b8e6', '#ff2f92', '#ffe11f'], 40, -50).replace(/^<path[^>]*>/, '')}</g>`,
  'drawing-scratch': () => flaeche('#0c0c0e') + reihe(90, (i) => linie(`M${r(zw(4, 190))} ${r(zw(4, 270))}l${r(zw(-14, 14))} ${r(zw(-14, 14))}`, ['#ff4b6e', '#ffd21f', '#3fd08a', '#4fb0ff', '#ff8a1f'][i % 5], 3, ' stroke-linecap="round"')),
  pollock: () => M.spritzer('#f4efe2', ['#ffc928', '#1f5fae', '#17171a', '#6fb0e8']),
  'memento-mori': () => M.vielecke(['#ffffff', '#f2f2f0', '#ff7a6e', '#5fc4c0', '#ffd27a', '#8a7ad0', '#e4e4e0'], 6) + spiegel(viel('M76 70l24-14 24 14 6 26-12 16v12H82v-12L70 96z', '#ffffff') + viel('M82 88l12-4 2 12-10 4zM118 88l-12-4-2 12 10 4zM100 102l4 8h-8z', '#3a3a44')),
  views: () => M.punkte('#f6f6f4', '#111'),
  'copag-alpha': () => flaeche('#f7f7f5') + spiegel(viel('M0 0h60L0 84zM200 0v84L140 0z', '#d9291c') + viel('M0 100L72 0h16L0 124zM200 100L128 0h-16l88 124z', '#1f4b94')) + ring(16, '#d9291c', 6),
  turn: () => M.klassik('#2f6fb8', W, 30) + rahmen(W),
  palette: () => flaeche('#f6c9d6') + viel('M0 0h200v90H0z', '#bfe6dc') + viel('M0 190h200v90H0z', '#bfe6dc') + viel('M60 90h80v100H60z', '#fbe3b8'),
  monarchs: () => M.mandala('#0f1f3d', ['#c9a24a', '#0f1f3d', '#e6c67a', '#1c345f'], 12) + rahmen('#c9a24a', 5),
  artisans: () => M.klassik('#0b0b0d', '#d5ad55', 34) + rahmen('#d5ad55', 6),
  'killer-bee': () => M.waben('#0a0a08', '#f0d21a'),
  'ravn-x': () => M.klassik('#101014', '#c4242e', 22) + linie('M84 124l32 32M116 124l-32 32', '#c4242e', 5) + rahmen('#c4242e', 5),
  'ravn-purple-haze': () => M.klassik('#4a2478', '#d8c2f0', 30) + rahmen(W),
  blrd: () => M.wellen('#c4161c', ['#ffffff'], 44, 14, 2.4, 45) + rahmen(W),
};
function M_schild(grund, a) {
  return viel(`M${X - 30} 60q30-26 60 0v160q-30 26-60 0z`, grund, ` stroke="${a}" stroke-width="3"`) + viel('M88 96l12-22 12 22 12-8-6 26H82l-6-26z', a) + `<g transform="rotate(180 ${X} ${Y})">${viel('M88 96l12-22 12 22 12-8-6 26H82l-6-26z', a)}</g>` + kreis(13, a) + kreis(6, grund);
}

const decks = JSON.parse(fs.readFileSync(new URL('../data/decks.json', import.meta.url), 'utf8')).decks;
fs.mkdirSync(ordner, { recursive: true });
for (const { id } of decks) {
  if (!D[id]) {
    console.error(`${id}: Für dieses Deck gibt es noch keine Zeichnung.`);
    process.exitCode = 1;
    continue;
  }
  zahl = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483647, 7);
  verlaeufe = [];
  const inhalt = D[id]();
  fs.writeFileSync(new URL(`${id}.svg`, ordner), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}"><defs><clipPath id="k"><rect width="${B}" height="${H}" rx="13"/></clipPath>${verlaeufe.join('')}</defs><g clip-path="url(#k)">${inhalt}</g></svg>\n`);
}
console.log(`${decks.length} Deckbilder gezeichnet.`);
