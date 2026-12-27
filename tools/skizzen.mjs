// Zeichnet die eigenen Skizzen für beide Hände: node tools/skizzen.mjs
import fs from 'node:fs';
const ORANGE = '#FF9F0A', HELL = '#F5F5F7';

function zeichnung(links, B = 480, H = 300, schrift = 19) {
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
    // Finger als dicker Strich: orange arbeitet, grau hält nur.
    glied(x1, y1, xk, yk, x2, y2, arbeitet) {
      const d = `M${X(x1)} ${y1}Q${X(xk)} ${yk} ${X(x2)} ${y2}`;
      teile.push(`<path d="${d}" fill="none" stroke="#141416" stroke-width="24" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${arbeitet ? ORANGE : '#8E8E93'}" stroke-width="18" stroke-linecap="round"/>`);
    },
    hand(x, y, b, h, wort = '') {
      teile.push(`<rect x="${X(x) - b / 2}" y="${y - h / 2}" width="${b}" height="${h}" rx="16" fill="#5C4630"/><text x="${X(x)}" y="${y + 6}" text-anchor="middle">${wort}</text>`);
    },
  };
  return { api, teile, svg: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}"><defs><marker id="p" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${ORANGE}"/></marker></defs><rect width="${B}" height="${H}" fill="#141416"/><g font-family="-apple-system,system-ui,sans-serif" font-size="${schrift}" fill="${HELL}">${teile.join('')}</g></svg>\n` };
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
    z.karte(250, 92, 170, 26, 0); z.karte(262, 156, 170, 26, -30, '#AEAEB2');
    z.finger(154, 92); z.text(132, 98, 'Daumen', 'end');
    z.finger(346, 92); z.text(366, 98, 'Finger', 'start');
    z.pfeil(168, 200, 146, 160, 164, 122);
    z.finger(206, 214); z.text(206, 256, 'Zeigefinger schiebt');
    z.text(250, 58, 'obere Hälfte'); z.text(352, 186, 'untere Hälfte', 'start');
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

// Bilder zwischen den Schritten (360 x 230). Name: s-<Trick>-<Schritt>.
// Orange = dieser Finger arbeitet, grau = hält nur, braun = Handfläche.
const DUNKEL = '#AEAEB2', WEISS = '#E5E5EA';
const stapel = (z, n, x1, y1, xk, yk, x2, y2, d = 6) => { for (let i = 0; i < n; i++) z.bogen(x1, y1 + i * d, xk, yk + i * d, x2, y2 + i * d, i % 2 ? DUNKEL : HELL, 4); };
function nachInnen(z, wort = 'Mitte zur Handfläche') {
  z.hand(180, 30, 200, 36, 'Handfläche');
  stapel(z, 5, 76, 134, 180, 48, 284, 134);
  z.glied(92, 40, 40, 74, 64, 142, 1); z.glied(268, 40, 320, 74, 296, 142, 1);
  z.pfeil(12, 146, 22, 146, 32, 146); z.pfeil(348, 146, 338, 146, 328, 146);
  z.text(46, 184, 'Daumen'); z.text(316, 184, 'Finger');
  z.pfeil(180, 176, 180, 160, 180, 134); z.text(180, 214, wort);
}
const luftgriff = (z, daumen = 0, finger = 0) => { // Blick auf die kurze Kante, Hand darunter
  z.hand(184, 204, 200, 34, 'Handfläche');
  z.glied(92, 194, 48, 140, 80, 74, daumen); z.glied(276, 194, 320, 140, 288, 74, finger);
  z.text(44, 50, 'Daumen'); z.text(318, 50, 'Finger');
};
const wurfgriff = (z) => {
  z.karte(140, 120, 150, 104, -12);
  z.glied(330, 150, 270, 110, 206, 130, 0); z.glied(316, 70, 262, 44, 214, 60, 1);
  z.text(262, 178, 'Daumen oben,'); z.text(262, 200, 'Mittelfinger unten'); z.text(250, 30, 'Zeigefinger an der Kante');
};
const daumenbogen = (z, dreh) => {
  for (let i = 0; i < 9; i++) z.faecher(180, 196, 58, 112, dreh * (-60 + i * 11));
  z.glied(180, 226, 180, 210, 180, 186, 0);
  z.pfeil(180 - dreh * 118, 118, 180 - dreh * 60, 26, 180 + dreh * 74, 60);
};
const schritte = {
  'biddle-grip-5'(z) {
    z.hand(180, 30, 210, 34, 'Handfläche'); z.karte(180, 150, 210, 30);
    z.glied(88, 40, 40, 84, 64, 152, 0); z.glied(272, 40, 320, 84, 296, 152, 0);
    z.glied(210, 58, 244, 92, 196, 124, 1);
    z.text(176, 96, 'Zeigefinger', 'end'); z.text(66, 194, 'Daumen'); z.text(286, 194, 'Mittel-/Ringfinger'); z.text(180, 220, 'von der Seite');
  },
  'fingerspitzengriff-5'(z) {
    luftgriff(z); z.karte(184, 84, 176, 34); z.pfeil(184, 146, 184, 160, 184, 178); z.pfeil(184, 140, 184, 130, 184, 112);
    z.text(200, 144, 'hier bleibt', 'start'); z.text(200, 164, 'Platz', 'start');
  },
  'z-grip-2'(z) {
    z.karte(180, 142, 210, 20, 0, DUNKEL); z.karte(180, 164, 210, 20, 0, DUNKEL); z.karte(184, 106, 210, 20, 12);
    z.glied(48, 24, 34, 60, 72, 86, 1); z.glied(326, 40, 342, 100, 294, 138, 0);
    z.pfeil(50, 146, 42, 126, 50, 106); z.text(98, 40, 'Mittelfinger hebt', 'start'); z.text(180, 208, 'Daumen hält hinten = Drehpunkt'); z.text(24, 184, 'vorne', 'start'); z.text(336, 184, 'hinten', 'end');
  },
  'z-grip-4'(z) {
    z.karte(180, 58, 210, 20); z.karte(176, 112, 210, 20, -12, DUNKEL); z.karte(180, 160, 210, 20, 0, DUNKEL);
    z.glied(38, 60, 34, 110, 68, 132, 0); z.glied(326, 40, 346, 80, 288, 92, 1);
    z.pfeil(318, 160, 328, 140, 320, 116); z.text(180, 30, 'erstes Drittel, schon gedreht'); z.text(180, 208, 'Daumen hebt, Zeigefinger hält vorne'); z.text(24, 184, 'vorne', 'start'); z.text(336, 184, 'hinten', 'end');
  },
  'z-grip-5'(z) {
    z.karte(180, 118, 76, 116, 0, DUNKEL); z.karte(204, 112, 76, 116, 34, '#C7C7CC'); z.karte(164, 104, 76, 116, -30);
    z.text(180, 26, 'von oben'); z.text(62, 80, 'oberes'); z.text(300, 80, 'mittleres'); z.text(180, 212, 'unteres Drittel');
  },
  'pinky-break-3'(z) {
    z.karte(180, 146, 210, 28, 0, DUNKEL); z.karte(178, 102, 210, 28, -8);
    z.glied(322, 30, 346, 70, 288, 84, 1); z.pfeil(316, 146, 326, 124, 316, 108);
    z.text(300, 36, 'Daumen hebt hinten', 'end'); z.text(180, 200, 'nur ein kleiner Spalt'); z.text(24, 180, 'vorne', 'start'); z.text(336, 180, 'hinten', 'end');
  },
  'pinky-break-4'(z) {
    z.hand(170, 208, 230, 30, 'Handfläche');
    z.karte(160, 146, 190, 28, 0, DUNKEL); z.karte(158, 104, 190, 28, -6);
    z.glied(276, 200, 318, 150, 256, 122, 1); z.text(180, 40, 'Kuppe des kleinen Fingers'); z.bogen(270, 50, 296, 80, 268, 108, ORANGE, 2);
  },
  'swing-cut-2'(z) {
    z.karte(180, 128, 100, 146);
    z.glied(196, 14, 200, 30, 196, 56, 0); z.glied(150, 14, 140, 30, 144, 56, 1); z.glied(180, 226, 180, 214, 180, 200, 0);
    z.pfeil(126, 84, 96, 74, 68, 82); z.text(120, 38, 'Zeigefinger', 'end'); z.text(246, 38, 'Mittelfinger', 'start'); z.text(204, 220, 'Daumen', 'start');
  },
  'swing-cut-4'(z) {
    z.karte(226, 118, 92, 136, 0, DUNKEL); z.karte(164, 130, 92, 136, -42);
    z.glied(206, 226, 206, 212, 206, 190, 0); z.pfeil(214, 34, 146, 10, 78, 50);
    z.text(228, 206, 'Daumen', 'start'); z.text(228, 224, 'bleibt stehen', 'start'); z.text(66, 200, 'obere Hälfte');
  },
  'swing-cut-5'(z) {
    z.karte(150, 128, 92, 136, -24); z.karte(300, 112, 80, 124, 0, DUNKEL);
    z.glied(30, 196, 44, 160, 88, 144, 1); z.glied(66, 22, 90, 34, 118, 56, 1);
    z.text(36, 222, 'Daumen', 'start'); z.text(92, 22, 'Zeigefinger', 'start'); z.text(300, 206, 'Rest folgt');
  },
  'charlier-cut-1'(z) { luftgriff(z); z.karte(184, 84, 176, 36); z.text(184, 142, 'Luft zur Handfläche'); },
  'charlier-cut-3'(z) {
    luftgriff(z, 1); z.karte(184, 72, 176, 18); z.karte(202, 128, 176, 18, -28, DUNKEL);
    z.pfeil(116, 96, 100, 118, 108, 144); z.text(184, 28, 'Daumen lässt nach');
  },
  'charlier-cut-4'(z) {
    z.glied(208, 200, 150, 192, 140, 150, 1); luftgriff(z); z.karte(184, 72, 176, 18); z.karte(196, 114, 176, 18, -16, DUNKEL);
    z.pfeil(104, 132, 96, 116, 104, 98); z.text(184, 28, 'Zeigefinger schiebt von unten');
  },
  'charlier-cut-5'(z) {
    luftgriff(z); z.karte(188, 68, 176, 18, 8, DUNKEL); z.karte(204, 130, 172, 18, -26);
    z.pfeil(116, 104, 100, 122, 108, 150); z.text(184, 28, 'obere Hälfte fällt');
  },
  'overhand-shuffle-3'(z) {
    for (let i = 0; i < 6; i++) z.karte(234 + i * 6, 82, 14, 116, 0);
    z.hand(110, 206, 170, 30, 'Handfläche'); z.karte(168, 136, 14, 112, -14, DUNKEL);
    z.glied(60, 194, 84, 118, 150, 96, 1); z.pfeil(214, 34, 186, 40, 172, 62);
    z.text(70, 76, 'Daumen'); z.text(270, 168, 'Rest geht hoch'); z.pfeil(300, 204, 300, 194, 300, 182);
  },
  'riffle-tisch-3'(z) {
    z.karte(180, 178, 300, 5, 0, '#48484A'); stapel(z, 5, 40, 150, 170, 150, 226, 96);
    z.glied(276, 140, 262, 120, 232, 120, 1); z.glied(110, 60, 100, 90, 112, 128, 0);
    z.pfeil(258, 88, 262, 70, 256, 52); z.text(276, 164, 'Daumen hebt'); z.text(112, 44, 'Finger drücken leicht'); z.text(180, 212, 'von der Seite, eine Hälfte');
  },
  'riffle-bridge-3'(z) {
    z.hand(180, 30, 200, 36, 'Handfläche'); stapel(z, 5, 76, 90, 180, 172, 284, 90);
    z.glied(92, 40, 44, 54, 62, 100, 1); z.glied(268, 40, 316, 54, 298, 100, 0); z.glied(180, 62, 180, 90, 180, 118, 1);
    z.pfeil(180, 168, 180, 176, 180, 190); z.text(46, 142, 'Daumen'); z.text(314, 142, 'Finger'); z.text(198, 76, 'Zeigefinger', 'start'); z.text(180, 220, 'Mitte von der Handfläche weg');
  },
  'riffle-bridge-4'(z) {
    stapel(z, 4, 20, 90, 110, 140, 166, 60); stapel(z, 4, 340, 90, 250, 140, 194, 60);
    z.glied(140, 14, 128, 30, 158, 54, 1); z.glied(220, 14, 232, 30, 202, 54, 1);
    for (let i = 0; i < 4; i++) z.karte(i % 2 ? 214 : 146, 176 - i * 8, 110, 5, 0, i % 2 ? DUNKEL : WEISS);
    z.pfeil(180, 84, 180, 104, 180, 128); z.text(100, 30, 'Daumen', 'end'); z.text(260, 30, 'Daumen', 'start'); z.text(180, 212, 'links, rechts, links, rechts');
  },
  'riffle-bridge-6'(z) { bruecke(z, 40); },
  'cascade-4'(z) { bruecke(z, 4); },
  'cascade-5'(z) {
    stapel(z, 4, 70, 126, 180, 10, 290, 126); z.bogen(76, 168, 180, 110, 284, 168, DUNKEL, 4); z.bogen(82, 186, 180, 166, 278, 186, DUNKEL, 4);
    z.glied(150, 20, 156, 34, 164, 58, 0); z.glied(210, 20, 204, 34, 196, 58, 0);
    z.glied(20, 212, 30, 180, 56, 156, 1); z.glied(340, 212, 330, 180, 304, 156, 1);
    z.pfeil(180, 100, 180, 116, 180, 130); z.text(180, 218, 'Finger öffnen sich langsam'); z.text(234, 30, 'Daumen halten', 'start');
  },
  'ribbon-spread-3'(z) {
    z.karte(180, 170, 320, 5, 0, '#48484A'); for (let i = 0; i < 8; i++) z.karte(150 + i * 8, 160 - i * 9, 170, 6, 0, i % 2 ? DUNKEL : WEISS);
    z.pfeil(104, 66, 150, 58, 196, 66); z.text(150, 40, 'oben etwas weiter'); z.text(180, 208, 'Kanten wie eine kleine Treppe');
  },
  'ribbon-spread-4'(z) {
    z.karte(180, 178, 320, 5, 0, '#48484A'); for (let i = 0; i < 9; i++) z.karte(90 + i * 15, 166 - i * 1.5, 90, 5, -4, i % 2 ? DUNKEL : WEISS);
    z.karte(250, 128, 100, 34); z.hand(262, 36, 130, 32, 'Handfläche'); z.glied(214, 48, 170, 80, 190, 138, 1); z.glied(316, 48, 344, 80, 310, 130, 0);
    z.pfeil(268, 86, 290, 82, 300, 82); z.text(156, 92, 'Zeigefinger', 'end'); z.text(180, 214, 'er lässt Karte für Karte liegen');
  },
  'ribbon-turnover-2'(z) {
    z.karte(180, 178, 320, 5, 0, '#48484A'); for (let i = 1; i < 9; i++) z.karte(90 + i * 26, 160, 88, 5, 10, i % 2 ? DUNKEL : WEISS);
    z.karte(98, 142, 88, 5, 26, WEISS); z.glied(16, 206, 24, 170, 60, 146, 1); z.pfeil(50, 104, 58, 82, 82, 70); z.text(96, 62, 'erste Karte aufrichten', 'start'); z.text(180, 214, 'Finger darunter');
  },
  'ribbon-turnover-4'(z) {
    z.karte(180, 178, 320, 5, 0, '#48484A'); for (let i = 0; i < 4; i++) { z.karte(56 + i * 24, 164, 80, 5, -10, DUNKEL); z.karte(236 + i * 24, 164, 80, 5, 10); }
    [-60, -80, -100, -120].forEach((w, i) => z.karte(150 + i * 14, 134, 78, 5, w, i % 2 ? DUNKEL : WEISS));
    z.glied(96, 26, 116, 44, 152, 82, 1); z.pfeil(194, 74, 228, 70, 262, 92); z.text(180, 214, 'Finger begleitet die Welle oben');
  },
  'thumb-fan-1'(z) {
    z.karte(180, 100, 92, 132); z.hand(180, 206, 170, 34, 'Handfläche');
    z.glied(104, 194, 100, 156, 146, 148, 0); z.glied(256, 194, 262, 156, 216, 150, 0);
    z.text(92, 132, 'Daumen', 'end'); z.text(268, 132, 'Finger', 'start'); z.text(180, 24, 'oben ist alles frei');
  },
  'thumb-fan-4'(z) { daumenbogen(z, 1); z.glied(330, 30, 306, 40, 278, 80, 1); z.text(180, 22, 'Daumen schiebt'); z.text(92, 220, 'Drehpunkt'); },
  'reverse-fan-3'(z) { daumenbogen(z, -1); z.glied(30, 30, 54, 40, 82, 80, 1); z.text(180, 22, 'Daumen schiebt'); z.text(268, 220, 'Drehpunkt'); },
  'pressure-fan-2'(z) {
    z.glied(290, 218, 250, 190, 200, 140, 0); z.karte(180, 96, 92, 140); z.glied(80, 218, 110, 184, 166, 150, 1); z.glied(180, 6, 180, 18, 180, 34, 0);
    z.text(16, 150, 'Daumen', 'start'); z.text(16, 170, 'oben', 'start'); z.text(344, 150, 'Finger', 'end'); z.text(344, 170, 'darunter', 'end'); z.text(210, 20, 'andere Hand', 'start');
  },
  'pressure-fan-3'(z) {
    z.hand(214, 30, 190, 34, 'Handfläche'); stapel(z, 5, 70, 134, 170, 40, 292, 146);
    z.glied(300, 42, 342, 90, 302, 150, 1); z.glied(130, 214, 150, 180, 158, 128, 0); z.glied(20, 90, 34, 96, 62, 124, 0);
    z.pfeil(338, 158, 336, 176, 322, 192); z.text(36, 72, 'Daumen'); z.text(118, 204, 'Zeigefinger', 'end'); z.text(118, 222, 'darunter', 'end'); z.text(168, 218, 'Mitte zur Handfläche', 'start');
  },
  'pressure-fan-4'(z) {
    for (let i = 0; i < 9; i++) z.faecher(150, 200, 56, 118, -52 + i * 12);
    z.glied(70, 226, 100, 214, 144, 188, 0); z.glied(330, 96, 306, 106, 268, 126, 1); z.pfeil(172, 50, 246, 52, 288, 84); z.text(330, 76, 'Finger'); z.text(330, 150, 'lassen los', 'end' ); z.text(196, 220, 'Drehpunkt', 'start');
  },
  'riffle-fan-2'(z) {
    z.karte(196, 88, 92, 130, 14); z.glied(330, 206, 210, 212, 172, 152, 1); z.glied(50, 200, 100, 174, 158, 136, 0);
    z.text(20, 150, 'Daumen', 'start'); z.text(344, 150, 'Zeigefinger', 'end'); z.text(344, 170, 'gekrümmt', 'end');
  },
  'riffle-fan-3'(z) { nachInnen(z); },
  'card-spring-2'(z) { nachInnen(z); },
  'card-spring-4'(z) {
    z.hand(180, 26, 200, 34, 'Handfläche'); stapel(z, 4, 76, 112, 180, 26, 284, 112);
    z.glied(92, 36, 40, 66, 64, 122, 0); z.glied(268, 36, 320, 66, 298, 126, 1);
    z.karte(190, 146, 190, 5, -5); z.karte(176, 172, 190, 5, 4, DUNKEL); z.pfeil(324, 140, 332, 154, 322, 170);
    z.text(46, 160, 'Daumen'); z.text(46, 180, 'hält'); z.text(180, 214, 'äußerste Karte springt zuerst');
  },
  'dribble-3'(z) { nachInnen(z); },
  'dribble-4'(z) {
    z.hand(180, 24, 200, 32, 'Handfläche'); stapel(z, 3, 76, 100, 180, 40, 284, 100);
    z.glied(92, 32, 40, 60, 62, 108, 1); z.glied(268, 32, 320, 60, 298, 108, 1);
    [130, 148, 166].forEach((y, i) => z.karte(180, y, 190, 5, i % 2 ? 3 : -3, i % 2 ? DUNKEL : WEISS));
    z.hand(180, 206, 220, 32, 'andere Handfläche'); z.pfeil(318, 136, 318, 150, 318, 172); z.text(10, 142, 'unterste', 'start'); z.text(10, 162, 'zuerst', 'start');
  },
  'one-hand-fan-2'(z) {
    for (const x of [200, 218, 236]) z.glied(x + 44, 218, x + 36, 176, x - 16, 140, 0);
    z.karte(180, 100, 92, 138); z.glied(110, 226, 120, 190, 160, 154, 1);
    z.text(16, 140, 'Daumen', 'start'); z.text(16, 160, 'vorne', 'start'); z.text(344, 130, 'Finger', 'end'); z.text(344, 150, 'dahinter', 'end');
  },
  'one-hand-fan-4'(z) {
    for (let i = 0; i < 8; i++) z.faecher(170, 190, 56, 118, -30 + i * 11);
    z.glied(96, 220, 130, 200, 196, 176, 1); z.pfeil(214, 160, 250, 152, 280, 172); z.pfeil(272, 210, 226, 224, 176, 212);
    z.text(20, 172, 'Daumen', 'start'); z.text(344, 202, 'Finger', 'end'); z.text(344, 222, 'dahinter', 'end');
  },
  'one-hand-close-2'(z) {
    for (let i = 0; i < 8; i++) z.faecher(170, 196, 56, 118, -40 + i * 13);
    z.glied(170, 226, 280, 210, 304, 128, 1); z.text(170, 38, 'Zeigefinger an die Außenkante'); z.bogen(290, 48, 320, 70, 312, 108, ORANGE, 2);
  },
  'one-hand-close-3'(z) {
    for (let i = 0; i < 4; i++) z.faecher(170, 196, 56, 118, -40 + i * 12);
    z.glied(190, 226, 240, 190, 224, 106, 1); z.pfeil(310, 124, 300, 60, 226, 50); z.text(170, 34, 'schiebt alle mit'); z.glied(110, 226, 130, 212, 164, 186, 0); z.text(10, 184, 'Daumen', 'start'); z.text(10, 204, 'hält', 'start');
  },
  'giant-fan-1'(z) {
    z.karte(180, 78, 84, 112); z.karte(180, 150, 84, 112, 0, DUNKEL); for (let i = 0; i < 5; i++) z.karte(180, 98 + i * 9, 84, 4, 0, i % 2 ? DUNKEL : WEISS);
    z.bogen(236, 94, 250, 116, 236, 138, ORANGE, 3); z.text(256, 112, 'ein Drittel', 'start'); z.text(256, 132, 'verzahnt', 'start'); z.text(126, 60, 'obere Hälfte', 'end'); z.text(126, 190, 'untere Hälfte', 'end');
  },
  'faro-shuffle-4'(z) {
    z.karte(100, 116, 136, 88); z.karte(260, 116, 136, 88, 0, DUNKEL);
    z.glied(150, 14, 150, 40, 172, 66, 1); z.glied(210, 14, 210, 40, 188, 66, 1);
    z.glied(80, 210, 80, 190, 80, 164, 0); z.glied(280, 210, 280, 190, 280, 164, 0); z.glied(80, 22, 80, 40, 80, 68, 0); z.glied(280, 22, 280, 40, 280, 68, 0);
    z.text(180, 192, 'kurze Kanten'); z.text(180, 212, 'bündig'); z.bogen(180, 176, 180, 160, 180, 130, ORANGE, 2);
  },
  'faro-shuffle-5'(z) {
    z.karte(106, 116, 136, 88, 6); z.karte(256, 116, 136, 88, -6, DUNKEL);
    z.pfeil(60, 52, 100, 40, 146, 52); z.pfeil(304, 52, 264, 40, 218, 52); z.bogen(170, 62, 182, 48, 194, 62, ORANGE, 6);
    z.text(180, 26, 'nur diese Ecke'); z.text(180, 204, 'hier bleibt noch ein Spalt');
  },
  'hindu-shuffle-3'(z) {
    z.karte(184, 100, 100, 146, 0, DUNKEL); z.karte(180, 94, 100, 146);
    z.glied(60, 84, 92, 80, 128, 74, 1); z.glied(306, 84, 270, 80, 234, 74, 1);
    z.glied(100, 190, 112, 172, 134, 150, 0); z.glied(264, 190, 252, 172, 232, 150, 0);
    z.text(60, 50, 'Daumen'); z.text(300, 50, 'Mittelfinger'); z.text(180, 218, 'andere Hand hält das hintere Ende');
  },
  'hindu-shuffle-4'(z) {
    z.karte(180, 144, 92, 126, 0, DUNKEL); z.karte(180, 82, 92, 126);
    z.glied(70, 70, 100, 68, 132, 62, 1); z.glied(290, 70, 260, 68, 228, 62, 1); z.pfeil(300, 126, 302, 156, 300, 190); z.text(288, 166, 'zu dir', 'end' );
    z.text(116, 190, 'Rest', 'end'); z.text(70, 38, 'Päckchen bleibt');
  },
  'strip-shuffle-3'(z) {
    z.karte(214, 124, 150, 96, 0, DUNKEL); z.karte(140, 116, 150, 96);
    z.glied(110, 206, 112, 190, 118, 160, 1); z.glied(110, 22, 112, 40, 118, 70, 1); z.pfeil(300, 124, 318, 124, 340, 124);
    z.text(134, 34, 'Mittelfinger', 'start'); z.text(134, 206, 'Daumen', 'start'); z.text(304, 200, 'Rest heraus');
  },
  'arm-spread-catch-5'(z) {
    for (let i = 0; i < 9; i++) z.karte(70 + i * 22, 96 + (i % 2 ? 4 : -4), 60, 5, i % 2 ? 6 : -6, i % 2 ? DUNKEL : WEISS);
    z.glied(340, 54, 300, 52, 284, 70, 1); z.glied(340, 146, 300, 146, 284, 122, 1); z.pfeil(256, 146, 190, 156, 120, 146); z.text(316, 30, 'offenes C'); z.karte(170, 196, 320, 20, 0, '#4A3B2C'); z.text(170, 176, 'Arm ist schon tiefer');
  },
  'boomerang-2'(z) { wurfgriff(z); },
  'boomerang-3'(z) {
    z.bogen(236, 196, 244, 160, 236, 124, '#5C4630', 38); z.bogen(236, 122, 224, 82, 172, 84, '#5C4630', 32); z.karte(110, 90, 82, 58, 8);
    z.pfeil(300, 90, 270, 36, 196, 44); z.text(262, 176, 'Unterarm', 'start'); z.text(202, 90, 'Hand'); z.text(180, 24, 'von oben gesehen'); z.text(20, 222, 'Handfläche zum Unterarm', 'start');
  },
  'deck-flip-3'(z) {
    z.hand(180, 206, 200, 32, 'Handfläche'); z.karte(184, 122, 130, 26, -28);
    z.glied(96, 194, 40, 168, 50, 118, 0); z.glied(266, 194, 306, 160, 262, 118, 1); z.pfeil(268, 84, 236, 46, 170, 58);
    z.text(12, 90, 'Daumen offen', 'start'); z.text(286, 72, 'Finger', 'start'); z.text(286, 92, 'schubsen', 'start'); z.text(180, 26, 'Blick auf die kurze Kante');
  },
  'isolation-2'(z) {
    z.glied(340, 92, 300, 92, 200, 98, 0); z.glied(340, 128, 300, 128, 200, 126, 0); z.karte(150, 112, 170, 110);
    z.glied(340, 50, 280, 40, 206, 72, 1); z.glied(340, 170, 280, 180, 206, 152, 1);
    z.text(200, 28, 'Zeigefinger oben'); z.text(200, 212, 'kleiner Finger oben');
  },
  'isolation-4'(z) {
    z.karte(180, 100, 90, 126); z.pfeil(70, 190, 180, 204, 290, 190); z.text(180, 222, 'Hand'); z.pfeil(236, 100, 200, 100, 150, 100); z.glied(330, 130, 300, 100, 254, 100, 1);
    z.text(300, 70, 'Daumen'); z.text(180, 24, 'Karte bleibt am Punkt');
  },
  'pirouette-3'(z) {
    z.karte(190, 104, 130, 92); z.glied(190, 226, 190, 190, 190, 112, 0); z.glied(20, 60, 60, 50, 122, 62, 1); z.glied(26, 116, 70, 116, 126, 78, 1);
    z.pfeil(140, 36, 200, 14, 262, 40); z.text(210, 184, 'Zeigefinger', 'start'); z.text(210, 204, 'unter der Mitte', 'start'); z.text(16, 156, 'Daumen und', 'start'); z.text(16, 176, 'Zeigefinger', 'start');
  },
  'hand-spread-3'(z) {
    for (let i = 0; i < 9; i++) z.karte(90 + i * 22, 100 - i, 64, 96, -14 + i * 3.5, i % 2 ? '#D1D1D6' : WEISS);
    z.glied(24, 190, 50, 130, 104, 112, 1); z.glied(336, 190, 312, 130, 258, 110, 1); z.pfeil(120, 176, 180, 190, 240, 176); z.text(180, 26, 'Daumen oben'); z.text(180, 216, 'Finger stützen von unten');
  },
  'rosetta-shuffle-3'(z) {
    for (let i = 0; i < 9; i++) z.karte(180, 112, 74, 108, i * 20, i % 2 ? '#D1D1D6' : WEISS);
    [[180, 74], [214, 100], [202, 142], [158, 142], [146, 100]].forEach(([x, y]) => z.finger(x, y, 11));
    z.pfeil(258, 60, 290, 112, 256, 166); z.pfeil(102, 166, 70, 112, 104, 60); z.text(180, 218, 'alle Fingerspitzen drehen mit');
  },
  'triple-cut-5'(z) {
    z.karte(70, 122, 72, 104, 0, DUNKEL); z.karte(180, 122, 72, 104); z.karte(290, 122, 72, 104);
    z.pfeil(290, 60, 236, 26, 188, 58); z.pfeil(172, 184, 122, 222, 76, 186); z.text(290, 34, '1.'); z.text(180, 216, '2.');
  },
};
function bruecke(z, hoch) { // Brücke: Mitte oben bei den Daumen, Handflächen außen an den Enden
  stapel(z, 5, 84, 146, 180, hoch, 276, 146);
  z.hand(34, 156, 34, 100); z.hand(326, 156, 34, 100);
  z.glied(44, 198, 60, 204, 78, 184, 1); z.glied(316, 198, 300, 204, 282, 184, 1);
  const y = (146 + hoch) / 2;
  z.glied(120, y - 38, 146, y - 36, 168, y - 12, 0); z.glied(240, y - 38, 214, y - 36, 192, y - 12, 0);
  z.pfeil(66, 96, 60, 112, 64, 136); z.pfeil(294, 96, 300, 112, 296, 136); z.pfeil(180, 168, 180, 156, 180, y + 42);
  z.text(100, y - 34, 'Daumen', 'end'); z.text(180, 194, 'Mitte nach oben'); z.text(180, 218, 'Enden nach unten');
}
// Päckchen von oben: [x, y, Winkel, dunkel?]
const pakete = (z, liste, b = 58, h = 82) => liste.forEach(([x, y, w, d]) => { z.karte(x + 3, y + 3, b, h, w, '#8E8E93'); z.karte(x, y, b, h, w, d ? DUNKEL : WEISS); });
const kette = (z, liste, wort) => { pakete(z, liste); z.text(180, 220, wort); };
const haelften = (z, wort) => { // zwei Hälften in einer Hand, aufgeklappt wie ein Buch
  z.hand(180, 200, 170, 32, 'Handfläche'); z.karte(134, 116, 124, 22, 58); z.karte(232, 142, 124, 22, -14, DUNKEL); z.text(180, 26, wort);
};
const band = (z, n, x1, x2, tief) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); z.karte(x1 + (x2 - x1) * t, 96 + tief * 4 * t * (1 - t), 46, 66, -14 + 28 * t, i % 2 ? '#D1D1D6' : WEISS); } };
// Karten rund um einen Punkt, Winkel wie bei der Uhr (0 = oben).
const kranz = (z, cx, cy, r, b, h, von, bis, n, farbe) => { for (let i = 0; i < n; i++) { const w = von + (bis - von) * i / (n - 1), a = w * Math.PI / 180; z.karte(+(cx + r * Math.sin(a)).toFixed(2), +(cy - r * Math.cos(a)).toFixed(2), b, h, +w.toFixed(2), farbe ?? (i % 2 ? DUNKEL : WEISS)); } };
const drittel = (z, x, teile) => teile.forEach(([y, f, wort]) => { z.karte(x, y, 130, 22, 0, f); z.text(x, y + 6, `<tspan fill="#141416">${wort}</tspan>`); });
Object.assign(schritte, {
  'corner-grip-2'(z) {
    z.karte(214, 122, 220, 24); z.glied(24, 50, 90, 52, 122, 102, 1); z.glied(24, 196, 90, 194, 122, 144, 1);
    z.text(140, 70, 'Daumen oben', 'start'); z.text(140, 184, 'Mittelfinger genau darunter', 'start'); z.text(180, 24, 'von der Seite');
  },
  'corner-grip-4'(z) {
    z.karte(192, 81, 88, 128, -26, '#48484A'); z.karte(158, 112, 88, 128, 24); z.finger(142, 60, 13); z.glied(334, 206, 290, 214, 208, 176, 1);
    z.pfeil(268, 96, 274, 136, 240, 160); z.text(110, 40, 'Drehpunkt', 'end'); z.text(344, 176, 'Finger tippt', 'end'); z.text(180, 220, 'flach drehen, nicht kippen');
  },
  'spin-doctor-4'(z) { kette(z, [[96, 130, -8], [160, 70, -40, 1], [186, 122, 14], [236, 54, 12], [270, 140, 24, 1]], 'fünf Päckchen, überall Luft'); },
  'sybil-cut-4'(z) { kette(z, [[62, 96, -8], [112, 124, 30, 1], [178, 94, -24], [242, 124, 28, 1], [300, 96, 6]], 'fünf Päckchen, jedes berührt das nächste'); },
  'revolution-cut-3'(z) {
    z.karte(180, 116, 84, 122, 0, DUNKEL); z.karte(180, 112, 84, 122, 58);
    z.pfeil(84, 150, 62, 70, 142, 34); z.pfeil(276, 80, 300, 156, 220, 192); z.text(180, 20, 'von oben'); z.text(316, 40, 'obere Hälfte', 'end' ); z.text(180, 222, 'halbe Drehung = 180 Grad');
  },
  'scissor-cut-2'(z) {
    z.hand(284, 204, 120, 34, 'Hand'); z.karte(164, 142, 88, 128, -6, DUNKEL); z.karte(140, 72, 128, 88, 4); z.finger(192, 104, 12);
    z.pfeil(56, 128, 52, 176, 96, 202); z.text(16, 218, 'öffnet sich', 'start'); z.text(344, 34, 'von oben', 'end'); z.text(344, 104, 'Punkt =', 'end'); z.text(344, 124, 'Scharnier', 'end');
  },
  'shovel-cut-3'(z) {
    z.karte(214, 74, 170, 24); z.karte(120, 134, 24, 112, 8, DUNKEL); z.glied(330, 200, 270, 180, 226, 100, 0); z.finger(130, 86, 11);
    z.pfeil(204, 112, 204, 168, 154, 184); z.text(210, 40, 'obere Hälfte liegt flach'); z.text(180, 224, 'untere Hälfte hängt senkrecht');
  },
  'swivel-cut-3'(z) {
    z.karte(162, 120, 88, 128, 0, DUNKEL); z.karte(202, 108, 88, 128, 34); z.finger(168, 172, 12);
    z.pfeil(156, 30, 230, 14, 284, 62); z.text(60, 186, 'Drehpunkt'); z.text(180, 222, 'nur das obere Päckchen dreht sich');
  },
  'kalush-cut-3'(z) {
    pakete(z, [[180, 48, 6], [174, 112, 2, 1], [182, 172, -4]], 74, 62); z.glied(320, 60, 280, 66, 214, 62, 1); z.glied(40, 196, 90, 196, 142, 186, 0);
    z.text(236, 112, 'Mitte', 'start'); z.text(236, 132, 'verkehrt herum', 'start'); z.text(16, 50, 'drei Päckchen', 'start'); z.text(16, 70, 'in einer Reihe', 'start');
  },
  'werm-4'(z) { kette(z, [[52, 50, 80], [112, 66, 30, 1], [156, 112, 36], [212, 152, 34, 1], [286, 172, 78]], ''); z.text(260, 50, 'eine Kette wie ein Wurm'); },
  'pandora-4'(z) { kette(z, [[92, 66, -18, 1], [86, 146, 2], [178, 148, 20, 1], [258, 96, 26]], 'mehrere Päckchen, zwei Hände'); z.text(76, 18, 'eine Hand'); z.text(282, 30, 'andere Hand'); },
  'anaconda-2'(z) {
    z.hand(180, 204, 180, 32, 'Handfläche'); for (let i = 0; i < 9; i++) z.karte(146 + i * 8, 168 - i * 11, 130, 7, 0, i % 2 ? DUNKEL : WEISS);
    z.pfeil(92, 60, 130, 50, 172, 58); z.text(130, 36, 'jede Karte etwas weiter');
  },
  'anaconda-4'(z) {
    z.hand(180, 22, 130, 28, 'Handfläche'); for (let i = 0; i < 14; i++) z.karte(180 + (i % 2 ? 3 : -3), 48 + i * 10, 104, 5, i % 2 ? 4 : -4, i % 2 ? DUNKEL : WEISS);
    z.hand(180, 206, 130, 28, 'Handfläche'); z.pfeil(276, 84, 276, 60, 276, 34); z.pfeil(276, 136, 276, 166, 276, 192); z.text(290, 60, 'langsam', 'start'); z.text(290, 170, 'langsam', 'start'); z.text(70, 110, 'gleiche'); z.text(70, 130, 'Abstände');
  },
  'molecule-cut-4'(z) { kette(z, [[96, 104, -66], [180, 112, 30, 1], [264, 124, -40]], 'Päckchen stehen schräg aneinander'); },
  'smear-fan-3'(z) {
    for (let i = 0; i < 10; i++) z.faecher(170, 190, 58, 118, -50 + i * 11); z.glied(170, 226, 170, 212, 170, 178, 0);
    z.glied(340, 60, 300, 70, 258, 112, 1); z.glied(344, 88, 310, 96, 268, 130, 1); z.pfeil(74, 84, 150, 10, 246, 62); z.text(290, 34, 'flache Finger'); z.text(60, 214, 'Daumen hält');
  },
  'lepaul-spread-3'(z) {
    z.hand(328, 110, 32, 150); z.text(300, 22, 'Handfläche'); for (let i = 0; i < 5; i++) z.bogen(262 - i * 5, 56, 322 - i * 5, 112, 262 - i * 5, 168, i % 2 ? DUNKEL : HELL, 4);
    z.glied(320, 46, 290, 26, 262, 44, 1); z.glied(320, 174, 290, 194, 262, 180, 1); z.hand(40, 110, 32, 150); z.pfeil(196, 112, 220, 112, 250, 112); z.text(126, 106, 'Mitte zur'); z.text(126, 126, 'Handfläche'); z.text(170, 222, 'andere Hand wartet offen');
  },
  'lepaul-spread-4'(z) {
    band(z, 13, 70, 290, 20); z.glied(10, 170, 24, 140, 58, 124, 1); z.glied(350, 170, 336, 140, 302, 124, 1);
    z.pfeil(120, 40, 90, 34, 50, 40); z.pfeil(240, 40, 270, 34, 310, 40); z.text(180, 196, 'Hände gehen auseinander,'); z.text(180, 216, 'während die Karten fließen');
  },
  'hot-shot-cut-3'(z) { haelften(z, 'eine Karte steht dazwischen'); z.karte(186, 104, 112, 6, 72); z.glied(196, 188, 206, 170, 200, 146, 1); z.pfeil(214, 92, 220, 74, 214, 50); z.text(290, 86, 'Finger drückt'); },
  'hot-shot-cut-5'(z) {
    z.hand(76, 196, 120, 32, 'Hand'); z.karte(76, 162, 110, 24); z.karte(180, 58, 52, 74, 40); z.pfeil(110, 132, 126, 90, 142, 74); z.pfeil(222, 48, 270, 60, 286, 122);
    z.glied(250, 196, 256, 170, 268, 152, 1); z.glied(336, 196, 330, 170, 316, 152, 1); z.text(292, 220, 'Fanghand'); z.text(60, 60, 'dreht sich');
  },
  'flick-2'(z) {
    z.karte(150, 112, 96, 138, -6); z.finger(150, 112, 13); z.glied(330, 60, 260, 50, 206, 52, 1); z.pfeil(240, 90, 246, 130, 214, 176); z.pfeil(60, 140, 50, 90, 86, 46);
    z.text(290, 34, 'Finger schnipst'); z.text(286, 200, 'lockere Mitte'); z.bogen(230, 194, 200, 160, 164, 120, ORANGE, 2);
  },
  'back-drop-3'(z) {
    z.karte(276, 60, 54, 78, 30); z.glied(350, 120, 330, 96, 300, 80, 1); z.karte(180, 112, 50, 72, -36, '#C7C7CC'); z.pfeil(228, 46, 150, 20, 108, 96);
    z.hand(82, 194, 140, 32, 'Fanghand'); z.karte(82, 160, 116, 24, 0, DUNKEL); z.text(250, 196, 'kurzer Weg,'); z.text(250, 216, 'flache Drehung'); z.text(300, 160, 'obere Hand');
  },
  'flicker-shot-5'(z) {
    z.hand(180, 116, 120, 52, 'Rücken'); z.hand(52, 196, 90, 30, 'Wurf'); z.hand(308, 196, 90, 30, 'Fang'); z.pfeil(60, 166, 180, -46, 300, 164); z.karte(180, 58, 40, 54, 30); z.text(180, 180, 'von oben gesehen');
  },
  'crazy-aerial-2'(z) { haelften(z, 'zwei Hälften in einer Hand'); z.pfeil(190, 88, 190, 70, 190, 46); z.text(296, 100, 'eine fliegt'); },
  'crazy-aerial-4'(z) {
    z.hand(180, 204, 170, 32, 'Handfläche'); z.karte(186, 168, 124, 20, 0, DUNKEL); z.karte(186, 58, 116, 20, 38); z.pfeil(110, 130, 100, 100, 110, 66); z.pfeil(262, 66, 274, 100, 262, 136); z.pfeil(148, 30, 184, 10, 224, 28);
    z.text(50, 60, 'eine ganze'); z.text(50, 80, 'Drehung'); z.text(310, 150, 'fangen');
  },
  'ferris-twirl-3'(z) {
    z.karte(180, 112, 82, 116, 18); z.glied(290, 24, 260, 26, 214, 52, 1); z.glied(80, 206, 104, 200, 142, 172, 1); z.bogen(214, 52, 180, 112, 142, 172, ORANGE, 2);
    z.pfeil(116, 78, 92, 116, 124, 142); z.pfeil(246, 142, 268, 108, 236, 82); z.text(300, 60, 'Mittelfinger'); z.text(54, 180, 'Daumen'); z.text(230, 216, 'dreht um die Diagonale');
  },
  'one-hand-shuffle-2'(z) {
    z.karte(130, 108, 88, 126, -2); z.karte(232, 108, 88, 126, 4, DUNKEL); z.glied(36, 196, 40, 130, 82, 92, 0); z.glied(180, 14, 182, 30, 182, 60, 1); z.glied(330, 196, 326, 130, 280, 98, 0); z.glied(180, 226, 180, 204, 180, 172, 1);
    z.text(44, 70, 'Daumen'); z.text(318, 70, 'Finger'); z.text(200, 26, 'Zeigefinger', 'start');
  },
  'one-hand-shuffle-4'(z) {
    z.karte(128, 108, 88, 126, 8); z.karte(236, 108, 88, 126, -8, DUNKEL); z.pfeil(40, 170, 70, 178, 100, 178); z.pfeil(320, 170, 292, 178, 264, 178); z.bogen(166, 178, 182, 192, 198, 178, ORANGE, 6);
    z.text(180, 218, 'untere Ecken zuerst zusammen'); z.text(180, 24, 'oben bleibt ein Spalt');
  },
  'friffle-4'(z) {
    for (let i = 0; i < 7; i++) z.karte(150 + i * 12, 158 - i * 14, 84, 58, -40 + i * 14, i % 2 ? DUNKEL : WEISS);
    z.glied(330, 40, 300, 40, 258, 62, 0); z.glied(30, 206, 60, 206, 104, 182, 1); z.pfeil(70, 70, 60, 104, 74, 140); z.text(90, 40, 'Karten fallen'); z.text(90, 60, 'versetzt'); z.text(250, 216, 'untere Hand fängt');
  },
  'faro-fan-4'(z) {
    for (let i = 0; i < 13; i++) z.faecher(180, 186, 40, 150, -90 + i * 13.5); for (let i = 0; i < 13; i++) z.faecher(180, 186, 36, 86, -90 + i * 13.5); z.finger(180, 180, 12);
    z.text(180, 218, 'ein großer und ein kleiner Ring');
  },
  's-fan-4'(z) {
    for (let i = 0; i < 9; i++) z.faecher(136, 118, 34, 84, -120 + i * 22); for (let i = 0; i < 9; i++) z.faecher(222, 118, 34, 84, 60 + i * 22);
    z.pfeil(44, 40, 110, -6, 190, 26); z.pfeil(320, 190, 250, 232, 170, 206); z.text(300, 40, 'andere'); z.text(300, 60, 'Richtung');
  },
  'under-pressure-4'(z) {
    for (let i = 0; i < 8; i++) z.faecher(180, 186, 54, 112, -62 + i * 13); z.glied(60, 224, 110, 216, 170, 178, 1); z.glied(320, 60, 290, 70, 256, 104, 1);
    z.pfeil(66, 110, 90, 30, 176, 28); z.pfeil(270, 130, 296, 168, 244, 200); z.text(180, 18, 'die Karten kreisen weiter');
  },
  'tumblr-cut-3'(z) { kette(z, [[120, 88, 14], [196, 74, -18, 1], [232, 158, 66]], ''); z.text(70, 180, 'zwei oben,'); z.text(70, 200, 'eins unten'); z.pfeil(290, 160, 310, 110, 262, 66); },
  'tornado-cut-3'(z) { kette(z, [[96, 116, -66], [182, 126, 28, 1], [262, 90, -4]], ''); z.pfeil(60, 60, 170, -14, 292, 32); z.pfeil(312, 160, 220, 226, 90, 180); },
  'spider-cut-3'(z) { kette(z, [[88, 126, 62], [176, 110, -34, 1], [268, 112, 74]], 'drei Päckchen im Zickzack'); },
  'kryptonite-3'(z) { haelften(z, 'eine Hand, offen wie ein Buch'); z.pfeil(172, 60, 206, 60, 232, 96); },
  'jackson-five-4'(z) { kette(z, [[96, 136, 4, 1], [164, 150, -20], [170, 56, -60, 1], [238, 50, 28], [272, 112, 18, 1]], 'fünf Päckchen gleichzeitig'); },
  'fountain-toss-3'(z) {
    z.hand(82, 198, 130, 32, 'Hand'); z.karte(82, 162, 116, 24, 0, DUNKEL); z.karte(182, 82, 100, 20, -66); z.pfeil(120, 128, 126, 70, 158, 48); z.pfeil(212, 60, 256, 70, 276, 118); z.hand(306, 130, 34, 120); z.text(290, 218, 'Handfläche fängt'); z.text(84, 40, 'Daumen zuerst'); z.text(84, 60, 'loslassen');
  },
  'flying-packet-3'(z) {
    z.hand(82, 204, 120, 28, 'Wurf'); z.karte(104, 134, 88, 18, -30); z.karte(182, 66, 88, 18, -100, '#C7C7CC'); z.karte(260, 118, 88, 18, 14); z.pfeil(66, 110, 100, 16, 158, 20); z.pfeil(214, 26, 268, 40, 276, 86); z.hand(276, 204, 130, 28, 'Fang'); z.karte(276, 170, 110, 22, 0, DUNKEL); z.text(348, 24, 'ein Überschlag', 'end');
  },
  'packet-muscle-pass-2'(z) {
    z.hand(180, 190, 210, 36, 'Handfläche'); z.karte(180, 128, 170, 24); z.glied(84, 184, 36, 164, 78, 130, 1); z.glied(276, 184, 324, 164, 282, 130, 1);
    z.pfeil(22, 104, 40, 104, 62, 116); z.pfeil(338, 104, 320, 104, 298, 116); z.text(54, 84, 'Daumenballen'); z.text(306, 84, 'Finger'); z.text(180, 40, 'viel Druck, wenig Weg');
  },
  'packet-muscle-pass-4'(z) {
    z.hand(180, 204, 190, 30, 'Handfläche'); z.karte(180, 150, 150, 6, 0, '#48484A'); z.karte(180, 88, 160, 24); z.pfeil(108, 146, 108, 130, 108, 110); z.pfeil(252, 146, 252, 130, 252, 110); z.hand(180, 32, 190, 30, 'andere Handfläche'); z.text(180, 126, 'springt hoch');
  },
  'around-the-world-3'(z) {
    z.hand(180, 186, 110, 60, 'Hand'); for (const x of [146, 168, 192, 214]) z.glied(x, 160, x, 130, x, 100, 0); z.karte(82, 104, 46, 66, -30); z.karte(180, 46, 46, 56, 60, '#C7C7CC'); z.karte(280, 104, 46, 66, 30, DUNKEL);
    z.pfeil(66, 60, 90, 24, 140, 24); z.pfeil(222, 26, 270, 26, 292, 58); z.text(60, 200, 'Start'); z.text(300, 200, 'Ziel');
  },
  'snake-charmer-3'(z) { pakete(z, [[90, 104, -6], [178, 116, 4, 1], [258, 148, -44]]); z.pfeil(90, 76, 90, 100, 90, 130); z.pfeil(156, 116, 180, 116, 204, 116); z.pfeil(272, 170, 262, 160, 240, 132); z.text(180, 28, 'jedes zeigt woandershin'); z.text(180, 220, 'verfolge immer nur ein Päckchen'); },
  'false-cut-2'(z) {
    drittel(z, 200, [[60, WEISS, '1'], [84, '#C7C7CC', '2']]); drittel(z, 136, [[134, DUNKEL, '3']]); z.hand(120, 186, 180, 32, 'Handfläche'); z.pfeil(236, 112, 238, 132, 212, 134); z.text(276, 78, 'bleibt', 'start'); z.text(180, 28, 'von der Seite'); z.text(222, 186, 'unterstes zuerst', 'start');
  },
  'false-cut-3'(z) { drittel(z, 210, [[60, WEISS, '1']]); drittel(z, 140, [[112, '#C7C7CC', '2'], [136, DUNKEL, '3']]); z.hand(130, 186, 180, 32, 'Handfläche'); z.pfeil(244, 90, 246, 112, 216, 114); z.text(290, 160, '2 kommt auf 3'); z.text(180, 28, 'von der Seite'); },
  'false-cut-4'(z) { drittel(z, 180, [[86, WEISS, '1'], [110, '#C7C7CC', '2'], [134, DUNKEL, '3']]); z.hand(180, 186, 200, 32, 'Handfläche'); z.pfeil(180, 34, 180, 48, 180, 66); z.text(180, 24, '1 kommt zuletzt'); z.text(306, 114, 'wie vorher'); },
  'square-display-4'(z) { z.karte(116, 112, 22, 104, 0); z.karte(244, 112, 22, 104, 0); z.karte(180, 58, 104, 22, 0, DUNKEL); z.karte(180, 166, 104, 22, 0, DUNKEL); z.glied(30, 180, 40, 130, 98, 112, 0); z.glied(330, 180, 320, 130, 262, 112, 0); z.text(180, 118, 'leer'); z.text(180, 26, 'vier Päckchen'); z.text(180, 214, 'Blick auf die Kanten'); },
  'endless-cut-3'(z) { pakete(z, [[86, 112, -10], [274, 112, 10, 1]], 72, 104); z.pfeil(130, 40, 180, 6, 232, 40); z.pfeil(232, 184, 180, 220, 128, 184); z.text(180, 118, 'Ende'); z.text(180, 138, '= Anfang'); },
  'false-shuffle-2'(z) {
    for (let i = 0; i < 4; i++) z.karte(204, 50 + i * 15, 130, 12, 0, i % 2 ? '#C7C7CC' : WEISS); z.karte(128, 132, 130, 12, 0, DUNKEL); z.hand(116, 186, 190, 32, 'Handfläche'); z.glied(330, 50, 316, 70, 282, 74, 0);
    z.pfeil(230, 116, 228, 132, 204, 132); z.text(280, 160, 'von unten ziehen'); z.text(70, 60, 'nicht'); z.text(70, 80, 'von oben');
  },
  'false-shuffle-4'(z) {
    for (let i = 0; i < 2; i++) z.karte(214, 46 + i * 15, 130, 12, 0, i % 2 ? '#C7C7CC' : WEISS); [106, 121, 136].forEach((y, i) => z.karte(136, y, 130, 12, 0, i % 2 ? '#C7C7CC' : i ? DUNKEL : WEISS)); z.hand(126, 186, 190, 32, 'Handfläche');
    z.pfeil(250, 78, 250, 100, 212, 104); z.text(292, 134, 'immer oben'); z.text(292, 154, 'auflegen'); z.text(70, 60, 'gleicher Takt');
  },
  'card-spin-2'(z) { z.hand(180, 204, 190, 30, 'Handfläche'); z.karte(180, 156, 180, 34, 0, DUNKEL); z.bogen(92, 106, 180, 166, 268, 106, WEISS, 6); z.pfeil(180, 84, 180, 98, 180, 118); z.text(180, 40, 'Karte leicht gebogen:'); z.text(180, 62, 'sie berührt nur in der Mitte'); },
  'card-spin-4'(z) { z.karte(170, 122, 88, 128, 0, DUNKEL); z.karte(170, 118, 84, 122, 38); z.finger(170, 118, 8); z.glied(336, 64, 300, 60, 246, 78, 1); z.pfeil(250, 108, 252, 140, 224, 168); z.pfeil(90, 130, 86, 90, 122, 62); z.text(344, 38, 'Ecke schnipsen', 'end'); z.text(180, 222, 'flach schubsen, nicht drücken'); },
  // Spitzen-Skills
  'duck-change-3'(z) { // von der Seite: zwei Karten stehen auf der Kante
    z.karte(206, 112, 7, 124, 0, WEISS); z.karte(158, 112, 7, 124, 0, DUNKEL); z.finger(182, 40, 11);
    z.pfeil(140, 176, 182, 214, 222, 178); z.text(72, 96, 'vorn'); z.text(72, 116, 'wird sichtbar'); z.text(286, 96, 'hinten'); z.text(286, 116, 'geht zurück'); z.text(180, 20, 'von der Seite');
  },
  'infinity-duck-change-2'(z) {
    z.karte(92, 116, 62, 88, 0, WEISS); z.karte(268, 116, 62, 88, 0, DUNKEL); z.text(92, 122, '<tspan fill="#141416">A</tspan>'); z.text(268, 122, '<tspan fill="#141416">B</tspan>');
    z.pfeil(132, 88, 180, 48, 224, 84); z.pfeil(228, 146, 180, 186, 136, 150); z.text(180, 36, 'Wechsel'); z.text(180, 206, 'und zurück'); z.text(180, 122, 'ohne Pause');
  },
  'laser-deal-3'(z) {
    z.karte(86, 128, 80, 110, 0, DUNKEL); z.karte(150, 118, 58, 82, 12); z.hand(286, 118, 84, 44, 'Hand');
    z.pfeil(190, 148, 160, 190, 112, 176); z.pfeil(218, 84, 262, 52, 306, 82); z.text(84, 58, 'Deck'); z.text(140, 212, 'Karte kehrt zurück'); z.text(270, 40, 'Hand geht weiter');
  },
  'spring-triangle-4'(z) {
    [[176, 62], [161, 78], [146, 94], [131, 110], [116, 126], [101, 142]].forEach(([x, y], i) => z.karte(x, y, 50, 5, i % 2 ? -52 : -42, i % 2 ? DUNKEL : WEISS));
    z.karte(236, 104, 118, 18, 56); z.karte(174, 168, 128, 18, 0, DUNKEL); z.pfeil(110, 72, 84, 88, 68, 116); z.text(74, 50, 'Strom'); z.text(294, 84, 'Dach'); z.text(180, 212, 'zwei Päckchen und ein Kartenstrom');
  },
  'windchill-3'(z) {
    z.karte(98, 104, 78, 108, -10); z.karte(262, 104, 78, 108, 10, DUNKEL); for (const [x, y] of [[92, 46], [54, 112], [138, 90], [268, 46], [306, 112], [222, 90]]) z.finger(x, y, 9);
    z.text(180, 30, 'nur Fingerspitzen'); z.text(98, 194, 'eine Hälfte'); z.text(262, 194, 'andere Hälfte');
  },
  'above-the-horizon-4'(z) { pakete(z, [[78, 116, -24, 1], [282, 116, 24, 1]]); pakete(z, [[180, 78, 90]]); z.text(180, 30, 'waagerecht'); z.text(180, 214, 'drei Päckchen auf Augenhöhe'); z.pfeil(116, 176, 98, 184, 76, 180); z.pfeil(244, 176, 262, 184, 284, 180); },
  'beyond-the-horizon-4'(z) { pakete(z, [[70, 116, -24, 1], [290, 116, 24, 1], [180, 62, 90], [180, 142, 90, 1]], 52, 76); z.pfeil(126, 72, 112, 106, 130, 134); z.text(180, 24, 'bekannt'); z.text(180, 194, 'neu: das vierte'); z.text(180, 218, 'Päckchen'); },
  'mockingbird-4'(z) { kette(z, [[84, 98, -38], [276, 98, 38], [180, 122, 0, 1]], 'Mitte ruhig, außen drehen'); z.pfeil(34, 122, 26, 60, 72, 34); z.pfeil(326, 74, 334, 136, 288, 162); },
  'trigger-3'(z) {
    z.hand(180, 200, 170, 32, 'Handfläche'); z.karte(180, 162, 150, 22, 0, DUNKEL); z.finger(180, 122, 10); z.karte(180, 98, 130, 22, -24); z.pfeil(102, 92, 116, 36, 176, 38); z.text(284, 46, 'dreht sich'); z.text(302, 140, 'bleibt still');
  },
  'l-cut-2'(z) { z.hand(196, 204, 170, 30, 'Handfläche'); z.karte(204, 168, 142, 24, 0, DUNKEL); z.karte(121, 118, 24, 124, 0); z.bogen(146, 146, 156, 146, 156, 154, ORANGE, 3); z.text(66, 116, 'steht'); z.text(312, 174, 'liegt'); z.text(236, 80, 'senkrecht'); z.text(236, 100, 'zueinander'); },
  'skater-cut-3'(z) { z.karte(66, 128, 76, 20, 0, DUNKEL); z.karte(294, 128, 76, 20, 0, DUNKEL); z.karte(180, 92, 112, 22, -28); z.pfeil(124, 66, 178, 8, 236, 52); z.pfeil(236, 128, 182, 178, 126, 138); z.text(66, 164, 'eine Hand'); z.text(294, 164, 'andere Hand'); z.text(180, 214, 'einmal um die lange Achse'); },
  'squoze-2'(z) {
    stapel(z, 5, 82, 134, 180, 40, 278, 134); z.hand(180, 200, 190, 30, 'Handfläche'); z.finger(68, 146); z.finger(292, 146); z.pfeil(24, 146, 34, 146, 48, 146); z.pfeil(336, 146, 326, 146, 312, 146); z.pfeil(180, 70, 180, 58, 180, 42); z.text(180, 26, 'Mitte nach außen'); z.text(180, 140, 'Luft');
  },
  'leno-6'(z) { [[70, WEISS, '1', 'zuletzt'], [180, '#C7C7CC', '2', 'danach'], [290, DUNKEL, '3', 'zuerst']].forEach(([x, f, n, w]) => { z.karte(x, 106, 74, 60, 0, f); z.text(x, 112, `<tspan fill="#141416">${n}</tspan>`); z.text(x, 162, w); }); z.pfeil(282, 62, 236, 26, 190, 60); z.pfeil(172, 62, 126, 26, 80, 60); z.text(180, 206, 'vom Ende her aufbauen'); },
  'triforce-1'(z) { z.karte(138, 98, 112, 18, -60); z.karte(222, 98, 112, 18, 60); z.karte(180, 160, 118, 18, 0, DUNKEL); z.text(180, 122, 'leer'); z.text(180, 28, 'Ecke an Ecke'); z.text(180, 206, 'drei Päckchen, Blick auf die Kanten'); },
  'one-hand-triforce-3'(z) {
    const dreieck = (x, y) => { z.karte(x - 17, y, 44, 8, -60); z.karte(x + 17, y, 44, 8, 60); z.karte(x, y + 23, 46, 8, 0, DUNKEL); };
    dreieck(180, 56); dreieck(146, 116); dreieck(214, 116); z.hand(180, 192, 150, 40, 'eine Hand'); z.text(60, 100, 'drei'); z.text(60, 120, 'Dreiecke'); z.text(304, 100, 'freie Hand'); z.text(304, 120, 'als Netz');
  },
  'padiddle-4'(z) {
    z.bogen(84, 92, 180, 66, 276, 92, WEISS, 8); z.glied(180, 186, 180, 150, 180, 106, 1); z.pfeil(104, 58, 180, 18, 256, 56); z.pfeil(214, 116, 180, 146, 148, 118); z.text(290, 156, 'winzige Kreise'); z.text(70, 156, 'gleiche'); z.text(70, 176, 'Richtung'); z.text(180, 24, 'Karte dreht');
  },
  'anti-faro-2'(z) { for (let i = 0; i < 8; i++) z.karte(i % 2 ? 212 : 148, 56 + i * 14, 130, 9, 0, i % 2 ? DUNKEL : WEISS); z.pfeil(74, 108, 56, 108, 30, 108); z.pfeil(286, 108, 304, 108, 330, 108); z.text(180, 32, 'immer abwechselnd'); z.text(180, 206, 'gerade ziehen, wenig Kraft'); },
  'table-faro-4'(z) {
    z.bogen(20, 178, 180, 178, 340, 178, '#5C4630', 8); for (let i = 0; i < 5; i++) { z.bogen(48, 168 - i * 7, 120, 168 - i * 7, 176, 150 - i * 7, i % 2 ? DUNKEL : HELL, 4); z.bogen(312, 164 - i * 7, 240, 164 - i * 7, 184, 146 - i * 7, i % 2 ? HELL : DUNKEL, 4); }
    z.pfeil(60, 104, 90, 96, 130, 100); z.pfeil(300, 104, 270, 96, 230, 100); z.text(180, 66, 'Ecken greifen ineinander'); z.text(180, 212, 'Tisch mit weicher Unterlage');
  },
  'waterbend-4'(z) {
    for (let i = 0; i < 8; i++) z.karte(104 + i * 22, 62 + i * i * 1.7, 46, 7, 8 + i * 5, i % 2 ? DUNKEL : WEISS); z.hand(56, 92, 84, 32, 'höher'); z.hand(296, 176, 84, 32, 'tiefer'); z.pfeil(156, 34, 236, 34, 292, 104); z.text(120, 190, 'mitführen,'); z.text(120, 210, 'nicht fallen lassen');
  },
  // Zweite Runde Spitzen-Skills
  'cadence-3'(z) { pakete(z, [[62, 124, -22, 1], [142, 82, 10], [222, 132, -8, 1], [300, 88, 22]]); z.text(180, 26, 'anhalten, drei Sekunden'); z.text(180, 214, 'überall Luft dazwischen'); },
  'hummingbird-4'(z) { pakete(z, [[62, 104, -24], [146, 122, 0, 1], [216, 122, 0, 1], [298, 104, 24]], 50, 74); z.pfeil(24, 130, 14, 60, 62, 42); z.pfeil(336, 130, 346, 60, 298, 42); z.text(180, 60, 'Mitte still'); z.text(62, 196, 'zuerst'); z.text(298, 196, 'dann dazu'); },
  'double-barrel-3'(z) { z.karte(112, 92, 56, 82, -14); z.karte(248, 92, 56, 82, 14, DUNKEL); z.hand(180, 192, 170, 38, 'eine Hand'); z.pfeil(66, 124, 44, 64, 92, 32); z.pfeil(294, 124, 316, 64, 268, 32); z.text(180, 162, 'gleich weit'); },
  'curly-q-4'(z) { kranz(z, 180, 172, 82, 34, 74, -78, 78, 14); kranz(z, 180, 172, 40, 24, 46, -78, 78, 9, DUNKEL); z.finger(180, 174, 13); z.text(48, 40, 'große Lage'); z.text(180, 212, 'innen die kleine Lage'); },
  'mockingod-3'(z) { z.karte(126, 60, 40, 58, -20); z.karte(234, 60, 40, 58, 20); z.finger(126, 92, 9); z.finger(234, 92, 9); z.hand(180, 206, 150, 30, 'untere Hand'); z.karte(146, 152, 100, 20, 34, DUNKEL); z.karte(224, 164, 100, 20, -10, DUNKEL); z.pfeil(86, 74, 74, 34, 116, 20); z.pfeil(274, 74, 286, 34, 244, 20); z.text(180, 64, 'oben'); z.text(310, 150, 'unten'); },
  'lazurai-4'(z) { [[180, 72, 0], [222, 112, 90], [180, 152, 0], [138, 112, 90]].forEach(([x, y, w], i) => z.karte(x, y, 38, 56, w + 12, i % 2 ? DUNKEL : WEISS)); [[54, 62, -20], [306, 62, 20], [54, 160, 20], [306, 160, -20]].forEach(([x, y, w]) => z.karte(x, y, 40, 58, w, ORANGE)); z.text(180, 24, 'innen die Windmühle'); z.text(180, 216, 'außen vier Karten'); },
  'virus-4'(z) { pakete(z, [[64, 74, -30], [112, 146, 18, 1], [180, 92, 0], [248, 146, -18, 1], [296, 74, 30]], 48, 70); z.text(180, 26, 'viele Päckchen'); z.text(180, 216, 'pro Schritt bewegt sich nur eins'); },
  'cobra-cut-4'(z) { z.karte(94, 160, 120, 20, -8, DUNKEL); z.karte(240, 82, 116, 18, -26); z.glied(96, 128, 150, 60, 206, 78, 1); z.glied(110, 186, 200, 170, 238, 112, 1); z.pfeil(260, 150, 290, 138, 306, 112); z.text(296, 40, 'zuschnappen'); z.text(74, 222, 'Rest vom Deck'); z.text(296, 178, 'vorstoßen'); },
  'snake-cascade-4'(z) { for (let i = 0; i < 9; i++) z.karte(180 + Math.sin(i * 0.8) * 46, 52 + i * 15, 66, 8, Math.cos(i * 0.8) * 16, i % 2 ? DUNKEL : WEISS); z.hand(180, 204, 150, 30, 'untere Hand'); z.hand(180, 26, 130, 28, 'obere Hand'); z.pfeil(290, 88, 318, 120, 290, 158); z.pfeil(70, 158, 42, 120, 70, 88); },
  'nimbus-5'(z) { pakete(z, [[72, 108, 0], [180, 108, 0, 1], [288, 108, 0]]); for (const x of [72, 180, 288]) z.pfeil(x - 34, 52, x, 28, x + 34, 50); kette(z, [], 'alle drei im selben Takt'); },
  'naoki-fan-4'(z) { kranz(z, 180, 112, 58, 24, 78, 0, 345, 24); z.finger(180, 112, 13); z.pfeil(292, 70, 316, 112, 292, 158); z.text(56, 40, 'voller Kreis'); z.text(56, 200, 'Mitte fest'); },
  'cake-fan-3'(z) { for (let i = 0; i < 9; i++) z.karte(84 + i * 20, 158 - i * 10, 36, 70, -40 + i * 9, i % 2 ? DUNKEL : WEISS); z.pfeil(80, 212, 150, 216, 232, 206); z.pfeil(322, 160, 326, 110, 322, 52); z.text(290, 212, 'zur Seite'); z.text(290, 34, 'nach oben'); },
  'waterwheel-4'(z) { kranz(z, 180, 146, 78, 52, 9, -80, 80, 10); z.hand(62, 172, 96, 34, 'gibt ab'); z.hand(298, 172, 96, 34, 'fängt auf'); z.pfeil(116, 48, 180, 12, 244, 48); z.text(180, 150, 'einzeln'); z.text(180, 216, 'wie ein Mühlrad'); },
  'v-cascade-4'(z) { for (let i = 0; i < 6; i++) { z.karte(76 + i * 18, 66 + i * 17, 72, 8, 42, i % 2 ? DUNKEL : WEISS); z.karte(284 - i * 18, 66 + i * 17, 72, 8, -42, i % 2 ? WEISS : DUNKEL); } z.hand(180, 200, 150, 34, 'offene Hand'); z.pfeil(30, 92, 38, 122, 66, 144); z.pfeil(330, 92, 322, 122, 294, 144); z.text(180, 44, 'gleichzeitig lösen'); },
  'super-fan-5'(z) { kranz(z, 180, 112, 58, 22, 74, 0, 345, 24); z.finger(166, 112, 10); z.finger(194, 112, 10); z.pfeil(70, 76, 44, 112, 70, 150); z.pfeil(290, 150, 316, 112, 290, 76); z.text(54, 34, 'Spannung'); z.text(306, 34, 'öffnet sich'); },
  'flower-fan-5'(z) { kranz(z, 180, 118, 62, 18, 82, -150, 150, 23); for (const x of [156, 172, 188, 204]) z.glied(x, 216, x, 170, 180 + (x - 180) * 0.7, 124); z.text(48, 44, 'Blüte'); z.text(326, 218, 'ruhig'); },
  'yo-3'(z) { for (let i = 0; i < 9; i++) z.karte(180, 28 + i * 16, 92, 8, 0, i % 2 ? DUNKEL : WEISS); z.hand(180, 200, 150, 34, 'Hand darunter'); z.pfeil(278, 156, 278, 100, 278, 36); z.text(74, 96, 'gerader'); z.text(74, 116, 'Turm'); },
  'phaced-3'(z) { pakete(z, [[62, 112, -16, 1], [298, 112, 16, 1], [180, 104, 0]]); z.finger(180, 58, 10); z.finger(180, 150, 10); z.pfeil(136, 70, 180, 14, 226, 68); z.text(62, 190, 'wartet'); z.text(298, 190, 'wartet'); z.text(180, 204, 'dreht sich'); },
  'one-hand-kickflip-4'(z) { z.karte(180, 100, 116, 74, 0); z.finger(122, 137, 12); z.finger(238, 63, 12); z.hand(180, 204, 160, 32, 'offene Hand'); z.pfeil(96, 84, 100, 30, 166, 30); z.text(68, 164, 'Daumen'); z.text(298, 44, 'Mittelfinger'); },
  'spring-spin-4'(z) { for (let i = 0; i < 9; i++) z.karte(84 + i * 24, 142 - Math.sin(i / 8 * Math.PI) * 20, 10, 62, -30 + i * 7.5, i % 2 ? DUNKEL : WEISS); z.karte(180, 58, 84, 56, 0, ORANGE); z.hand(46, 146, 60, 90, ''); z.hand(314, 146, 60, 90, ''); z.pfeil(118, 74, 116, 22, 170, 18); z.text(290, 40, 'kreiselt'); z.text(180, 212, 'der Strom schiebt sie an'); },
  'two-card-twirl-3'(z) { z.karte(146, 100, 74, 110, -20, DUNKEL); z.karte(214, 100, 74, 110, 20); z.finger(180, 160, 13); z.finger(104, 150, 12); z.pfeil(230, 30, 180, 6, 130, 30); z.text(292, 176, 'Daumen und'); z.text(292, 196, 'Mittelfinger'); z.text(62, 190, 'Zeigefinger'); },
  'one-hand-table-shuffle-3'(z) { z.karte(124, 126, 82, 116, 14); z.karte(236, 126, 82, 116, -14, DUNKEL); z.finger(180, 80, 14); z.finger(58, 140, 12); z.finger(302, 140, 12); z.pfeil(16, 140, 24, 140, 38, 140); z.pfeil(344, 140, 336, 140, 322, 140); z.text(180, 36, 'Zeigefinger hebt die Ecken'); z.text(52, 212, 'Daumen'); z.text(290, 212, 'kleiner Finger'); },
  'hand-of-god-3'(z) { z.karte(180, 104, 66, 94, 0); z.finger(180, 104, 5); z.glied(96, 204, 90, 150, 142, 118, 1); for (const [x, y] of [[62, 60], [40, 100], [44, 142]]) z.glied(96, 204, 62, 160, x, y); z.pfeil(236, 172, 300, 150, 300, 84); z.text(180, 32, 'Karte bleibt am Punkt'); z.text(272, 206, 'nur die Hand wandert'); },
  'trinity-4'(z) { for (const x of [92, 268]) { z.karte(x - 32, 98, 84, 14, -60); z.karte(x + 32, 98, 84, 14, 60); z.karte(x, 144, 92, 14, 0, DUNKEL); z.hand(x, 184, 120, 30, x < 180 ? 'eine Hand' : 'andere Hand'); } z.pfeil(148, 44, 180, 28, 212, 44); z.text(180, 220, 'aus eins wird zwei'); },
  // Dritte Runde: Netsky bis Tesla
  'netsky-4'(z) { pakete(z, [[180, 112, 0, 1], [76, 108, -14], [284, 108, 14]], 56, 80); z.pfeil(38, 62, 70, 30, 112, 52); z.pfeil(248, 52, 290, 30, 322, 62); z.text(180, 44, 'Mitte still'); z.text(180, 214, 'beide gleichzeitig'); },
  'gandhis-flip-flop-2'(z) { z.karte(196, 122, 130, 24, 0, DUNKEL); z.hand(196, 176, 170, 32, 'eine Hand'); z.karte(196, 86, 130, 14, 0); z.pfeil(96, 128, 70, 84, 112, 52); z.text(196, 40, 'klappt einmal herum'); z.text(312, 126, 'Deck ruhig'); },
  'satwotm-5'(z) { pakete(z, [[84, 104, -24], [130, 108, 18, 1], [230, 108, -18, 1], [276, 104, 24]], 48, 72); z.hand(106, 184, 120, 30, 'eine Hand'); z.hand(254, 184, 120, 30, 'andere Hand'); z.pfeil(40, 70, 60, 34, 104, 38); z.pfeil(320, 70, 300, 34, 256, 38); z.text(180, 26, 'im selben Takt'); },
  'eye-cut-4'(z) { for (const [x, s] of [[96, -1], [264, 1]]) { for (let i = 0; i < 4; i++) z.karte(x + s * (i * 16 - 24), 100, 46, 70, s * (i * 14 - 20), i % 2 ? DUNKEL : WEISS); z.hand(x, 178, 130, 30, s < 0 ? 'eine Hand' : 'andere Hand'); } z.text(180, 26, 'zwei Sekunden halten'); },
  'boooom-2'(z) { pakete(z, [[106, 74, -24], [254, 74, 24, 1], [106, 152, 24, 1], [254, 152, -24]], 50, 70); z.finger(180, 113, 13); z.text(180, 26, 'platzt auf'); z.text(180, 214, 'dann ganz still'); },
  'sideflow-4'(z) { for (let i = 0; i < 10; i++) z.karte(92 + i * 21, 72 + Math.pow(i / 9, 2) * 84, 62, 8, 4 + i * 5, i % 2 ? DUNKEL : WEISS); z.hand(56, 72, 74, 40, 'oben'); z.hand(300, 184, 100, 34, 'fängt auf'); z.pfeil(140, 38, 226, 34, 296, 84); z.text(108, 182, 'zur Seite'); },
  'preqel-3'(z) { pakete(z, [[84, 110, -10], [180, 110, 0, 1], [276, 110, 10]], 58, 84); for (const [x, y] of [[92, 66], [76, 154], [180, 66], [180, 154], [268, 66], [284, 154]]) z.finger(x, y, 9); z.text(180, 26, 'je zwei Haltepunkte'); z.text(180, 208, 'Punkt = Finger'); },
  'smorgasbord-2'(z) { pakete(z, [[150, 118, -28], [196, 104, 6, 1], [236, 130, 34]], 50, 76); z.hand(190, 198, 170, 32, 'diese Hand hält'); z.glied(350, 44, 318, 58, 270, 96, 1); z.text(276, 30, 'freie Hand hilft'); z.text(66, 60, 'zehn Sekunden'); },
  'false-sybil-2'(z) { for (let i = 0; i < 6; i++) z.karte(180, 156 - i * 9, 130, 8, 0, DUNKEL); z.karte(180, 92, 130, 12, 0, ORANGE); z.pfeil(290, 60, 270, 90, 252, 92); z.text(278, 46, 'offene Karte'); z.text(180, 200, 'am Ende wieder oben'); },
  'railslide-3'(z) { z.karte(200, 92, 100, 58, 0); z.hand(80, 176, 120, 34, 'stößt an'); z.hand(284, 176, 120, 34, 'wartet'); z.pfeil(118, 104, 124, 40, 196, 34); z.text(296, 44, 'eine Drehung'); z.text(182, 218, 'kurzer Weg'); },
  'clustercuss-3'(z) { z.karte(196, 128, 96, 62, 0); z.glied(70, 196, 76, 100, 134, 28, 1); z.glied(92, 206, 120, 190, 150, 172, 0); z.glied(110, 214, 150, 206, 184, 184, 0); z.pfeil(268, 160, 300, 120, 264, 82); z.text(176, 30, 'Zeigefinger gestreckt', 'start'); z.text(290, 200, 'Päckchen dreht'); },
  'nova-4'(z) { [[52, 80, -26, 0], [104, 130, 14, 1], [156, 82, -8, 0], [208, 132, 10, 1], [258, 82, -10, 0], [310, 126, 24, 1]].forEach(([x, y, w, d]) => { if (d) pakete(z, [[x, y, w, 1]], 46, 68); else z.karte(x, y, 46, 68, w); }); z.text(180, 26, 'hell = eine Karte'); z.text(180, 212, 'dunkel = Päckchen'); },
  'akimbo-3'(z) { z.karte(110, 112, 56, 82, 0); z.karte(176, 112, 56, 82, 0, DUNKEL); z.karte(286, 112, 56, 82, 0); z.finger(72, 112, 12); z.pfeil(80, 52, 130, 38, 180, 52); z.text(180, 24, 'schieben, nicht ziehen'); z.text(180, 202, 'Kante schiebt Kante'); },
  'foursquare-3'(z) { pakete(z, [[110, 76, -6], [250, 76, 6, 1], [110, 162, 6, 1], [250, 162, -6]], 58, 72); [[110, 76, '1'], [250, 76, '2'], [110, 162, '3'], [250, 162, '4']].forEach(([x, y, t]) => z.text(x, y + 6, `<tspan fill="#141416">${t}</tspan>`)); z.text(180, 124, 'fester Platz'); z.text(180, 26, 'je ein Finger pro Päckchen'); },
  'yin-yang-fan-3'(z) { kranz(z, 122, 116, 58, 18, 52, -90, 90, 11, WEISS); kranz(z, 238, 116, 58, 18, 52, -100, -270, 11, ORANGE); z.text(92, 150, 'Vorderseite'); z.text(258, 90, 'Rückseite'); },
  'slinky-2'(z) { for (let i = 0; i < 11; i++) z.karte(80 + i * 20, 110 - Math.sin(i / 10 * Math.PI) * 26, 12, 70, -20 + i * 4, i % 2 ? DUNKEL : WEISS); z.hand(42, 150, 56, 80, ''); z.hand(318, 150, 56, 80, ''); z.text(180, 26, 'wie eine Spiralfeder'); z.text(180, 200, 'gleiche Abstände'); },
  'blumen-dribble-5'(z) { kranz(z, 180, 118, 60, 16, 78, -130, 130, 20); z.finger(180, 118, 13); z.pfeil(66, 158, 60, 60, 132, 22); z.text(56, 40, 'im Bogen'); z.text(180, 218, 'Karten rieseln nach'); },
  'tokyo-twirl-5'(z) { z.hand(70, 172, 110, 34, 'eine Hand'); z.hand(290, 172, 110, 34, 'andere Hand'); z.karte(290, 104, 54, 78, 0); z.pfeil(90, 60, 180, 8, 268, 48); z.text(180, 210, 'auf einer Höhe'); z.text(180, 158, 'wirbelt'); },
  'erdnase-go-round-3'(z) { z.karte(96, 150, 104, 22, 0, DUNKEL); z.karte(270, 128, 92, 18, 0); z.hand(96, 188, 130, 30, 'Deck'); z.hand(270, 178, 130, 34, 'wartet schon'); z.pfeil(110, 116, 176, 36, 252, 100); z.text(180, 34, 'nur wenige Zentimeter'); },
  'feldspar-3'(z) { pakete(z, [[128, 90, -34], [168, 110, -6, 1], [206, 92, 22], [242, 128, 48, 1]], 48, 74); z.hand(184, 196, 160, 32, 'eine Hand'); z.finger(228, 58, 11); z.pfeil(250, 48, 286, 54, 294, 88); z.text(292, 34, 'nur ein Finger'); },
  'firebolt-3'(z) { pakete(z, [[180, 60, 0], [250, 116, 0, 1], [180, 166, 0], [110, 116, 0, 1]], 42, 58); z.pfeil(226, 50, 262, 56, 268, 76); z.pfeil(268, 160, 256, 184, 216, 182); z.pfeil(134, 182, 100, 180, 92, 156); z.pfeil(92, 76, 100, 54, 146, 50); z.text(180, 120, 'Runde'); z.text(180, 220, 'Ende = Anfang'); },
  'bracket-cut-4'(z) { [[70, 150, '1'], [180, 118, '2'], [290, 86, '3']].forEach(([x, y, t], i) => { z.karte(x, y + 26, 96, 12, 0, DUNKEL); pakete(z, [[x, y - 26, i * 12 - 12]], 48, 68); z.text(x, y - 20, `<tspan fill="#141416">${t}</tspan>`); }); z.text(86, 40, 'Stufe für Stufe'); z.text(180, 214, 'nach jeder Stufe schließen'); },
  'stoneroller-2'(z) { z.karte(136, 112, 108, 74, 14); z.karte(226, 120, 108, 74, 14, DUNKEL); z.finger(181, 116, 6); z.pfeil(196, 40, 186, 60, 182, 90); z.text(206, 30, 'nur ein Stück'); z.text(180, 208, 'Ecken haken ein'); },
  'tesla-3'(z) { pakete(z, [[122, 116, 0], [238, 116, 0, 1]], 64, 92); z.pfeil(66, 92, 74, 40, 128, 40); z.pfeil(294, 92, 286, 40, 232, 40); z.text(180, 26, 'wie Zahnräder'); z.text(180, 206, 'eins treibt das andere an'); },
});
// Bewegungen: Die Teile laufen vom Anfang in die gezeichnete Lage (oder von dort weiter).
// Nummern sind die Stellen der Teile in der Zeichnung. Winkel und Wege gelten für Rechtshänder.
function bewegungen(teile, links) {
  const m = links ? -1 : 1, X = (x) => (links ? 360 - x : x);
  const zahl = (n) => Math.round(n * 100) / 100;
  // Lage eines Teils, wieder zurückgerechnet auf Rechtshänder.
  const lage = (i) => {
    const t = teile[i].match(/translate\(([-\d.]+) ([-\d.]+)\)(?: rotate\(([-\d.]+)\))?/);
    if (t) return [X(+t[1]), +t[2], m * (+t[3] || 0)];
    const p = teile[i].match(/d="M([-\d.]+) ([-\d.]+)/) ?? teile[i].match(/cx="([-\d.]+)" cy="([-\d.]+)"/) ?? [0, 180, 115];
    return [X(+p[1]), +p[2], 0];
  };
  const gib = (i, f, um, achse) => {
    const [x, y] = um ?? lage(i);
    const daten = { c: [X(x), y], ...(achse && { a: m * achse }), f: f.map(([t, dx = 0, dy = 0, w = 0, s = 1, o = 1]) => [t, m * dx, dy, m * w, s, o].map(zahl)) };
    teile[i] = `<g data-b='${JSON.stringify(daten)}'>${teile[i]}</g>`;
  };
  const jede = (wer, f) => [].concat(wer).forEach(f);
  const h = {
    lage, gib, bis: (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i),
    // von [dx, dy, Winkel, Streckung] in die gezeichnete Lage
    von: (wer, start, { um, t = [0.12, 0.6], auf, achse } = {}) => jede(wer, (i) => gib(i, [[0, ...h.voll(start, auf)], [t[0], ...h.voll(start, auf)], ...(auf ? [[t[0] + 0.03, ...h.voll(start)]] : []), [t[1]], [1]], um, achse)),
    nach: (wer, end, { um, t = [0.15, 0.65], achse } = {}) => jede(wer, (i) => gib(i, [[0], [t[0]], [t[1], ...h.voll(end)], [1, ...h.voll(end)]], um, achse)),
    voll: ([dx = 0, dy = 0, w = 0, s = 1], auf) => [dx, dy, w, s, auf ? 0 : 1],
    weg: (wer) => jede(wer, (i) => gib(i, [[0, 0, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0]])),
    // Fächer: alle Karten liegen zuerst auf der ersten. mit = Finger, die mit der letzten Karte gehen.
    faecher(a, b, mit = []) {
      const [x, y, w0] = lage(a);
      const letzte = lage(b)[2];
      for (let i = a; i <= b; i++) h.von(i, [0, 0, w0 - lage(i)[2]]);
      jede(mit, (i) => h.von(i, [0, 0, w0 - letzte], { um: [x, y] }));
    },
    // Flach liegende Karten wölben sich in die gezeichnete Form.
    biegen: (wer, start = 0.12, achse) => jede(wer, (i) => h.von(i, [0, 0, 0, start], { achse })),
    // Karten starten alle dort, wo Karte "an" liegt.
    aus: (wer, an, opt) => { const [x, y] = lage(an); jede(wer, (i) => { const [a, b] = lage(i); h.von(i, [x - a, y - b], opt); }); },
    gleich: (wer, an) => { const x = lage(an)[0]; jede(wer, (i) => h.von(i, [x - lage(i)[0], 0])); },
  };
  return h;
}
const bewegt = {
  'netsky-4'(h) { h.nach([2, 3], [0, 0, 180], { um: [76, 108] }); h.nach([4, 5], [0, 0, 180], { um: [284, 108] }); },
  'gandhis-flip-flop-2'(h) { h.nach(2, [0, 0, 360], { um: [196, 122], t: [0.12, 0.8] }); },
  'satwotm-5'(h) { h.nach([0, 1], [0, 0, 180], { um: [84, 104] }); h.nach([6, 7], [0, 0, -180], { um: [276, 104] }); },
  'boooom-2'(h) { [[0, 74, 39], [2, -74, 39], [4, 74, -39], [6, -74, -39]].forEach(([i, x, y]) => h.von([i, i + 1], [x, y, i % 4 ? -40 : 40], { t: [0.15, 0.4] })); },
  'sideflow-4'(h) { h.bis(0, 9).forEach((i) => h.von(i, [92 - h.lage(i)[0], 72 - h.lage(i)[1]], { t: [0.1 + (9 - i) * 0.04, 0.35 + (9 - i) * 0.04], auf: true })); },
  'railslide-3'(h) { h.nach(0, [0, 0, 360], { t: [0.15, 0.7] }); },
  'clustercuss-3'(h) { h.nach(0, [0, 0, -180], { t: [0.15, 0.7] }); },
  'akimbo-3'(h) { h.von(0, [-46]); h.von(1, [-46]); h.von(3, [-46]); },
  'yin-yang-fan-3'(h) { h.bis(0, 10).forEach((i) => h.von(i, [0, 0, -90 - h.lage(i)[2]], { um: [122, 116], t: [0.1, 0.45] })); h.bis(11, 21).forEach((i) => h.von(i, [0, 0, -100 - h.lage(i)[2]], { um: [238, 116], t: [0.45, 0.8] })); },
  'slinky-2'(h) { h.bis(0, 10).forEach((i) => h.von(i, [80 - h.lage(i)[0], 110 - h.lage(i)[1]])); },
  'blumen-dribble-5'(h) { h.bis(0, 19).forEach((i) => h.von(i, [0, 0, -130 - h.lage(i)[2]], { um: [180, 118], t: [0.1, 0.75] })); },
  'tokyo-twirl-5'(h) { h.von(2, [-220, 0, -360], { t: [0.15, 0.7] }); },
  'erdnase-go-round-3'(h) { h.gib(1, [[0, -174, 2], [0.15, -174, 2], [0.4, -90, -52, 180], [0.65, 0, 0, 360], [1, 0, 0, 360]], [270, 128]); },
  'firebolt-3'(h) { h.nach(h.bis(0, 7), [0, 0, 360], { um: [180, 113], t: [0.1, 0.9] }); },
  'stoneroller-2'(h) { h.von(0, [-34]); h.von(1, [34]); },
  'tesla-3'(h) { h.nach([0, 1], [0, 0, 180], { um: [122, 116] }); h.nach([2, 3], [0, 0, -180], { um: [238, 116] }); },
  'hummingbird-4'(h) { h.nach([0, 1], [0, 0, 180], { um: [62, 104], t: [0.1, 0.4] }); h.nach([6, 7], [0, 0, 180], { um: [298, 104], t: [0.45, 0.75] }); },
  'double-barrel-3'(h) { h.nach(0, [0, 0, 360], { t: [0.12, 0.75] }); h.nach(1, [0, 0, 360], { t: [0.12, 0.75] }); },
  'mockingod-3'(h) { h.nach(0, [0, 0, 360], { um: [126, 92], t: [0.12, 0.75] }); h.nach(1, [0, 0, 360], { um: [234, 92], t: [0.12, 0.75] }); },
  'cobra-cut-4'(h) { h.von(1, [-146, 58, 18], { t: [0.1, 0.35] }); h.von([2, 3], [-60, 20], { t: [0.25, 0.5] }); },
  'snake-cascade-4'(h) { h.bis(0, 8).forEach((i) => h.von(i, [180 - h.lage(i)[0], 48 - h.lage(i)[1]], { t: [0.1 + (8 - i) * 0.05, 0.35 + (8 - i) * 0.05], auf: true })); },
  'nimbus-5'(h) { for (const [a, x] of [[0, 72], [2, 180], [4, 288]]) h.nach([a, a + 1], [0, 0, 180], { um: [x, 108] }); },
  'naoki-fan-4'(h) { h.bis(0, 23).forEach((i) => h.von(i, [0, 0, -15 * i], { um: [180, 112], t: [0.1, 0.75] })); },
  'cake-fan-3'(h) { h.bis(0, 8).forEach((i) => h.von(i, [80 - i * 20, i * 10 - 40, 4 - i * 9])); },
  'waterwheel-4'(h) { h.bis(0, 9).forEach((i) => h.von(i, [0, 0, -80 - h.lage(i)[2]], { um: [180, 146], t: [0.1 + (9 - i) * 0.03, 0.4 + (9 - i) * 0.03] })); },
  'v-cascade-4'(h) { h.bis(0, 11).forEach((i) => { const n = i >> 1; h.von(i, [(i % 2 ? 1 : -1) * n * 18, -n * 17], { t: [0.1 + (5 - n) * 0.06, 0.35 + (5 - n) * 0.06] }); }); },
  'super-fan-5'(h) { h.bis(0, 23).forEach((i) => h.von(i, [0, 0, 172 - 15 * i], { um: [180, 112], t: [0.15, 0.8] })); },
  'flower-fan-5'(h) { h.bis(0, 22).forEach((i) => h.von(i, [0, 0, -150 - h.lage(i)[2]], { um: [180, 118], t: [0.1, 0.75] })); },
  'yo-3'(h) { h.bis(0, 8).forEach((i) => h.von(i, [0, 172 - h.lage(i)[1]], { t: [0.12, 0.5] })); },
  'phaced-3'(h) { h.nach([4, 5], [0, 0, 180], { um: [180, 104] }); },
  'one-hand-kickflip-4'(h) { h.nach(0, [0, 0, 360], { t: [0.12, 0.7], achse: -33 }); },
  'spring-spin-4'(h) { h.nach(9, [0, 0, 360], { t: [0.12, 0.85] }); h.bis(0, 8).forEach((i) => h.von(i, [84 - h.lage(i)[0], 0], { t: [0.1 + (8 - i) * 0.05, 0.35 + (8 - i) * 0.05], auf: true })); },
  'two-card-twirl-3'(h) { h.von(0, [0, 0, 40], { um: [180, 160] }); h.von(3, [0, 0, 40], { um: [180, 160] }); },
  'one-hand-table-shuffle-3'(h) { h.von([0, 3], [-14]); h.von([1, 4], [14]); },
  'hand-of-god-3'(h) { h.gib(2, [[0], [0.3, 0, 0, -22], [0.7, 0, 0, 16], [1]], [180, 104]); h.gib(3, [[0], [0.3, 0, 0, -22], [0.7, 0, 0, 16], [1]], [180, 104]); h.gib(4, [[0], [0.3, 0, 0, -22], [0.7, 0, 0, 16], [1]], [180, 104]); h.gib(5, [[0], [0.3, 0, 0, -22], [0.7, 0, 0, 16], [1]], [180, 104]); },
  'trinity-4'(h) { h.von([4, 5, 6], [-176], { t: [0.15, 0.6] }); },
  'duck-change-3'(h) { h.gib(0, [[0, -66], [0.2, -66], [0.4, -30, 26], [0.6], [1]]); },
  'laser-deal-3'(h) { h.gib(1, [[0, 26, -8], [0.2, 26, -8], [0.6, -64, 10, -12], [1, -64, 10, -12]]); h.von(2, [-70, 0], { t: [0.15, 0.6] }); },
  'spring-triangle-4'(h) { h.bis(0, 5).forEach((i) => h.von(i, [186 - h.lage(i)[0], 50 - h.lage(i)[1]], { t: [0.1 + (5 - i) * 0.06, 0.4 + (5 - i) * 0.06], auf: true })); },
  'mockingbird-4'(h) { h.nach([0, 1], [0, 0, 180], { um: [84, 98] }); h.nach([2, 3], [0, 0, 180], { um: [276, 98] }); },
  'trigger-3'(h) { h.nach(3, [0, 0, 360], { um: [180, 98], t: [0.12, 0.7] }); },
  'padiddle-4'(h) { h.gib(0, [[0], [0.25, 0, 0, 5], [0.5], [0.75, 0, 0, -5], [1]], [180, 80]); h.gib(1, [[0], [0.12, 4], [0.37, -4], [0.62, 4], [0.87, -4], [1]]); },
  'anti-faro-2'(h) { h.von([0, 2, 4, 6], [32]); h.von([1, 3, 5, 7], [-32]); },
  'table-faro-4'(h) { h.von([1, 3, 5, 7, 9], [-24]); h.von([2, 4, 6, 8, 10], [24]); },
  'anaconda-2'(h) { h.gleich(h.bis(2, 9), 1); },
  'anaconda-4'(h) { h.von(0, [0, 58]); h.von(15, [0, -58]); for (const i of h.bis(1, 14)) h.von(i, [0, (113 - h.lage(i)[1]) * 0.75]); },
  'arm-spread-catch-5'(h) {
    const xs = h.bis(0, 8).map((i) => h.lage(i)[0]);
    h.nach([9, 10], [xs[0] - xs[8]], { t: [0.12, 0.7] });
    xs.forEach((x, i) => { if (i) h.nach(i, [xs[0] - x], { t: [0.12 + 0.58 * ((xs[8] - x) / (xs[8] - xs[0])), 0.71] }); });
  },
  'around-the-world-3'(h) { h.weg([6, 7]); h.gib(5, [[0], [0.12], [0.36, 98, -58, 90], [0.6, 198, 0, 60], [1, 198, 0, 60]]); },
  'back-drop-3'(h) { h.weg(2); h.gib(0, [[0], [0.15], [0.35, -97, 52, -66], [0.55, -182, 72, -116], [1, -182, 72, -116]]); },
  'card-spin-2'(h) { h.von(2, [0, -30]); },
  'card-spin-4'(h) { h.nach(3, [-12, 12], { t: [0.05, 0.15] }); h.nach(1, [0, 0, 360], { t: [0.12, 0.85] }); },
  'card-spring-2'(h) { h.biegen(h.bis(1, 5)); h.von(6, [-9]); h.von(7, [9]); },
  'card-spring-4'(h) { h.von(7, [0, -14], { t: [0.35, 0.6], auf: true }); h.von(8, [0, -34], { t: [0.12, 0.45], auf: true }); },
  'cascade-4'(h) { h.biegen(h.bis(0, 4)); h.von([7, 8], [0, -10]); },
  'cascade-5'(h) { h.von(5, [0, -36], { t: [0.12, 0.45], auf: true }); h.von(4, [0, -22], { t: [0.35, 0.65], auf: true }); h.von(8, [9, -3]); h.von(9, [-9, -3]); },
  'charlier-cut-3'(h) { h.von(6, [0, 0, 27], { um: [280, 86] }); },
  'charlier-cut-4'(h) { h.von(7, [0, 0, -13], { um: [281, 90] }); h.von(0, [-6, 26]); },
  'charlier-cut-5'(h) { h.von(6, [0, 0, 22], { um: [283, 95] }); },
  'corner-grip-4'(h) { h.von(1, [0, 0, h.lage(0)[2] - h.lage(1)[2]], { um: [142, 60] }); h.von(3, [66, -90]); },
  'crazy-aerial-2'(h) { h.nach(1, [22, -34, 18]); },
  'crazy-aerial-4'(h) { h.gib(2, [[0, 0, 92, -38], [0.12, 0, 92, -38], [0.36, 0, 0, 142], [0.6, 0, 92, 322], [1, 0, 92, 322]]); },
  'deck-flip-3'(h) { h.gib(1, [[0, 0, 26, 28], [0.12, 0, 26, 28], [0.36, 0, -22, -62], [0.6, 0, 26, -152], [1, 0, 26, -152]]); },
  'dribble-3'(h) { h.biegen(h.bis(1, 5)); h.von(6, [-9]); h.von(7, [9]); },
  'dribble-4'(h) { h.von(8, [0, -44], { t: [0.1, 0.4], auf: true }); h.von(7, [0, -28], { t: [0.25, 0.55], auf: true }); h.von(6, [0, -14], { t: [0.4, 0.7], auf: true }); },
  'endless-cut-3'(h) {
    h.gib(0, [[0], [0.12], [0.4, 94, -46], [0.68, 188], [1, 188]]); h.gib(1, [[0], [0.12], [0.4, 94, -46], [0.68, 188], [1, 188]]);
    h.gib(2, [[0], [0.12], [0.4, -94, 46], [0.68, -188], [1, -188]]); h.gib(3, [[0], [0.12], [0.4, -94, 46], [0.68, -188], [1, -188]]);
  },
  'false-cut-2'(h) { h.von([4, 5], [64, -26]); },
  'false-cut-3'(h) { h.von([2, 3], [70, -28]); },
  'false-cut-4'(h) { h.von([0, 1], [60, -34]); },
  'false-shuffle-2'(h) { h.von(4, [76, -22]); },
  'false-shuffle-4'(h) { h.von(2, [78, -30]); },
  'faro-fan-4'(h) { h.faecher(0, 12); h.faecher(13, 25); },
  'faro-shuffle-4'(h) { h.von([0, 2, 4, 6], [-22]); h.von([1, 3, 5, 7], [22]); },
  'faro-shuffle-5'(h) { h.von(0, [-28]); h.von(1, [28]); },
  'ferris-twirl-3'(h) { h.gib(0, [[0], [0.1], [0.45, 0, 0, 0, -1], [0.8], [1]], [178, 112], -59); },
  'flick-2'(h) { h.nach(0, [0, 0, 360], { um: h.lage(1), t: [0.12, 0.85] }); },
  'flicker-shot-5'(h) { h.gib(4, [[0, -122, 106, -180], [0.12, -122, 106, -180], [0.36], [0.6, 122, 106, 180], [1, 122, 106, 180]]); },
  'flying-packet-3'(h) { h.weg([2, 3]); h.gib(1, [[0], [0.12], [0.36, 78, -68, -70], [0.5, 156, -16, -136], [0.6, 172, 19, -150], [1, 172, 19, -150]]); },
  'fountain-toss-3'(h) { h.gib(2, [[0, -100, 58, 66], [0.12, -100, 58, 66], [0.36], [0.6, 96, 48, -24], [1, 96, 48, -24]]); },
  'friffle-4'(h) { h.bis(0, 5).forEach((i) => { const [x, y, w] = h.lage(6), [a, b, c] = h.lage(i); h.von(i, [x - a, y - b, w - c], { t: [0.1 + i * 0.06, 0.4 + i * 0.06] }); }); },
  'hand-spread-3'(h) { const [x, y, w] = h.lage(0); for (const i of h.bis(1, 8)) { const [a, b, c] = h.lage(i); h.von(i, [x - a, y - b, w - c]); } h.von(10, [x - h.lage(8)[0]]); },
  'hindu-shuffle-4'(h) { h.von(0, [0, h.lage(1)[1] - h.lage(0)[1]]); },
  'hot-shot-cut-3'(h) { h.nach(4, [-9, -28], { t: [0.2, 0.42] }); },
  'hot-shot-cut-5'(h) { h.gib(2, [[0, -100, 78, -90], [0.12, -100, 78, -90], [0.36], [0.6, 113, 106, 130], [1, 113, 106, 130]]); },
  'kalush-cut-3'(h) { for (const i of [2, 3]) h.gib(i, [[0, 0, 0, 0, -1], [0.12, 0, 0, 0, -1], [0.6], [1]]); },
  'kryptonite-3'(h) { h.nach(1, [0, 0, 94], { um: [170, 162] }); },
  'lepaul-spread-3'(h) { for (const i of h.bis(2, 6)) h.von(i, [0, 0, 0, 0.12], { achse: 90 }); h.von(7, [0, -8]); h.von(8, [0, 8]); },
  'lepaul-spread-4'(h) { for (const i of h.bis(0, 12)) { const [x, , w] = h.lage(i); h.von(i, [(180 - x) * 0.85, 0, -w * 0.85]); } h.von(13, [(180 - h.lage(0)[0]) * 0.85]); h.von(14, [(180 - h.lage(12)[0]) * 0.85]); },
  'one-hand-close-3'(h) { const [x, y, w] = h.lage(0), r = h.lage(3)[2] - w; for (const i of h.bis(1, 3)) h.nach(i, [0, 0, w - h.lage(i)[2]]); h.nach(4, [0, 0, -r], { um: [x, y] }); },
  'one-hand-fan-4'(h) { h.faecher(0, 7); h.von(8, [-26, 8]); },
  'one-hand-shuffle-4'(h) { h.von(0, [-20]); h.von(1, [20]); },
  'overhand-shuffle-3'(h) { h.von(7, [66, -46, 14]); },
  'packet-muscle-pass-2'(h) { h.von(2, [-10]); h.von(3, [10]); },
  'packet-muscle-pass-4'(h) { h.von(2, [0, 62], { t: [0.3, 0.45] }); },
  'pinky-break-3'(h) { h.von(1, [0, 8, 8], { um: [76, 116] }); h.von(2, [0, 24]); },
  'pinky-break-4'(h) { h.von(3, [22, 6]); },
  'pirouette-3'(h) { h.nach([2, 3], [-26], { t: [0.12, 0.25] }); h.nach(0, [0, 0, 360], { t: [0.14, 0.85] }); },
  'pressure-fan-3'(h) { h.biegen(h.bis(1, 5)); },
  'pressure-fan-4'(h) { h.faecher(0, 8, 10); },
  'reverse-fan-3'(h) { h.faecher(0, 8, 11); },
  'revolution-cut-3'(h) { const w = h.lage(1)[2]; h.gib(1, [[0, 0, 0, -w], [0.12, 0, 0, -w], [0.7, 0, 0, 180 - w], [1, 0, 0, 180 - w]]); },
  'ribbon-spread-3'(h) { h.gleich(h.bis(2, 8), 1); },
  'ribbon-spread-4'(h) { h.von([10, 11, 12, 13], [-140], { t: [0.12, 0.7] }); h.bis(1, 9).forEach((i, n) => h.von(i, [0, -4], { t: [0.12 + n * 0.062, 0.18 + n * 0.062], auf: true })); },
  'ribbon-turnover-2'(h) { h.von(9, [0, 0, -16], { um: [150, 166] }); h.von(10, [0, 16]); },
  'riffle-bridge-3'(h) { h.biegen(h.bis(1, 5)); h.von(8, [0, -24]); },
  'riffle-bridge-4'(h) { h.bis(10, 13).forEach((i, n) => h.von(i, [0, -36], { t: [0.1 + n * 0.12, 0.3 + n * 0.12], auf: true })); },
  'riffle-bridge-6'(h) { h.biegen(h.bis(0, 4)); h.von([7, 8], [0, -10]); },
  'riffle-fan-3'(h) { h.biegen(h.bis(1, 5)); h.von(6, [-9]); h.von(7, [9]); },
  'riffle-tisch-3'(h) { h.biegen(h.bis(1, 5)); h.von(6, [0, 46]); },
  'rosetta-shuffle-3'(h) { h.faecher(0, 8); },
  's-fan-4'(h) { h.faecher(0, 8); h.faecher(9, 17); },
  'scissor-cut-2'(h) { h.von(1, [0, 0, 100], { um: h.lage(3) }); },
  'shovel-cut-3'(h) { h.von(1, [0, 0, -98], { um: h.lage(3) }); },
  'smear-fan-3'(h) { h.faecher(0, 9, [11, 12]); },
  'square-display-4'(h) { h.von([0, 2, 4], [-26, -6]); h.von([1, 3, 5], [26, 6]); },
  'strip-shuffle-3'(h) { h.von(0, [h.lage(1)[0] - h.lage(0)[0]]); },
  'swing-cut-4'(h) { h.von(1, [0, 0, h.lage(0)[2] - h.lage(1)[2]], { um: h.lage(2).slice(0, 2).map((v, i) => (i ? 184 : v)) }); },
  'swing-cut-5'(h) { const [x, y, w] = h.lage(0), [a, b] = h.lage(1); h.nach(1, [x - a, y - b, w]); },
  'swivel-cut-3'(h) { h.von(1, [0, 0, h.lage(0)[2] - h.lage(1)[2]], { um: h.lage(2) }); },
  'thumb-fan-4'(h) { h.faecher(0, 8, 11); },
  'tornado-cut-3'(h) { h.nach(h.bis(0, 5), [0, 0, 180], { um: [180, 116], t: [0.12, 0.7] }); },
  'triple-cut-5'(h) { h.gib(1, [[0], [0.42], [0.55, -56, -16], [0.68, -111], [1, -111]]); h.gib(2, [[0], [0.1], [0.23, -56, -16], [0.36, -111], [0.42, -111], [0.55, -167, -16], [0.68, -222], [1, -222]]); },
  'under-pressure-4'(h) { const [, , a] = h.lage(0), b = h.lage(7)[2]; for (const i of h.bis(0, 7)) { const w = h.lage(i)[2]; h.gib(i, [[0, 0, 0, a - w], [0.1, 0, 0, a - w], [0.42], [0.52], [0.84, 0, 0, b - w], [1, 0, 0, b - w]]); } },
  'z-grip-2'(h) { h.von(2, [0, 0, -11], { um: [289, 128] }); h.von(3, [0, 36]); },
  'z-grip-4'(h) { h.von(1, [0, 0, 13], { um: [77, 134] }); h.von(4, [0, 40]); },
  'z-grip-5'(h) { for (const i of [1, 2]) { const [x, y] = h.lage(0), [a, b, w] = h.lage(i); h.von(i, [x - a, y - b, -w], { t: i === 2 ? [0.1, 0.35] : [0.4, 0.65] }); } },
};
for (const id of Object.keys(bewegt)) if (!schritte[id]) throw new Error(`Bewegung ohne Zeichnung: ${id}`);
for (const [id, male] of Object.entries(schritte)) {
  for (const links of [false, true]) {
    const z = zeichnung(links, 360, 230, 16);
    male(z.api);
    bewegt[id]?.(bewegungen(z.teile, links));
    fs.writeFileSync(new URL(`../media/skizzen/s-${id}${links ? '-links' : ''}.svg`, import.meta.url), z.svg());
  }
}
