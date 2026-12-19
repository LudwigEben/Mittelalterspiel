// Kodex (Etappe E7): freiwilliges Nachschlagewerk. Die Einträge (src/daten/kodex.js) werden durch Entdecken und
// Erleben freigeschaltet: über die Ereignisse des Spiels (Haus betreten, Ding benutzt, Gegenstand aufgehoben,
// Gespräch, Reiten …) und über Zustände, die in kurzem Takt geprüft werden (Nähe zu einem Ort, Wetter, Gangart,
// Fährte). Eine kurze Meldung nennt den neuen Eintrag (abschaltbar); gelesen wird nur, wer will, auf der Seite
// „Kodex“ im Menü. Nichts wird abgefragt, nichts hängt vom Lesen ab. Freischaltungen stehen im Spielstand.
import './kodex.css';
import { RUBRIKEN, STATUS, EINTRAEGE } from '../daten/kodex.js';
import { RUESTUNG, WAFFEN } from '../daten/gegenstaende.js';
import { hyp } from '../kern/mathe.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default {
  id: 'kodex', reihenfolge: 80,
  erzeuge(K) {
    const C = K.CONFIG.kodex, M = K.DORF.mitte, f = K.f;
    const nach = Object.fromEntries(EINTRAEGE.map((e) => [e.id, e]));
    const ausloeser = (e) => (Array.isArray(e.ausloeser) ? e.ausloeser : [e.ausloeser]).filter(Boolean);
    // Zustand: frei (Kennung → true), neu (noch nicht angesehen), Reihenfolge der Freischaltung
    let z = frisch();
    let rubrik = RUBRIKEN[0].id, gewaehlt = false, warteschlange = [], meldUhr = 0, pruefUhr = 0, schritte = 0, jahreszeitVor = null, gezeigtNeu = new Set();
    function frisch() {
      const s = { frei: {}, neu: {}, folge: [] };
      for (const e of EINTRAEGE) if (ausloeser(e).some((a) => a.art === 'start')) { s.frei[e.id] = true; s.folge.push(e.id); }
      return s;
    }
    const einst = (name, standard) => (K.einstellungen[name] === undefined ? standard : !!K.einstellungen[name]);
    const zahlFrei = () => EINTRAEGE.reduce((n, e) => n + (z.frei[e.id] ? 1 : 0), 0);
    const zahlNeu = () => Object.keys(z.neu).length;

    // Eintrag freischalten (einmalig); still = ohne Meldung
    function schalte(id, still = false) {
      const e = nach[id];
      if (!e || z.frei[id]) return false;
      z.frei[id] = true; z.neu[id] = true; z.folge.push(id);
      if (!still) warteschlange.push(id);
      K.ereignisse.melde('kodex', { id, titel: e.titel, rubrik: e.rubrik });
      return true;
    }
    function zeigeMeldung(dt) {
      meldUhr = Math.max(0, meldUhr - dt);
      if (!warteschlange.length || meldUhr > 0) return;
      const id = warteschlange.shift();
      if (!einst('kodexMeldung', true) || !nach[id]) return;
      // (mehrere zugleich freigeschaltete Einträge werden zusammengefasst, damit das Spielbild frei bleibt)
      const weitere = warteschlange.length; warteschlange = [];
      K.ui.meldung(`Neuer Eintrag im Kodex: ${nach[id].titel}${weitere ? ` (und ${weitere} ${weitere === 1 ? 'weiterer' : 'weitere'})` : ''}`, 'kodex', C.meldungDauer);
      meldUhr = C.meldungAbstand;
      // Die Meldung lässt sich antippen: Sie öffnet den Kodex beim neuen Eintrag (löst bei der Berührung aus)
      const el = K.ui.meldungen.querySelector('.meldung.kodex:last-child');
      if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.remove(); oeffne(); });
    }

    // ------------------------------------------------------------------ Auslöser über Ereignisse
    const nachArt = {};
    for (const e of EINTRAEGE) for (const a of ausloeser(e)) (nachArt[a.art] = nachArt[a.art] || []).push({ e, a });
    const passt = (soll, ist) => soll === undefined || (Array.isArray(soll) ? soll.includes(ist) : soll === ist);
    const fuer = (art, pruefe) => { for (const q of nachArt[art] || []) if (!z.frei[q.e.id] && pruefe(q.a)) schalte(q.e.id); };
    K.ereignisse.an('ort', (d) => { if (d.haus) fuer('ort', (a) => passt(a.haus, d.haus)); });
    K.ereignisse.an('interaktion', (d) => fuer('benutzt', (a) => (a.phase || 'start') === d.phase && passt(a.was, d.art) && (d.phase !== 'ende' || d.fertig || a.auchAbgebrochen)));
    K.ereignisse.an('aufgehoben', (d) => fuer('aufgehoben', (a) => passt(a.was, d.art)));
    K.ereignisse.an('gesprochen', (d) => fuer('gesprochen', (a) => passt(a.wer, d.bewohner && d.bewohner.id)));
    // beliebiges Ereignis mit Bedingungen an seine Daten: { art: 'ereignis', name, wenn: { feld: wert } }
    for (const name of new Set((nachArt.ereignis || []).map((q) => q.a.name))) {
      K.ereignisse.an(name, (d) => fuer('ereignis', (a) => a.name === name && Object.entries(a.wenn || {}).every(([k, w]) => passt(w, d && d[k]))));
    }
    K.ereignisse.an('tritt', (d) => { if (!d.imHaus) schritte++; });
    K.ereignisse.an('jahreszeit', (d) => {
      if (jahreszeitVor && d.jahreszeit !== jahreszeitVor) fuer('zustand', (a) => a.was === 'jahreszeitwechsel');
      jahreszeitVor = d.jahreszeit;
    });
    K.ereignisse.an('stunde', (d) => { if (!d.raffer) fuer('stunde', (a) => passt(a.stunde, d.stunde) && (!a.nahe || nahe(a.nahe))); });
    K.ereignisse.an('spiel', () => { jahreszeitVor = K.jahr.werte.jahreszeit; schritte = 0; warteschlange = []; });

    // ------------------------------------------------------------------ Auslöser über Zustände (im Takt geprüft)
    const gebaeude = Object.fromEntries(K.DORF.gebaeude.map((g) => [g.id, g]));
    const dinge = {};
    for (const d of K.DORF.aussen || []) if (d.art && !dinge[d.art]) dinge[d.art] = d;
    const baeume = Object.fromEntries((K.DORF.baeume || []).map((b) => [b.id, b]));
    // Ort eines Auslösers „nahe“ in Weltkoordinaten: Gebäude, Außenanlage oder Baum des Dorfs, Punkt im Dorf, Punkt der Welt
    function ortVon(a) {
      if (a._ort !== undefined) return a._ort;
      const q = a.geb ? gebaeude[a.geb] : a.ding ? dinge[a.ding] : a.baum ? baeume[a.baum] : a.dorf ? { x: a.dorf[0], z: a.dorf[1] } : null;
      a._ort = q ? { x: M.x + q.x, z: M.z + q.z } : a.welt ? { x: a.welt[0], z: a.welt[1] } : null;
      return a._ort;
    }
    function nahe(a) {
      const o = ortVon(a);
      return !!o && hyp(f.pos.x - o.x, f.pos.z - o.z) <= (a.r || C.naeheStandard);
    }
    const reitet = () => K.reiten && K.reiten.zustand.zustand === 'reitet';
    const nacht = () => K.tageslauf.sonne.y < -0.12;
    const tierNah = (arten, r) => {
      const T = K.erweiterungen && K.erweiterungen.tiere;
      if (!T || !T.tiere) return false;
      for (const t of T.tiere) if (t.an && !t.versteckt && arten.includes(t.art) && hyp(t.pos.x - f.pos.x, t.pos.z - f.pos.z) < r) return true;
      return false;
    };
    const ZUSTAENDE = {
      galopp: () => reitet() && K.pferd.zustand.gang === 'galopp',
      trab: () => reitet() && K.pferd.zustand.gang === 'trab',
      furt: () => (K.WELT.baeche || []).some((b) => (b.furten || []).some((q) => hyp(f.pos.x - q.x, f.pos.z - q.z) < q.radius)) && K.gelaende.wassertiefe(f.pos.x, f.pos.z) > 0.05,
      schwimmt: () => !reitet() && f.schwimmt,
      eis: () => !lageDrinnen && K.gelaende.untergrund(f.pos.x, f.pos.z) === 'eis',
      schnee: () => K.wetter.zustand.schneedecke >= C.schneeAb,
      gewitter: () => K.wetter.zustand.art === 'gewitter',
      regen: () => K.wetter.zustand.art === 'regen' && !lageDrinnen,
      nebel: () => K.wetter.zustand.art === 'nebel',
      nacht: () => nacht() && !lageDrinnen,
      nachtImHaus: () => nacht() && lageDrinnen,
      fackelnacht: () => nacht() && !!K.fackel && K.fackel.zustand.an,
      kalt: () => K.wirkung.zustand.kaelte >= C.kaelteAb,
      sprint: () => !reitet() && f.sprintet && f.laeuft,
      wald: () => !lageDrinnen && K.gelaende.waldwert(f.pos.x, f.pos.z) >= C.waldAb,
      // offenes Land am Tag, abseits von Übungsplatz und Weiler (dort sieht man den Himmel und was darin fliegt)
      freiesFeld: () => !lageDrinnen && !nacht() && K.gelaende.waldwert(f.pos.x, f.pos.z) < C.feldBis && hyp(f.pos.x - M.x, f.pos.z - M.z) > C.feldAbstand && hyp(f.pos.x - K.WELT.start.x, f.pos.z - K.WELT.start.z) > C.feldAbstand * 0.6,
      teich: () => (K.WELT.teiche || []).some((t) => hyp(f.pos.x - t.x, f.pos.z - t.z) < t.radius + 5),
      schritte: () => schritte >= C.schritte,
      // (Mega-Auftrag N1: die Figur steht in einer Laubschicht, nicht unter Schnee)
      // (Mega-Auftrag N2: die Figur steht auf einem Weg oder Hof im Matsch)
      matschweg: () => { if (lageDrinnen || !K.wirkung.boden) return false; const b = K.wirkung.boden(f.pos.x, f.pos.z); return (b.art === 'weg' || b.art === 'hof') && b.matsch >= 0.5; },
      laub: () => !lageDrinnen && !!K.erweiterungen.laubschicht && (K.wetter.zustand.schneedecke || 0) < 0.25 && K.erweiterungen.laubschicht.dichteBei(f.pos.x, f.pos.z) >= 0.3,
      faehrte: () => {
        const liste = K.spuren.listeTiere ? K.spuren.listeTiere() : [];
        for (const s of liste) if (hyp(s.x - f.pos.x, s.z - f.pos.z) < C.faehrteNaehe) return true;
        return false;
      },
    };
    let lageDrinnen = false;
    // Auslöser, die ins Leere zeigen (unbekannte Art, unbekannter Zustand, Ort nicht auffindbar): für die Tests
    const ARTEN = ['start', 'ort', 'nahe', 'benutzt', 'aufgehoben', 'gesprochen', 'ereignis', 'zustand', 'traegt', 'tier', 'stunde'];
    function pruefeAusloeser() {
      const aus = [];
      for (const e of EINTRAEGE) for (const a of ausloeser(e)) {
        if (!ARTEN.includes(a.art)) aus.push(`${e.id}: Art ${a.art}`);
        else if (a.art === 'zustand' && a.was !== 'jahreszeitwechsel' && !ZUSTAENDE[a.was]) aus.push(`${e.id}: Zustand ${a.was}`);
        else if (a.art === 'nahe' && !ortVon(a)) aus.push(`${e.id}: Ort`);
        else if (a.art === 'stunde' && a.nahe && !ortVon(a.nahe)) aus.push(`${e.id}: Ort`);
        else if (a.art === 'ort' && a.haus && ![].concat(a.haus).every((h) => gebaeude[h] && gebaeude[h].begehbar)) aus.push(`${e.id}: Haus`);
        else if (a.art === 'traegt' && !(a.was in K.inventar.zustand.kleidung) && !RUESTUNG[a.was] && !WAFFEN[a.was]) aus.push(`${e.id}: Teil ${a.was}`);
        else if (a.art === 'ereignis' && !a.name) aus.push(`${e.id}: Ereignis`);
      }
      return aus;
    }
    function pruefeZustaende(lage) {
      lageDrinnen = !!lage.drinnen;
      for (const q of nachArt.nahe || []) if (!z.frei[q.e.id] && (!q.a.nurTag || !nacht()) && nahe(q.a)) schalte(q.e.id);
      for (const q of nachArt.zustand || []) {
        if (z.frei[q.e.id]) continue;
        const p = ZUSTAENDE[q.a.was];
        if (p && p()) schalte(q.e.id);
      }
      for (const q of nachArt.traegt || []) {
        if (z.frei[q.e.id]) continue;
        const inv = K.inventar.zustand;
        if (inv.kleidung[q.a.was] || inv.ausruestung.includes(q.a.was)) schalte(q.e.id);
      }
      for (const q of nachArt.tier || []) if (!z.frei[q.e.id] && tierNah(q.a.arten, q.a.r || (q.a.wild ? C.wildNaehe : C.tierNaehe))) schalte(q.e.id);
    }

    // ------------------------------------------------------------------ Seite „Kodex“
    K.ui.registriereEinstellung({ name: 'kodexMeldung', standard: true, zeile: '<div class="zeile"><label for="e-kodexMeldung">Neue Kodex-Einträge melden</label><input id="e-kodexMeldung" type="checkbox"></div>' });
    const inRubrik = (id) => EINTRAEGE.filter((e) => e.rubrik === id);
    function karte(e) {
      const st = STATUS[e.status] || { name: e.status, erklaerung: '' };
      return `<article class="eintrag${gezeigtNeu.has(e.id) ? ' neu' : ''}" data-eintrag="${e.id}">
        <header><h3>${esc(e.titel)}</h3>${gezeigtNeu.has(e.id) ? '<span class="marke">neu</span>' : ''}</header>
        <p>${esc(e.text)}</p>
        ${e.abweichung ? `<p class="abweichung"><b>Abweichung vom Realismus:</b> ${esc(e.abweichung)}</p>` : ''}
        ${e.heute ? `<p class="heute">Heute: ${esc(e.heute)}</p>` : ''}
        <footer><span class="status s-${esc(e.status.replace(/[^a-zäöü]/g, ''))}" title="${esc(st.erklaerung)}">${esc(st.name)}</span></footer>
      </article>`;
    }
    function baueSeite() {
      // Ohne eigene Wahl öffnet die Seite in der Rubrik mit dem jüngsten neuen Eintrag
      if (!gewaehlt) for (let i = z.folge.length - 1; i >= 0; i--) if (z.neu[z.folge[i]]) { rubrik = nach[z.folge[i]].rubrik; break; }
      gewaehlt = false;
      const liste = inRubrik(rubrik), frei = liste.filter((e) => z.frei[e.id]), verborgen = liste.length - frei.length;
      // (zuletzt freigeschaltete Einträge zuerst)
      frei.sort((a, b) => z.folge.indexOf(b.id) - z.folge.indexOf(a.id));
      // Was jetzt gezeigt wird, gilt danach als angesehen; in dieser Ansicht bleibt es als neu markiert
      gezeigtNeu = new Set(frei.filter((e) => z.neu[e.id]).map((e) => e.id));
      for (const id of gezeigtNeu) delete z.neu[id];
      const knoepfe = RUBRIKEN.map((r) => {
        const alle = inRubrik(r.id), n = alle.filter((e) => z.frei[e.id]).length, neu = alle.some((e) => z.neu[e.id]);
        return `<button type="button" data-a="kodexRubrik" data-w="${r.id}" class="${r.id === rubrik ? 'an' : ''}"><span class="name">${esc(r.name)}</span><span class="zahl">${n} von ${alle.length}</span>${neu ? '<i class="punkt" aria-label="neu"></i>' : ''}</button>`;
      }).join('');
      const r = RUBRIKEN.find((q) => q.id === rubrik);
      // Etappe M1: Beim ersten Öffnen erklärt eine kurze Notiz, was der Kodex ist (danach nicht mehr)
      const gesehen = K.einstellungen.gesehen || (K.einstellungen.gesehen = {});
      const erklaerung = !gesehen.kodexErklaerung;
      if (erklaerung) { gesehen.kodexErklaerung = true; if (K.speicher) K.speicher.speichereEinstellungen(K.einstellungen); }
      return `<div class="kodex"><div class="kopf"><h2>Kodex</h2><p class="summe" id="kodex-summe"><b>${zahlFrei()} von ${EINTRAEGE.length}</b> Einträgen entdeckt</p><button data-s="haupt" type="button" id="kodex-zurueck">Zurück</button></div>
        ${erklaerung ? `<div class="erklaerung" id="kodex-erklaerung"><p>${esc(C.erklaerung)}</p><button type="button" data-a="kodexErklaert">Verstanden</button></div>` : ''}
        <div class="spalten"><nav class="rubriken" id="kodex-rubriken">${knoepfe}</nav>
        <section class="eintraege" id="kodex-eintraege"><h3 class="rubrik">${esc(r.name)}</h3>
          ${frei.length ? frei.map(karte).join('') : '<p class="klein leer">Hier ist noch nichts entdeckt.</p>'}
          ${verborgen ? `<p class="klein verborgen" id="kodex-verborgen">${verborgen === 1 ? 'Ein weiterer Eintrag ist' : `${verborgen} weitere Einträge sind`} noch verborgen. ${esc(r.wink || '')}</p>` : ''}
        </section></div>
        <p class="klein legende">Unter jedem Eintrag steht, wie sicher die Angabe ist: ${Object.values(STATUS).map((s) => `<b>${esc(s.name)}</b> (${esc(s.erklaerung)})`).join(', ')}.</p>
        </div>`;
    }
    function oeffne() {
      if (!K.spiel.laeuft) return;
      if (!K.ui.menueOffen) K.aktion('menue');
      if (K.ui.menueOffen) K.ui.zeigeMenue('kodex');
    }
    K.ui.registriereSeite('kodex', {
      titel: 'Kodex', hauptmenue: 'Kodex (Entdecktes nachschlagen)',
      baue: baueSeite,
      eingerichtet(tafel) {
        tafel.scrollTop = 0;
        // Auf schmalem Bild ist die Rubrikleiste zum Wischen: die gewählte Rubrik in die Mitte holen
        const leiste = tafel.querySelector('#kodex-rubriken'), an = leiste && leiste.querySelector('button.an');
        if (an && leiste.scrollWidth > leiste.clientWidth) leiste.scrollLeft = Math.max(0, an.offsetLeft - (leiste.clientWidth - an.offsetWidth) / 2);
      },
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.code !== 'KeyK' || !K.spiel.laeuft) return;
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault();
      if (K.ui.seite === 'kodex') K.aktion('weiter'); else if (!K.ui.menueOffen) oeffne();
    });

    return {
      get zustand() { return z; }, eintraege: EINTRAEGE, schalte, zahlFrei, zahlNeu, oeffne, zustaende: ZUSTAENDE, pruefeAusloeser,
      get rubrik() { return rubrik; },
      schritt(dt, lage) {
        if (!lage.aktiv || lage.raffer) return;
        pruefUhr -= dt;
        if (pruefUhr <= 0) { pruefUhr = C.pruefTakt; pruefeZustaende(lage); }
      },
      bild(dt, lage) { if (lage.aktiv) zeigeMeldung(dt); },
      neu() { z = frisch(); warteschlange = []; meldUhr = 0; schritte = 0; gezeigtNeu = new Set(); rubrik = RUBRIKEN[0].id; jahreszeitVor = K.jahr.werte.jahreszeit; },
      lies: () => ({ v: 1, frei: z.folge.filter((id) => z.frei[id]), neu: Object.keys(z.neu) }),
      wende(d) {
        z = frisch(); warteschlange = []; meldUhr = 0; schritte = 0; gezeigtNeu = new Set();
        if (d && d.v === 1 && Array.isArray(d.frei)) {
          for (const id of d.frei) if (nach[id] && !z.frei[id]) { z.frei[id] = true; z.folge.push(id); }
          for (const id of Array.isArray(d.neu) ? d.neu : []) if (z.frei[id]) z.neu[id] = true;
        }
      },
      aktion(name, wert) {
        if (name === 'kodex') { oeffne(); return true; }
        if (name === 'kodexErklaert') { const el = K.ui.tafel.querySelector('#kodex-erklaerung'); if (el) el.remove(); return true; }
        if (name === 'kodexRubrik') { if (RUBRIKEN.some((r) => r.id === wert)) { rubrik = wert; gewaehlt = true; } K.ui.zeigeMenue('kodex'); return true; }
        return false;
      },
    };
  },
};
