// Browsertest der Korrekturen nach dem vierten Test: Fackel im Regen, Auf- und Absteigen im Wasser, Trinken des
// Pferdes, Abspringen bei gehaltenem Stick, Zügel, Inventarmenü, Waffenrock mit Kreuz, Sprint-Animation,
// Aufsitzen ohne Durchdringen, Pferd auf Treppen, „Kamera folgt der Blickrichtung“, alter Spielstand-Code.
// Aufruf: npm run build && npm test
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => Number(v).toFixed(2);
// Fortsetzungscode aus der Vorversion 0.3.0 (Format 3): Figur bei (−33, 44) mit Kettenhemd, Helm und rotem Mantel
const VORVERSION = 'MAS3.eyJ2IjozLCJzcGllbCI6IjAuMy4wIiwiemVpdHB1bmt0IjoxNzk3MzY4ODIwMzgwLCJ3ZWx0IjoidWVidW5nc2dlbGFlbmRlIiwic3BpZWxlciI6eyJ4IjotMzMsInoiOjQ0LCJnaWVyIjowLjUsImF1c2RhdWVyIjo2MSwiYXVzZGF1ZXJNYXgiOjEwMCwiZmFja2VsIjp0cnVlfSwiZmlndXIiOnsiZ3JvZXNzZSI6MS43OCwic3RhdHVyIjowLjQsImhhdXQiOiJtaXR0ZWwiLCJnZXNpY2h0Ijoib3ZhbCIsImhhYXJmYXJiZSI6ImJyYXVuIiwiaGFhcmxhZW5nZSI6Imt1cnoiLCJoYWFyc3RpbCI6ImdsYXR0IiwiYmFydCI6Im9obmUifSwiaW52ZW50YXIiOnsia2xlaWR1bmciOnsia290dGUiOiJ3YWlkYmxhdSIsImJlaW5saW5nZSI6ImJyYXVuIiwic2NodWhlIjoibGVkZXIiLCJndWVydGVsIjoibGVkZXIiLCJ1ZWJlcnJvY2siOm51bGwsImthcHV6ZSI6bnVsbCwibWFudGVsIjoia3JhcHByb3QifSwiYXVzcnVlc3R1bmciOlsidWVidW5nc3NjaHdlcnQiLCJrZXR0ZW5oZW1kIiwiaGVsbSJdfSwicGZlcmQiOnsidm9yaGFuZGVuIjp0cnVlLCJ4Ijo3MCwieiI6NDAsImdpZXIiOjAuNywiYXVmZ2VzZXNzZW4iOmZhbHNlLCJhdXNkYXVlciI6MzcsImF1c2RhdWVyTWF4IjoxMDAsImZlbGwiOiJyYXBwZSIsIm1hZWhuZSI6IndlaXNzIn0sImthbWVyYSI6eyJtb2R1cyI6InNjaHVsdGVyIiwiZ2llciI6MS45LCJuZWlndW5nIjotMC4xfSwiemVpdCI6eyJzdHVuZGVuIjozMC41fSwid2V0dGVyIjp7ImFydCI6InNvbm5lIiwicmVzdCI6Mi41MjA4NTI0OTI3NTkwMDUsImJld29lbGt1bmciOjAuMTIsInJlZ2VuIjowLCJuZWJlbCI6MCwid2luZCI6MC4yLCJnZXdpdHRlciI6MCwiYm9kZW5OYXNzIjowLCJtYXRzY2giOjAsInNjaG5lZWRlY2tlIjowLCJlaXMiOjAsIndpbmRSaWNodHVuZyI6MC44MDAwMDA2NDk5OTk3MjU1fSwidW13ZWx0Ijp7Im5hc3MiOjAsImthZWx0ZSI6MH0sInNwdXJlbiI6W10sInNwaWVsemVpdCI6MC4xNTAwMDAwMDAwMDAwMDAwMn0.1i4aw69';

const server = await starteServer();
let abbruch = null;
try {
  let { browser, kontext, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu');
  // ----- Waffenrock mit Kreuz im Figurenbaukasten -----
  console.log('\n— Waffenrock mit Kreuz, Inventarmenü —');
  await seite.selectOption('#b-kl-ueberrock', 'krapprot'); await seite.selectOption('#b-kl-waffenrock', 'weiss');
  const bk = await z(seite, () => { const b = window.__spiel.baukasten.zustand; return { teile: b.figur.teile(), ueberrock: document.querySelector('#b-kl-ueberrock').value, kleidung: b.kleidung }; });
  pruefe('Baukasten: „Waffenrock mit Kreuz“ wählbar; er ersetzt den Überrock', bk.teile.includes('waffenrock') && bk.teile.includes('kreuz') && bk.teile.includes('kreuz-ruecken') && bk.teile.includes('waffenrock-guertel') && !bk.teile.includes('ueberrock') && bk.ueberrock === 'ohne' && bk.kleidung.waffenrock === 'weiss');
  await warte(200); await seite.screenshot({ path: `${AUFNAHMEN}/70-waffenrock-baukasten.png` });
  await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.setzePferd(60, 60, 0, false); });
  // ----- Inventarmenü: viele Änderungen nacheinander, ohne dass die Seite neu aufgebaut wird -----
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="inventar"]');
  await z(seite, () => { window.__knoten = { mantel: document.querySelector('#i-kl-mantel'), helm: document.querySelector('#i-helm'), tafel: document.querySelector('#menue-tafel') }; window.__knoten.tafel.scrollTop = 220; });
  const farben = ['waidblau', 'krapprot', 'ohne', 'gruen', 'braun', 'ohne', 'waugelb'];
  let ok = true, summen = [];
  for (let i = 0; i < farben.length; i++) {
    await seite.selectOption('#i-kl-mantel', farben[i]); await seite.click('#i-helm'); await seite.click(i % 2 ? '#i-schild' : '#i-kettenhemd');
    const st = await z(seite, (farbe) => { const s = window.__spiel, k = window.__knoten; return { mantel: s.inventar.zustand.kleidung.mantel || 'ohne', helm: s.inventar.traegt('helm'), gleich: k.mantel === document.querySelector('#i-kl-mantel') && k.helm === document.querySelector('#i-helm') && k.mantel.isConnected, haken: document.querySelector('#i-helm').checked, summe: document.querySelector('#i-summe').textContent, rollt: k.tafel.scrollTop, teile: s.figur.teile().includes('mantel') }; }, farben[i]);
    summen.push(st.summe);
    ok = ok && st.mantel === farben[i] && st.helm === (i % 2 === 0) && st.haken === st.helm && st.gleich && st.rollt > 150 && st.teile === (farben[i] !== 'ohne');
  }
  pruefe('Inventarmenü reagiert auf viele Änderungen nacheinander (Auswahlfelder bleiben bestehen, die Liste springt nicht)', ok && new Set(summen).size >= 5, `${farben.length * 3} Änderungen`);
  await seite.selectOption('#i-kl-ueberrock', 'gruen'); await seite.selectOption('#i-kl-waffenrock', 'weiss');
  const wr = await z(seite, () => { const s = window.__spiel; for (const id of [...s.inventar.zustand.ausruestung]) s.aendereInventar({ art: 'teil', id, wert: false }); s.aendereInventar({ art: 'teil', id: 'kettenhemd', wert: true }); s.ui.aktualisiereInventar(); let brust = null, rock = null; s.figur.wurzel.traverse((o) => { if (o.name === 'brust') brust = o.material.color.getHex(); if (o.name === 'waffenrock') rock = o.material.color.getHex(); }); const d = s.CONFIG; return { teile: s.figur.teile(), ueberrock: document.querySelector('#i-kl-ueberrock').value, brust, rock, haken: document.querySelector('#i-kettenhemd').checked }; });
  pruefe('Inventar: Waffenrock mit Kreuz über dem Kettenhemd (weiß, gegürtet, schwarzes Kreuz), Überrock abgelegt', wr.teile.includes('waffenrock') && wr.teile.includes('kreuz') && wr.ueberrock === 'ohne' && wr.brust === 0x8b9198 && wr.rock === 0xe9e6dc && wr.haken);
  // Im Sattel wird eine Änderung abgelehnt: Der Haken springt zurück
  await z(seite, () => { window.__spiel.setzePferd(-30, 30, 0, true); });
  await seite.click('#i-helm');
  pruefe('Im Sattel abgelehnte Änderung: Der Haken springt zurück', await z(seite, () => !document.querySelector('#i-helm').checked && !window.__spiel.inventar.traegt('helm')));
  await z(seite, () => { const s = window.__spiel; s.setzePferd(60, 60, 0, false); document.activeElement && document.activeElement.blur(); });
  await seite.keyboard.press('KeyM');
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(-8, 20, 0.3); s.kam.zustand.gier = 0.3 + 2.6; s.kam.zustand.neigung = -0.05; });
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/71-waffenrock-mit-kreuz.png` });

  // ----- Fackel im Regen -----
  console.log('\n— Fackel, Wasser, Pferd —');
  const fackel = await z(seite, () => { const s = window.__spiel, w = s.wetter.zustand; s.spiel.pausiert = true; s.wetter.halteFest('regen'); Object.assign(w, s.CONFIG.wetter.lagen.regen); s.wetter.aktualisiere(0, 0); s.setzeFigur(-200, 200, 0); s.ui.setzeFackel(s.fackel.setze(false)); s.spiel.pausiert = false; s.aktion('fackel'); const an = s.fackel.zustand.an; s.spiel.pausiert = true; s.simuliere(30, {}); const bleibt = s.fackel.zustand.an, regen = w.regenfall; s.wetter.halteFest('sonne'); Object.assign(w, s.CONFIG.wetter.lagen.sonne); s.ui.setzeFackel(s.fackel.setze(false)); s.spiel.pausiert = false; return { an, bleibt, regen, wert: 'regenLoeschtAb' in s.CONFIG.umwelt, hitze: Object.keys(s.CONFIG.umwelt).some((k) => /hitze/i.test(k)) || 'hitze' in s.wirkung.zustand }; });
  pruefe('Die Fackel lässt sich im Regen anzünden und brennt weiter', fackel.regen > 0.5 && fackel.an && fackel.bleibt && !fackel.wert);
  pruefe('Hitze-Regel entfernt (keine Werte in Konfiguration und Zustand)', !fackel.hitze);

  // ----- Auf- und Absteigen im Wasser -----
  const wasser = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, rz = s.reiten.zustand, f = s.f, C = s.CONFIG, aus = {}; s.spiel.pausiert = true;
    const fu = s.WELT.baeche[0].furten[0], teich = s.gelaende.teiche[0];
    aus.grenzen = { figurSchwimmt: C.wasser.schwimmTiefe, rand: C.pferd.aufsitzen.wasserRand, rolle: C.pferd.abspringen.wasserMax, alt: 'wasserMax' in C.pferd.aufsitzen };
    // Aufsitzen mitten in der Furt
    s.setzePferd(fu.x, fu.z, 0, false); s.setzeFigur(fu.x + 1.6, fu.z + 0.3, 0);
    aus.furt = { tiefe: s.gelaende.wassertiefe(fu.x, fu.z), pruefung: s.reiten.pruefeAufsitzen() };
    s.reiten.sitzeAuf(); let t = 0, bewegt = 0; while (rz.zustand !== 'reitet' && t < 12) { s.simuliere(0.1, {}); t += 0.1; bewegt = Math.max(bewegt, p.tempo); }
    aus.furt.reitet = rz.zustand === 'reitet'; aus.furt.dauer = t; aus.furt.pferdRuhig = bewegt === 0;
    // Absteigen in der Furt aus der Bewegung: Das Pferd hält zuerst an, dann steigt die Figur ab (keine Sturzrolle)
    s.kam.zustand.gier = 0; s.simuliere(1.2, { y: 1, trab: true }); const v0 = p.tempo, tief0 = p.wattiefe; const erg = s.reiten.steigeAb(); let rolle = false; t = 0;
    while (rz.zustand !== 'frei' && t < 12) { s.simuliere(0.1, { y: 1, trab: true }); t += 0.1; if (rz.zustand === 'abspringen') rolle = true; }
    aus.ab = { v0, tief0, erg, rolle, frei: rz.zustand === 'frei', imWasser: s.gelaende.wassertiefe(f.pos.x, f.pos.z), schwimmt: f.schwimmt };
    // Wo die Figur schwimmen würde: weder Aufsitzen noch Absteigen
    let x = teich.x + teich.radius; while (s.gelaende.wassertiefe(x, teich.z) < C.wasser.schwimmTiefe + 0.08 && x > teich.x) x -= 0.1;
    s.setzePferd(x, teich.z, Math.PI / 2, true); aus.tief = { tiefe: s.gelaende.wassertiefe(x, teich.z), pferdSchwimmt: p.schwimmt, ab: s.reiten.steigeAb() };
    s.setzePferd(x, teich.z, Math.PI / 2, false); s.setzeFigur(x + 1.5, teich.z, 0); aus.tief.auf = s.reiten.pruefeAufsitzen();
    s.setzePferd(60, 60, 0, false); s.spiel.pausiert = false; return aus;
  });
  pruefe('Aufsitzen beim Waten in der Furt, das Pferd steht ruhig', wasser.furt.tiefe > 0.25 && wasser.furt.pruefung.ok && wasser.furt.reitet && wasser.furt.pferdRuhig, `Wassertiefe ${f2(wasser.furt.tiefe)} m, ${f2(wasser.furt.dauer)} s`);
  pruefe('Absteigen im Wasser: Das Pferd hält zuerst an, dann steigt die Figur ab (keine Sturzrolle im Wasser)', wasser.ab.v0 > 1 && wasser.ab.tief0 > wasser.grenzen.rolle && wasser.ab.erg === 'haelt' && !wasser.ab.rolle && wasser.ab.frei && wasser.ab.imWasser > 0.05 && !wasser.ab.schwimmt, `bei ${f2(wasser.ab.tief0)} m Wassertiefe`);
  pruefe('Wo die Figur schwimmen würde, ist weder Aufsitzen noch Absteigen möglich', wasser.tief.tiefe > wasser.grenzen.figurSchwimmt && !wasser.tief.pferdSchwimmt && wasser.tief.ab === 'wasser' && !wasser.tief.auf.ok && wasser.tief.auf.grund === 'wasser', `Wassertiefe ${f2(wasser.tief.tiefe)} m, Pferd watet noch`);
  pruefe('Getrennte Werte: Aufsitzen bis zur Schwimmtiefe der Figur, Sturzrolle nur an Land', !wasser.grenzen.alt && wasser.grenzen.rolle <= 0.2 && wasser.grenzen.rand > 0, `Schwimmtiefe ${wasser.grenzen.figurSchwimmt} m, Rand ${wasser.grenzen.rand} m, Sturzrolle bis ${wasser.grenzen.rolle} m`);

  // ----- Das Pferd trinkt -----
  const trinkt = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, v = s.pferd.verhalten.zustand, aus = {}; s.spiel.pausiert = true; v.an = true;
    const fu = s.WELT.baeche[0].furten[0], teich = s.gelaende.teiche[0];
    const beob = (x, zz, aufgesessenAb) => { s.setzePferd(x, zz, 0, aufgesessenAb); if (aufgesessenAb) { s.reiten.steigeAb(); let t = 0; while (s.reiten.zustand.zustand !== 'frei' && t < 6) { s.simuliere(0.1, {}); t += 0.1; } } s.setzeFigur(x + 12, zz + 9, 0);
      const w = { erstes: null, sek: 0, kopf: 0, amWasser: false, tief: 0, traenke: !!v.traenke, start: s.gelaende.wassertiefe(x, zz) }; let t = 0;
      s.simuliere(240, {}, () => { t += 1 / 60; w.tief = Math.max(w.tief, p.wattiefe); if (v.art === 'trinken') { if (w.erstes === null) w.erstes = t; w.sek += 1 / 60; w.kopf = Math.max(w.kopf, s.pferd.animation.kopfTief); const mx = p.pos.x + Math.sin(p.gier) * 1.1, mz = p.pos.z + Math.cos(p.gier) * 1.1; if (p.wattiefe > 0.03 || s.gelaende.wassertiefe(mx, mz) > 0.03) w.amWasser = true; } });
      w.ende = p.wattiefe; return w; };
    aus.teich = beob(teich.x + teich.radius + 4, teich.z, false);
    aus.furt = beob(fu.x, fu.z, true);              // nach dem Absteigen in der Furt
    let x = teich.x + teich.radius; while (s.gelaende.wassertiefe(x, teich.z) < 0.7 && x > teich.x) x -= 0.1;
    aus.zuTief = beob(x, teich.z, false);            // steht zu tief im Wasser: Es sucht eine flache Stelle
    aus.grenze = s.CONFIG.pferd.verhalten.wasserMax;
    v.an = false; s.setzePferd(60, 60, 0, false); s.spiel.pausiert = false; return aus;
  });
  pruefe('Das Pferd geht zum Wasser, senkt den Kopf und trinkt (am Ufer oder im flachen Wasser)', trinkt.teich.traenke && trinkt.teich.erstes !== null && trinkt.teich.erstes < 120 && trinkt.teich.sek > 8 && trinkt.teich.kopf > 0.9 && trinkt.teich.amWasser, `am Teich nach ${f2(trinkt.teich.erstes)} s, ${Math.round(trinkt.teich.sek)} s in 4 Minuten`);
  pruefe('Nach dem Absteigen in der Furt trinkt es ebenfalls', trinkt.furt.erstes !== null && trinkt.furt.erstes < 120 && trinkt.furt.kopf > 0.9 && trinkt.furt.amWasser, `nach ${f2(trinkt.furt.erstes)} s`);
  pruefe('Steht es zu tief im Wasser, sucht es eine flache Stelle', trinkt.zuTief.start > trinkt.grenze + 0.1 && trinkt.zuTief.ende <= trinkt.grenze + 0.02, `von ${f2(trinkt.zuTief.start)} m auf ${f2(trinkt.zuTief.ende)} m Wassertiefe`);

  // ----- Zügel, Aufsitzen ohne Durchdringen -----
  const reit = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, rz = s.reiten.zustand, f = s.f, mo = s.pferd.modell, k = mo.massstab, aus = {}; s.spiel.pausiert = true;
    s.setzePferd(-30, 30, 0.3, false); const L = [Math.cos(p.gier), -Math.sin(p.gier)]; s.setzeFigur(p.pos.x + L[0] * 1.3, p.pos.z + L[1] * 1.3, 0);
    const ende = (i) => { const m = mo.zuegel[i]; return m.position.clone().add(f.pos.clone().set(0, -m.scale.y, 0).applyQuaternion(m.quaternion)); };
    const hand = (i) => s.figur.arme[i].ellbogen.localToWorld(f.pos.clone().set(0, -0.165 * s.figur.masse.groesse, 0));
    const gebiss = (i) => mo.kopf.localToWorld(mo.masse.gebiss[i].clone());
    s.simuliere(0.2, {}); aus.ohneReiter = { amSattel: Math.max(ende(0).distanceTo(mo.koerper.localToWorld(mo.masse.zuegelRuhe[0].clone())), ende(1).distanceTo(mo.koerper.localToWorld(mo.masse.zuegelRuhe[1].clone()))), zahl: mo.zuegel.length };
    // Eindringtiefe der Beine in Pferdeleib und Sattel während des Aufsitzens
    const tiefe = (w) => { const q = mo.koerper.worldToLocal(w.clone()); const zc = Math.max(-0.7 * k, Math.min(0.55 * k, q.z)); let t = 0.27 * k - Math.hypot(q.x, (q.y - 0.02 * k) / 1.15, q.z - zc);
      if (Math.abs(q.x) < 0.17 * k && q.z > -0.31 * k && q.z < 0.23 * k && q.y < 0.5 * k && q.y > 0.3 * k) t = Math.max(t, Math.min(0.17 * k - Math.abs(q.x), 0.5 * k - q.y)); return t; };
    s.reiten.sitzeAuf(); let t = 0, max = 0;
    while (rz.zustand !== 'reitet' && t < 8) { s.simuliere(1 / 60, {}); t += 1 / 60; if (rz.zustand !== 'aufsitzen') continue; for (const b of s.figur.beine) for (let u = 0.15; u <= 1; u += 0.17) max = Math.max(max, tiefe(b.ober.position.clone().lerp(b.unter.position, u)), tiefe(b.unter.position.clone().lerp(b.fuss.position, u))); }
    aus.eindringen = max; aus.reitet = rz.zustand === 'reitet';
    s.kam.zustand.gier = 0.3; s.simuliere(2, { y: 1, trab: true });
    aus.geritten = { hand: Math.max(ende(0).distanceTo(hand(0)), ende(1).distanceTo(hand(1))), gebiss: Math.max(mo.zuegel[0].position.distanceTo(gebiss(0)), mo.zuegel[1].position.distanceTo(gebiss(1))), lang: mo.zuegel[0].scale.y };
    s.kam.zustand.gier = p.gier - 1.2; s.kam.zustand.neigung = -0.05; s.spiel.pausiert = false; return aus;
  });
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/72-zuegel.png` });
  pruefe('Zügel: vom Gebiss des Pferdes zu den Händen des Reiters, ohne Reiter am Sattel', reit.ohneReiter.zahl === 2 && reit.ohneReiter.amSattel < 0.03 && reit.geritten.hand < 0.03 && reit.geritten.gebiss < 0.03 && reit.geritten.lang > 0.5, `Länge ${f2(reit.geritten.lang)} m`);
  pruefe('Aufsitzen: Kein Bein taucht in Pferdeleib oder Sattel ein', reit.reitet && reit.eindringen < 0.02, `größte Eindringtiefe ${f2(reit.eindringen)} m`);

  // ----- Sprint-Animation -----
  const sprint = await z(seite, () => {
    const s = window.__spiel, f = s.f; s.spiel.pausiert = true; s.setzePferd(60, 60, 0, false);
    const mess = (e) => { s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-26, -2, Math.PI / 2); f.ausdauer = 100; f.erschoepft = false; s.simuliere(1.5, e); const w = { neigung: 0, ellbogen: 0, schwung: [9, -9], seite: 0, schritt: s.beine.schrittlaenge, tempo: f.tempo };
      s.simuliere(1.5, e, () => { f.ausdauer = 100; const a = s.figur.arme[0]; w.neigung = Math.max(w.neigung, s.figur.rumpf.rotation.x); w.ellbogen = Math.min(w.ellbogen, a.ellbogen.rotation.x); w.schwung[0] = Math.min(w.schwung[0], a.schulter.rotation.x); w.schwung[1] = Math.max(w.schwung[1], a.schulter.rotation.x); w.seite = Math.max(w.seite, Math.abs(a.schulter.rotation.z)); }); return w; };
    const r = { laufen: mess({ y: 1 }), sprint: mess({ y: 1, sprint: true }) }; s.spiel.pausiert = false; return r;
  });
  pruefe('Sprint: Oberkörper weiter vorgebeugt, größere Schritte', sprint.sprint.neigung > 0.27 && sprint.sprint.neigung > sprint.laufen.neigung + 0.15 && sprint.sprint.schritt > 2.0 && sprint.sprint.tempo > 7.5, `Neigung ${f2(sprint.laufen.neigung)} → ${f2(sprint.sprint.neigung)} rad, Schritt ${f2(sprint.sprint.schritt)} m`);
  pruefe('Sprint: Arme eng angewinkelt am Körper, kräftiger Schwung', sprint.sprint.ellbogen < -1.6 && sprint.sprint.ellbogen < sprint.laufen.ellbogen - 0.4 && sprint.sprint.seite < 0.03 && sprint.sprint.schwung[1] - sprint.sprint.schwung[0] > (sprint.laufen.schwung[1] - sprint.laufen.schwung[0]) * 1.5, `Ellbogen ${f2(sprint.sprint.ellbogen)} rad, Schwung ${f2(sprint.sprint.schwung[1] - sprint.sprint.schwung[0])} rad (Laufen ${f2(sprint.laufen.schwung[1] - sprint.laufen.schwung[0])})`);
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = true; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-26, -2, Math.PI / 2); s.f.ausdauer = 100; s.simuliere(1.63, { y: 1, sprint: true }); s.kam.zustand.gier = 0; s.kam.zustand.neigung = -0.05; });
  await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/73-sprint.png` });
  await z(seite, () => { window.__spiel.spiel.pausiert = false; });

  // ----- Pferd auf Treppen -----
  console.log('\n— Pferd auf Treppen —');
  const treppe = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, C = s.CONFIG.pferd, aus = {}; s.spiel.pausiert = true;
    const flach = s.WELT.treppen.find((t) => t.id === 'treppe-flach'), steil = s.WELT.treppen.find((t) => t.id === 'treppe-steil'), podest = s.WELT.treppen.find((t) => t.podest);
    aus.werte = { stufeMax: C.treppe.stufeMax, abstiegMax: C.treppe.abstiegMax, flach: flach.steigung, steil: steil.steigung, flachNeigung: flach.steigung / flach.auftritt };
    // flache Treppe hinauf (nach Norden: −z)
    const NORD = Math.PI; s.setzePferd(flach.x, flach.z + 4.5, NORD, true); s.kam.zustand.gier = NORD;
    const y0 = p.pos.y; let vMax = 0, ruck = 0, sprang = false, alt = p.sichtY, hoch = 0;
    // (Etappe M3: Die steile Seite ist jetzt begehbar; das Pferd bleibt deshalb auf dem Podest stehen, statt
    // weiterzugehen: angehalten wird, sobald es die Mitte des Podests erreicht)
    for (let t = 0; t < 9 && p.pos.z > podest.z; t += 0.1) s.simuliere(0.1, { y: 1, trab: true }, () => { if (p.pos.y > y0 + 0.1) vMax = Math.max(vMax, p.tempo); ruck = Math.max(ruck, Math.abs(p.sichtY - alt)); alt = p.sichtY; sprang = sprang || p.springt; hoch = Math.max(hoch, p.pos.y - y0); });
    s.simuliere(1.5, {}, () => { ruck = Math.max(ruck, Math.abs(p.sichtY - alt)); alt = p.sichtY; hoch = Math.max(hoch, p.pos.y - y0); });
    aus.auf = { hoch, podest: podest.h, vMax, ruck, sprang, z: p.pos.z, hufe: Math.max(...s.pferd.animation.beine.map((b) => b.pos.y)) - y0 };
    // vom Podest nicht über die Kante
    s.kam.zustand.gier = Math.PI / 2; s.simuliere(4, { y: 1 }); aus.kante = { y: p.pos.y - y0, x: p.pos.x - podest.x, gesperrt: p.gesperrt };
    // die flache Treppe wieder hinab
    s.setzePferd(podest.x, podest.z, 0, true); p.pos.y = y0 + podest.h; s.kam.zustand.gier = 0; s.simuliere(0.1, {});
    aus.obenGesetzt = p.pos.y - y0;
    // steile Treppe (Etappe M3: Stufen innerhalb der Grenze): hinauf bis aufs Podest und wieder hinab
    s.setzePferd(steil.x, steil.z - 4.5, 0, true); s.kam.zustand.gier = 0; const ys = p.pos.y; let hs = 0, sprangS = false; s.simuliere(9, { y: 1 }, () => { hs = Math.max(hs, p.pos.y - ys); sprangS = sprangS || p.springt; }); aus.steil = hs; aus.steilSprung = sprangS;
    s.setzePferd(podest.x, podest.z - 0.6, Math.PI, true); p.pos.y = ys + podest.h; s.kam.zustand.gier = Math.PI; s.simuliere(0.1, {});
    s.simuliere(9, { y: 1 }); aus.steilHinab = { y: p.pos.y - s.gelaende.hoehe(p.pos.x, p.pos.z), z: p.pos.z };
    s.setzePferd(60, 60, 0, false); s.spiel.pausiert = false; return aus;
  });
  pruefe('Das Pferd geht die flache Treppe Stufe für Stufe hinauf bis auf das Podest (kein Sprung, kein Rucken)', treppe.auf.hoch > treppe.auf.podest - 0.03 && treppe.auf.vMax <= 1.6 && !treppe.auf.sprang && treppe.auf.ruck < 0.06, `${f2(treppe.auf.hoch)} m hoch, höchstens ${f2(treppe.auf.vMax)} m/s, Stufen ${treppe.werte.flach} m`);
  pruefe('Vom Podest steigt es nicht über die Seitenkante (1,44 m)', treppe.kante.y > treppe.auf.podest - 0.03 && Math.abs(treppe.kante.x) < 1.4, `Grenze: Stufen bis ${treppe.werte.stufeMax} m hinauf, bis ${treppe.werte.abstiegMax} m hinab`);
  pruefe('Die steile Seite der Doppeltreppe geht es ebenfalls hinauf und wieder hinab (Etappe M3)', treppe.steil > treppe.auf.podest - 0.03 && !treppe.steilSprung && Math.abs(treppe.steilHinab.y) < 0.05 && treppe.steilHinab.z < -18.2, `${f2(treppe.steil)} m hoch, Stufen ${treppe.werte.steil} m; unten ${JSON.stringify(treppe.steilHinab)}`);

  // ----- Kamera folgt der Blickrichtung -----
  console.log('\n— Kamera folgt der Blickrichtung —');
  const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const lage = () => z(seite, () => { const s = window.__spiel; return { kam: s.kam.zustand.gier, figur: s.f.gier, pferd: s.pferd.zustand.gier, an: s.einstellungen.kameraFolgt, gewicht: s.folgeGewicht }; });
  // (Mega-Auftrag 2.2: Standard seit 0.16 an, geprüft in x-rueckmeldung; hier zunächst aus nach der Testvorgabe)
  pruefe('Umschalter „Kamera folgt der Blickrichtung“ in den Einstellungen, in diesem Test zunächst aus', !(await lage()).an);
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-200, 200, Math.PI / 2); });
  await seite.keyboard.down('KeyD'); await warte(1500); await seite.keyboard.up('KeyD');
  const aus0 = await lage();
  pruefe('Ausgeschaltet bleibt die Kamera, wie sie ist', Math.abs(diff(aus0.kam, Math.PI / 2)) < 0.01);
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="einstellungen"]'); await seite.click('#e-kamerafolgt'); await z(seite, () => document.activeElement.blur()); await seite.keyboard.press('KeyM');
  // Stick zur Seite und nach hinten: keine Rückkopplung, die Kamera dreht nicht
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-200, 200, Math.PI / 2); });
  // (Zeitkorrektur, Mega-Auftrag: Bei 2 bis 3 Bildern je Sekunde im Testbrowser erreichte die Figur ihre Richtung in festen
  // 3 s Echtzeit nicht immer, auch schon vor dem Auftrag; jetzt mindestens 3 s und bis die Richtung erreicht ist, höchstens 8 s)
  const bisRichtung = async (ziel) => { for (let t = 0; t < 8000; t += 250) { if (t >= 3000 && Math.abs(diff((await lage()).figur, ziel)) < 0.2) break; await warte(250); } return lage(); };
  await seite.keyboard.down('KeyD'); const seite1 = await bisRichtung(0); await seite.keyboard.up('KeyD');
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-200, 200, Math.PI / 2); });
  await seite.keyboard.down('KeyS'); const hinten = await bisRichtung(-Math.PI / 2); await seite.keyboard.up('KeyS');
  pruefe('Stick zur Seite oder nach hinten: Die Kamera dreht nicht weiter (keine Rückkopplung)', seite1.an && Math.abs(diff(seite1.kam, Math.PI / 2)) < 0.02 && Math.abs(diff(seite1.figur, 0)) < 0.2 && Math.abs(diff(hinten.kam, Math.PI / 2)) < 0.02 && Math.abs(diff(hinten.figur, -Math.PI / 2)) < 0.2, `Kamera ${f2(diff(seite1.kam, Math.PI / 2))} / ${f2(diff(hinten.kam, Math.PI / 2))} rad nach 3 s`);
  // Im Stand bleibt sie, wie sie ist (Mega-Auftrag 2.4; vorher: im Stand schwenkt sie gedämpft hinter die Figur)
  await warte(3500); const stand = await lage();
  pruefe('Im Stand bleibt die Kamera, wie sie ist (Mega-Auftrag 2.4)', Math.abs(diff(stand.kam, hinten.kam)) < 0.02, `Änderung ${f2(diff(stand.kam, hinten.kam))} rad in 3,5 s`);
  // Wischen übersteuert; im Stand bleibt die Kamera danach, wohin sie gedreht wurde (2.4; vorher: schwenkt zurück)
  const vorWisch = await lage(); await z(seite, () => { window.__spiel.eingabe.zustand.blickX = 0.5; }); await warte(120); const nachWisch = await lage(); await warte(600); const kurzDanach = await lage(); await warte(3500); const spaeter = await lage();
  pruefe('Wischen übersteuert die Kamera; im Stand bleibt sie danach, wohin sie gedreht wurde (2.4)', Math.abs(diff(nachWisch.kam, vorWisch.kam)) > 0.2 && Math.abs(diff(kurzDanach.kam, nachWisch.kam)) < 0.02 && Math.abs(diff(spaeter.kam, nachWisch.kam)) < 0.02, `gewischt ${f2(diff(nachWisch.kam, vorWisch.kam))} rad, danach ${f2(diff(spaeter.kam, nachWisch.kam))} rad`);
  // Stick schräg nach vorn: Die Kamera folgt gedämpft (begrenztes Tempo)
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-200, 200, Math.PI / 2); });
  const tempo = await z(seite, async () => { const s = window.__spiel; let alt = s.kam.zustand.gier, max = 0, t0 = performance.now(), tAlt = t0; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); while (performance.now() - t0 < 2500) { await new Promise((r) => requestAnimationFrame(r)); const jetzt = performance.now(); const d = Math.abs(Math.atan2(Math.sin(s.kam.zustand.gier - alt), Math.cos(s.kam.zustand.gier - alt))); max = Math.max(max, d / Math.max(0.001, (jetzt - tAlt) / 1000)); alt = s.kam.zustand.gier; tAlt = jetzt; } window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); return { max, grenze: s.CONFIG.kamera.folgen.tempoMax }; });
  pruefe('Der Schwenk ist gedämpft (begrenztes Drehtempo)', tempo.max <= tempo.grenze * 1.05, `höchstens ${f2(tempo.max)} rad/s`);
  // Zu Pferd
  await z(seite, () => { const s = window.__spiel; s.setzePferd(-148, 232.3, 1.44, true); s.kam.zustand.gier = 1.44 + 1.2; });
  await seite.keyboard.down('KeyD'); await warte(3000); const pfSeite = await lage(); await seite.keyboard.up('KeyD'); await warte(4000); const pfStand = await lage();
  // (Mega-Auftrag 2.4; vorher: im Stand schwenkt sie hinter das Pferd)
  pruefe('Zu Pferd: Stick zur Seite dreht die Kamera nicht; im Stand bleibt sie (2.4)', Math.abs(diff(pfSeite.kam, 1.44 + 1.2)) < 0.02 && Math.abs(diff(pfStand.kam, pfSeite.kam)) < 0.02, `Änderung im Stand ${f2(diff(pfStand.kam, pfSeite.kam))} rad`);
  await z(seite, () => { const s = window.__spiel; s.einstellungen.kameraFolgt = false; s.setzePferd(60, 60, 0, false); });

  // ----- Spielstand -----
  console.log('\n— Spielstand (alter Code) —');
  const code = await z(seite, () => { const s = window.__spiel; return s.speicher.exportiere(s.standDaten()).slice(0, 5); });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="code"]');
  await seite.fill('#code-feld', VORVERSION); await seite.click('button[data-a="codeEinlesen"]');
  const alt = await z(seite, () => { const s = window.__spiel; return { laeuft: s.spiel.laeuft, x: s.f.pos.x, z: s.f.pos.z, inv: s.inventar.lies(), teile: s.figur.teile() }; });
  pruefe('Neue Codes tragen die aktuelle Formatnummer; ein Code der Vorversion 0.3.0 (Format 3) lädt mit Aussehen und Ausrüstung', code === 'MAX1.' && alt.laeuft && Math.abs(alt.x + 33) < 0.01 && Math.abs(alt.z - 44) < 0.01 && alt.inv.ausruestung.includes('kettenhemd') && alt.inv.ausruestung.includes('helm') && alt.inv.kleidung.mantel === 'krapprot' && !alt.inv.kleidung.waffenrock && alt.teile.includes('helm'));
  pruefe('Computer: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet: Tasten bei gehaltenem Stick =======================
  console.log('\n— Tablet: Abspringen im Galopp bei gehaltenem Stick —');
  ({ browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768 }));
  const cdp = await kontext.newCDPSession(seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  await seite.tap('#s-neu'); await seite.tap('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(-148, 232.3, 1.44, true); s.kam.zustand.gier = 1.44; });
  const mitte = (sel) => z(seite, (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const st = await mitte('#stick'), STICK = [st[0], st[1] - 72, 1];
  await touch('touchStart', [[st[0], st[1] - 10, 1]]); await touch('touchMove', [STICK]);
  // (jeder Tipp ist ein neuer Finger mit eigener Kennung)
  let finger = 1;
  const tippe = async (sel) => { const p = await mitte(sel); finger++; await touch('touchStart', [STICK, [p[0], p[1], finger]]); await warte(50); await touch('touchMove', [STICK]); };
  await tippe('#k-sprint');
  await seite.waitForFunction(() => window.__spiel.pferd.zustand.tempo > 11, null, { timeout: 100000 });
  const vor = await z(seite, () => ({ tempo: window.__spiel.pferd.zustand.tempo, finger: window.__spiel.eingabe.stickFinger }));
  await tippe('#k-pferd');
  const sprung = await z(seite, async () => { const s = window.__spiel; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); return { zustand: s.reiten.zustand.zustand, tempoRolle: s.reiten.zustand.rolle ? s.reiten.zustand.rolle.tempo : 0, finger: s.eingabe.stickFinger }; });
  pruefe('Im vollen Galopp mit gehaltenem Stick: „Absteigen“ löst sofort das Abspringen aus (das Pferd bremst nicht vorher)', vor.tempo > 11 && vor.finger !== null && sprung.zustand === 'abspringen' && sprung.tempoRolle > 11 && sprung.finger !== null, `bei ${f2(sprung.tempoRolle)} m/s`);
  const frei = await seite.waitForFunction(() => window.__spiel.reiten.zustand.zustand === 'frei', null, { timeout: 75000 }).then(() => true, () => false);
  // Fackel und Sicht bei gehaltenem Stick
  await tippe('#k-fackel'); await tippe('#k-sicht');
  pruefe('Auch „Fackel“ und „Sicht“ reagieren bei gehaltenem Stick', frei && await z(seite, () => window.__spiel.fackel.zustand.an && window.__spiel.kam.zustand.modus === 'ego'));
  await touch('touchEnd', []);
  pruefe('Tablet: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log(`\nABBRUCH: ${f.message}`);
} finally {
  server.kill();
}

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (gescheitert.length) console.log('Nicht bestanden:\n' + gescheitert.map((e) => ` - ${e.name}`).join('\n'));
process.exit(gescheitert.length || abbruch ? 1 : 0);
