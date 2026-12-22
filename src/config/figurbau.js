// Personen mit dem Figurbau der Spielfigur (Mega-Auftrag 9.4): Stufen nach Entfernung zur Kamera, Überblendung,
// Grenzen je Grafikstufe. Erweiterung „figurbau“ (src/erweiterungen/figurbau.js).
export default {
  figurbau: {
    nah: 12,                // m: bis hier die volle Figur (Finger, Gesicht, Haarbüschel, Stoffsimulation)
    mittel: 40,             // m: bis hier die Figur der Stufe „einfach“ in einem Netz (Handformen, Haarkappe, Stoff im Shader)
    spiel: 2,               // m: Spielraum an den Grenzen (kein Hin und Her)
    blendeSek: 0.45,        // s: Dauer der Überblendung zwischen zwei Stufen (auch beim Gewandwechsel, Mega-Auftrag N3)
    vorrangM: 8,            // m: Personen mit Vorrang (Pfarrer) gelten bei der Wahl der vollen Figuren als so viel näher
    // höchstens so viele volle Figuren und Stoffsimulationen zugleich (die nächsten zur Kamera)
    nahHoechstens: { einfach: 2, niedrig: 3, mittel: 4, hoch: 4 },
    tuchHoechstens: 4,
    // höchstens so viele Figuren der mittleren Stufe (die übrigen bleiben bei der einfachen Gestalt)
    mittelHoechstens: { einfach: 6, niedrig: 8, mittel: 12, hoch: 14 },
    bauJeBild: 1,           // neue Figuren je Bild (der Bau einer Figur dauert einige Millisekunden)
    vorhalten: { nah: 4, mittel: 12 },   // m über der Grenze: so lange bleibt eine gebaute Figur erhalten
    schatten: 15,           // m um die Kamera: Figuren werfen Schatten (wie CONFIG.bewohner.schattenWeite)
    blinzelnSek: [2.2, 6.5],              // Abstand der Lidschläge (s)
    lidschlagSek: 0.16,
  },
};
