// Mega-Auftrag 8.2: sichtbare Sprünge beim Ein- und Ausblenden von Gras, Kräutern und Büschen. Feste Kamera (2,6 m über
// dem Boden, wie vom Pferd); nur die Mitte der mitwandernden Felder (Figur und Spielkamera) wandert mit Geh- bzw.
// Galopptempo. Wind und Zeit der Pflanzen stehen, Tiere, Vögel und Menschen sind ausgeblendet, Baumkronen und ihre
// Schatten (Übergang zur Bildtafel) werden getrennt gezählt. Gezählt werden je Bild zusammenhängende Änderungen ab
// 6 Bildpunkten mit mehr als 35 Helligkeitsstufen. Ergebnis: { gehen: { flecken, baum }, galopp: { … } } je Bild, gemittelt
// über die Orte.
export const SPRUNG_ORTE = [[20, 55, 0.9], [-14, 53, 2.54], [40, 120, 0.3]];

export async function messeSpruengeImBrowser(seite, orte = SPRUNG_ORTE) {
  const aus = {};
  for (const [name, v] of [['gehen', 4.5], ['galopp', 10.5]]) {
    let flecken = 0, baum = 0;
    for (const [x, zz, g] of orte) {
      await seite.evaluate(({ x, zz, g }) => { const S = window.__spiel; S.tageslauf.setzeStunden(12); S.setzeFigur(x, zz, g); S.kam.zustand.gier = g; }, { x, zz, g });
      await seite.waitForTimeout(1500);
      const e = await seite.evaluate(({ x, zz, g, v }) => {
        const S = window.__spiel, W = S.renderer.domElement.width, H = S.renderer.domElement.height, gl = S.renderer.getContext(), y = S.gelaende.hoehe(x, zz) + 2.6;
        const c = S.kam.kamera.clone(); c.fov = 60; c.aspect = W / H; c.updateProjectionMatrix(); c.position.set(x, y, zz); c.lookAt(x + Math.sin(g) * 30, y - 2.0, zz + Math.cos(g) * 30); c.updateMatrixWorld(true);
        const kam = S.kam.kamera, dt = 1 / 30, pos = S.f.pos.clone();
        const lies = () => { S.himmel.aktualisiere(c, S.f.pos); S.renderer.render(S.szene, c); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); const l = new Float32Array(W * H); for (let i = 0; i < W * H; i++) l[i] = 0.3 * p[i * 4] + 0.55 * p[i * 4 + 1] + 0.15 * p[i * 4 + 2]; return l; };
        const weg = []; S.szene.traverse((o) => { if (o.visible && o.name && /^(tiere|voegel|herde|bewohner|figuren|leute|pferd|kinder|hunde|wolken)/.test(o.name)) { o.visible = false; weg.push(o); } });
        const NU = S.renderer.properties.get(S.gras.netz.material).uniforms, natur = { zeit: NU.uZeit.value, wind: NU.uWind.value.y, boe: NU.uBoe ? NU.uBoe.value : 0 };
        const halte = () => { NU.uZeit.value = natur.zeit; NU.uWind.value.y = 0; if (NU.uBoe) NU.uBoe.value = 0; };
        const schiebe = (d) => {
          pos.set(x + Math.sin(g) * d, 0, zz + Math.cos(g) * d); pos.y = S.gelaende.hoehe(pos.x, pos.z); S.f.pos.copy(pos);
          kam.position.set(pos.x - Math.sin(g) * 4, pos.y + 2.6, pos.z - Math.cos(g) * 4); S.gras.aktualisiere(dt, pos);
          for (const e of Object.values(S.erweiterungen)) if (e && typeof e.bild === 'function') { try { e.bild(dt, { aktiv: true }); } catch (f) { /* einzelne Erweiterung */ } }
          halte();
        };
        for (let i = 0; i < 20; i++) schiebe(0);
        const gruppen = ['wald-nah', 'wald-fern', 'wald'].map((n) => S.szene.getObjectByName(n)).filter(Boolean), sv = gruppen.map((q) => q.visible);
        const mitB = lies(); gruppen.forEach((q) => { q.visible = false; }); const ohneB = lies(); gruppen.forEach((q, i) => { q.visible = sv[i]; });
        const baumM = new Uint8Array(W * H);
        for (let j = 0; j < W * H; j++) if (Math.abs(mitB[j] - ohneB[j]) > 4) { const qx = j % W, qy = (j / W) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const a = qx + dx, b = qy + dy; if (a >= 0 && b >= 0 && a < W && b < H) baumM[b * W + a] = 1; } }
        let alt = lies(), fl = 0, bp = 0;
        for (let i = 1; i <= 60; i++) {
          schiebe(v * dt * i); const neu = lies(), m = new Uint8Array(W * H);
          for (let j = 0; j < W * H; j++) if (Math.abs(neu[j] - alt[j]) > 35) { if (baumM[j]) bp++; else m[j] = 1; }
          for (let j = 0; j < W * H; j++) {
            if (m[j] !== 1) continue;
            let gr = 0; const st = [j]; m[j] = 2;
            while (st.length) { const q = st.pop(); gr++; const qx = q % W, qy = (q / W) | 0; for (const r of [qx > 0 ? q - 1 : -1, qx < W - 1 ? q + 1 : -1, qy > 0 ? q - W : -1, qy < H - 1 ? q + W : -1]) if (r >= 0 && m[r] === 1) { m[r] = 2; st.push(r); } }
            if (gr >= 6) fl++;
          }
          alt = neu;
        }
        weg.forEach((o) => { o.visible = true; }); NU.uWind.value.y = natur.wind; if (NU.uBoe) NU.uBoe.value = natur.boe;
        return { flecken: fl / 60, baum: bp / 60 };
      }, { x, zz, g, v });
      flecken += e.flecken / orte.length; baum += e.baum / orte.length;
    }
    aus[name] = { flecken, baum };
  }
  return aus;
}
