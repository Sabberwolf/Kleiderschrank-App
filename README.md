# Smardrobes 👗

Ein digitaler Kleiderschrank als Expo-/React-Native-App. Kleidungsstücke fotografieren,
Outfits zusammenstellen, Wäsche und Reisegepäck im Blick behalten — alles lokal auf dem Gerät,
ohne Account und ohne Cloud-Backend.

## Features

- **Kleiderschrank** — Kleidungsstücke mit Foto, Kategorie, Art, Farben, Größe und Stil-Tags anlegen. Suche (auch nach Farbe und Stil), Sortierung (neueste / meistgetragen / lange nicht getragen), Filter und Mehrfachauswahl (lange drücken).
- **Outfits** — regelbasierter Outfit-Generator, der Wetter von morgen, Temperatur, Farben, Kategorien und Stil-Konflikte berücksichtigt. Outfits lassen sich auch von Hand zusammenstellen, als Favorit markieren und als „heute getragen“ eintragen (ein zweiter Tipp nimmt den Eintrag zurück).
- **Wäsche** 🧺 — Teile per Linkswisch in den Wäschekorb legen (mit „Rückgängig“). Ein Ampelsystem zeigt anhand kategoriespezifischer Schwellwerte, was gewaschen werden sollte. „Alles gewaschen“ leert den Korb in einem Schritt. Dazu eine Referenzseite, die die Pflegesymbole erklärt.
- **Urlaub** 🧳 — Reisen mit Zeitraum und Ziel anlegen, inklusive Wettervorhersage (Open-Meteo) und automatischem Packlisten-Vorschlag.
- **Wunschliste** 💖 — Wunsch-Kleidungsstücke mit Foto, Preis und Shop-Link sammeln und beim Kauf direkt in den Kleiderschrank übernehmen.
- **Statistik** 📊 — Lieblingsstücke, meistgetragene Outfits und „Schrankhüter“, filterbar nach Jahr und Jahreszeit.
- **Erinnerungen** — lokale Benachrichtigungen, wenn der Wäschekorb voll wird oder eine Reise bevorsteht.
- **Einstellungen** ⚙️ — Wetter-Ort, optionaler remove.bg-Key, Datenschutz-Übersicht und „Alle Daten löschen“.

## Tech-Stack

- [Expo](https://expo.dev) SDK 57 · React Native 0.86 · TypeScript
- `expo-router` für die Navigation (Tabs + Modals)
- `AsyncStorage` für Daten, `expo-file-system` für Fotos — bewusst rein lokal
- `expo-secure-store` für den optionalen API-Key (Schlüsselbund / Keystore)
- `react-native-gesture-handler` + `react-native-reanimated` für die Swipe-Gesten
- [Open-Meteo](https://open-meteo.com) für Wetterdaten (kostenlos, kein API-Key nötig)
- [remove.bg](https://www.remove.bg/api) optional zum Freistellen der Fotos

## Setup

```bash
npm install
npx expo start
```

Dann den QR-Code mit der [Expo Go](https://expo.dev/go)-App scannen. Expo Go muss SDK 57
unterstützen — bei einer Fehlermeldung zur SDK-Version die App im App Store aktualisieren.

Die App ist für iOS und Android gebaut. `react-dom`/`react-native-web` sind nur installiert,
damit die Abhängigkeiten sauber auflösen und sich die Oberfläche im Browser prüfen lässt —
Fotos speichern funktioniert im Web nicht.

### Optional: Hintergrund-Entfernung bei Fotos

Die App kann den Hintergrund von Kleidungsfotos automatisch entfernen. Dafür einen kostenlosen
Key unter [remove.bg/api](https://www.remove.bg/api) erstellen (Free-Tier: 50 Bilder/Monat) und
in der App unter **⚙️ Einstellungen → Fotos freistellen** eintragen.

Der Key wird ausschließlich verschlüsselt im Schlüsselbund (iOS) bzw. Keystore (Android) des
Geräts gespeichert. Er steht bewusst **nicht** mehr in einer `.env`-Datei: `EXPO_PUBLIC_*`-Variablen
werden im Klartext in das App-Bundle geschrieben und ließen sich aus jeder weitergegebenen App
auslesen. Ohne Key funktioniert die App normal weiter und speichert das Originalfoto.

## Datenschutz & Sicherheit

- Alle Daten und Fotos bleiben auf dem Gerät. Es gibt kein Konto, kein Tracking, keine Cloud.
- Netzwerkzugriffe gibt es nur für die Wettervorhersage (Ortsname und Reisedaten an Open-Meteo)
  und — nur mit hinterlegtem Key — für das Freistellen (Foto an remove.bg). Alle Anfragen laufen
  über HTTPS mit Zeitlimit; Antworten werden geprüft, bevor sie verwendet oder gespeichert werden.
- Gespeicherte Daten werden beim Laden validiert. Beschädigte Daten führen nicht zum Absturz;
  die Rohdaten werden als Sicherung aufbewahrt, statt überschrieben zu werden.
- Fotos werden über Dateinamen statt absoluter Pfade referenziert, damit sie App-Updates
  überstehen. Gelöscht werden ausschließlich Dateien im eigenen Bilderordner.
- Shop-Links werden nur als `http(s)`-Adressen mit echtem Hostnamen akzeptiert und geöffnet.
- Für die Fotoauswahl wird die System-Auswahl genutzt — die App erhält keinen Zugriff auf die
  gesamte Mediathek. Die Mikrofon-Berechtigung ist deaktiviert.

`npm audit` meldet derzeit noch Hinweise in Unterabhängigkeiten von `expo-router` und
`@expo/fingerprint` (`decode-uri-component`, `minimatch`). Sie lassen sich ohne Wechsel auf
SDK 58 nicht beheben und betreffen im Wesentlichen die Build-Werkzeuge.

## Entwicklung

```bash
npm run typecheck   # TypeScript prüfen
npm test            # Unit-Tests (Jest)
```

Die Tests decken Eingabe-Validierung, das Bereinigen gespeicherter Daten, Speichern/Laden,
Bild-Verweise, Reise- und Trage-Logik sowie den Outfit-Generator ab.

## Lizenz

MIT — siehe [LICENSE](LICENSE).
