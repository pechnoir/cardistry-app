// Zeichnet die eigenen Skizzen für beide Hände: node tools/skizzen.mjs
import fs from 'node:fs';
const ORANGE = '#FF9F0A', HELL = '#F5F5F7';

function zeichnung(links, B = 480, H = 300) {
  const X = (x) => (links ? B - x : x);
  const W = (w) => (links ? -w : w);
  const teile = [];
  const api = {
    karte(x, y, b, h, w = 0, farbe = '#E5E5EA') {
      teile.push(`<rect x="${-b / 2}" y="${-h / 2}" width="${b}" height="${h}" rx="7" fill="${farbe}" stroke="#3A3A3C" stroke-width="1.5" transform="translate(${X(x)} ${y}) rotate(${W(w)})"/>`);
    },
    // Karte, die um einen Punkt unterhalb der Mitte gedreht wird (Fächer).
    faecher(x, y, b, h, w) {
      teile.push(`<rect x="${-b / 2}" y="${-h}" width="${b}" height="${h}" rx="7" fill="#E5E5EA" stroke="#3A3A3C" stroke-width="1.5" transform="translate(${X(x)} ${y}) rotate(${W(w)})"/>`);
    },
    finger(x, y, r = 12) {
      teile.push(`<circle cx="${X(x)}" cy="${y}" r="${r}" fill="${ORANGE}" stroke="#141416" stroke-width="3"/>`);
    },
    text(x, y, inhalt, anker = 'middle') {
      const a = links ? { start: 'end', end: 'start', middle: 'middle' }[anker] : anker;
      teile.push(`<text x="${X(x)}" y="${y}" text-anchor="${a}">${inhalt}</text>`);
    },
    pfeil(x1, y1, xk, yk, x2, y2) {
      teile.push(`<path d="M${X(x1)} ${y1}Q${X(xk)} ${yk} ${X(x2)} ${y2}" fill="none" stroke="${ORANGE}" stroke-width="5" stroke-linecap="round" marker-end="url(#p)"/>`);
    },
    bogen(x1, y1, xk, yk, x2, y2, farbe = HELL, dicke = 3) {
      teile.push(`<path d="M${X(x1)} ${y1}Q${X(xk)} ${yk} ${X(x2)} ${y2}" fill="none" stroke="${farbe}" stroke-width="${dicke}" stroke-linecap="round"/>`);
    },
  };
  return { api, svg: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}"><defs><marker id="p" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${ORANGE}"/></marker></defs><rect width="${B}" height="${H}" fill="#141416"/><g font-family="-apple-system,system-ui,sans-serif" font-size="19" fill="${HELL}">${teile.join('')}</g></svg>\n` };
}

const skizzen = {
  'mechanics-grip'(z) {
    z.karte(244, 156, 122, 170); z.karte(240, 152, 122, 170);
    z.finger(240, 66); z.text(240, 40, 'Zeigefinger');
    z.finger(178, 130); z.text(158, 136, 'Daumen', 'end');
    for (const y of [120, 160, 200]) z.finger(304, y);
    z.text(326, 166, 'drei Finger', 'start');
  },
  'biddle-grip'(z) {
    z.karte(244, 156, 122, 170); z.karte(240, 152, 122, 170);
    z.finger(222, 66); z.finger(260, 66); z.text(240, 40, 'Mittel- und Ringfinger');
    z.finger(240, 122); z.text(326, 128, 'Zeigefinger', 'start');
    z.bogen(256, 122, 285, 122, 316, 122, ORANGE, 2);
    z.finger(240, 238); z.text(240, 278, 'Daumen');
  },
  'swing-cut'(z) {
    z.karte(300, 146, 110, 160, 0, '#AEAEB2');
    z.karte(207, 154, 110, 160, -48); // um den Daumen gedreht
    z.pfeil(300, 46, 200, 10, 112, 66);
    z.finger(284, 222); z.text(300, 280, 'Daumen = Drehpunkt', 'middle');
    z.text(82, 46, 'obere Hälfte'); z.text(372, 160, 'Rest', 'start');
  },
  'charlier-cut'(z) {
    // Blick auf die kurzen Kanten: zwei Päckchen in einer Hand.
    z.karte(250, 92, 170, 26, 0); z.karte(236, 172, 170, 26, 42, '#AEAEB2');
    z.finger(154, 92); z.text(132, 98, 'Daumen', 'end');
    z.finger(346, 92); z.text(366, 98, 'Finger', 'start');
    z.pfeil(322, 246, 344, 190, 304, 152);
    z.finger(306, 262); z.text(286, 274, 'Zeigefinger schiebt', 'end');
    z.text(250, 58, 'obere Hälfte'); z.text(132, 176, 'untere Hälfte', 'end');
  },
  'overhand-shuffle'(z) {
    for (let i = 0; i < 7; i++) z.karte(322 + i * 5, 104, 13, 130, 0);
    for (let i = 0; i < 4; i++) z.karte(132 + i * 5, 190, 13, 130, -8, '#AEAEB2');
    z.pfeil(300, 80, 220, 62, 180, 112);
    z.finger(166, 134); z.text(110, 100, 'Daumen zieht');
    z.text(338, 204, 'Rest des Decks'); z.text(146, 284, 'neuer Stapel');
  },
  'riffle-tisch'(z) {
    for (let i = 0; i < 3; i++) { z.karte(150 + i * 2, 146 - i * 3, 170, 112, 14); z.karte(330 - i * 2, 146 - i * 3, 170, 112, -14, '#AEAEB2'); }
    z.finger(222, 206); z.finger(258, 206); z.text(240, 250, 'Daumen heben die Ecken an');
    z.text(120, 50, 'Hälfte 1'); z.text(360, 50, 'Hälfte 2');
  },
  'riffle-bridge'(z) {
    for (let i = 0; i < 6; i++) z.bogen(90, 214 - i * 7, 240, 40 - i * 7, 390, 214 - i * 7, i % 2 ? '#AEAEB2' : HELL, 4);
    z.finger(224, 94); z.finger(256, 94); z.text(240, 62, 'Daumen oben');
    z.finger(80, 206); z.finger(400, 206);
    z.pfeil(50, 160, 44, 195, 50, 228); z.pfeil(430, 160, 436, 195, 430, 228);
    z.text(240, 262, 'Enden nach unten biegen');
  },
  'ribbon-spread'(z) {
    for (let i = 0; i < 15; i++) z.karte(92 + i * 20, 140, 80, 118, 0, i % 2 ? '#D1D1D6' : '#E5E5EA');
    z.finger(332, 140); z.text(330, 58, 'Zeigefinger'); z.bogen(332, 126, 331, 96, 330, 66, ORANGE, 2);
    z.pfeil(90, 232, 240, 232, 392, 232); z.text(240, 270, 'gleichmäßig ziehen');
  },
  'thumb-fan'(z) {
    for (let i = 0; i < 13; i++) z.faecher(240, 222, 76, 140, -66 + i * 11);
    z.finger(240, 212); z.text(240, 286, 'Drehpunkt');
    z.pfeil(112, 100, 240, 10, 372, 104); z.text(240, 34, 'Daumen schiebt');
  },
  'card-spring'(z) {
    for (let i = 0; i < 5; i++) z.bogen(350 - i * 6, 82, 420 - i * 6, 140, 350 - i * 6, 198, HELL, 3);
    for (let i = 0; i < 6; i++) z.karte(292 - i * 26, 140 + (i % 2 ? 3 : -3), 6, 112, i % 2 ? 7 : -7);
    for (let i = 0; i < 4; i++) z.karte(118 - i * 7, 140, 6, 116, 0, '#AEAEB2');
    z.finger(350, 72); z.text(372, 62, 'Finger', 'start');
    z.finger(350, 208); z.text(372, 220, 'Daumen', 'start');
    z.pfeil(290, 238, 220, 244, 150, 238); z.text(220, 276, 'zur Fanghand');
  },
};

for (const [id, male] of Object.entries(skizzen)) {
  for (const links of [false, true]) {
    const z = zeichnung(links);
    male(z.api);
    fs.writeFileSync(new URL(`../media/skizzen/${id}${links ? '-links' : ''}.svg`, import.meta.url), z.svg());
  }
}

// Bildpaare der Fehlerhilfe (240 x 200, ohne Schrift). f = falsche Fassung.
const reihe = (z, xs) => xs.forEach((x, i) => z.karte(x, 100, 44, 100, 0, i % 2 ? '#D1D1D6' : '#E5E5EA'));
const paare = {
  'deck-zu-tief'(z, f) {
    z.bogen(56, 60, 120, 260, 184, 60, ORANGE, 10); z.karte(120, f ? 128 : 66, f ? 84 : 118, 26);
  },
  'kanten-schief'(z, f) {
    for (let i = 0; i < 9; i++) z.karte(120 + (f ? [0, 14, -10, 4, 20, -16, 0, 12, -6][i] : 0), 60 + i * 10, 124, 6, 0, i % 2 ? '#AEAEB2' : undefined);
  },
  'drehpunkt-loest'(z, f) {
    z.karte(150, 100, 74, 108, 0, '#AEAEB2'); z.karte(f ? 66 : 97, f ? 84 : 104, 74, 108, f ? -30 : -44); z.finger(144, 154);
  },
  'zeigefinger-mitte'(z, f) { z.karte(120, 112, 88, 124); z.finger(f ? 120 : 88, 50); z.finger(120, 174, 9); },
  'kein-spalt'(z, f) {
    z.karte(120, 64, 136, 20); z.karte(120, f ? 86 : 132, 136, 20, f ? 0 : 14, '#AEAEB2'); z.finger(42, 64); z.finger(198, 64);
  },
  'auffang-fehlt'(z, f) {
    for (let i = 0; i < 6; i++) z.karte((f ? 88 : 100) + i * 9, 92 + (f ? (5 - i) * 3 : 0), 5, 96, f ? -24 + i * 3 : 0);
    if (f) z.bogen(40, 164, 120, 176, 200, 164, ORANGE, 10); else z.bogen(80, 96, 72, 176, 190, 158, ORANGE, 10);
  },
  'riffle-bloecke'(z, f) {
    for (let i = 0; i < 12; i++) {
      const linkeSeite = f ? Math.floor(i / 3) % 2 === 0 : i % 2 === 0;
      z.karte(linkeSeite ? 92 : 148, 156 - i * 10, 116, 6, 0, linkeSeite ? undefined : '#AEAEB2');
    }
  },
  'daumen-nicht-mitte'(z, f) {
    for (let i = 0; i < 5; i++) z.bogen(36, 164 - i * 7, 120, 70 - i * 7, 204, 164 - i * 7, i % 2 ? '#AEAEB2' : HELL, 4);
    for (const x of f ? [62, 178] : [108, 132]) z.finger(x, f ? 100 : 78);
  },
  'zu-tief'(z, f) {
    for (let i = 0; i < 8; i++) z.karte(120 + (i % 2 ? 1 : -1) * (f ? 8 : 42), 134 - i * 9, 112, 6, 0, i % 2 ? '#AEAEB2' : undefined);
  },
  'kein-schraeg'(z, f) { for (let i = 0; i < 9; i++) z.karte(120 + (f ? 0 : (i - 4) * 7), 140 - i * 9, 104, 6, 0, i % 2 ? '#AEAEB2' : undefined); },
  'tempo-ungleich'(z, f) { reihe(z, f ? [36, 41, 46, 88, 130, 135, 140, 197] : [36, 59, 82, 105, 128, 151, 174, 197]); },
  'druck-am-anfang'(z, f) {
    for (const w of f ? [-60, -36, -12, 12, 34, 50, 53, 56, 59] : [-60, -45, -30, -15, 0, 15, 30, 45, 60]) z.faecher(120, 160, 50, 104, w);
    z.finger(120, 152, 9);
  },
  'daumen-zu-mittig'(z, f) { z.karte(120, 100, 92, 134); z.finger(f ? 120 : 82, f ? 94 : 44); },
  'drehpunkt-wandert'(z, f) {
    [-60, -45, -30, -15, 0, 15, 30, 45, 60].forEach((w, i) => z.faecher(120 + (f ? [-26, 12, -14, 20, -8, 24, 0, 28, 8][i] : 0), 160 + (f ? [0, 16, 4, 18, -4, 14, 6, 12, 0][i] : 0), 50, 100, w));
    z.finger(120, 152, 9);
  },
  'fanghand-flach'(z, f) {
    if (f) z.bogen(30, 156, 80, 162, 130, 156, ORANGE, 10); else z.bogen(42, 40, 30, 160, 116, 152, ORANGE, 10);
    (f ? [[70, 128, -40], [104, 96, 30], [44, 88, -70], [150, 90, 12], [186, 90, -8]] : [[66, 98, 0], [76, 98, 0], [86, 98, 0], [150, 90, 10], [190, 90, -8]]).forEach(([x, y, w]) => z.karte(x, y, 5, 78, w));
  },
  'faro-ecke'(z, f) { z.karte(f ? 62 : 64, 100, 104, 88, f ? 0 : -9); z.karte(f ? 178 : 176, 100, 104, 88, f ? 0 : 9, '#AEAEB2'); z.finger(120, f ? 100 : 152, 9); },
  'bogen-zu-flach'(z, f) {
    for (let i = 0; i < 5; i++) z.bogen(f ? 30 : 62, 164 - i * 7, 120, (f ? 130 : -10) - i * 7, f ? 210 : 178, 164 - i * 7, i % 2 ? '#AEAEB2' : HELL, 4);
    for (const x of [108, 132]) z.finger(x, f ? 112 : 44);
  },
  'zu-viel-druck'(z, f) {
    for (const w of f ? [-62, -58, -54, -20, -16, -12, 30, 34, 60] : [-60, -45, -30, -15, 0, 15, 30, 45, 60]) z.faecher(120, 160, 50, 104, w);
    z.finger(120, 152, f ? 20 : 9);
  },
  'griff-zu-fest'(z, f) {
    z.karte(120, 100, 84, 118);
    for (const y of [70, 100, 130]) z.finger(f ? 156 : 168, y, f ? 14 : 9);
    z.finger(f ? 84 : 72, 90, f ? 14 : 9);
    if (f) { z.pfeil(214, 100, 200, 100, 184, 100); z.pfeil(26, 90, 40, 90, 56, 90); }
  },
  'handgelenk'(z, f) {
    for (let i = 0; i < 12; i++) z.karte(44 + i * 14, f ? 72 + ((i - 5.5) ** 2) * 1.9 : 90, 40, 62, f ? (i - 5.5) * 7 : 0, i % 2 ? '#D1D1D6' : '#E5E5EA');
    if (!f) z.pfeil(40, 156, 120, 156, 200, 156);
    else z.pfeil(60, 178, 120, 90, 180, 178);
  },
  'zeigefinger-fehlt'(z, f) {
    if (f) for (let i = 3; i > 0; i--) z.karte(120 + i * 3, 112 - i * 20, 78, 108, i * 4, '#AEAEB2');
    z.karte(120, 112, 78, 108);
    if (!f) z.finger(120, 58);
    z.finger(80, 104, 9); for (const y of [90, 114, 138]) z.finger(160, y, 9);
  },
  'griff-zu-locker'(z, f) {
    // Blick von der Seite auf den Kartenstapel.
    for (let i = 0; i < 9; i++) z.karte(120 + (f && i > 5 ? (i - 5) * 5 : 0), 56 + i * 9 + (f && i > 5 ? (i - 5) * 9 : 0), 124, 6, f && i > 5 ? (i - 5) * 4 : 0);
    for (const x of [50, 190]) z.karte(x, f ? 74 : 92, 14, f ? 48 : 88, 0, ORANGE);
  },
  'zu-schnell'(z, f) { reihe(z, f ? [36, 41, 46, 51, 112, 117, 122, 192, 197] : [40, 60, 80, 100, 120, 140, 160, 180, 200]); },
  'weg-zu-kurz'(z, f) {
    z.karte(126, 54, 130, 20); z.karte(f ? 128 : 108, f ? 122 : 106, 116, 20, f ? 24 : 62, '#AEAEB2');
    z.finger(50, 54); z.finger(202, 54);
    z.finger(f ? 176 : 150, f ? 164 : 158);
  },
  'unsauber-geteilt'(z, f) {
    const stapel = (x, n) => { for (let i = 0; i < n; i++) z.karte(x, 150 - i * 8, 82, 5, 0, x > 120 ? '#AEAEB2' : undefined); };
    stapel(70, f ? 13 : 8); stapel(170, f ? 3 : 8);
  },
  'daumen-ungleich'(z, f) {
    for (let i = 0; i < 12; i++) {
      const linkeSeite = f ? i < 6 : i % 2 === 0;
      z.karte(linkeSeite ? 92 : 148, 156 - i * 10, 116, 6, 0, linkeSeite ? undefined : '#AEAEB2');
    }
  },
  'zu-viel-spannung'(z, f) {
    for (let i = 0; i < 5; i++) z.bogen(f ? 72 : 36, 160 - i * 7, 120, (f ? -60 : 86) - i * 7, f ? 168 : 204, 160 - i * 7, i % 2 ? '#AEAEB2' : HELL, 4);
    z.finger(f ? 64 : 28, 148); z.finger(f ? 176 : 212, 148);
  },
  'wenig-ueberlappung'(z, f) {
    for (let i = 0; i < 8; i++) {
      const linkeSeite = i % 2 === 0, d = f ? 53 : 32;
      z.karte(linkeSeite ? 120 - d : 120 + d, 134 - i * 9, 112, 6, 0, linkeSeite ? undefined : '#AEAEB2');
    }
    if (!f) { z.finger(110, 54, 10); z.finger(130, 54, 10); }
  },
  'haende-versetzt'(z, f) {
    for (let i = 0; i < 4; i++) z.bogen(196 - i * 5, 58, 232 - i * 5, 100, 196 - i * 5, 142);
    for (let i = 0; i < 5; i++) z.karte(166 - i * 20, 100, 5, 80, i % 2 ? 7 : -7);
    z.bogen(46, f ? 104 : 50, 0, f ? 150 : 100, 46, f ? 196 : 150, ORANGE, 9);
  },
  'druck-laesst-nach'(z, f) {
    for (let i = 0; i < (f ? 5 : 9); i++) z.karte(48 + i * 7, 100, 5, 100, 0, '#AEAEB2');
    if (f) for (let i = 0; i < 4; i++) z.bogen(186 - i * 5, 56, 222 - i * 5, 100, 186 - i * 5, 144);
    z.finger(190, 44); z.finger(190, 156);
  },
  'deck-verbogen'(z, f) {
    for (let i = 0; i < 8; i++) z.bogen(40, 142 - i * 8, 120, (f ? 60 : 142) - i * 8, 200, 142 - i * 8, i % 2 ? '#AEAEB2' : HELL, 4);
    z.bogen(20, 154, 120, 154, 220, 154, '#636366', 4);
  },
  'deck-klebrig'(z, f) {
    reihe(z, f ? [40, 48, 104, 112, 176, 184] : [40, 68, 96, 124, 152, 180]);
    if (f) for (const x of [44, 108, 180]) z.finger(x, 100, 8);
  },
};

for (const [id, male] of Object.entries(paare)) {
  for (const falsch of [false, true]) {
    for (const links of [false, true]) {
      const z = zeichnung(links, 240, 200);
      male(z.api, falsch);
      fs.writeFileSync(new URL(`../media/skizzen/u-${id}-${falsch ? 'falsch' : 'richtig'}${links ? '-links' : ''}.svg`, import.meta.url), z.svg());
    }
  }
}

// Zusätzliche Skizzen: Faro, Cascade und die Schritte des Übergangs dazwischen.
const verzahnt = (z, x, y, laenge, dicht, winkel = 0) => {
  for (let i = 0; i < 8; i++) z.karte(i % 2 ? x + laenge / 2 - dicht / 2 : x - laenge / 2 + dicht / 2, y - 28 + i * 8, laenge, 5, winkel, i % 2 ? '#AEAEB2' : undefined);
};
const extra = {
  'faro-shuffle'(z) {
    verzahnt(z, 240, 150, 170, 50);
    z.finger(180, 98); z.finger(300, 98); z.finger(180, 200); z.finger(300, 200);
    z.pfeil(50, 236, 90, 236, 130, 236); z.pfeil(430, 236, 390, 236, 350, 236);
    z.text(240, 62, 'Finger halten beide Hälften'); z.text(240, 272, 'sanft zusammendrücken');
  },
  'cascade'(z) {
    for (let i = 0; i < 4; i++) z.bogen(110, 190 - i * 7, 240, 4 - i * 7, 370, 190 - i * 7, i % 2 ? '#AEAEB2' : HELL, 4);
    for (let i = 0; i < 4; i++) z.bogen(120, 214 + i * 4, 240, 110 + i * 34, 360, 214 + i * 4, i % 2 ? '#AEAEB2' : HELL, 3);
    z.finger(224, 74); z.finger(256, 74); z.finger(96, 212); z.finger(384, 212);
    z.pfeil(240, 128, 240, 150, 240, 176);
    z.text(240, 44, 'Daumen halten die Mitte'); z.text(240, 276, 'Finger öffnen sich langsam');
  },
  'dribble'(z) {
    for (let i = 0; i < 5; i++) z.bogen(150, 92 - i * 6, 240, 58 - i * 6, 330, 92 - i * 6, i % 2 ? '#AEAEB2' : HELL, 4);
    for (let i = 0; i < 6; i++) z.karte(240 + (i % 2 ? 5 : -5), 112 + i * 17, 176, 5, i % 2 ? 3 : -3);
    for (let i = 0; i < 3; i++) z.karte(240, 222 + i * 7, 178, 5, 0, '#AEAEB2');
    z.finger(140, 88); z.text(118, 82, 'Daumen', 'end'); z.finger(340, 88); z.text(362, 82, 'Finger', 'start');
    z.bogen(136, 216, 146, 254, 240, 252, ORANGE, 8); z.bogen(344, 216, 334, 254, 240, 252, ORANGE, 8);
    z.text(240, 286, 'untere Hand fängt');
  },
  'ribbon-turnover'(z) {
    for (let i = 0; i < 9; i++) z.karte(260 + i * 20, 206, 66, 6, 6, i % 2 ? '#AEAEB2' : undefined);
    [-24, -46, -68, -90, -112, -134].forEach((w, i) => z.karte(248 - i * 17, 202 - [12, 24, 31, 33, 30, 22][i], 66, 6, w, i % 2 ? '#AEAEB2' : undefined));
    for (let i = 0; i < 4; i++) z.karte(122 - i * 20, 206, 66, 6, 6, i % 2 ? '#AEAEB2' : undefined);
    z.bogen(20, 218, 240, 218, 460, 218, '#636366', 4);
    z.finger(196, 122); z.pfeil(150, 92, 240, 40, 340, 104); z.text(240, 40, 'Welle läuft weiter');
    z.text(96, 256, 'schon umgedreht'); z.text(376, 256, 'noch nicht');
  },
  'pressure-fan'(z) {
    for (let i = 0; i < 12; i++) z.faecher(240, 226, 70, 140, -70 + i * 11);
    z.finger(240, 214); z.text(240, 288, 'Drehpunkt');
    z.finger(312, 104); z.pfeil(146, 78, 240, 14, 330, 74); z.text(240, 26, 'biegen und drehen');
  },
  'one-hand-fan'(z) {
    for (let i = 0; i < 9; i++) z.faecher(240, 220, 76, 140, -44 + i * 11);
    z.finger(240, 178); z.pfeil(264, 172, 296, 162, 326, 182);
    for (const x of [196, 218, 240]) z.finger(x, 236, 9);
    z.pfeil(300, 252, 240, 264, 176, 250); z.text(350, 204, 'Daumen', 'start'); z.text(240, 290, 'Finger ziehen dagegen');
  },
  'giant-fan'(z) {
    for (let i = 0; i < 11; i++) z.faecher(240, 246, 48, 206, -60 + i * 12);
    for (let i = 0; i < 11; i++) z.faecher(240, 246, 48, 116, -60 + i * 12);
    z.finger(240, 238); z.text(240, 284, 'Drehpunkt');
    z.text(70, 34, 'obere Hälfte'); z.text(414, 246, 'untere Hälfte');
  },
  'arm-spread'(z) {
    z.karte(250, 150, 380, 74, 0, '#48484A'); z.karte(70, 150, 74, 92, 0, '#48484A');
    for (let i = 0; i < 13; i++) z.karte(92 + i * 20, 150, 62, 90, 0, i % 2 ? '#D1D1D6' : '#E5E5EA');
    z.finger(332, 150); z.pfeil(90, 230, 220, 230, 350, 230);
    z.text(76, 78, 'Hand'); z.text(406, 78, 'Ellenbogen'); z.text(230, 268, 'gleichmäßig ziehen');
  },
  'running-cut'(z) {
    for (let i = 0; i < 4; i++) z.karte(350 + i * 4, 144 - i * 4, 96, 140, 0, '#AEAEB2');
    z.karte(236, 142, 96, 140, -24); for (let i = 0; i < 3; i++) z.karte(108 + i * 5, 158 - i * 5, 96, 140, -4 + i * 4);
    z.pfeil(340, 50, 240, 14, 140, 58); z.text(108, 266, 'kleine Päckchen'); z.text(356, 250, 'Rest');
  },
  'doppel-charlier'(z) {
    for (const [x, s] of [[120, 1], [360, -1]]) {
      z.karte(x, 92, 130, 18); z.karte(x - s * 6, 160, 130, 18, s * 40, '#AEAEB2');
      z.finger(x - 74, 92, 10); z.finger(x + 74, 92, 10); z.finger(x + s * 44, 224, 10); z.pfeil(x + s * 62, 212, x + s * 72, 176, x + s * 52, 142);
    }
    z.text(240, 50, 'spiegelbildlich, gleicher Takt'); z.text(240, 272, 'Zeigefinger schieben');
  },
  'hindu-shuffle'(z) {
    for (let i = 0; i < 4; i++) z.karte(252 + i * 3, 176 - i * 3, 104, 146, 0, '#AEAEB2');
    z.karte(240, 104, 104, 146);
    z.finger(184, 76); z.finger(296, 76); z.text(164, 82, 'Päckchen halten', 'end');
    z.finger(200, 226); z.finger(318, 226); z.pfeil(370, 150, 378, 196, 370, 238); z.text(392, 200, 'zurück', 'start');
    z.text(250, 286, 'Rest des Decks');
  },
  'riffle-fan'(z) {
    for (let i = 0; i < 9; i++) z.faecher(200, 232, 70, 140, -62 + i * 11);
    for (let i = 0; i < 5; i++) z.bogen(300 + i * 5, 60 + i * 5, 352 + i * 4, 96 + i * 4, 356 + i * 3, 156 + i * 3, i % 2 ? '#AEAEB2' : HELL, 3);
    z.finger(200, 222); z.text(200, 288, 'Drehpunkt an der Ecke');
    z.finger(298, 54); z.pfeil(110, 72, 190, 8, 270, 40); z.text(400, 60, 'Finger lösen', 'middle');
  },
  'reverse-fan'(z) {
    for (let i = 12; i >= 0; i--) z.faecher(240, 222, 76, 140, -66 + i * 11);
    z.finger(240, 212); z.text(240, 286, 'Drehpunkt'); z.pfeil(368, 100, 240, 10, 108, 104); z.text(240, 34, 'Daumen schiebt zurück');
  },
  'double-fan'(z) {
    for (const x of [122, 358]) { for (let i = 0; i < 9; i++) z.faecher(x, 214, 52, 112, -56 + i * 14); z.finger(x, 206); }
    z.text(240, 40, 'beide gleichzeitig'); z.text(122, 270, 'eine Hand'); z.text(358, 270, 'andere Hand');
  },
  'one-hand-close'(z) {
    for (let i = 0; i < 9; i++) z.faecher(240, 226, 76, 140, -20 + i * 9);
    z.finger(240, 214); z.text(240, 288, 'Daumen bleibt liegen'); z.finger(146, 104);
    z.pfeil(166, 66, 250, 14, 344, 72); z.text(116, 90, 'Zeigefinger', 'end');
  },
  'hand-spread'(z) {
    for (let i = 0; i < 15; i++) z.karte(100 + i * 20, 130 + Math.abs(i - 7) * 2, 72, 108, (i - 7) * 1.5, i % 2 ? '#D1D1D6' : '#E5E5EA');
    z.finger(92, 120); z.finger(388, 120); z.text(92, 46, 'Daumen'); z.text(388, 46, 'Daumen');
    z.bogen(60, 214, 110, 236, 190, 218, ORANGE, 8); z.bogen(290, 218, 370, 236, 420, 214, ORANGE, 8); z.text(240, 270, 'Finger stützen von unten');
  },
  'arm-spread-catch'(z) {
    for (let i = 0; i < 12; i++) z.karte(110 + i * 22, 118 + (i % 3) * 4, 62, 7, i % 2 ? 6 : -4, i % 2 ? '#AEAEB2' : undefined);
    z.karte(230, 214, 340, 34, 0, '#48484A'); z.pfeil(230, 192, 230, 168, 230, 150);
    z.bogen(410, 88, 456, 120, 410, 152, ORANGE, 10); z.pfeil(392, 62, 260, 30, 118, 62);
    z.text(250, 32, 'Fanghand fährt durch'); z.text(230, 266, 'Arm gibt weichen Schwung');
  },
  'boomerang'(z) {
    z.pfeil(110, 226, 250, 60, 372, 66); z.pfeil(390, 88, 300, 170, 158, 236);
    z.karte(110, 218, 58, 82, 24); z.karte(250, 112, 58, 82, 60); z.karte(390, 70, 58, 82, 100); z.karte(290, 184, 58, 82, 150);
    z.finger(92, 254); z.text(120, 120, 'viel Drehung'); z.text(330, 262, 'gleitet zurück');
  },
  'card-throw'(z) {
    z.karte(110, 168, 58, 82, 60); z.karte(220, 146, 58, 82, 95); z.karte(320, 132, 58, 82, 130);
    z.finger(76, 184); z.finger(96, 150, 9); z.pfeil(130, 90, 240, 60, 366, 96);
    z.bogen(430, 60, 452, 130, 430, 200, '#AEAEB2', 10); z.text(400, 246, 'weiches Ziel'); z.text(120, 262, 'Handgelenk dreht'); z.text(236, 50, 'flach und drehend');
  },
  'packet-toss'(z) {
    for (let i = 0; i < 4; i++) z.karte(362, 96 + i * 7, 120, 5); for (let i = 0; i < 4; i++) z.karte(240, 76 + i * 7, 120, 5, 0, '#D1D1D6');
    for (let i = 0; i < 4; i++) z.karte(118, 186 + i * 7, 120, 5, 0, '#AEAEB2');
    z.pfeil(330, 58, 230, 14, 126, 82); z.bogen(52, 176, 60, 226, 118, 224, ORANGE, 8); z.bogen(184, 176, 176, 226, 118, 224, ORANGE, 8);
    z.text(240, 134, 'bleibt flach'); z.text(362, 160, 'Wurfhand'); z.text(118, 266, 'Fanghand');
  },
  'deck-flip'(z) {
    z.karte(120, 206, 130, 26); z.karte(180, 120, 130, 26, -60); z.karte(300, 120, 130, 26, 60, '#AEAEB2'); z.karte(360, 206, 130, 26, 0, '#AEAEB2');
    z.pfeil(120, 160, 240, -50, 362, 158); z.text(120, 262, 'Start'); z.text(360, 262, 'andere Seite oben');
  },
  'isolation'(z) {
    z.karte(240, 140, 92, 132); z.finger(240, 140, 8); z.text(240, 46, 'Karte bleibt am Punkt');
    z.bogen(120, 200, 170, 240, 216, 214, ORANGE, 9); z.bogen(264, 214, 310, 240, 360, 200, '#8E8E93', 9);
    z.pfeil(150, 262, 240, 282, 330, 262); z.text(84, 236, 'Hand'); z.text(404, 236, 'Hand');
  },
  'pirouette'(z) {
    z.bogen(110, 130, 240, 84, 370, 130, HELL, 4); z.bogen(110, 130, 240, 176, 370, 130, HELL, 4);
    z.karte(240, 130, 190, 12); z.bogen(240, 144, 240, 200, 240, 262, ORANGE, 18);
    z.pfeil(140, 72, 240, 36, 336, 70); z.text(240, 34, 'waagerecht anschubsen'); z.text(268, 230, 'Finger senkrecht', 'start');
  },
  'wash'(z) {
    [[120, 110, 20], [180, 170, -30], [240, 100, 70], [300, 176, 10], [350, 110, -50], [230, 190, 40], [160, 90, -70], [310, 90, 25], [380, 180, 80], [100, 180, 55]].forEach(([x, y, w], i) => z.karte(x, y, 58, 82, w, i % 2 ? '#AEAEB2' : undefined));
    z.finger(160, 140, 20); z.finger(320, 140, 20); z.pfeil(130, 96, 170, 50, 214, 96); z.pfeil(350, 96, 310, 50, 266, 96); z.text(240, 278, 'große, flache Kreise');
  },
  'strip-shuffle'(z) {
    for (let i = 0; i < 6; i++) z.karte(286, 140 + i * 9, 190, 6, 0, '#AEAEB2'); for (let i = 0; i < 2; i++) z.karte(200, 112 + i * 9, 190, 6);
    z.finger(96, 116); z.finger(200, 92); z.text(170, 62, 'Päckchen festhalten'); z.pfeil(340, 214, 390, 214, 440, 214); z.text(320, 256, 'Deck herausziehen');
    z.bogen(40, 200, 150, 200, 260, 200, '#636366', 4);
  },
  'triple-cut'(z) {
    for (const [x, t] of [[100, '3'], [240, '2'], [380, '1']]) { for (let i = 0; i < 6; i++) z.karte(x, 190 - i * 9, 104, 6, 0, i % 2 ? '#AEAEB2' : undefined); z.text(x, 238, t); }
    z.bogen(30, 200, 240, 200, 450, 200, '#636366', 4); z.pfeil(376, 122, 310, 76, 250, 122); z.pfeil(230, 122, 164, 76, 106, 122); z.text(240, 50, 'von Seite zu Seite stapeln'); z.text(240, 276, 'in dieser Reihenfolge ablegen');
  },
  'squaring'(z) {
    for (const [x, y, w] of [[-7, 4, -3], [6, -4, 3], [0, 0, 0]]) z.karte(240 + x, 146 + y, 122, 160, w);
    z.pfeil(240, 28, 240, 38, 240, 50); z.pfeil(240, 264, 240, 254, 240, 242); z.pfeil(128, 146, 140, 146, 160, 146); z.pfeil(352, 146, 340, 146, 320, 146);
    z.text(110, 152, 'sanft', 'end'); z.text(370, 152, 'sanft', 'start'); z.text(240, 288, 'von allen vier Seiten');
  },
  'straddle-grip'(z) {
    z.karte(244, 156, 122, 160); z.karte(240, 152, 122, 160);
    z.finger(240, 70); z.text(240, 44, 'Zeigefinger'); z.finger(178, 130); z.text(158, 136, 'Daumen', 'end');
    for (const y of [120, 160]) z.finger(304, y); z.text(326, 146, 'zwei Finger', 'start');
    z.finger(262, 236); z.text(262, 274, 'kleiner Finger');
  },
  'fingerspitzengriff'(z) {
    z.karte(240, 96, 170, 34); z.finger(148, 96); z.finger(332, 96); z.text(126, 102, 'Daumen', 'end'); z.text(354, 102, 'Finger', 'start');
    z.bogen(148, 112, 130, 246, 240, 240, '#8E8E93', 10); z.bogen(332, 112, 350, 246, 240, 240, '#8E8E93', 10);
    z.text(240, 182, 'hier ist Platz'); z.text(240, 282, 'Handfläche'); z.text(240, 54, 'Deck von vorne');
  },
  'z-grip'(z) {
    z.karte(292, 196, 170, 62, 0, '#8E8E93'); z.karte(240, 150, 170, 62, -38, '#AEAEB2'); z.karte(188, 98, 170, 62);
    z.finger(292, 104); z.finger(188, 196); z.text(188, 46, 'oberes Drittel'); z.text(330, 262, 'unteres Drittel'); z.text(316, 110, 'Drehpunkt', 'start'); z.text(164, 202, 'Drehpunkt', 'end');
  },
  'pinky-break'(z) {
    for (let i = 0; i < 5; i++) z.karte(240, 84 + i * 9, 220, 6, 0, i % 2 ? '#D1D1D6' : undefined);
    for (let i = 0; i < 5; i++) z.karte(240, 146 + i * 9, 220, 6, 0, i % 2 ? '#8E8E93' : '#AEAEB2');
    z.finger(348, 133, 11); z.text(372, 139, 'kleiner', 'start'); z.text(372, 162, 'Finger', 'start');
    z.text(240, 50, 'obere Karten'); z.text(240, 222, 'untere Karten'); z.text(240, 272, 'Spalt hier größer gezeichnet');
  },
  'rosetta-shuffle'(z) {
    for (const [x, f] of [[138, undefined], [342, '#AEAEB2']]) { for (let i = 0; i < 9; i++) z.karte(x, 142, 70, 104, i * 20, f); z.finger(x, 142); }
    z.pfeil(96, 58, 138, 34, 184, 58); z.pfeil(300, 58, 342, 34, 388, 58);
    z.pfeil(120, 232, 160, 232, 206, 232); z.pfeil(360, 232, 320, 232, 274, 232); z.text(240, 274, 'drehen, dann ineinanderschieben');
  },
  'ue-faro-1'(z) { verzahnt(z, 240, 140, 170, 56); for (const x of [190, 290]) { z.finger(x, 90); z.finger(x, 192); } z.text(240, 254, 'ein Drittel überlappt'); },
  'ue-faro-2'(z) {
    verzahnt(z, 240, 140, 170, 56); z.pfeil(60, 150, 50, 120, 60, 88); z.pfeil(420, 150, 430, 120, 420, 88);
    for (const x of [190, 290]) { z.finger(x, 90); z.finger(x, 192); } z.text(240, 254, 'leicht auf und ab lockern');
  },
  'ue-faro-3'(z) {
    z.karte(168, 150, 170, 104); z.karte(312, 150, 170, 104, 0, '#AEAEB2');
    z.pfeil(80, 76, 240, 22, 400, 76); z.finger(222, 150); z.finger(258, 150); z.text(240, 254, 'gemeinsam drehen, Rückseiten nach oben');
  },
  'ue-faro-4'(z) {
    z.karte(168, 140, 170, 104); z.karte(312, 140, 170, 104, 0, '#AEAEB2');
    z.finger(226, 140); z.finger(254, 140); z.pfeil(300, 216, 360, 230, 404, 186); z.finger(400, 140);
    z.text(210, 62, 'diese Hand hält'); z.text(330, 262, 'diese greift um');
  },
  'ue-faro-5'(z) {
    z.karte(168, 140, 170, 104); z.karte(312, 140, 170, 104, 0, '#AEAEB2');
    z.finger(226, 140); z.finger(254, 140); z.pfeil(180, 216, 120, 230, 76, 186); z.finger(80, 140); z.finger(400, 140);
    z.text(272, 62, 'diese Hand hält'); z.text(150, 262, 'diese greift um');
  },
  'ue-faro-6'(z) {
    for (let i = 0; i < 6; i++) z.bogen(100, 206 - i * 7, 240, 20 - i * 7, 380, 206 - i * 7, i % 2 ? '#AEAEB2' : HELL, 4);
    z.finger(224, 82); z.finger(256, 82); z.finger(90, 200); z.finger(390, 200);
    z.pfeil(56, 150, 48, 190, 62, 226); z.pfeil(424, 150, 432, 190, 418, 226); z.text(240, 264, 'Bogen für den Cascade');
  },
};
for (const [id, male] of Object.entries(extra)) {
  for (const links of [false, true]) {
    const z = zeichnung(links);
    male(z.api);
    fs.writeFileSync(new URL(`../media/skizzen/${id}${links ? '-links' : ''}.svg`, import.meta.url), z.svg());
  }
}
