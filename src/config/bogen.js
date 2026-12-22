// Bogenschießstand (Etappe M8, Minispiel): Stellschrauben.
export default {
  bogen: {
    stand: { x: 30, z: -25, gier: Math.PI / 2 },     // Schusslinie (Weltkoordinaten) und Richtung zu den Scheiben
    scheiben: [12, 20, 28],                           // m bis zu den Scheiben
    radius: 0.55, ringe: 5,                            // m, Zahl der Ringe (innen 5 Punkte)
    pfeile: 5, preis: 1,                               // Pfeile je Runde, Pfennige für den geliehenen Bogen
    tempo: 55, schwerkraft: 9.81, wind: 2.5,           // m/s, m/s², seitliche Beschleunigung je Windstärke (m/s²)
    nachladenSek: 1.1,                                 // s zwischen zwei Schüssen
    // Preise: ab so vielen Ringen (von 25) so viele Pfennige; der höchste bringt einmal am Tag auch Ruf
    lohn: [{ ab: 12, pf: 2 }, { ab: 18, pf: 4 }, { ab: 22, pf: 5, ruf: 0.25 }],
  },
};
