// Texte sind für Rechtshänder geschrieben. Seiten stehen in geschweiften
// Klammern, z. B. "{linke} Hand". Für Linkshänder wird die Seite getauscht.
const KLAMMER = /\{([^{}]+)\}/g;

export function istSeitenwort(wort) {
  return /^(links|rechts|linke[nrsm]?|rechte[nrsm]?|im Uhrzeigersinn|gegen den Uhrzeigersinn)$/i.test(wort);
}

function tausche(wort) {
  if (/^im Uhrzeigersinn$/i.test(wort)) return 'gegen den Uhrzeigersinn';
  if (/^gegen den Uhrzeigersinn$/i.test(wort)) return 'im Uhrzeigersinn';
  return wort.replace(/^(link|recht)/i, (stamm) => {
    const neu = stamm.toLowerCase() === 'link' ? 'recht' : 'link';
    return stamm[0] === stamm[0].toUpperCase() ? neu[0].toUpperCase() + neu.slice(1) : neu;
  });
}

export function fuerHand(text, linkshaender) {
  return String(text ?? '').replace(KLAMMER, (_, wort) =>
    linkshaender && istSeitenwort(wort) ? tausche(wort) : wort);
}

export function sicher(text) {
  return String(text ?? '').replace(/[&<>"']/g, (z) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
}
