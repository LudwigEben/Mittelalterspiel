// Kennzahlen zu Gesicht und Händen der Spielfigur (Figurenwerkstatt W5): Maße des Kopfes, Blick, Lidschlag, Miene, Finger.
// Aufruf (nach npm run build): TEST_PORT=4210 node werkzeuge/werkstatt/gesicht.mjs
import { pathToFileURL } from 'node:url';

export async function messeGesicht(seite) {
  return seite.evaluate(() => {
    const W = __werkstatt, F = W.figur, m = {}, netz = F.kopf.children.find((c) => c.name === 'kopf'), H = F.masse.groesse;
    W.zustand.haelt = true; W.setzeAnsicht('ganz');
    W.bewegung.setze(-20, -30, 0); W.f.gier = 0; W.beine.setzeZurueck(W.f); W.simuliere(0.5);
    // Kopf: Breite über den Augen, Länge in Augenhöhe, Breite am Kiefer (Mund bis 1 cm darunter), in cm bei 1,80 m Größe
    F.lider.setze(0); if (F.augen) F.augen.setze(0, 0);
    const p = netz.geometry.attributes.position, masse = (a, b) => { let x = 0, v = -9, h = 9; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H; if (y < a || y > b) continue; x = Math.max(x, Math.abs(p.getX(i))); v = Math.max(v, p.getZ(i)); h = Math.min(h, p.getZ(i)); } return [2 * x, v - h].map((q) => +((q / H) * 180).toFixed(1)); };
    m.breite = masse(0.02, 0.05)[0]; m.laenge = masse(0.0, 0.05)[1];
    // Lider folgen dem Blick: mittlere Höhe der Lidecken bei Blick nach oben und unten (mm)
    if (F.augen) {
      const a = p.array.slice(); F.lider.setze(1); const lid = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.array[i * 3 + 1] - a[i * 3 + 1]) > 0.002) lid.push(i);
      F.lider.setze(0); const mitte = () => lid.reduce((s, i) => s + p.getY(i), 0) / Math.max(1, lid.length);
      F.augen.setze(0, 0.25); const oben = mitte(); F.augen.setze(0, -0.25); m.lidFolgt = (oben - mitte()) * 1000; F.augen.setze(0, 0);
    }
    // 60 s Stand: Augensprünge, Lidschläge, Bewegung der Finger; danach Sprint bis zur Erschöpfung
    let alt = 0, zu = false, x0 = 9, x1 = -9; m.spruenge = 0; m.lidschlaege = 0; m.schnellste = 0;
    const hand = F.armRechts.unterarm.geometry.attributes.position, handVor = hand && hand.array.slice(); let springt = false; m.finger = 0;
    W.simuliere(60, {}, () => { const z = W.leben.zustand, g = z.gier || 0; const sp = Math.abs(g - alt) > 0.02; if (sp && !springt) m.spruenge++; springt = sp; m.schnellste = Math.max(m.schnellste, Math.abs(g - alt)); alt = g; x0 = Math.min(x0, g); x1 = Math.max(x1, g); const l = z.lid >= 0; if (l && !zu) m.lidschlaege++; zu = l;
      if (hand) for (let i = 0; i < hand.array.length; i += 7) m.finger = Math.max(m.finger, Math.abs(hand.array[i] - handVor[i]) * 1000); });
    m.blickweite = x1 - x0;
    m.ruheMiene = F.mimik ? F.mimik.value.toArray() : null;
    W.f.ausdauer = W.f.ausdauerMax; let mund = 0, brauen = 0;
    W.simuliere(40, { y: 1, sprint: true }, () => { if (!F.mimik) return; mund = Math.max(mund, F.mimik.value.x); brauen = Math.min(brauen, F.mimik.value.y); });
    m.mund = mund; m.brauen = brauen;
    return m;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { starteServer } = await import('../../tests/hilfe.mjs'), { oeffneWerkstatt } = await import('../../tests/werkstatt-hilfe.mjs');
  const server = await starteServer(), { browser, seite, fehler } = await oeffneWerkstatt();
  console.log(JSON.stringify(await messeGesicht(seite), null, 1), fehler);
  await browser.close(); server.kill();
}
