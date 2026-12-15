// Inventar: was die Figur trägt (Kleidung, Rüstung, Waffen), Gesamtgewicht, Wärme- und Regenschutz,
// Schutzwert. In Stufe 3 lässt sich die Ausrüstung über ein Menü frei wählen (zum Testen); im Spiel
// folgt die Wahl am Ende des Prologs (Stufe 7).
import { KLEIDUNG, RUESTUNG, WAFFEN, AUSSTATTUNG_KNAPPE } from '../daten/gegenstaende.js';

export function erzeugeInventar() {
  const z = { kleidung: { ...AUSSTATTUNG_KNAPPE.kleidung }, ausruestung: [...AUSSTATTUNG_KNAPPE.ausruestung] };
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
    return { kg, kgAusruestung, waerme, regenschutz: 1 - trocken, schutz };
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

  function lies() { return { kleidung: { ...z.kleidung }, ausruestung: [...z.ausruestung] }; }
  // (fehlende oder unbekannte Angaben erhalten die Ausstattung des Knappen)
  function wende(d = {}) {
    z.kleidung = { ...AUSSTATTUNG_KNAPPE.kleidung }; z.ausruestung = [];
    const k = d && d.kleidung ? d.kleidung : {};
    for (const id of Object.keys(KLEIDUNG)) if (id in k) setzeKleidung(id, k[id]);
    const a = d && Array.isArray(d.ausruestung) ? d.ausruestung : AUSSTATTUNG_KNAPPE.ausruestung;
    for (const id of a) lege(String(id), true);
  }
  return { zustand: z, liste, werte, setzeKleidung, lege, traegt, lies, wende };
}
