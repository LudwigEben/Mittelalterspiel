// Messung für den Mega-Auftrag 3.2: Abstand der Stoffschichten (Mantel, Waffenrock bzw. Überrock) zu allem, was darunter
// liegt, an den Eckpunkten des gezeichneten Netzes. Die Verformung im Vertex-Shader (src/figur/stoff.js: Drehung des
// Rumpfs und Versatz mit den Beinen) wird auf der CPU nachgerechnet, ebenso für die Netze darunter. Gemessen wird der
// kürzeste Abstand jedes Stoffeckpunkts zu den Dreiecken der übrigen Netze der Figur (Kettenhemd, Kotte, Arme, Hände,
// Beine, Gürtel, Schwert und Scheide, Kopf) und, wenn angegeben, des Pferdes; ein Punkt hinter einer Fläche (gegen ihre
// Normale) zählt als eingedrungen.
//
// Aufruf im Test: const m = await messeSchichten(seite, { grenze: 0.01 }); → { zahl, min, schlimmster, je }.
// zahl: Eckpunkte unter der Grenze (oder eingedrungen); je: Zahl je Stoffschicht und Hindernis.

export function messeSchichtenImBrowser(opt = {}) {
  const grenze = opt.grenze ?? 0.01, such = opt.such ?? 0.05, zelle = 0.04;
  // (Mega-Auftrag N3: opt.figur misst an einer anderen Figur, etwa der vollen Gestalt eines Bewohners; deren Glieder sind
  // zu einem Netz mit Knochen verschmolzen, siehe skin unten)
  const s = window.__spiel, fi = opt.figur || s.figur;
  if (!fi) return null;
  const eintraege = new Map(fi.stoff.eintraege.map((e) => [e.netz, e.u]));
  fi.wurzel.updateWorldMatrix(true, true);
  fi.stoff.aktualisiere(0);
  const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  // Nachbildung des Shaders (stoffRumpf, dann stoffVersatz) für eine Ecke im Raum des Netzes
  function shader(u, x, y, z, aus) {
    const R = u.uStoffR.value, P = u.uStoffP.value, Q = u.uStoffQ.value, H = u.uStoffH.value, K = u.uStoffK.value, A = u.uStoffA.value;
    let k = sst(R.y, R.z, y);
    if (k > 0) {
      const a = R.x * k, c = Math.cos(a), sn = Math.sin(a);
      const qx = c * x + sn * z, qy = y + R.w * k; let qz = -sn * x + c * z;
      qz += R.w * 0.5 * k * sst(0, 0.08, qz);
      x = qx; y = qy; z = qz;
    }
    const tief = 1 - sst(P.z, P.y, y);
    let dx = 0, dz = 0;
    if (tief > 0) {
      const links = sst(-Q.x, Q.x, x / Math.max(Math.sqrt(x * x + z * z), 1e-3));
      for (let i = 0; i < 2; i++) {
        const h = H[i], kk = K[i], an = A[i];
        let bx, bz;
        if (y >= kk.y) { const t = Math.max(0, Math.min(1, (h.y - y) / Math.max(h.y - kk.y, 1e-3))); bx = mix(h.x, kk.x, t); bz = mix(h.z, kk.z, t); }
        else { const t = Math.max(0, Math.min(1, (kk.y - y) / Math.max(kk.y - an.y, 1e-3))); bx = mix(kk.x, an.x, t); bz = mix(kk.z, an.z, t); }
        const g = i === 0 ? links : 1 - links;
        dx += (bx - h.x) * g; dz += (bz - h.z) * g;
      }
      if (P.w > 0.5) dz = Math.min(dz, 0);
      dx += Q.y * tief * tief;
      dx *= tief * P.x; dz *= tief * P.x;
    }
    aus[0] = x + dx; aus[1] = y; aus[2] = z + dz;
    return aus;
  }
  // gezeichnete Lage aller Ecken eines Netzes im Weltraum; Normalen (ohne Shader-Drehung, genügt für das Vorzeichen)
  const SV = new s.f.pos.constructor();
  function welt(netz) {
    const g = netz.geometry, p = g.attributes.position, n = g.attributes.normal, u = eintraege.get(netz), e = netz.matrixWorld.elements;
    const W = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), Lk = new Float32Array(p.count * 3), t = [0, 0, 0];
    if (netz.isSkinnedMesh) netz.skeleton.update();
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (u) { shader(u, x, y, z, t); x = t[0]; y = t[1]; z = t[2]; }
      // (Netz mit Knochen: Lage nach den Knochen; Normalen ohne Knochen genügen für das Vorzeichen nicht, sie werden
      // grob mitgedreht)
      if (netz.isSkinnedMesh) { SV.set(x, y, z); netz.applyBoneTransform(i, SV); x = SV.x; y = SV.y; z = SV.z; }
      Lk[i * 3] = x; Lk[i * 3 + 1] = y; Lk[i * 3 + 2] = z;
      W[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (n) { const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); N[i * 3] = e[0] * nx + e[4] * ny + e[8] * nz; N[i * 3 + 1] = e[1] * nx + e[5] * ny + e[9] * nz; N[i * 3 + 2] = e[2] * nx + e[6] * ny + e[10] * nz; }
    }
    return { W, N, Lk, index: g.index, zahl: p.count };
  }
  // Netze der Figur: Stoffschichten und Hindernisse. Stoff: Mantel (Tuch und Band), Waffenrock bzw. Überrock (Bahnen und
  // Oberteil; Gürtel und Kreuz liegen darauf), Schulterkappen. Benannt werden die Arme nach ihrem Glied (oberarm,
  // unterarm), die Beine nach ihrer Gruppe (bein).
  // (Schulterkappen sind Teil des Oberarmnetzes, userData.kappe: Lage ihrer Ecken; sie zählen als eigene Stoffschicht,
  // das übrige Netz als Oberarm)
  const stoffe = [], hindernisse = [];
  const oberarme = new Set(fi.arme.map((a) => a.schulter.children.find((o) => o.isMesh)).filter(Boolean));
  const schultern = new Set(fi.arme.map((a) => a.schulter));
  const knochenKlasse = (o, i) => { const k = o.skeleton.bones[o.geometry.attributes.skinIndex.getX(i)]; return !k ? 'kopf' : /^bein-/.test(k.name) ? 'bein' : schultern.has(k) ? 'oberarm' : 'kopf'; };
  // (bei einer Person liegen die Beine neben der Wurzel in ihrer Gruppe; die Sichtbarkeit zählt bis zu dieser Gruppe)
  const stopp = opt.figur ? fi.wurzel.parent : null;
  const wurzeln = [fi.wurzel, ...(opt.figur && fi.beinGruppe && fi.beinGruppe.parent === stopp ? [fi.beinGruppe] : [])];
  for (const w0 of wurzeln) w0.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    let sichtbar = true;
    for (let q = o; q && q !== stopp; q = q.parent) if (!q.visible) { sichtbar = false; break; }
    if (!sichtbar) return;
    const d = o.userData;
    // (Glieder einer Person: Beine, Oberarme und Kopfbedeckung in einem Netz mit Knochen, je Klasse ein Hindernis)
    if (o.isSkinnedMesh && o.name === 'person-glieder') { for (const kl of ['bein', 'oberarm', 'kopf']) hindernisse.push({ name: kl, netz: o, klasse: kl, klasseVon: knochenKlasse }); return; }
    // (Figurenwerkstatt W4: Zu Fuß zeichnet das feine Gewebe, src/figur/gewebe.js, Mantel, Bahnen und den Rock des Gewands
    // in eigenen Netzen; geprüft wird stets das Gezeichnete. Der Rock des Gewands zählt wie bisher als „brust“.)
    if (d.gewebe) {
      if (o.name === 'gewebe-mantel') stoffe.push({ name: 'mantel', netz: o, von: 0, bis: d.gewebe.ecken });
      else if (o.name === 'gewebe-bahn') stoffe.push({ name: o.parent.name, netz: o, von: 0, bis: d.gewebe.ecken });
      else hindernisse.push({ name: 'brust', netz: o });
      return;
    }
    if (o.name === 'mantel' && d.tuch) stoffe.push({ name: 'mantel', netz: o, von: d.gewebeAn ? d.tuch.anzahl : 0, bis: d.tuch.anzahl + (d.tuch.band ? d.tuch.band.anzahl : 0) });
    else if ((o.name === 'waffenrock' || o.name === 'ueberrock') && d.rock) stoffe.push({ name: o.name, netz: o, von: d.gewebeAn && d.bahnen ? Math.max(...d.bahnen.map((b) => b.start + b.anzahl)) : 0, bis: d.rock.anzahl, oberteil: d.rock.oberteil ? d.rock.oberteil.start : Infinity });
    else if (oberarme.has(o)) {
      const k = d.kappe, arm = { netz: o, name: 'oberarm', unter: k ? k.start : Infinity };
      hindernisse.push(arm);
      if (k) stoffe.push({ name: 'schulterkappe', netz: o, von: k.start, bis: k.start + k.anzahl, arm });
    } else hindernisse.push({ name: o.name || (o.parent && o.parent.name) || (o.parent === fi.beinGruppe ? 'bein' : 'netz'), netz: o, von: o.name === 'brust' && d.gewebeAn ? 5 * 15 : 0 });
  });
  // Was über einer Schicht liegt, ist für sie kein Hindernis (der Mantel über Waffenrock und Kappen, die Kapuze über dem
  // Mantel); Teile desselben Kleidungsstücks ebenso nicht (Waffenrock und seine Kappen). Am Armloch des ärmellosen
  // Oberteils liegt der Oberarm schon im Körpermodell an der Rumpfseite; er gilt für das Oberteil nicht als darunter
  // (die Kappe deckt den Übergang und hält Abstand zum Oberarm).
  // Unter dem ärmellosen Obergewand liegen Gewand (samt Kragen und Kapuzenrolle), Beine und Gürtelwaffen; Arme, Hände und
  // Kopf liegen daneben (die Stoffsimulation hält trotzdem Abstand zu ihnen).
  const ueber = { mantel: ['kapuze'], waffenrock: ['mantel', 'schulterkappe', 'kapuze', 'oberarm', 'unterarm', 'kopf'], ueberrock: ['mantel', 'schulterkappe', 'kapuze', 'oberarm', 'unterarm', 'kopf'], schulterkappe: ['mantel', 'waffenrock', 'ueberrock', 'kapuze'] };
  // Gürtelwaffen hängen am Gürtel über dem Obergewand: Sie liegen nicht darunter; zwischen ihnen gilt nur „keine
  // Durchdringung“ (auf: Zahl der Ecken in einer Waffe)
  const AUF = ['schwert', 'uebungsschwert', 'dolch', 'axt'];
  for (const k of ['waffenrock', 'ueberrock']) ueber[k] = ueber[k].concat(AUF);
  if (opt.pferd && s.pferd && s.pferd.modell) {
    const mo = s.pferd.modell, teil = (o) => { for (let q = o; q; q = q.parent) { if (q === mo.rumpf) return 'rumpf'; if (q === mo.sattel) return 'sattel'; if (q === mo.hals) return 'hals'; if (mo.beine && mo.beine.some((b) => b === q || (b.ober && b.ober === q))) return 'bein'; } return o.name || 'netz'; };
    mo.wurzel.traverse((o) => { if (o.isMesh && o.visible) hindernisse.push({ name: 'pferd:' + teil(o), netz: o, pferd: true }); });
  }
  // Dreiecke der Hindernisse in einem Gitter (Weltraum)
  const raster = new Map(), dreiecke = [];
  const schl = (i, j, k) => `${i},${j},${k}`;
  const weltVon = new Map();
  for (const st of stoffe) st.h = { name: st.name, netz: st.netz, stoff: true, von: st.von, bis: st.bis };
  for (const h of [...hindernisse, ...stoffe.map((st) => st.h)]) {
    const w = weltVon.get(h.netz) || welt(h.netz), idx = w.index, n = idx ? idx.count : w.zahl;
    weltVon.set(h.netz, w);
    h.welt = w;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
      // (Oberarm ohne Kappe; Kappe nur ihre Dreiecke)
      if (h.unter !== undefined && (a >= h.unter || b >= h.unter || c >= h.unter)) continue;
      if (h.klasse && h.klasseVon(h.netz, a) !== h.klasse) continue;
      if (h.stoff && h.name === 'schulterkappe' && (a < h.von || b < h.von || c < h.von)) continue;
      // (eine Stoffschicht ist für sich selbst kein Hindernis; ihre eigenen Dreiecke dienen den darüber liegenden)
      const id = dreiecke.length;
      dreiecke.push({ h, a, b, c });
      const W = w.W;
      const x0 = Math.min(W[a * 3], W[b * 3], W[c * 3]), x1 = Math.max(W[a * 3], W[b * 3], W[c * 3]);
      const y0 = Math.min(W[a * 3 + 1], W[b * 3 + 1], W[c * 3 + 1]), y1 = Math.max(W[a * 3 + 1], W[b * 3 + 1], W[c * 3 + 1]);
      const z0 = Math.min(W[a * 3 + 2], W[b * 3 + 2], W[c * 3 + 2]), z1 = Math.max(W[a * 3 + 2], W[b * 3 + 2], W[c * 3 + 2]);
      for (let i = Math.floor(x0 / zelle); i <= Math.floor(x1 / zelle); i++) for (let j = Math.floor(y0 / zelle); j <= Math.floor(y1 / zelle); j++) for (let k = Math.floor(z0 / zelle); k <= Math.floor(z1 / zelle); k++) {
        const key = schl(i, j, k); let l = raster.get(key); if (!l) raster.set(key, l = []); l.push(id);
      }
    }
  }
  // nächster Punkt auf einem Dreieck (Ericson, Real-Time Collision Detection 5.1.5)
  const cp = [0, 0, 0], bary = [0, 0, 0];
  function naechster(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) { bary[0] = 1; bary[1] = 0; bary[2] = 0; } else {
      const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { bary[0] = 0; bary[1] = 1; bary[2] = 0; } else {
        const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); bary[0] = 1 - v; bary[1] = v; bary[2] = 0; } else {
          const qx = px - cx, qy = py - cy, qz = pz - cz, d5 = abx * qx + aby * qy + abz * qz, d6 = acx * qx + acy * qy + acz * qz;
          if (d6 >= 0 && d5 <= d6) { bary[0] = 0; bary[1] = 0; bary[2] = 1; } else {
            const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); bary[0] = 1 - w; bary[1] = 0; bary[2] = w; } else {
              const va = d3 * d6 - d5 * d4;
              if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); bary[0] = 0; bary[1] = 1 - w; bary[2] = w; } else {
                const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; bary[0] = 1 - v - w; bary[1] = v; bary[2] = w;
              }
            }
          }
        }
      }
    }
    cp[0] = ax * bary[0] + bx * bary[1] + cx * bary[2]; cp[1] = ay * bary[0] + by * bary[1] + cy * bary[2]; cp[2] = az * bary[0] + bz * bary[1] + cz * bary[2];
  }
  // Innen beim Gewand (Röhre am Anfang des Netzes „brust“, gewand.ringe Ringe zu je 15 Ecken): Bei starker Scherung des
  // Rocks und an der umgeschlagenen Saumkante führen die Normalen der Ruheform in die Irre; innen heißt hier: im
  // waagrechten Schnitt der verschobenen Facetten in der Höhe des Punkts (Umlaufzahl)
  const brustH = hindernisse.find((h) => h.name === 'brust' && h.netz.userData.gewand);
  const GR = brustH ? brustH.netz.userData.gewand.ringe.length : 0, GS = 15;
  let brustInv = null;
  if (brustH) { const m = brustH.netz.matrixWorld.clone().invert(); brustInv = m.elements; }
  function innenGewand(px, py, pz) {
    const e = brustInv, Lk = brustH.welt.Lk;
    const x = e[0] * px + e[4] * py + e[8] * pz + e[12], y = e[1] * px + e[5] * py + e[9] * pz + e[13], z = e[2] * px + e[6] * py + e[10] * pz + e[14];
    for (let i = brustH.von / GS; i < GR - 1; i++) {
      const y0 = Lk[i * GS * 3 + 1], y1 = Lk[(i + 1) * GS * 3 + 1];
      if (y < Math.min(y0, y1) || y > Math.max(y0, y1) || y0 === y1) continue;
      const tt = (y - y0) / (y1 - y0), sx = [], sz = [];
      for (let j = 0; j < GS - 1; j++) {
        const a = (i * GS + j) * 3, b = ((i + 1) * GS + j) * 3, c = (i * GS + j + 1) * 3;
        sx.push(Lk[a] + (Lk[b] - Lk[a]) * tt, Lk[c] + (Lk[b] - Lk[c]) * tt); sz.push(Lk[a + 2] + (Lk[b + 2] - Lk[a + 2]) * tt, Lk[c + 2] + (Lk[b + 2] - Lk[c + 2]) * tt);
      }
      let wn = 0;
      for (let q = 0; q < sx.length; q++) {
        const ax = sx[q], az = sz[q], bx = sx[(q + 1) % sx.length], bz = sz[(q + 1) % sx.length], k = (bx - ax) * (z - az) - (x - ax) * (bz - az);
        if (az <= z) { if (bz > z && k > 0) wn++; } else if (bz <= z && k < 0) wn--;
      }
      if (wn !== 0) return true;
    }
    return false;
  }
  // Feines Gewebe des Gewands: Es faltet sich; dort entscheidet die Summe der Flächennormalen aller Dreiecke, die an der
  // nächsten Stelle zusammenstoßen (Pseudonormale nach Bærentzen und Aanæs), nicht das Mittel der Ecknormalen
  const flaeche = (d, aus) => {
    const n = d.h.netz, q = n.userData.gewebe, W = d.h.welt.W, a = d.a * 3, b = d.b * 3, c = d.c * 3;
    if (q.dreh === undefined) { const R = q.ruhe, I = n.geometry.index, m = ((q.ny - 2) * q.nx * 6) + 0, A = I.getX(m) * 3, B = I.getX(m + 1) * 3, C = I.getX(m + 2) * 3, uy = R[B + 1] - R[A + 1], ux = R[B] - R[A], uz = R[B + 2] - R[A + 2], vx = R[C] - R[A], vy = R[C + 1] - R[A + 1], vz = R[C + 2] - R[A + 2]; q.dreh = (uy * vz - uz * vy) * R[A] + (ux * vy - uy * vx) * R[A + 2] >= 0 ? 1 : -1; }
    const ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[c] - W[a], vy = W[c + 1] - W[a + 1], vz = W[c + 2] - W[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = (Math.sqrt(x * x + y * y + z * z) || 1) * q.dreh;
    aus[0] += x / l; aus[1] += y / l; aus[2] += z / l;
  };
  const aus = { zahl: 0, punkte: 0, min: Infinity, schlimmster: null, je: {}, liste: [], auf: 0, aufMin: Infinity };
  const r = Math.ceil(such / zelle), FN = [0, 0, 0];
  for (const st of stoffe) {
    const w = weltVon.get(st.netz) || welt(st.netz), W = w.W;
    const nicht = new Set(ueber[st.name] || []);
    for (let v = st.von || 0; v < st.bis; v++) {
      const px = W[v * 3], py = W[v * 3 + 1], pz = W[v * 3 + 2];
      aus.punkte++;
      let best = such, bestH = null, bestD = null, innen = false, amSaum = false;
      const gi = Math.floor(px / zelle), gj = Math.floor(py / zelle), gk = Math.floor(pz / zelle), gesehen = new Set();
      for (let i = gi - r; i <= gi + r; i++) for (let j = gj - r; j <= gj + r; j++) for (let k = gk - r; k <= gk + r; k++) {
        const l = raster.get(schl(i, j, k));
        if (!l) continue;
        for (const id of l) {
          if (gesehen.has(id)) continue; gesehen.add(id);
          const d = dreiecke[id];
          if (d.h === st.h || (d.h.stoff && (d.h.netz === st.netz || d.h.name === st.name)) || nicht.has(d.h.name)) continue;
          if (d.h.name === 'oberarm' && v >= (st.oberteil ?? Infinity)) continue;
          if (st.arm && d.h !== st.arm) continue;
          const H = d.h.welt.W, a = d.a * 3, b = d.b * 3, c = d.c * 3;
          naechster(px, py, pz, H[a], H[a + 1], H[a + 2], H[b], H[b + 1], H[b + 2], H[c], H[c + 1], H[c + 2]);
          const ex = px - cp[0], ey = py - cp[1], ez = pz - cp[2], dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
          const fein = d.h.netz.userData.gewebe && !d.h.stoff;
          if (fein && Math.abs(dist - best) < 1e-6 && bestD && bestD.h === d.h) { flaeche(d, FN); if (!amSaum) innen = ex * FN[0] + ey * FN[1] + ez * FN[2] < 0; }
          else if (dist < best) {
            amSaum = false;
            best = dist; bestH = d.h.name; bestD = d;
            // Vorzeichen: Normale an der nächsten Stelle (Zwischenwert der Ecknormalen)
            const N = d.h.welt.N, nx = N[a] * bary[0] + N[b] * bary[1] + N[c] * bary[2], ny = N[a + 1] * bary[0] + N[b + 1] * bary[1] + N[c + 1] * bary[2], nz = N[a + 2] * bary[0] + N[b + 2] * bary[1] + N[c + 2] * bary[2];
            innen = d.h === brustH && d.a < GR * GS && d.b < GR * GS && d.c < GR * GS ? innenGewand(px, py, pz) : ex * nx + ey * ny + ez * nz < 0 && !(d.h.stoff);
            // (Rock des Gewands im feinen Gewebe: Er ist unten offen. Liegt die nächste Stelle auf seinem Saum und der
            // Punkt eher darunter als dahinter, hängt der Stoff unter dem Saum vorbei und ist nicht eingedrungen)
            const gw = d.h.netz.userData.gewebe;
            if (fein) { FN[0] = FN[1] = FN[2] = 0; flaeche(d, FN); innen = ex * FN[0] + ey * FN[1] + ez * FN[2] < 0; }
            if (fein) {
              const letzte = (gw.ny - 1) * gw.nx, naht = gw.ecken + (gw.ring ? gw.ny : 0), saum = (i) => (i >= letzte && i < gw.ecken) || i === naht - 1 || i >= naht;
              const auf = (saum(d.a) ? bary[0] : 0) + (saum(d.b) ? bary[1] : 0) + (saum(d.c) ? bary[2] : 0), nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
              if (auf > 0.999 && ex * nx + ey * ny + ez * nz > -0.7 * dist * nl) { innen = false; amSaum = true; }
            }
          }
        }
      }
      // (Obergewand gegen die Waffen darüber: nur eingedrungen zählt)
      if (st.name === 'waffenrock' || st.name === 'ueberrock') {
        let ab = such, inn = false;
        for (let i = gi - r; i <= gi + r; i++) for (let j = gj - r; j <= gj + r; j++) for (let k = gk - r; k <= gk + r; k++) {
          const l = raster.get(schl(i, j, k));
          if (!l) continue;
          for (const id of l) {
            const d = dreiecke[id];
            if (!AUF.includes(d.h.name)) continue;
            const H = d.h.welt.W, a = d.a * 3, b = d.b * 3, c = d.c * 3;
            naechster(px, py, pz, H[a], H[a + 1], H[a + 2], H[b], H[b + 1], H[b + 2], H[c], H[c + 1], H[c + 2]);
            const ex = px - cp[0], ey = py - cp[1], ez = pz - cp[2], dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
            if (dist < ab) { ab = dist; const N = d.h.welt.N, nx = N[a] * bary[0] + N[b] * bary[1] + N[c] * bary[2], ny = N[a + 1] * bary[0] + N[b + 1] * bary[1] + N[c + 1] * bary[2], nz = N[a + 2] * bary[0] + N[b + 2] * bary[1] + N[c + 2] * bary[2]; inn = ex * nx + ey * ny + ez * nz < 0; }
          }
        }
        if (ab < such) { const w2 = inn ? -ab : ab; if (w2 < aus.aufMin) aus.aufMin = w2; if (inn) aus.auf++; }
      }
      const wert = innen ? -best : best;
      if (wert < aus.min) { aus.min = wert; aus.schlimmster = { stoff: st.name, ecke: v, hindernis: bestH, abstand: +wert.toFixed(4) }; }
      if (bestH && (innen || best < grenze)) {
        aus.zahl++;
        if (opt.liste && aus.liste.length < opt.liste) {
          const g = st.netz.geometry.attributes.position;
          aus.liste.push({ stoff: st.name, ecke: v, hindernis: bestH, abstand: +wert.toFixed(4), lokal: [+g.getX(v).toFixed(3), +g.getY(v).toFixed(3), +g.getZ(v).toFixed(3)], dreieck: bestD ? [bestD.a, bestD.b, bestD.c] : null });
        }
        const key = `${st.name}→${bestH}`;
        aus.je[key] = (aus.je[key] || 0) + 1;
      }
    }
  }
  aus.min = Number.isFinite(aus.min) ? +aus.min.toFixed(4) : null;
  aus.aufMin = Number.isFinite(aus.aufMin) ? +aus.aufMin.toFixed(4) : null;
  // Gegenrichtung (Durchtritt zwischen den Ecken): Jede Ecke dessen, was unter einer Stoffschicht liegt, wird gegen das
  // nächste Dreieck dieser Schicht geprüft (bis 5 cm). Landet ihr Lot innerhalb des Dreiecks und liegt sie außerhalb des
  // Stoffs oder weniger als 1 cm darunter, zählt sie als durchgetreten (durch). „Außen“ ist die Seite, die in der
  // Ruhelage von der Körperachse wegzeigt (Drehrichtung des Dreiecks aus der Ruhelage; der Stoff verformt sich, ohne
  // sich umzustülpen).
  aus.durch = 0; aus.durchJe = {}; aus.durchListe = [];
  for (const st of stoffe) {
    if (st.name === 'schulterkappe') continue;
    const w = weltVon.get(st.netz) || welt(st.netz), W = w.W, idx = w.index;
    // Ruhelage der Stoffecken (simulierte Teile aus den Daten des Netzes, der Rest wie gezeichnet)
    const ruhe = new Float32Array(w.zahl * 3), d0 = st.netz.userData, P0 = st.netz.geometry.attributes.position;
    for (let i = 0; i < w.zahl; i++) { ruhe[i * 3] = P0.getX(i); ruhe[i * 3 + 1] = P0.getY(i); ruhe[i * 3 + 2] = P0.getZ(i); }
    if (d0.bahnen) for (const b of d0.bahnen) ruhe.set(b.ruhe.subarray(0, b.anzahl * 3), b.start * 3);
    if (d0.gewebe) ruhe.set(d0.gewebe.ruhe, 0);
    if (d0.tuch) ruhe.set(d0.tuch.ruhe.subarray(0, d0.tuch.anzahl * 3), 0);
    const tris = [];
    for (let t = 0; t + 2 < idx.count; t += 3) {
      const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
      if (a >= st.bis || b >= st.bis || c >= st.bis) continue;
      const ux = ruhe[b * 3] - ruhe[a * 3], uy = ruhe[b * 3 + 1] - ruhe[a * 3 + 1], uz = ruhe[b * 3 + 2] - ruhe[a * 3 + 2], vx = ruhe[c * 3] - ruhe[a * 3], vy = ruhe[c * 3 + 1] - ruhe[a * 3 + 1], vz = ruhe[c * 3 + 2] - ruhe[a * 3 + 2];
      const nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, mx = ruhe[a * 3] + ruhe[b * 3] + ruhe[c * 3], mz = ruhe[a * 3 + 2] + ruhe[b * 3 + 2] + ruhe[c * 3 + 2];
      tris.push([a * 3, b * 3, c * 3, nx * mx + nz * mz >= 0 ? 1 : -1]);
    }
    // Raster der Dreiecke dieser Schicht
    const r2 = new Map();
    tris.forEach((T, n) => {
      const xs = [W[T[0]], W[T[1]], W[T[2]]], ys = [W[T[0] + 1], W[T[1] + 1], W[T[2] + 1]], zs = [W[T[0] + 2], W[T[1] + 2], W[T[2] + 2]];
      for (let i = Math.floor(Math.min(...xs) / zelle); i <= Math.floor(Math.max(...xs) / zelle); i++) for (let j = Math.floor(Math.min(...ys) / zelle); j <= Math.floor(Math.max(...ys) / zelle); j++) for (let k = Math.floor(Math.min(...zs) / zelle); k <= Math.floor(Math.max(...zs) / zelle); k++) {
        const key = schl(i, j, k); let l = r2.get(key); if (!l) r2.set(key, l = []); l.push(n);
      }
    });
    // (unter dem Obergewand: die Röhre des Gewands, die Beine und beim Reiten das Pferd; unter dem Mantel alles außer
    // Kopf, Haar und Kapuze)
    const obergewand = st.name === 'waffenrock' || st.name === 'ueberrock';
    const darunter = (h) => (obergewand ? h.name === 'brust' || h.name === 'bein' || h.pferd : !['kopf', 'haar-kappe', 'kapuze', 'mantel'].includes(h.name) && !(h.name || '').startsWith('haar'));
    for (const h of [...hindernisse, ...stoffe.filter((x) => x !== st && x.name !== st.name)]) {
      const hn = h.name;
      if (!darunter(h)) continue;
      const hw = h.welt || (h.welt = welt(h.netz)), HW = hw.W, bis = h === brustH ? GR * GS : Math.min(h.bis ?? hw.zahl, h.unter ?? Infinity);
      for (let v = h.von || 0; v < bis; v++) {
        const px = HW[v * 3], py = HW[v * 3 + 1], pz = HW[v * 3 + 2];
        const gi = Math.floor(px / zelle), gj = Math.floor(py / zelle), gk = Math.floor(pz / zelle), gesehen = new Set();
        let best = 0.05, bs = 0;
        for (let i = gi - 2; i <= gi + 2; i++) for (let j = gj - 2; j <= gj + 2; j++) for (let k = gk - 2; k <= gk + 2; k++) {
          const l = r2.get(schl(i, j, k));
          if (!l) continue;
          for (const n of l) {
            if (gesehen.has(n)) continue; gesehen.add(n);
            const [A, B, Cc, sg] = tris[n];
            naechster(px, py, pz, W[A], W[A + 1], W[A + 2], W[B], W[B + 1], W[B + 2], W[Cc], W[Cc + 1], W[Cc + 2]);
            if (bary[0] < 1e-3 || bary[1] < 1e-3 || bary[2] < 1e-3) continue;   // (Lot nicht im Inneren: Rand des Stoffs)
            const ex = px - cp[0], ey = py - cp[1], ez = pz - cp[2], dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
            if (dist >= best) continue;
            const ux = W[B] - W[A], uy = W[B + 1] - W[A + 1], uz = W[B + 2] - W[A + 2], vx = W[Cc] - W[A], vy = W[Cc + 1] - W[A + 1], vz = W[Cc + 2] - W[A + 2];
            const nx = (uy * vz - uz * vy) * sg, ny = (uz * vx - ux * vz) * sg, nz = (ux * vy - uy * vx) * sg, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            best = dist; bs = (ex * nx + ey * ny + ez * nz) / nl;
          }
        }
        if (best < 0.05 && bs > -grenze) {
          aus.durch++;
          const key = `${hn}→${st.name}`; aus.durchJe[key] = (aus.durchJe[key] || 0) + 1;
          if (opt.liste && aus.durchListe.length < opt.liste) aus.durchListe.push({ unter: hn, ecke: v, stoff: st.name, ueber: +(-bs).toFixed(4), lage: [+px.toFixed(3), +py.toFixed(3), +pz.toFixed(3)] });
        }
      }
    }
  }
  return aus;
}

export async function messeSchichten(seite, opt = {}) {
  return seite.evaluate(`(${messeSchichtenImBrowser.toString()})(${JSON.stringify(opt)})`);
}
