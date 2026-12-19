// Bildschirmaufnahmen der Oberfläche (Etappe E11): alle Menüseiten und das Spielbild auf Tablet-Größe, zum Ansehen.
// Aufruf (nach „npm run build“): TEST_PORT=4183 node werkzeuge/oberflaeche-aufnahmen.mjs <Zielordner> [quer|hoch|beide] [nur,diese,seiten]
// Größen: 1024×768 (iPad quer) und 820×1180 (iPad hoch), jeweils mit Berührung. Kein Test.
import fs from 'node:fs';
import path from 'node:path';
import { starteServer, oeffne } from '../tests/hilfe.mjs';

const [ziel = 'aufnahmen-oberflaeche', lage = 'beide', nurA = ''] = process.argv.slice(2);
const nur = nurA ? nurA.split(',') : null;
fs.mkdirSync(ziel, { recursive: true });
const GROESSEN = { quer: [1024, 768], hoch: [820, 1180] };
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

const server = await starteServer();
try {
  for (const [name, [breite, hoehe]] of Object.entries(GROESSEN)) {
    if (lage !== 'beide' && lage !== name) continue;
    const { browser, seite, fehler } = await oeffne({ touch: true, breite, hoehe });
    const will = (n) => !nur || nur.includes(n);
    const bild = async (n) => { if (!will(n)) return; await seite.evaluate(() => document.fonts.ready); await seite.screenshot({ path: path.join(ziel, `${name}-${n}.png`) }); console.log(`${name}-${n}`); };
    await seite.waitForFunction(() => !document.querySelector('#start-knoepfe').classList.contains('versteckt'), null, { timeout: 120000 });
    await bild('start');
    if (will('laden')) {
      await z(seite, () => { const s = window.__spiel; document.querySelector('#start-knoepfe').classList.add('versteckt'); document.querySelector('#start-balken').classList.remove('versteckt'); s.ui.startFortschritt(0.62); });
      await bild('laden');
      await z(seite, () => { document.querySelector('#start-knoepfe').classList.remove('versteckt'); document.querySelector('#start-balken').classList.add('versteckt'); document.querySelector('#start-text').textContent = 'Ein Knappe, ein Übungsplatz, ein Stück Land zum Erkunden.'; });
    }
    await seite.tap('#s-neu');
    await seite.waitForFunction(() => window.__spiel && document.querySelector('#baukasten') && !document.querySelector('#baukasten').classList.contains('versteckt'));
    await new Promise((r) => setTimeout(r, 1500));
    await bild('baukasten');
    await seite.tap('#b-start');
    await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('mittel'); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; });
    await new Promise((r) => setTimeout(r, 6000));
    await bild('spielbild');
    // Kodex und Journal mit Inhalt: einige Einträge freischalten, einen Auftrag annehmen (soweit die Schnittstelle es hergibt)
    await z(seite, () => {
      const s = window.__spiel, k = s.erweiterungen.kodex;
      try { const ids = [...document.querySelectorAll('x')]; void ids; } catch { /* nichts */ }
      try { for (const e of (k.eintraege || []).slice(0, 14)) k.schalte(e.id, true); } catch { /* ohne Kodex */ }
    });
    for (const s of ['haupt', 'einstellungen', 'inventar', 'zeit', 'code', 'steuerung', 'journal', 'kodex', 'ueber']) {
      if (!will(s)) continue;
      await z(seite, (id) => window.__spiel.ui.zeigeMenue(id), s);
      await new Promise((r) => setTimeout(r, s === 'ueber' ? 1500 : 300));
      await bild(s);
      if (s === 'einstellungen' || s === 'kodex') { await z(seite, () => { const t = document.querySelector('#menue-tafel'); t.scrollTop = t.scrollHeight; }); await bild(`${s}-unten`); }
    }
    await z(seite, () => window.__spiel.ui.schliesseMenue());
    // Spielbild mit Anzeigen: Meldung, Hinweis, Aktionstaste, Sprechblase, Auswahlfeld, Mühlebrett, Diagnose
    if (will('anzeigen')) {
      await z(seite, () => { const s = window.__spiel; s.ui.meldung('Der Stand ist gesichert.', 'gut', 60000); s.ui.meldung('Neuer Eintrag im Kodex: Die Kapelle', 'kodex', 60000); s.ui.hinweis('Der Stick unten links bewegt die Figur, Wischen im übrigen Bild dreht die Kamera.', 60000); for (const [k, t] of [['#k-aktion', 'Aufheben'], ['#k-pferd', 'Aufsitzen']]) { const el = document.querySelector(k); el.textContent = t; el.classList.remove('versteckt'); } s.ui.setzeSprechblase('Der Bach führt viel Wasser, gebt an der Furt acht.', innerWidth * 0.45, innerHeight * 0.42); const p = document.querySelector('#k-pfiff'); if (p) p.classList.remove('versteckt'); });
      await bild('anzeigen');
      await z(seite, () => { const s = window.__spiel; s.ui.verbergeHinweis(); for (const k of ['#k-aktion', '#k-pferd']) document.querySelector(k).classList.add('versteckt'); s.ui.setzeSprechblase(null); document.querySelector('#meldungen').innerHTML = ''; });
    }
    if (will('auswahl')) {
      await z(seite, () => {
        const f = document.querySelector('#auswahl'); if (!f) return;
        f.querySelector('.kopf').textContent = 'Gertrud, Bäuerin';
        f.querySelector('.felder').innerHTML = '<button type="button">Habt Ihr etwas zu tun für mich?</button><button type="button">Was gibt es Neues im Dorf?</button><button type="button">Lebt wohl.</button>';
        f.classList.remove('versteckt'); f.style.transform = `translate(${Math.round(innerWidth * 0.52)}px, ${Math.round(innerHeight * 0.36)}px)`;
        window.__spiel.ui.setzeSprechblase('Gott zum Gruß. Die Hühner sind mir wieder durch den Zaun.', innerWidth * 0.4, innerHeight * 0.34); document.querySelector('#sprechblase').classList.add('gespraech');
      });
      await bild('auswahl');
      await z(seite, () => { const f = document.querySelector('#auswahl'); if (f) { f.classList.add('versteckt'); f.style.transform = ''; } window.__spiel.ui.setzeSprechblase(null); });
    }
    if (will('muehle')) {
      await z(seite, () => { const m = window.__spiel.erweiterungen.muehle; if (m && m.oeffne) { m.feld.classList.remove('versteckt'); m.oeffne(); try { m.beginne(0); } catch { /* ohne Partie */ } } });
      await new Promise((r) => setTimeout(r, 400));
      await bild('muehle');
      await z(seite, () => { const m = window.__spiel.erweiterungen.muehle; if (m && m.schliesse) { try { m.schliesse(); } catch { /* nichts */ } m.feld.classList.add('versteckt'); } });
    }
    if (will('diagnose')) { await z(seite, () => window.__spiel.aktion('diagnose')); await new Promise((r) => setTimeout(r, 1200)); await bild('diagnose'); await z(seite, () => window.__spiel.aktion('diagnose')); }
    if (will('symbole')) {
      await z(seite, () => {
        const namen = ['fackel', 'auge', 'buch', 'ruf', 'sattel', 'hand', 'sprung', 'schleichen', 'sprint', 'hufeisen'];
        const d = document.createElement('div'); d.id = 'probe-symbole';
        d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#2a241c;display:flex;flex-wrap:wrap;gap:26px;padding:30px;align-content:flex-start;color:#f6eeda;font-size:15px';
        d.innerHTML = namen.map((n) => `<div style="text-align:center"><div style="width:120px;height:120px;background:#f6eeda;-webkit-mask:var(--sym-${n}) center/contain no-repeat;mask:var(--sym-${n}) center/contain no-repeat"></div>${n}<div style="margin:8px auto 0;width:24px;height:24px;background:#f6eeda;-webkit-mask:var(--sym-${n}) center/contain no-repeat;mask:var(--sym-${n}) center/contain no-repeat"></div></div>`).join('');
        document.body.appendChild(d);
      });
      await bild('symbole');
      await z(seite, () => document.querySelector('#probe-symbole').remove());
    }
    if (will('zeitraffer')) { await z(seite, () => window.__spiel.ui.zeigeZeitraffer(true)); await bild('zeitraffer'); await z(seite, () => window.__spiel.ui.zeigeZeitraffer(false)); }
    if (will('reiten')) { await z(seite, () => { const s = window.__spiel; s.ui.setzeReiten(true); { const el = document.querySelector('#k-pferd'); el.textContent = 'Absteigen'; el.classList.remove('versteckt'); document.querySelector('#k-sprint').classList.add('an'); document.querySelector('#k-fackel').classList.add('an'); document.querySelector('#hud').classList.add('ruhig'); } s.ui.setzeHud('14:20', 0.8, false, { anteil: 0.6, knapp: false }); }); await bild('reiten'); await z(seite, () => { const s = window.__spiel; s.ui.setzeReiten(false); document.querySelector('#k-pferd').classList.add('versteckt'); document.querySelector('#hud').classList.remove('ruhig'); }); }
    if (fehler.length) console.log(`Konsolenfehler (${name}):\n  ${fehler.join('\n  ')}`);
    await browser.close();
  }
} finally { server.kill(); }
