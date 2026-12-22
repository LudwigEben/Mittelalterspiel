// Blick, Lidschlag, Miene und Fingerspiel der Spielfigur (Figurenwerkstatt W5). Winkel in rad.
export default {
  gesichtsregung: {
    // Blick: Weite der Augensprünge [seitlich, senkrecht], mittlere Höhe, Ruhe zwischen zwei Sprüngen (s, von … bis; kurze häufiger),
    // Zeitmaß eines Sprungs (s), Anteil der Sprünge zurück geradeaus; im Lauf um diesen Anteil enger und um weg gesenkt
    weite: [0.42, 0.16], hoehe: 0.01, ruhe: [0.35, 3.2], sprungSek: 0.02, zurueck: 0.4, lauf: 0.65, weg: 0.09,
    // In der Kurve voraus (s × Drehrate, höchstens), Ausgleich des Nickens (Anteil), größter Ausschlag, Schreibschwelle
    voraus: 0.14, vorausMax: 0.3, ausgleich: 0.8, hoechst: [0.55, 0.3], schwelle: 0.004,
    // Lidschlag: Dauer (Vielfaches von figurdetail.bewegung.lidschlagSek), Anteil doppelter; ab dieser Weite mit Augensprung
    lidDauer: 1.4, doppelt: 0.15, lidAb: 0.3, lidMit: 0.5,
    // Miene (Ausschlag 0 … 1): Mund beim Atmen unter Anstrengung (von … bis), Brauen gesenkt; in Ruhe Brauen und Mundwinkel
    mund: [0.25, 0.75], brauenTief: 0.9, brauen: 0.3, laecheln: 0.45,
    // Finger: Beugung, die in Ruhe langsam wandert (rad), Zeitmaß (1/s), Versatz von Finger zu Finger (rad)
    finger: { ruhe: 0.05, takt: 0.55, versatz: 0.8, schwelle: 0.006 },
  },
};
