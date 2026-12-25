// Zeichnet die eigenen Skizzen für beide Hände: node tools/skizzen.mjs
import fs from 'node:fs';
const B = 480, H = 300, ORANGE = '#FF9F0A', HELL = '#F5F5F7';

function zeichnung(links) {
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
    finger(x, y) {
      teile.push(`<circle cx="${X(x)}" cy="${y}" r="12" fill="${ORANGE}" stroke="#141416" stroke-width="3"/>`);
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
