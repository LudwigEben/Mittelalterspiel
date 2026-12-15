// Physikwelt: verwaltet die festen Kollisionskörper.
// - Eigene, schnelle Abfragen (Bodenhöhe, seitliche Kollision) für die Figur.
// - Parallel dazu dieselben Körper in cannon-es, damit ab Stufe 4 bewegliche
//   Gegenstände (Kisten, Fässer, Wurfgegenstände) mit ihnen zusammenstoßen.
import * as CANNON from 'cannon-es';
import { CONFIG } from '../config.js';

const ZELLE = 8; // m, Raster für die Suche

export function erzeugePhysikwelt(gelaende) {
  const cannon = new CANNON.World({ gravity: new CANNON.Vec3(0, -CONFIG.bewegung.schwerkraft, 0) });
  cannon.broadphase = new CANNON.SAPBroadphase(cannon);
  cannon.allowSleep = true;

  const koerper = [];
  const raster = new Map();
  const schluessel = (cx, cz) => cx * 73856093 ^ cz * 19349663;

  function trageEin(k, radius) {
    const x0 = Math.floor((k.x - radius) / ZELLE), x1 = Math.floor((k.x + radius) / ZELLE);
    const z0 = Math.floor((k.z - radius) / ZELLE), z1 = Math.floor((k.z + radius) / ZELLE);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const s = schluessel(cx, cz);
        let liste = raster.get(s);
        if (!liste) raster.set(s, (liste = []));
        liste.push(k);
      }
    }
    koerper.push(k);
  }

  // Quader: Mittelpunkt x/z, Unter- und Oberkante y0/y1, halbe Maße hx/hz, Drehung um die Hochachse
  function quader({ x, z, y0, y1, hx, hz, dreh = 0, cannonKoerper = true }) {
    const k = { typ: 'quader', x, z, y0, y1, hx, hz, cos: Math.cos(dreh), sin: Math.sin(dreh) };
    trageEin(k, Math.hypot(hx, hz) + 0.5);
    if (cannonKoerper) {
      const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(hx, (y1 - y0) / 2, hz)) });
      b.position.set(x, (y0 + y1) / 2, z);
      b.quaternion.setFromEuler(0, dreh, 0);
      cannon.addBody(b);
    }
    return k;
  }

  // Zylinder (z. B. Baumstämme). Viele Bäume: nur in der eigenen Abfrage, nicht in cannon-es.
  function zylinder({ x, z, r, y0, y1 }) {
    const k = { typ: 'zylinder', x, z, r, y0, y1 };
    trageEin(k, r + 0.5);
    return k;
  }

  function kandidaten(x, z) {
    return raster.get(schluessel(Math.floor(x / ZELLE), Math.floor(z / ZELLE)));
  }

  // Liegt der Punkt (mit Toleranz) über der Grundfläche des Körpers?
  function ueberGrundflaeche(k, x, z, rand) {
    const dx = x - k.x, dz = z - k.z;
    if (k.typ === 'zylinder') return dx * dx + dz * dz <= (k.r + rand) * (k.r + rand);
    const lx = dx * k.cos - dz * k.sin, lz = dx * k.sin + dz * k.cos;
    return Math.abs(lx) <= k.hx + rand && Math.abs(lz) <= k.hz + rand;
  }

  // Höchste begehbare Fläche bei (x, z), die nicht über maxY liegt.
  function bodenhoehe(x, z, maxY = Infinity, rand = CONFIG.bewegung.fussRand) {
    let h = gelaende.hoehe(x, z);
    const liste = kandidaten(x, z);
    if (liste) {
      for (const k of liste) {
        if (k.typ !== 'quader') continue;
        if (k.y1 > h && k.y1 <= maxY && ueberGrundflaeche(k, x, z, rand)) h = k.y1;
      }
    }
    return h;
  }

  // Schiebt einen Kreis (Figur) aus allen Körpern heraus, die höher als die
  // Stufenhöhe über den Füßen aufragen. Gibt true zurück, wenn etwas berührt wurde.
  function loeseSeitlich(p, radius, fussY, kopfY, stufe, geschw) {
    let beruehrt = false;
    for (let durchgang = 0; durchgang < 2; durchgang++) {
      const liste = kandidaten(p.x, p.z);
      if (!liste) break;
      for (const k of liste) {
        if (k.y1 <= fussY + stufe || k.y0 >= kopfY) continue;
        let nx = 0, nz = 0, tiefe = 0;
        const dx = p.x - k.x, dz = p.z - k.z;
        if (k.typ === 'zylinder') {
          const d = Math.hypot(dx, dz), rr = k.r + radius;
          if (d >= rr) continue;
          if (d < 1e-5) { nx = 1; nz = 0; } else { nx = dx / d; nz = dz / d; }
          tiefe = rr - d;
        } else {
          const lx = dx * k.cos - dz * k.sin, lz = dx * k.sin + dz * k.cos;
          const cx = Math.max(-k.hx, Math.min(k.hx, lx)), cz = Math.max(-k.hz, Math.min(k.hz, lz));
          let ex = lx - cx, ez = lz - cz;
          const d = Math.hypot(ex, ez);
          if (d >= radius) continue;
          if (d > 1e-5) { ex /= d; ez /= d; tiefe = radius - d; }
          else {
            // Mittelpunkt liegt im Quader: über die nächste Seite hinaus
            const ax = k.hx - Math.abs(lx), az = k.hz - Math.abs(lz);
            if (ax < az) { ex = Math.sign(lx) || 1; ez = 0; tiefe = ax + radius; }
            else { ex = 0; ez = Math.sign(lz) || 1; tiefe = az + radius; }
          }
          nx = ex * k.cos + ez * k.sin; nz = -ex * k.sin + ez * k.cos;
        }
        p.x += nx * tiefe; p.z += nz * tiefe;
        if (geschw) {
          const vn = geschw.x * nx + geschw.z * nz;
          if (vn < 0) { geschw.x -= nx * vn; geschw.z -= nz * vn; }
        }
        beruehrt = true;
      }
    }
    return beruehrt;
  }

  // Steht an dieser Stelle etwas, das höher als die Stufenhöhe über fussY aufragt (Mauer, Stamm)?
  function blockiert(x, z, fussY, rand = 0.04) {
    const liste = kandidaten(x, z);
    if (!liste) return false;
    for (const k of liste) {
      if (k.y1 <= fussY + CONFIG.bewegung.stufenhoehe || k.y0 >= fussY + CONFIG.figur.groesse) continue;
      if (ueberGrundflaeche(k, x, z, rand)) return true;
    }
    return false;
  }

  const koerperNahe = (x, z) => !!kandidaten(x, z);

  // Gibt es in der Nähe überhaupt Quader (Stufen, Balken, Mauern)?
  function quaderNahe(x, z) {
    const liste = kandidaten(x, z);
    if (liste) for (const k of liste) if (k.typ === 'quader') return true;
    return false;
  }

  // Für die Kamera: steckt der Punkt in einem Körper oder im Boden?
  function punktVerdeckt(x, y, z, abstand = 0.25) {
    if (y < gelaende.hoehe(x, z) + abstand) return true;
    const liste = kandidaten(x, z);
    if (liste) {
      for (const k of liste) {
        if (y > k.y1 + abstand || y < k.y0 - abstand) continue;
        if (ueberGrundflaeche(k, x, z, abstand)) return true;
      }
    }
    return false;
  }

  // Höchstes Hindernis (Oberkante über dem Gelände) in der Nähe, für Hinweise
  function hindernisNahe(x, z, radius) {
    const liste = kandidaten(x, z);
    let hoch = 0;
    if (liste) {
      for (const k of liste) {
        if (k.typ !== 'quader') continue;
        if (ueberGrundflaeche(k, x, z, radius)) hoch = Math.max(hoch, k.y1 - gelaende.hoehe(k.x, k.z));
      }
    }
    return hoch;
  }

  // Figur als kinematischer Körper in cannon-es (stößt ab Stufe 4 Gegenstände an)
  const figurKoerper = new CANNON.Body({
    mass: 0, type: CANNON.Body.KINEMATIC,
    shape: new CANNON.Sphere(CONFIG.figur.radius),
  });
  cannon.addBody(figurKoerper);

  function schritt(dt, figurPos) {
    figurKoerper.position.set(figurPos.x, figurPos.y + CONFIG.figur.radius, figurPos.z);
    cannon.step(1 / 60, dt, 2);
  }

  return { cannon, koerper, quader, zylinder, bodenhoehe, blockiert, koerperNahe, quaderNahe, loeseSeitlich, punktVerdeckt, hindernisNahe, schritt };
}
