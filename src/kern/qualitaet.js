// Qualitätsstufen: automatisch nach gemessener Bildrate oder fest gewählt.
import { CONFIG } from '../config.js';

// startStufe: Stufe, auf der die Automatik beginnt (zuletzt erreichte Stufe; sonst der Startwert der Konfiguration)
export function erzeugeQualitaet(anwenden, istTablet, startStufe) {
  const Q = CONFIG.qualitaet, A = Q.auto;
  const z = {
    modus: 'auto',            // 'auto' oder Name einer Stufe
    stufe: Q.stufen[startStufe] ? startStufe : Q.start,
    fps: 0, frameMs: 0,
    ziel: istTablet() ? A.zielTablet : A.zielComputer,
  };
  let bilder = 0, zeit = 0, gutSeit = 0, lang = 0, schlecht = 0;
  let ruhe = A.startRuheSek || 0, ladeZeit = 0;   // Messpause nach Spielbeginn, nach einem Stufenwechsel und während des Nachladens (s)
  const gescheitert = {};   // Stufe -> Zeitpunkt, bis zu dem sie nicht erneut versucht wird
  let uhr = 0;

  function setzeStufe(name) {
    if (!Q.stufen[name]) return;
    z.stufe = name;
    anwenden(Q.stufen[name]);
    // Der Wechsel selbst kostet Zeit (Texturen, Shader, Schattenkarte): Die nächsten Bilder sagen nichts über die Stufe
    ruhe = A.ruheNachWechselSek || 0; bilder = 0; zeit = 0; lang = 0; schlecht = 0;
  }
  function setzeModus(modus) {
    z.modus = modus;
    if (modus !== 'auto') setzeStufe(modus);
    gutSeit = 0; bilder = 0; zeit = 0;
  }

  // dt: echte Bilddauer in Sekunden. pausiert: Messung aussetzen (Menü, Hintergrund). laedt: Es werden noch Medien
  // nachgeladen (die Messung ruht so lange, höchstens ruheHoechstSek: Eine hängende Datei darf sie nicht anhalten)
  function messe(dt, pausiert, laedt) {
    uhr += dt;
    z.frameMs = z.frameMs * 0.9 + dt * 1000 * 0.1;
    if (pausiert) { bilder = 0; zeit = 0; lang = 0; return; }
    if (!laedt) ladeZeit = 0;
    if (ruhe > 0 || (laedt && ladeZeit < (A.ruheHoechstSek || 0))) {
      ruhe -= dt; if (laedt) ladeZeit += dt;
      bilder = 0; zeit = 0; lang = 0;
      return;
    }
    if (dt > (A.langsamAbSek || 0.5)) {
      bilder = 0; zeit = 0;
      // Dauerhaft sehr langsam (mehrere Bilder in Folge über einer halben Sekunde): gleich abstufen. Die Messung
      // käme sonst nie zustande, und ein schwaches Gerät bliebe auf einer zu hohen Stufe hängen.
      const j = Q.reihenfolge.indexOf(z.stufe);
      if (z.modus === 'auto' && ++lang >= (A.langsamBilder || 3) && j > 0) {
        lang = 0; z.fps = 1 / dt;
        gescheitert[z.stufe] = uhr + A.sperreNachAbstufungSek * (gescheitert[z.stufe] ? 3 : 1);
        setzeStufe(Q.reihenfolge[j - 1]); gutSeit = 0;
      }
      return;
    }
    lang = 0;
    bilder++; zeit += dt;
    if (zeit < A.messfensterSek) return;
    z.fps = bilder / zeit;
    bilder = 0; zeit = 0;
    if (z.modus !== 'auto') return;
    z.ziel = istTablet() ? A.zielTablet : A.zielComputer;

    const i = Q.reihenfolge.indexOf(z.stufe);
    // (abgestuft wird erst nach mehreren schlechten Messfenstern in Folge: Ein Ruckler beim Laden neuer Shader soll
    // ein schnelles Gerät nicht auf Dauer herunterstufen; Etappe M2)
    schlecht = z.fps < z.ziel * 0.9 ? schlecht + 1 : 0;
    if (schlecht >= (A.schlechtFenster || 1) && i > 0) {
      gescheitert[z.stufe] = uhr + A.sperreNachAbstufungSek * (gescheitert[z.stufe] ? 3 : 1);
      setzeStufe(Q.reihenfolge[i - 1]);
      gutSeit = 0; schlecht = 0;
      return;
    }
    if (schlecht) { gutSeit = 0; return; }
    // Hochstufen nur, wenn deutlich Luft ist und die höhere Stufe nicht kürzlich gescheitert ist
    const komfort = Math.min(z.ziel * 1.6, 57);
    if (z.fps >= komfort && i < Q.reihenfolge.length - 1) {
      gutSeit += A.messfensterSek;
      const hoeher = Q.reihenfolge[i + 1];
      if (gutSeit >= A.hochNachSek && !(gescheitert[hoeher] > uhr)) { setzeStufe(hoeher); gutSeit = 0; }
    } else gutSeit = 0;
  }

  return { zustand: z, setzeStufe, setzeModus, messe, get stufenDaten() { return Q.stufen[z.stufe]; } };
}
