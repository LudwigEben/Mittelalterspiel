// Testhilfe „Zeit, Wetter und Ruf“ (Etappe M1): eine Menüseite, jederzeit im Spiel erreichbar (Hauptmenü). Jahreszeit,
// Tageszeit und Wetter lassen sich getrennt wählen, in sinnvollen Verbindungen (Schnee nur im Winter); die Uhrzeit
// bleibt beim Wechsel der Jahreszeit stehen, die Jahreszeit beim Wechsel der Uhrzeit. Dazu der Ruf auf jeden Wert
// (Auftrag 4.11) und „Zum Dorf“. Ersetzt die Testhilfen der Einstellungen. Entfällt, sobald Prolog und Spielwelt sie
// ersetzen.
import { JAHRESZEITEN } from '../umwelt/jahr.js';

const FOLGE = ['fruehling', 'sommer', 'herbst', 'winter'];

export default {
  id: 'testhilfen', reihenfolge: 960,
  erzeuge(K) {
    const C = K.CONFIG.testhilfen, W = K.CONFIG.wetter, J = K.CONFIG.jahr;
    const uhr = () => ((K.tageslauf.zustand.stunden % 24) + 24) % 24;
    const js = () => K.jahr.werte.jahreszeit;
    const af = () => K.erweiterungen.auftraege || null;

    // Jahreszeit wählen: Mitte der Jahreszeit (dort zeigt sie sich am deutlichsten); die Uhrzeit bleibt
    function setzeJahreszeit(id) {
      if (!J.grenzen[id]) return false;
      K.tageslauf.setzeJahresanteil((J.grenzen[id] + C.jahreszeitMitte) % 1);
      K.jahr.aktualisiere();
      // Boden passend: im Winter Schnee und Eis, sonst nicht; eine festgehaltene Wetterlage, die nicht passt, entfällt
      const w = K.wetter.zustand;
      if (id === 'winter') { w.schneedecke = Math.max(w.schneedecke, C.winterSchnee); w.eis = Math.max(w.eis, C.winterEis); }
      else { w.schneedecke = 0; w.eis = 0; }
      if (w.fest && !C.wetter[id].includes(w.fest)) K.wetter.halteFest(null);
      if (!C.wetter[id].includes(w.art)) { K.wetter.setzeSofort(C.wetter[id][0]); K.wetter.halteFest(null); }
      K.wetter.aktualisiere(0, 0);
      K.zeitSprung();
      return true;
    }
    function naechsteJahreszeit() { return setzeJahreszeit(FOLGE[(FOLGE.indexOf(js()) + 1) % 4]); }
    function setzeUhrzeit(h) { K.tageslauf.setzeUhrzeit(h); K.wetter.aktualisiere(0, 0); K.zeitSprung(); }
    function setzeWetter(art) {
      if (art === 'auto') { K.wetter.halteFest(null); return true; }
      if (!C.wetter[js()].includes(art)) return false;
      K.wetter.setzeSofort(art);
      K.zeitSprung();
      return true;
    }
    function setzeRuf(wert) {
      const a = af();
      if (!a || !a.aendereRuf) return false;
      const R = K.CONFIG.auftraege.ruf, v = Math.max(R.min, Math.min(R.max, Math.round(Number(wert))));
      a.aendereRuf(v - a.zustand.ruf);
      return true;
    }

    const knopf = (a, w, text, an) => `<button type="button" data-a="${a}" data-w="${w}"${an ? ' class="an"' : ''}>${text}</button>`;
    K.ui.registriereSeite('zeitwetter', {
      titel: 'Zeit, Wetter und Ruf', hauptmenue: 'Zeit, Wetter und Ruf (Testhilfe)',
      baue() {
        const j = js(), w = K.wetter.zustand, a = af(), R = K.CONFIG.auftraege.ruf;
        const stunde = Math.floor(uhr());
        return `<div class="testhilfen"><h2>Zeit, Wetter und Ruf</h2>
          <p class="klein">Testhilfe: Die Welt springt sofort in den gewählten Zustand. Rasten und Schlafen lassen die Zeit wie gewohnt vergehen.</p>
          <h3>Jahreszeit</h3><div class="knoepfe">${FOLGE.map((id) => knopf('tzJahreszeit', id, JAHRESZEITEN[id], id === j)).join('')}</div>
          <div class="knoepfe">${knopf('jahreszeitWeiter', '', 'Zur nächsten Jahreszeit (Uhrzeit bleibt)', false)}</div>
          <h3>Tageszeit</h3><div class="knoepfe">${C.tageszeiten.map(([h, name]) => knopf('tzUhr', h, `${name} (${h} Uhr)`, stunde === h)).join('')}</div>
          <h3>Wetter im ${JAHRESZEITEN[j]}</h3><div class="knoepfe">${knopf('tzWetter', 'auto', 'von selbst', !w.fest)}${C.wetter[j].map((id) => knopf('tzWetter', id, W.lagen[id].name, w.fest === id)).join('')}</div>
          ${a ? `<h3>Ruf im Dorf</h3><div class="zeile"><label for="e-tzRuf">Wert <b id="tz-ruf-wert">${a.zustand.ruf}</b> · <span id="tz-ruf-stufe">${a.rufStufe().name}</span></label><input id="e-tzRuf" type="range" min="${R.min}" max="${R.max}" step="1" value="${a.zustand.ruf}"></div>` : ''}
          <h3>Ort</h3><div class="knoepfe">${knopf('zumDorf', '', 'Zum Dorf', false)}</div>
          <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button><button data-a="weiter" type="button" class="haupt">Weiterspielen</button></div></div>`;
      },
    });
    // (der Regler meldet sich als Einstellung „tzRuf“: hier abfangen, damit er nicht gespeichert wird)
    K.ereignisse.an('einstellung', (d) => {
      if (d.name !== 'tzRuf') return;
      delete K.einstellungen.tzRuf;
      setzeRuf(d.wert);
      const a = af();
      const el = K.ui.tafel.querySelector('#tz-ruf-wert'), st = K.ui.tafel.querySelector('#tz-ruf-stufe');
      if (a && el) { el.textContent = String(a.zustand.ruf); st.textContent = a.rufStufe().name; }
    });
    const neu = () => { if (K.ui.seite === 'zeitwetter') { const t = K.ui.tafel, oben = t.scrollTop; K.ui.zeigeMenue('zeitwetter'); t.scrollTop = oben; } };

    return {
      setzeJahreszeit, naechsteJahreszeit, setzeUhrzeit, setzeWetter, setzeRuf,
      aktion(name, wert) {
        if (name === 'tzJahreszeit') { setzeJahreszeit(String(wert)); neu(); return true; }
        if (name === 'jahreszeitWeiter') { naechsteJahreszeit(); K.ui.meldung(`Der ${K.jahr.werte.name} beginnt.`, '', 3000); neu(); return true; }
        if (name === 'tzUhr') { setzeUhrzeit(Number(wert)); neu(); return true; }
        if (name === 'tzWetter') { setzeWetter(String(wert)); neu(); return true; }
        return false;
      },
    };
  },
};
