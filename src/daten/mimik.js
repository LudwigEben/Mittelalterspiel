// Mimik und Gesten der Personen beim Sprechen und Zuhören (Mega-Auftrag 9.3). Die Werte sind frei gewählt (Spielgefühl),
// die Zuordnung zu Sätzen und Rollen steht hier, damit spätere Stufen sie ergänzen können.
export const MIMIK = {
  silbeSek: 0.19,             // Dauer einer Silbe: Mund öffnet und schließt sich einmal
  mundAuf: [0.45, 1.0],       // Ausschlag je Silbe (zwischen diesen Werten, fest aus Satz und Silbe)
  sprechAnteil: 0.85,         // höchstens dieser Anteil der Zeit der Sprechblase wird gesprochen
  frage: 1.0,                 // Brauen bei einer Frage (Ausschlag)
  freude: 1.0,                // Lächeln bei Dank und Lob
  freudeNachSek: 1.5,         // so lange bleibt das Lächeln nach dem Satz
  kopfNeigen: 0.1,            // rad: Neigung des Kopfes zum Zuhörer
  nicken: { alleSek: [2.0, 4.0], dauer: 0.5, tiefe: 0.13 },   // gelegentliches Nicken beim Zuhören
  rate: 6,                    // 1/s: weiches Überblenden von Miene und Geste
};

// Gesten: arm = [Schulter vor (−) bzw. zurück, Abspreizen, Ellbogen (Beugung), Drehung des Unterarms] in rad (rechter
// Arm; beide: auch der linke, gespiegelt), hand: Handform (src/figur/hand.js), sek: Dauer, schwenk: Auf und Ab des Arms
export const GESTEN = {
  zeigen: { arm: [-1.3, 0.28, 0.1, 0], hand: 'zeigen', sek: 1.8 },
  abwehren: { arm: [-0.62, 0.2, 1.7, -1.25], hand: 'offen', sek: 1.4 },
  einladen: { arm: [-0.62, 0.62, 0.5, 1.3], hand: 'offen', sek: 1.7, schwenk: 0.22 },
  achselzucken: { arm: [-0.22, 0.3, 1.4, 1.35], beide: true, schultern: 0.03, hand: 'offen', sek: 1.3 },
};

// Satz → Miene bzw. Geste: Muster (regulärer Ausdruck); je Art gilt die erste passende Regel
export const SATZREGELN = [
  { muster: /\?\s*$/, miene: 'frage' },
  { muster: /\b(danke|dank|vergelt|freundlich)/i, miene: 'freude' },
  { muster: /\b(dort|drüben|da hinten|nach norden|nach süden|nach osten|nach westen|im norden|im süden)\b/i, geste: 'zeigen' },
  { muster: /\b(vorsicht|weg da|halt|lass das|nein)\b/i, geste: 'abwehren' },
  { muster: /\b(platz|komm|setz|willkommen|herein)/i, geste: 'einladen' },
  { muster: /\b(mehr sage ich|keiner|nie\b|wer weiß|weiß nicht)/i, geste: 'achselzucken' },
  { muster: /\b(gut gemacht|recht so|schön|gern|ein gutes|ordentlich)/i, miene: 'freude' },
];
// Geste je Rolle, wenn kein Muster passt (null: keine)
export const ROLLENGESTE = { schmied: null, baeuerin: 'einladen', bauer: null, knecht: 'zeigen', magd: null, alte: null, kind: null, wirt: 'einladen' };
