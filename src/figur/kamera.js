// Kamera: Ego- und Schulterperspektive, jederzeit umschaltbar.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische, glattstufe } from '../kern/rauschen.js';

export function erzeugeKamera(physik, gelaende) {
  const K = CONFIG.kamera, Wa = CONFIG.wasser, R = K.reiten, Z = CONFIG.zoom;
  let sichtfeld = K.sichtfeld;
  const kamera = new THREE.PerspectiveCamera(K.sichtfeld, 1, K.nahGrenze, 600);
  // zoom: gewünschter Zoom (1 = Normalsicht), zoomIst: weich nachgeführt; fernblick: Die Kamera blickt beim starken
  // Heranzoomen aus Augenhöhe (die Figur ist dann wie in der Ego-Sicht ausgeblendet)
  const z = { modus: 'schulter', gier: 0, neigung: -0.12, abstand: K.schulterAbstand, frei: K.schulterAbstand, seite: K.schulterSeite, hub: 0, zoom: 1, zoomIst: 1, fern: 0, fernblick: false, bildZoom: 1, egoSicht: false };
  // Wechsel der Perspektive: Die Kamera gleitet in wechselZeit vom alten zum neuen Platz (Versatz gegen die Figur)
  const vonHier = new THREE.Vector3(); let wechselT = 1, folgeTempo = 0;
  let nah = K.nahGrenze, tempoAbstand = 0;
  const setzeNah = (wert, dt) => {
    nah += (wert - nah) * (dt > 0 ? 1 - Math.exp(-dt * K.durchblickRate) : 1);
    if (Math.abs(kamera.near - nah) > 0.004) { kamera.near = nah; kamera.updateProjectionMatrix(); }
  };
  const blick = new THREE.Vector3(), anker = new THREE.Vector3(), ziel = new THREE.Vector3(), figurOrt = new THREE.Vector3();

  function drehe(dGier, dNeigung) {
    if (dGier !== 0) folgeTempo = 0;
    z.gier = (z.gier + dGier) % (Math.PI * 2);
    z.neigung = klemme(z.neigung + dNeigung, K.neigungMin, K.neigungMax);
  }
  // Gedämpft in eine Blickrichtung schwenken (staerke 0 … 1). Das Drehtempo setzt weich ein (folgen.einsatz); bleibt die
  // Kamera weit zurück (die Figur dreht sich weiter), holt sie stärker auf
  function folge(dt, zielGier, staerke) {
    if (staerke <= 0 || !(dt > 0)) { folgeTempo = 0; return; }
    const KF = K.folgen;
    let d = zielGier - z.gier;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const rate = KF.rate * staerke, soll = klemme(d * rate * (1 + KF.aufholen * Math.max(0, Math.abs(d) - KF.aufholenAb)), -KF.tempoMax, KF.tempoMax);
    folgeTempo += (soll - folgeTempo) * (1 - Math.exp(-dt / Math.min(KF.einsatz, 0.25 / rate)));
    const weg = folgeTempo * dt;
    z.gier = (z.gier + (Math.abs(weg) > Math.abs(d) && weg * d > 0 ? d : weg)) % (Math.PI * 2);
  }
  const ruheFolge = () => { folgeTempo = 0; };
  // Umschalten: Die Steuerung wechselt sofort, das Bild gleitet hinüber
  function wechsle() {
    z.modus = z.modus === 'ego' ? 'schulter' : 'ego';
    vonHier.copy(kamera.position).sub(figurOrt); wechselT = 0;
    return z.modus;
  }
  // Zoom (Etappe M1): faktor > 1 heran, < 1 weg; in der Ego-Sicht nur heran (enger Bildwinkel)
  function zoome(faktor) { if (Number.isFinite(faktor) && faktor > 0) z.zoom = klemme(z.zoom * faktor, Z.min, Z.max); }
  function setzeZoom(wert) { z.zoom = klemme(wert, Z.min, Z.max); }

  // reit (beim Reiten): { anteil: 0 … 1, basisY: Höhe des Beckens im Sattel ohne Wippen,
  //   augen: Augenhöhe über dem Becken, wippen: Auf und Ab des Pferdes (m), galopp: 0 … 1 }
  function aktualisiere(dt, f, groesse, augenhoehe, reit = null) {
    const ra = reit ? reit.anteil : 0;
    figurOrt.set(f.pos.x, f.sichtY, f.pos.z);
    // Zoom weich nachführen; die Ego-Sicht kennt nur das Heranzoomen
    z.zoomIst += (z.zoom - z.zoomIst) * (dt > 0 ? 1 - Math.exp(-dt * Z.rate) : 1);
    const zf = z.modus === 'ego' ? Math.max(1, z.zoomIst) : Math.max(z.zoomIst, ra > 0.5 ? Z.reitenMin : Z.min);
    z.bildZoom = z.modus === 'ego' ? zf : Math.max(1, zf / Z.heranBis);
    // Die Kamera schwankt dezent mit dem Gang (begrenzt), der Blickwinkel weitet sich im Galopp leicht
    const schwank = reit ? klemme(reit.wippen * R.schwanken, -R.schwankenMax, R.schwankenMax) * ra : 0;
    const feldZiel = (K.sichtfeld + (reit ? R.sichtfeldGalopp * reit.galopp * ra : 0)) / z.bildZoom;
    sichtfeld += (feldZiel - sichtfeld) * (1 - Math.exp(-dt * 2.5));
    if (Math.abs(kamera.fov - sichtfeld) > 0.03) { kamera.fov = sichtfeld; kamera.updateProjectionMatrix(); }
    const cn = Math.cos(z.neigung);
    blick.set(Math.sin(z.gier) * cn, Math.sin(z.neigung), Math.cos(z.gier) * cn);
    // Beim Schleichen liegt die Kamera tiefer, beim Schwimmen knapp über dem Wasser
    const duck = f.duck * K.schleichAbsenkung * groesse;
    const wasser = f.pos.y + Wa.schwimmTiefe;
    if (z.modus === 'ego') {
      let y = mische(f.sichtY + augenhoehe - duck, wasser + Wa.augenUeberWasser, f.schwimmAnteil);
      if (ra > 0) y = mische(y, reit.basisY + reit.augen, ra) + schwank;
      const vor = mische(0.1, Wa.augenVor, f.schwimmAnteil);
      kamera.position.set(f.pos.x + Math.sin(z.gier) * vor, y, f.pos.z + Math.cos(z.gier) * vor);
      setzeNah(K.nahGrenze, 0); z.frei = z.abstand;
      z.fern = 0; z.fernblick = false;
      gleite(dt);
      ziel.copy(kamera.position).add(blick);
      kamera.lookAt(ziel);
      return;
    }
    // Schulterperspektive: Anker über der rechten Schulter, Kamera dahinter
    const rx = -Math.cos(z.gier), rz = Math.sin(z.gier);
    // Beim Reiten liegt die Schulterkamera höher und weiter hinten
    let ankerY = mische(f.sichtY + groesse * K.schulterHoehe - duck, wasser + Wa.schulterUeberWasser, f.schwimmAnteil);
    if (ra > 0) ankerY = mische(ankerY, f.sichtY + R.hoehe, ra) + schwank;
    // (Zoom: weiter weg bzw. näher heran, beim Heranzoomen höchstens bis zum Nahabstand)
    const seite = mische(K.schulterSeite, R.seite, ra), abstandSoll = Math.max(mische(Z.nahAbstand, R.minAbstand * 0.8, ra), mische(K.schulterAbstand, R.abstand, ra) / Math.min(zf, Z.heranBis));
    // Seitlicher Anker darf nicht in einer Wand stecken: Er weicht weich zur Figur hin aus (kein Sprung)
    const seiteZiel = physik.punktInHindernis(f.pos.x + rx * seite, ankerY, f.pos.z + rz * seite, 0.15) ? 0 : seite;
    z.seite += (seiteZiel - z.seite) * (1 - Math.exp(-dt * K.seitenRate));
    anker.set(f.pos.x + rx * z.seite, ankerY, f.pos.z + rz * z.seite);
    // Hindernisse hinter der Figur: freie Strecke bis zum ersten Hindernis
    let frei = abstandSoll;
    const schritte = 18;
    for (let i = 1; i <= schritte; i++) {
      const d = (i / schritte) * abstandSoll;
      if (physik.punktInHindernis(anker.x - blick.x * d, anker.y - blick.y * d, anker.z - blick.z * d, 0.25)) {
        frei = ((i - 1) / schritte) * abstandSoll;
        break;
      }
    }
    z.frei = frei;
    // Die Kamera rückt weich gedämpft heran, aber nie näher als der Mindestabstand: Die Figur bleibt sichtbar.
    const minAb = Math.min(abstandSoll, mische(K.minAbstand, R.minAbstand, ra));
    const soll = Math.max(minAb, frei - 0.1);
    // (gedämpfte Feder: Die Bewegung setzt sanft ein und klingt sanft aus)
    if (dt > 0) {
      // (Mega-Auftrag 2.3: Ändert der Zoom den Abstand und steht nichts im Weg, folgt die Kamera schneller)
      const zoomt = Math.abs(z.zoom - z.zoomIst) > 0.004 && frei >= abstandSoll - 0.05;
      const omega = 2 / (zoomt ? Z.zeit : soll < z.abstand ? K.heranZeit : K.zurueckZeit), x = omega * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const diff = z.abstand - soll, temp = (tempoAbstand + omega * diff) * dt;
      tempoAbstand = (tempoAbstand - omega * temp) * ex;
      z.abstand = soll + (diff + temp) * ex;
    }
    kamera.position.copy(anker).addScaledVector(blick, -z.abstand);
    // Gelände: Die Kamera bleibt über dem Boden (nur die Lage ändert sich, nicht der Blickwinkel)
    const bodenY = gelaende.hoehe(kamera.position.x, kamera.position.z) + K.bodenAbstand;
    const hubZiel = Math.max(0, bodenY - kamera.position.y);
    z.hub = hubZiel > z.hub ? hubZiel : z.hub + (hubZiel - z.hub) * (1 - Math.exp(-dt * 4));
    kamera.position.y += z.hub;
    // Steht ein Hindernis näher als die Kamera, blickt sie hindurch: Die Nahgrenze des Bildes rückt
    // bis vor das Hindernis, aber nie in die Figur.
    const durch = frei < z.abstand - 0.05 ? Math.min(z.abstand - frei + 0.3, z.abstand - K.figurFrei) : K.nahGrenze;
    // Fernblick (starkes Heranzoomen): Die Kamera wandert in Augenhöhe der Figur; die Figur verdeckt dann nichts
    z.fern = glattstufe(Z.fernAb - Z.fernUebergang, Z.fernAb + Z.fernUebergang, zf);
    z.fernblick = z.fern > 0.5;
    if (z.fern > 0.001) {
      let ay = mische(f.sichtY + augenhoehe - duck, wasser + Wa.augenUeberWasser, f.schwimmAnteil);
      if (ra > 0) ay = mische(ay, reit.basisY + reit.augen, ra) + schwank;
      kamera.position.x = mische(kamera.position.x, f.pos.x + Math.sin(z.gier) * 0.12, z.fern);
      kamera.position.y = mische(kamera.position.y, ay, z.fern);
      kamera.position.z = mische(kamera.position.z, f.pos.z + Math.cos(z.gier) * 0.12, z.fern);
    }
    setzeNah(z.fern > 0.5 ? K.nahGrenze : Math.max(K.nahGrenze, durch), durch > nah && z.fern <= 0.5 ? 0 : dt);
    gleite(dt);
    ziel.copy(kamera.position).add(blick);
    kamera.lookAt(ziel);
  }

  // Gleiten zwischen den Perspektiven. egoSicht: Die Kamera ist (fast) im Kopf der Figur, er wird ausgeblendet
  function gleite(dt) {
    if (wechselT < 1) {
      wechselT = dt > 0 ? Math.min(1, wechselT + dt / K.wechselZeit) : wechselT;
      const t = wechselT * wechselT * (3 - 2 * wechselT);
      ziel.copy(figurOrt).add(vonHier); kamera.position.lerpVectors(ziel, kamera.position, t);
      const nahe = z.modus === 'ego' ? t > K.wechselKopf : t < 1 - K.wechselKopf;
      z.egoSicht = nahe || z.fernblick;
    } else z.egoSicht = z.modus === 'ego' || z.fernblick;
  }

  function setzeGroesse(b, h) { kamera.aspect = b / h; kamera.updateProjectionMatrix(); }
  function setzeSichtweite(w) { kamera.far = w + 40; kamera.updateProjectionMatrix(); }

  return { kamera, zustand: z, drehe, folge, ruheFolge, wechsle, aktualisiere, setzeGroesse, setzeSichtweite, zoome, setzeZoom };
}
