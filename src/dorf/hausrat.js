// Hausrat der weiteren Häuser, der Scheune und des Stalls (Etappe M6). Prozedurale Platzhalterformen wie die übrigen
// Möbel des Dorfs (dorf/dorf.js, moebel()). Jede Form wird in Möbelkoordinaten gebaut (x quer, z in die Tiefe, y über
// dem Boden des Geschosses; ohne Drehung zeigt die Vorderseite nach +z) und mit h.drehe an ihren Platz gesetzt.
// Zeitbezug (Quellenstatus im Kodex, Eintrag „Hausrat“): Gewichtswebstuhl, Handmühle, Wiege, Daubenfass,
// Backtrog, Weidenkorb, Spinnrocken mit Handspindel (das Spinnrad ist erst gegen Ende des 13. Jahrhunderts belegt),
// Mörser, Werkbank, Hackklotz; in der Scheune Garben, Dreschflegel und Säcke; im Stall Krippe, Raufe, Einstreu,
// Koben und Hühnerstange.
import * as THREE from 'three';

const P = Math.PI;
const TON = 0x9a7a5a, LEINEN = 0xd9cdb0, KETTE = 0xe7ddc6, WOLLE = 0xe8e2d4, SACK = 0xb9ab8c, MEHL = 0xe8e0cc;

// h: { teil(geo, farbe, ton, o), drehe(geo), box, walze, koerper(hx, hz, y1, dx = 0, dz = 0), ton(), FARBE }
// Rückgabe: true, wenn die Art hier gebaut wurde
export function baueHausrat(m, h) {
  const { teil, drehe, box, walze, koerper, ton, FARBE } = h;
  const setze = (geo, farbe, t = 1, o = {}) => teil(drehe(geo), farbe, t, o);
  switch (m.art) {
    case 'webstuhl': {
      // Gewichtswebstuhl: zwei Ständer schräg an die Wand gelehnt, oben der Warenbaum mit dem fertigen Tuch, die Kette
      // läuft nach unten zu den Webgewichten aus Ton; quer davor Trenn- und Litzenstab
      const b = m.b || 1.4, lehne = 0.16, tg = Math.tan(lehne);
      const zBei = (y) => -0.02 - y * tg;     // Lage der Ebene in der Höhe y (oben näher an der Wand)
      const flaeche = (y0, y1, dicke) => new THREE.BoxGeometry(b, y1 - y0, dicke).rotateX(-lehne).translate(0, (y0 + y1) / 2, zBei((y0 + y1) / 2));
      for (const sx of [-1, 1]) setze(new THREE.BoxGeometry(0.09, 2.12, 0.09).rotateX(-lehne).translate(sx * (b / 2 + 0.07), 1.05, zBei(1.05)), 'balken', 0.85);
      setze(new THREE.CylinderGeometry(0.065, 0.065, b + 0.32, 8).rotateZ(P / 2).translate(0, 2.0, zBei(2.0)), 'balken', 0.9);
      // Tuch mit zwei gefärbten Streifen (Waid-Blau, Braun), darunter die Kettfäden einzeln
      setze(flaeche(1.5, 1.96, 0.03), LEINEN, 0.95);
      setze(flaeche(1.6, 1.66, 0.034), 0x4a5a7a, 1);
      setze(flaeche(1.74, 1.77, 0.034), 0x6a4a32, 1);
      for (let i = 0; i < 24; i++) {
        const x = -b / 2 + 0.04 + (i * (b - 0.08)) / 23;
        setze(new THREE.BoxGeometry(0.011, 1.12, 0.006).rotateX(-lehne).translate(x, 0.96, zBei(0.96)), KETTE, 0.92 + 0.12 * ((i * 5) % 3) / 2);
      }
      for (const y of [1.05, 1.28]) setze(new THREE.CylinderGeometry(0.02, 0.02, b + 0.2, 6).rotateZ(P / 2).translate(0, y, zBei(y) + 0.06), 'balken', 1.05);
      for (let i = 0; i < 9; i++) {
        const x = -b / 2 + 0.1 + (i * (b - 0.2)) / 8, y = 0.36 + 0.04 * ((i * 7) % 3);
        setze(new THREE.TorusGeometry(0.045, 0.022, 5, 8).translate(x, y, zBei(y) + 0.03), TON, 0.9 + 0.2 * ton());
      }
      koerper(b / 2 + 0.12, 0.24, 2.0, 0, -0.17);
      return true;
    }
    case 'muehle': {
      // Handmühle (Drehmühle): Bodenstein und Läufer auf einem Holzklotz, Griff im Läufer, Kornsack und Mehlschale
      setze(walze(0.3, 0.32, 0.36, 0, 0.18, 0, 9), 'balken', 0.8, { eigen: [1.2, 0.4] });
      setze(walze(0.25, 0.25, 0.09, 0, 0.405, 0, 12), 'stein', 0.9, { eigen: [0.8, 0.2] });
      setze(walze(0.24, 0.24, 0.08, 0, 0.49, 0, 12), 'stein', 1.05, { eigen: [0.8, 0.2] });
      setze(walze(0.045, 0.045, 0.012, 0, 0.532, 0, 8), 0x3a3430);
      setze(walze(0.018, 0.022, 0.3, 0.17, 0.68, 0, 6), 'balken', 0.9);
      setze(new THREE.SphereGeometry(0.15, 7, 5).scale(1, 0.95, 1).translate(0.48, 0.13, 0.1), SACK, 0.95);
      setze(walze(0.12, 0.08, 0.06, -0.42, 0.03, 0.12, 9), 'bohlen', 1.1, { eigen: [1, 0.1] });
      setze(walze(0.105, 0.105, 0.01, -0.42, 0.058, 0.12, 9), MEHL);
      koerper(0.33, 0.33, 0.55);
      return true;
    }
    case 'wiege': {
      // Wiege: Kasten auf zwei Kufen, darin Strohkissen und Decke
      setze(box(0.5, 0.24, 0.86, 0, 0.3, 0), 'bohlen', 0.95, { meter: 1.2 });
      setze(box(0.42, 0.05, 0.78, 0, 0.4, 0), FARBE.decke);
      setze(box(0.3, 0.06, 0.18, 0, 0.43, -0.28), FARBE.stoff);
      for (const sz of [-0.36, 0.36]) {
        setze(new THREE.TorusGeometry(0.42, 0.025, 4, 10, 0.95).rotateZ(-P / 2 - 0.475).translate(0, 0.5, sz), 'balken', 0.8);
        setze(box(0.06, 0.12, 0.05, 0, 0.13, sz), 'balken', 0.8);
      }
      koerper(0.3, 0.45, 0.52);      // (Mega-Auftrag 4.1: höher als eine Stufe, niemand steigt hinein)
      return true;
    }
    case 'fass': {
      // Fass aus Dauben, bauchig, mit zwei Holzreifen und Deckel
      const r = m.r || 0.3, hh = m.h || 0.8;
      const profil = [[0.001, 0], [r * 0.86, 0], [r, hh * 0.5], [r * 0.86, hh], [0.001, hh]].map(([x, y]) => new THREE.Vector2(x, y));
      setze(new THREE.LatheGeometry(profil, 12), 'bohlen', 0.95 + 0.1 * ton(), { eigen: [1.8, 0.9] });
      for (const f of [0.14, 0.86]) setze(new THREE.TorusGeometry(r * (0.88 + 0.08 * Math.sin(f * P)), 0.018, 4, 14).rotateX(P / 2).translate(0, hh * f, 0), FARBE.dunkel, 0.9);
      koerper(r, r, hh);
      return true;
    }
    case 'dauben': {
      // Halbfertiges Fass beim Böttcher: Dauben im Setzreif, oben noch gespreizt
      const profil = [[0.25, 0], [0.29, 0.32], [0.36, 0.72], [0.34, 0.72], [0.27, 0.32], [0.23, 0]].map(([x, y]) => new THREE.Vector2(x, y));
      setze(new THREE.LatheGeometry(profil, 14), 'bohlen', 1.05, { eigen: [1.8, 0.9] });
      setze(new THREE.TorusGeometry(0.27, 0.02, 4, 14).rotateX(P / 2).translate(0, 0.1, 0), FARBE.dunkel, 0.9);
      koerper(0.36, 0.36, 0.72);
      return true;
    }
    case 'backtrog': {
      // Backtrog: Kasten auf vier Beinen, darin Teig unter einem Tuch
      setze(box(1.1, 0.28, 0.5, 0, 0.64, 0), 'bohlen', 0.9, { meter: 1.2, quer: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) setze(box(0.06, 0.5, 0.06, sx * 0.46, 0.25, sz * 0.18), 'balken', 0.85);
      setze(box(1.0, 0.02, 0.42, 0, 0.785, 0), FARBE.stoff, 1);
      koerper(0.55, 0.25, 0.79);
      return true;
    }
    case 'korb': {
      // Weidenkorb, darin Äpfel oder Rüben
      setze(new THREE.CylinderGeometry(0.24, 0.18, 0.32, 10).translate(0, 0.16, 0), 'flecht', 1, { eigen: [1.3, 0.35] });
      const farbe = m.inhalt === 'rueben' ? 0xd8c8a0 : 0xa83a2a;
      for (const [x, z] of [[-0.07, 0.04], [0.08, 0.02], [0, -0.09], [0.02, 0.1]]) setze(new THREE.SphereGeometry(0.06, 7, 5).translate(x, 0.35, z), farbe, 0.85 + 0.3 * ton());
      return true;
    }
    case 'rocken': {
      // Spinnrocken mit Wolle (auf einem Fuß), daneben die Handspindel mit tönernem Wirtel
      setze(walze(0.13, 0.15, 0.05, 0, 0.025, 0, 8), 'balken', 0.8);
      setze(walze(0.018, 0.024, 1.3, 0, 0.7, 0, 6), 'balken', 0.95);
      setze(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 1.7, 1).translate(0, 1.27, 0), WOLLE, 1);
      setze(walze(0.008, 0.008, 0.3, 0, 0, 0, 5).rotateZ(P / 2).translate(0.2, 0.06, 0.08), 'balken', 1.1);
      setze(walze(0.025, 0.025, 0.012, 0, 0, 0, 8).rotateZ(P / 2).translate(0.12, 0.06, 0.08), TON, 1);
      koerper(0.15, 0.15, 1.4);
      return true;
    }
    case 'moerser': {
      // Mörser aus Stein mit hölzernem Stößel auf einem Klotz
      setze(walze(0.2, 0.22, 0.45, 0, 0.225, 0, 9), 'balken', 0.85, { eigen: [1, 0.4] });
      setze(walze(0.14, 0.11, 0.18, 0, 0.54, 0, 10), 'stein', 1, { eigen: [0.6, 0.2] });
      setze(walze(0.1, 0.1, 0.01, 0, 0.632, 0, 10), 0x3a3430);
      setze(walze(0.022, 0.03, 0.36, 0, 0, 0, 6).rotateZ(0.45).translate(0.07, 0.75, 0), 'balken', 1.05);
      koerper(0.22, 0.22, 0.64);
      return true;
    }
    case 'werkbank': {
      // Werkbank aus einer schweren Bohle; darauf Beil, Dechsel und Späne
      const l = m.l || 1.6;
      setze(box(l, 0.1, 0.5, 0, 0.8, 0), 'balken', 0.95, { quer: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) setze(box(0.09, 0.75, 0.09, sx * (l / 2 - 0.12), 0.375, sz * 0.17), 'balken', 0.8);
      setze(box(0.46, 0.03, 0.035, 0.1, 0.865, 0.06), 'balken', 1.1);
      setze(box(0.07, 0.05, 0.15, 0.35, 0.87, 0.06), FARBE.eisen);
      setze(box(0.38, 0.03, 0.03, -0.4, 0.865, -0.1, 0.3), 'balken', 1.1);
      setze(box(0.04, 0.03, 0.11, -0.22, 0.87, -0.04, 0.3), FARBE.eisen);
      for (let i = 0; i < 6; i++) setze(box(0.09, 0.006, 0.04, -0.2 + i * 0.13 * Math.cos(i), 0.853, 0.15 - 0.05 * (i % 3), i * 0.9), 0xc9a26a, 1);
      for (let i = 0; i < 9; i++) setze(box(0.1, 0.006, 0.04, (i - 4) * 0.12, 0.004, 0.32 + 0.06 * (i % 3), i * 1.3), 0xc9a26a, 0.95);
      koerper(l / 2, 0.25, 0.86);
      return true;
    }
    case 'hackklotz': {
      // Hackklotz mit eingeschlagenem Beil
      setze(walze(0.26, 0.28, 0.5, 0, 0.25, 0, 9), 'balken', 0.85, { eigen: [1.2, 0.4] });
      setze(walze(0.26, 0.26, 0.01, 0, 0.505, 0, 9), 0xb59266);
      setze(box(0.035, 0.035, 0.55, 0, 0, 0).rotateX(-0.85).translate(0, 0.7, 0.16), 'balken', 1.05);
      setze(box(0.02, 0.12, 0.15, 0, 0.53, -0.02), FARBE.eisen);
      koerper(0.27, 0.27, 0.52);
      return true;
    }
    case 'garben': {
      // Garben in Lagen gestapelt (Banse): Bündel quer, die Ähren nach innen
      const l = m.l || 2, hh = m.h || 1.2, t = m.t || 1.2, n = Math.max(2, Math.round(l / 0.3)), lagen = Math.max(1, Math.round(hh / 0.28));
      for (let j = 0; j < lagen; j++) for (let i = 0; i < n; i++) {
        const x = -l / 2 + (i + 0.5 + (j % 2) * 0.5) * (l / n);
        if (x > l / 2 - 0.1) continue;
        // (leicht versetzt und verschieden dick, damit die Lagen nicht wie Waben aussehen; die Ähren zeigen nach außen)
        const r = 0.11 + 0.25 * (ton() - 0.9), dx = (ton() - 1) * 0.3, dy = (ton() - 1) * 0.2, dr = ton() * 3;
        setze(new THREE.CylinderGeometry(r, r * 1.08, t, 7).rotateY(dr).rotateX(P / 2).translate(x + dx, 0.15 + j * 0.27 + dy, 0), 'heu', 0.95 + 0.2 * (ton() - 1), { eigen: [0.6, 1.2], toenung: 0xffe0a0 });
        setze(new THREE.SphereGeometry(r + 0.02, 6, 4).scale(1, 1, 0.55).translate(x + dx, 0.15 + j * 0.27 + dy, t / 2), 0xc9a956, 0.9 + 0.3 * (ton() - 1));
      }
      koerper(l / 2, t / 2, lagen * 0.27 + 0.03);
      return true;
    }
    case 'flegel': {
      // Dreschflegel an der Wand: Stiel und Klöppel
      setze(box(0.035, 1.45, 0.035, 0, 0, 0).rotateZ(0.08).translate(0, 0.74, 0), 'balken', 1.05);
      setze(box(0.045, 0.6, 0.045, 0, 0, 0).rotateZ(-0.3).translate(0.14, 0.32, 0.04), 'balken', 0.95);
      return true;
    }
    case 'geraet': {
      // Heugabel und Rechen aus Holz an der Wand
      setze(box(0.03, 1.6, 0.03, 0, 0, 0).rotateZ(0.06).translate(0, 0.8, 0), 'balken', 1.05);
      for (const s of [-1, 1]) setze(box(0.016, 0.32, 0.016, 0, 0, 0).rotateZ(s * 0.12).translate(-0.06 + s * 0.03, 1.72, 0), 'balken', 1.05);
      setze(box(0.03, 1.7, 0.03, 0, 0, 0).rotateZ(-0.05).translate(0.45, 0.85, 0), 'balken', 1.05);
      setze(box(0.5, 0.04, 0.04, 0.5, 1.72, 0), 'balken', 1);
      for (let i = 0; i < 8; i++) setze(box(0.012, 0.09, 0.012, 0.29 + i * 0.06, 1.66, 0), 'balken', 1.1);
      return true;
    }
    case 'saecke': {
      // Kornsäcke, zugebunden
      for (const [x, z, s] of [[0, 0, 1], [0.5, 0.05, 0.9], [0.25, -0.35, 0.95]]) {
        setze(new THREE.SphereGeometry(0.24 * s, 8, 6).scale(1, 1.45, 0.85).translate(x, 0.33 * s, z), SACK, 0.9 + 0.2 * ton());
        setze(new THREE.ConeGeometry(0.06, 0.1, 6).translate(x, 0.7 * s, z), SACK, 0.8);
      }
      koerper(0.55, 0.5, 0.7, 0.25, -0.1);
      return true;
    }
    case 'krippe': {
      // Futterkrippe aus Bohlen entlang der Wand, darüber die schräge Raufe mit Heu
      const l = m.l || 3;
      setze(box(l, 0.36, 0.46, 0, 0.56, 0), 'bohlen', 0.9, { meter: 1.2, quer: true });
      setze(box(l - 0.08, 0.04, 0.36, 0, 0.73, 0), 'heu', 1);
      setze(box(l, 0.4, 0.06, 0, 0.2, 0.2), 'bohlen', 0.8, { meter: 1.2, quer: true });
      setze(box(l, 0.06, 0.06, 0, 1.78, -0.12), 'balken', 0.85);
      setze(box(l, 0.06, 0.06, 0, 1.05, 0.12), 'balken', 0.85);
      for (let x = -l / 2 + 0.08; x < l / 2; x += 0.16) setze(box(0.03, 0.76, 0.03, x, 0, 0).rotateX(0.33).translate(0, 1.415, 0), 'balken', 1.05);
      setze(new THREE.BoxGeometry(l - 0.1, 0.62, 0.22).rotateX(0.33).translate(0, 1.42, -0.08), 'heu', 1.1);
      koerper(l / 2, 0.25, 0.76);
      return true;
    }
    case 'streu': {
      // Einstreu aus Stroh auf dem Boden
      setze(box(m.b || 2, 0.05, m.t || 2, 0, 0.025, 0), 'heu', 1.0, { meter: 1.2, toenung: 0xffe0a0 });
      return true;
    }
    case 'koben': {
      // Schweinekoben: niedrige Bretterwand an drei Seiten (die vierte ist die Hauswand)
      const b = m.b || 1.8, t = m.t || 1.6, hh = 0.8;
      setze(box(b, hh, 0.05, 0, hh / 2, t / 2), 'bohlen', 0.85, { meter: 1.2, quer: true });
      for (const sx of [-1, 1]) setze(box(0.05, hh, t, sx * b / 2, hh / 2, 0), 'bohlen', 0.85, { meter: 1.2, quer: true });
      for (const sx of [-1, 1]) setze(box(0.08, hh + 0.08, 0.08, sx * b / 2, (hh + 0.08) / 2, t / 2), 'balken', 0.8);
      setze(box(b - 0.1, 0.05, t - 0.1, 0, 0.025, 0), 'heu', 0.85, { meter: 1.2, toenung: 0xffe0a0 });
      setze(box(0.6, 0.16, 0.24, b / 4, 0.08, t / 2 - 0.2), 'balken', 0.8, { quer: true });
      koerper(b / 2, 0.04, hh, 0, t / 2);
      for (const sx of [-1, 1]) koerper(0.04, t / 2, hh, sx * b / 2, 0);
      return true;
    }
    case 'stange': {
      // Hühnerstange: zwei Sitzstangen auf Böcken, ein Hühnerleiterchen
      const l = m.l || 1.6;
      for (const sx of [-1, 1]) setze(box(0.06, 1.4, 0.06, sx * l / 2, 0.7, 0), 'balken', 0.8);
      for (const [y, z] of [[1.15, 0.12], [1.38, -0.12]]) setze(walze(0.025, 0.025, l + 0.1, 0, 0, 0, 6).rotateZ(P / 2).translate(0, y, z), 'balken', 1.05);
      setze(box(0.2, 0.02, 1.25, 0, 0, 0).rotateX(-0.95).translate(l / 2 - 0.3, 0.55, 0.55), 'bohlen', 1);
      setze(box(l, 0.02, 0.6, 0, 0.01, 0), 0x6a604a, 1);
      // (Mega-Auftrag 4.1: Stangen und Leiterchen mit Kollision)
      koerper(l / 2 + 0.04, 0.17, 1.42);
      koerper(0.12, 0.36, 1.08, l / 2 - 0.3, 0.55);
      return true;
    }
    case 'trennwand': {
      // Standwand aus Bohlen zwischen zwei Ständen
      const l = m.l || 1.8;
      setze(box(0.06, 1.15, l, 0, 0.575, 0), 'bohlen', 0.85, { meter: 1.2 });
      setze(box(0.1, 1.3, 0.1, 0, 0.65, l / 2), 'balken', 0.8);
      koerper(0.04, l / 2, 1.15);
      return true;
    }
    default: return false;
  }
}
