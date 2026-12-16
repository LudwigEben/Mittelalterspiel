// Medien (Experiment): externe Dateien des Spiels. Sie liegen im Repository unter public/medien/ und werden über
// den eigenen Basispfad geladen, nie von fremden Servern. Das Verzeichnis der Medien setzt sich aus den
// Fragmenten src/daten/medien/*.js zusammen (je Eintrag: id -> { art, datei, klein, farbraum, wiederholen, gruppe }).
// Jede Datei braucht einen Nachweis unter quellen/nachweise/ (siehe werkzeuge/nachweise.mjs).
import * as THREE from 'three';

const fragmente = import.meta.glob('../daten/medien/*.js', { eager: true });

export function erzeugeMedien({ ton, ereignisse, renderer }) {
  const BASIS = `${import.meta.env.BASE_URL}medien/`;
  const verzeichnis = {};
  for (const m of Object.values(fragmente)) Object.assign(verzeichnis, m.default || {});
  const zustand = {
    texturenAn: true,   // false auf der Grafikstufe „einfach“: textur() liefert null
    kante: 1024,        // größte Kantenlänge der Texturen auf der aktuellen Stufe
    anisotropie: 1,
    geladen: 0, offen: 0, bytes: 0,
    fehler: [],         // Dateien, die sich nicht laden ließen
  };
  const texturen = new Map(), rohton = new Map(), toene = new Map(), modelle = new Map();
  const adresse = (datei) => BASIS + datei;

  function eintrag(id) {
    const e = verzeichnis[id];
    if (!e && !zustand.fehler.includes(id)) { zustand.fehler.push(id); console.error(`Medien: „${id}“ steht nicht im Verzeichnis.`); }
    return e || null;
  }
  function scheitert(id, grund) {
    zustand.offen = Math.max(0, zustand.offen - 1);
    if (!zustand.fehler.includes(id)) { zustand.fehler.push(id); console.error(`Medien: „${id}“ lässt sich nicht laden (${grund}).`); }
  }
  // Datei der passenden Größe: auf kleinen Stufen die kleine Fassung, falls vorhanden
  const dateiVon = (e) => (zustand.kante <= 512 && e.klein ? e.klein : e.datei);

  // Bild einer Textur (nach)laden und einsetzen; auch beim Wechsel zwischen kleiner und großer Fassung
  function ladeBild(id, e, t) {
    const datei = dateiVon(e);
    t.userData.datei = datei;
    zustand.offen++;
    const bild = new Image();
    bild.onload = () => {
      if (t.userData.datei !== datei) { zustand.offen = Math.max(0, zustand.offen - 1); return; }   // inzwischen überholt
      if (t.userData.geladen) zustand.bytes -= t.image.naturalWidth * t.image.naturalHeight * 4;
      t.dispose();                    // die Größe ändert sich: Speicher der Grafikkarte neu anlegen
      t.image = bild; t.needsUpdate = true; t.userData.geladen = true;
      zustand.offen = Math.max(0, zustand.offen - 1); zustand.geladen++;
      zustand.bytes += bild.naturalWidth * bild.naturalHeight * 4;
      ereignisse.melde('medium', { id, art: 'textur' });
    };
    bild.onerror = () => scheitert(id, 'Bild fehlt oder ist defekt');
    bild.src = adresse(datei);
  }

  // Textur: sofort nutzbar (zunächst ein neutraler Bildpunkt), das Bild wird nachgeladen und eingesetzt.
  // Auf der Stufe „einfach“ gibt es keine Texturen (Rückgabe null): Aufrufer fallen auf Farben zurück.
  function textur(id) {
    if (!zustand.texturenAn) return null;
    if (texturen.has(id)) return texturen.get(id);
    const e = eintrag(id);
    if (!e) return null;
    const leer = document.createElement('canvas');
    leer.width = leer.height = 1;
    const c = leer.getContext('2d');
    c.fillStyle = e.farbraum === 'linear' ? '#8080ff' : (e.ersatz || '#808080');
    c.fillRect(0, 0, 1, 1);
    const t = new THREE.Texture(leer);
    t.colorSpace = e.farbraum === 'linear' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    if (e.wiederholen !== false) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = zustand.anisotropie;
    t.needsUpdate = true;
    t.userData.geladen = false;
    texturen.set(id, t);
    ladeBild(id, e, t);
    return t;
  }

  // Tondatei: Die Bytes werden sofort geholt, entschlüsselt wird erst, wenn der Audio-Kontext besteht
  // (er startet nach der ersten Berührung). Liefert ein Promise auf einen AudioBuffer oder null.
  // Bytes einer Tondatei holen (einmal je Datei; sie bleiben für das Entschlüsseln liegen)
  function rohtonVon(id, e) {
    if (!rohton.has(id)) {
      zustand.offen++;
      rohton.set(id, fetch(adresse(e.datei)).then((a) => {
        if (!a.ok) throw new Error(`HTTP ${a.status}`);
        return a.arrayBuffer();
      }).then((b) => { zustand.offen = Math.max(0, zustand.offen - 1); zustand.geladen++; zustand.bytes += b.byteLength; return b; })
        .catch((f) => { scheitert(id, f.message); return null; }));
    }
    return rohton.get(id);
  }
  // Tondatei vorab holen, ohne sie zu entschlüsseln (Promise auf true, wenn die Bytes vorliegen)
  function tonVorab(id) {
    const e = eintrag(id);
    return e ? rohtonVon(id, e).then((b) => !!b) : Promise.resolve(false);
  }
  // Entschlüsselten Ton wieder freigeben (die Bytes bleiben; bei Bedarf wird neu entschlüsselt)
  function vergissTon(id) { return toene.delete(id); }
  function ton_(id) {
    if (toene.has(id)) return Promise.resolve(toene.get(id));
    const e = eintrag(id);
    if (!e) return Promise.resolve(null);
    return rohtonVon(id, e).then((bytes) => {
      const k = ton.kontext;
      if (!bytes || !k) return null;
      if (toene.has(id)) return toene.get(id);
      // (eine Kopie entschlüsseln: decodeAudioData übernimmt den Puffer)
      return k.decodeAudioData(bytes.slice(0)).then((puffer) => { toene.set(id, puffer); ereignisse.melde('medium', { id, art: 'ton' }); return puffer; })
        .catch((f) => { scheitert(id, `Ton nicht lesbar: ${f && f.message}`); return null; });
    });
  }
  // Bereits entschlüsselter Ton (oder null): für Aufrufer, die nicht warten können
  const tonFertig = (id) => toene.get(id) || null;

  // glTF-Modell: Der Lader wird erst bei Bedarf nachgeladen, damit das Startpaket klein bleibt
  function modell(id) {
    if (modelle.has(id)) return modelle.get(id);
    const e = eintrag(id);
    if (!e) return Promise.resolve(null);
    zustand.offen++;
    const p = import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(adresse(e.datei)))
      .then((g) => { zustand.offen = Math.max(0, zustand.offen - 1); zustand.geladen++; ereignisse.melde('medium', { id, art: 'modell' }); return g; })
      .catch((f) => { scheitert(id, f && f.message); return null; });
    modelle.set(id, p);
    return p;
  }
  const bild = (id) => { const e = eintrag(id); return e ? adresse(e.datei) : null; };

  // Gruppe vorab laden (Ladeanzeige): Bilder und Tondateien werden geholt; fortschritt(anteil) 0 … 1
  function lade(gruppe, fortschritt = () => {}) {
    const ids = Object.keys(verzeichnis).filter((id) => verzeichnis[id].gruppe === gruppe);
    if (!ids.length) { fortschritt(1); return Promise.resolve(0); }
    let fertig = 0;
    const eins = () => { fertig++; fortschritt(fertig / ids.length); };
    return Promise.all(ids.map((id) => {
      const e = verzeichnis[id];
      if (e.art === 'ton') return ton_(id).then(eins, eins);
      if (e.art === 'modell') return modell(id).then(eins, eins);
      return new Promise((fertigstellen) => {
        const b = new Image();
        b.onload = b.onerror = () => { eins(); fertigstellen(); };
        b.src = adresse(e.art === 'textur' ? dateiVon(e) : e.datei);
      });
    })).then(() => ids.length);
  }

  // Grafikstufe: Texturen an/aus, größte Kantenlänge, Anisotropie
  function setzeStufe(q) {
    const an = (q.texturen ?? 1024) > 0, vorher = zustand.texturenAn;
    zustand.texturenAn = an;
    zustand.kante = q.texturen || 0;
    zustand.anisotropie = Math.max(1, Math.min(q.anisotropie || 1, renderer ? renderer.capabilities.getMaxAnisotropy() : 1));
    for (const [id, t] of texturen) {
      if (t.anisotropy !== zustand.anisotropie) { t.anisotropy = zustand.anisotropie; t.needsUpdate = true; }
      // (Stufenwechsel: Texturen mit kleiner Fassung in der passenden Größe nachladen)
      const e = verzeichnis[id];
      if (an && e && e.klein && t.userData.datei !== dateiVon(e)) ladeBild(id, e, t);
    }
    if (an !== vorher) ereignisse.melde('texturen', { an });
  }

  return { verzeichnis, zustand, textur, ton: ton_, tonFertig, tonVorab, vergissTon, modell, bild, lade, setzeStufe, adresse };
}
