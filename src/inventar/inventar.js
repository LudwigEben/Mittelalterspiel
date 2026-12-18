// Inventar: was die Figur trägt (Kleidung, Rüstung, Waffen), Gesamtgewicht, Wärme- und Regenschutz,
// Schutzwert. In Stufe 3 lässt sich die Ausrüstung über ein Menü frei wählen (zum Testen); im Spiel
// folgt die Wahl am Ende des Prologs (Stufe 7).
import { KLEIDUNG, RUESTUNG, WAFFEN, SACHEN, AUSSTATTUNG_KNAPPE, AUSSTATTUNG_STANDARD } from '../daten/gegenstaende.js';

export function erzeugeInventar() {
  // sachen: mitgeführte Gegenstände (Art -> Anzahl); ihr Gewicht ist vorerst ohne Wirkung
  // (Etappe F4: vor dem ersten Spiel die Standardausstattung)
  const z = { kleidung: { ...AUSSTATTUNG_STANDARD.kleidung }, ausruestung: [...AUSSTATTUNG_STANDARD.ausruestung], sachen: {} };
  const teil = (id) => RUESTUNG[id] || WAFFEN[id] || null;

  // Liste aller getragenen Stücke: { id, art: 'kleidung' | 'ruestung' | 'waffe', name, kg, farbe }
  function liste() {
    const aus = [];
    for (const [id, k] of Object.entries(KLEIDUNG)) if (z.kleidung[id]) aus.push({ id, art: 'kleidung', name: k.name, kg: k.kg, farbe: z.kleidung[id] });
    for (const id of z.ausruestung) { const t = teil(id); if (t) aus.push({ id, art: RUESTUNG[id] ? 'ruestung' : 'waffe', name: t.name, kg: t.kg }); }
    return aus;
  }
  // Summen: Gewicht (gesamt, davon Rüstung und Waffen), Wärme, Regenschutz, Schutzwert
  function werte() {
    let kg = 0, kgAusruestung = 0, waerme = 0, trocken = 1, schutz = 0;
    for (const [id, k] of Object.entries(KLEIDUNG)) if (z.kleidung[id]) { kg += k.kg; waerme += k.waerme; trocken *= 1 - k.regen; }
    for (const id of z.ausruestung) { const t = teil(id); if (!t) continue; kg += t.kg; kgAusruestung += t.kg; waerme += t.waerme || 0; schutz += t.schutz || 0; }
    let kgSachen = 0, zahlSachen = 0;
    for (const [art, n] of Object.entries(z.sachen)) { kgSachen += SACHEN[art].kg * n; zahlSachen += n; }
    return { kg, kgAusruestung, waerme, regenschutz: 1 - trocken, schutz, kgSachen, zahlSachen };
  }
  // Kleidungsstück anlegen (Farbe) oder ablegen (null); Pflichtstücke bleiben
  function setzeKleidung(id, farbe) {
    const k = KLEIDUNG[id];
    if (!k) return false;
    if (!farbe || farbe === 'ohne') { if (k.pflicht) return false; z.kleidung[id] = null; return true; }
    if (!k.farben[farbe]) return false;
    z.kleidung[id] = farbe;
    // (Überrock und Waffenrock werden nicht übereinander getragen)
    if (k.statt && z.kleidung[k.statt]) z.kleidung[k.statt] = null;
    return true;
  }
  // Rüstungsteil oder Waffe anlegen bzw. ablegen
  function lege(id, an) {
    if (!teil(id)) return false;
    const i = z.ausruestung.indexOf(id);
    if (an && i < 0) z.ausruestung.push(id); else if (!an && i >= 0) z.ausruestung.splice(i, 1);
    return true;
  }
  const traegt = (id) => z.ausruestung.includes(id) || !!z.kleidung[id];

  // Gegenstand aufnehmen bzw. abgeben (false: unbekannt oder nicht vorhanden)
  function nimm(art) { if (!SACHEN[art]) return false; z.sachen[art] = (z.sachen[art] || 0) + 1; return true; }
  function gib(art) { if (!z.sachen[art]) return false; if (--z.sachen[art] <= 0) delete z.sachen[art]; return true; }

  function lies() { return { kleidung: { ...z.kleidung }, ausruestung: [...z.ausruestung], sachen: { ...z.sachen } }; }
  // grund: Ausstattung für fehlende oder unbekannte Angaben (Etappe F4: beim Laden die des Knappen, Bestandsschutz für
  // alte Stände; bei einem neuen Spiel die Standardausstattung)
  function wende(d = {}, grund = AUSSTATTUNG_KNAPPE) {
    z.kleidung = { ...grund.kleidung }; z.ausruestung = [];
    const k = d && d.kleidung ? d.kleidung : {};
    for (const id of Object.keys(KLEIDUNG)) if (id in k) setzeKleidung(id, k[id]);
    const a = d && Array.isArray(d.ausruestung) ? d.ausruestung : grund.ausruestung;
    for (const id of a) lege(String(id), true);
    z.sachen = {};
    for (const [art, n] of Object.entries(d && d.sachen && typeof d.sachen === 'object' ? d.sachen : {})) if (SACHEN[art] && n > 0) z.sachen[art] = Math.min(99, Math.floor(Number(n)) || 0);
  }
  return { zustand: z, liste, werte, setzeKleidung, lege, traegt, nimm, gib, lies, wende };
}
