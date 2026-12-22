// Fehlermeldungen der Seite sammeln und Text in die Zwischenablage legen (Diagnose des Spiels, Figurenwerkstatt)
export function erzeugeFehlerliste() {
  const fehler = [];
  function merke(art, text) {
    const eintrag = `${new Date().toISOString().slice(11, 19)} [${art}] ${String(text).slice(0, 400)}`;
    if (fehler.length && fehler[fehler.length - 1].endsWith(eintrag.slice(9))) return;
    fehler.push(eintrag);
    if (fehler.length > 40) fehler.shift();
  }
  addEventListener('error', (e) => merke('Fehler', `${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`));
  addEventListener('unhandledrejection', (e) => merke('Zusage', e.reason && e.reason.message ? e.reason.message : e.reason));
  const original = console.error.bind(console);
  console.error = (...a) => { merke('Konsole', a.map(String).join(' ')); original(...a); };
  return { fehler, merke };
}

// ersatz: Textfeld, das den Text zeigt und markiert, wenn die Zwischenablage nicht erreichbar ist
export async function kopiereText(text, ersatz) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    ersatz.value = text;
    ersatz.classList.remove('versteckt');
    ersatz.focus(); ersatz.select();
    try { return document.execCommand('copy'); } catch { return false; }
  }
}
