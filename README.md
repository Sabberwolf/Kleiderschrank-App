# Smardrobes

Ein digitaler Kleiderschrank als Expo-/React-Native-App. Kleidungsstücke fotografieren,
Outfits zusammenstellen, Wäsche und Reisegepäck im Blick behalten — alles lokal auf dem Gerät,
ohne Account und ohne Cloud-Backend.

## Features

- **Kleiderschrank** — Kleidungsstücke mit Foto, Kategorie, Art (auch eigene, frei benannte Arten), Farben, Größe und Stil-Tags anlegen. Für viele Teile gibt es die Schnell-Erfassung: mehrere Fotos auf einmal auswählen, je Foto nur die Kategorie antippen, Details später ergänzen. Suche (auch nach Farbe und Stil), Sortierung, Filter und Mehrfachauswahl. Jede Karte hat ein Menü (⋯) mit allen Aktionen; Wischen nach links und langes Drücken sind Abkürzungen dafür.
- **Outfits** — eigene Outfits und Vorschläge in getrennten Ansichten. Der regelbasierte Generator berücksichtigt Wetter von morgen, Temperatur, Farben, Kategorien und Stil-Konflikte. Outfits lassen sich bearbeiten, als Favorit markieren und als „heute getragen“ eintragen (ein zweiter Tipp nimmt den Eintrag zurück). Vergessene Tage lassen sich nachtragen; der Trage-Verlauf zeigt alle Einträge.
- **Wäsche** — Teile in den Wäschekorb legen (mit „Rückgängig“). Ein dezenter Tropfen auf der Karte zeigt anhand von Schwellwerten je Kategorie und Art, was gewaschen werden sollte. „Alles gewaschen“ leert den Korb in einem Schritt. Dazu eine Referenzseite mit gezeichneten Pflegesymbolen.
- **Urlaub** — Reisen mit Zeitraum und Ziel anlegen, inklusive Wettervorhersage (Open-Meteo) und Outfit-Vorschlägen. Jede Reise hat ihre eigene Packliste zum Abhaken: Sie füllt sich aus den geplanten Outfits und lässt sich um einzelne Teile ergänzen.
- **Wunschliste** — Wunsch-Kleidungsstücke mit Foto, Preis und Shop-Link sammeln und beim Kauf direkt in den Kleiderschrank übernehmen.
- **Statistik** — Lieblingsstücke, meistgetragene Outfits und „Schrankhüter“, filterbar nach Jahr und Jahreszeit.
- **Erinnerungen** — lokale Benachrichtigungen, wenn der Wäschekorb voll wird oder eine Reise bevorsteht.
- **Backup** — sichert alle Daten samt Fotos in einer ZIP-Datei zum Ablegen in der Cloud oder zum Umzug auf ein neues Gerät und stellt sie wieder her.
- **Einstellungen** — Darstellung (automatisch / hell / dunkel), Wetter-Ort, Benachrichtigungen ein/aus, optionaler remove.bg-Key, Backup, Datenschutz-Übersicht und „Alle Daten löschen“.
- **Dark Mode** — folgt der Geräteeinstellung oder lässt sich fest wählen; alle Farbkombinationen erfüllen in beiden Modi WCAG AA.

## Tech-Stack

- [Expo](https://expo.dev) SDK 58 · React Native 0.88 · TypeScript
- `expo-router` für die Navigation (Tabs + Modals)
- `AsyncStorage` für Daten, `expo-file-system` für Fotos — bewusst rein lokal
- `expo-secure-store` für den optionalen API-Key (Schlüsselbund / Keystore)
- `react-native-gesture-handler` + `react-native-reanimated` für die Swipe-Gesten
- `react-native-svg` für Icons und Pflegesymbole (keine Icon-Schriftart, keine Emojis)
- `expo-image-manipulator` verkleinert Fotos beim Speichern (längste Kante 1600 px)
- `fflate` + `expo-sharing` für Backup-Dateien
- [Open-Meteo](https://open-meteo.com) für Wetterdaten (kostenlos, kein API-Key nötig)
- [remove.bg](https://www.remove.bg/api) optional zum Freistellen der Fotos

## Setup

```bash
npm install
npx expo start
```

Dann den QR-Code mit der [Expo Go](https://expo.dev/go)-App scannen. Expo Go unterstützt immer
nur die neueste SDK-Version (derzeit SDK 58) — bei einer Fehlermeldung zur SDK-Version Expo Go im
App Store bzw. bei Google Play aktualisieren.

Die App ist für iOS und Android gebaut. `react-dom`/`react-native-web` sind nur installiert,
damit die Abhängigkeiten sauber auflösen und sich die Oberfläche im Browser prüfen lässt —
Fotos speichern funktioniert im Web nicht.

### Optional: Hintergrund-Entfernung bei Fotos

Die App kann den Hintergrund von Kleidungsfotos automatisch entfernen. Dafür einen kostenlosen
Key unter [remove.bg/api](https://www.remove.bg/api) erstellen (Free-Tier: 50 Bilder/Monat) und
in der App unter **Einstellungen → Fotos freistellen** eintragen.

Der Key wird ausschließlich verschlüsselt im Schlüsselbund (iOS) bzw. Keystore (Android) des
Geräts gespeichert. Er steht bewusst **nicht** mehr in einer `.env`-Datei: `EXPO_PUBLIC_*`-Variablen
werden im Klartext in das App-Bundle geschrieben und ließen sich aus jeder weitergegebenen App
auslesen. Ohne Key funktioniert die App normal weiter und speichert das Originalfoto.

## Datenschutz & Sicherheit

- Alle Daten und Fotos bleiben auf dem Gerät. Es gibt kein Konto, kein Tracking, keine Cloud.
- Netzwerkzugriffe gibt es nur für die Wettervorhersage (Ortsname und Reisedaten an Open-Meteo)
  und — nur mit hinterlegtem Key — für das Freistellen (Foto an remove.bg). Alle Anfragen laufen
  über HTTPS mit Zeitlimit; Antworten werden geprüft, bevor sie verwendet oder gespeichert werden.
- Backup-Dateien werden beim Einlesen wie fremde Daten behandelt: Jeder Eintrag wird geprüft, es
  werden nur Fotos mit unverdächtigen Dateinamen entpackt, und bestehende Daten werden erst nach
  ausdrücklicher Bestätigung ersetzt. Der remove.bg-Key ist nie Teil eines Backups.
- Gespeicherte Daten werden beim Laden validiert. Beschädigte Daten führen nicht zum Absturz;
  die Rohdaten werden als Sicherung aufbewahrt, statt überschrieben zu werden.
- Fotos werden über Dateinamen statt absoluter Pfade referenziert, damit sie App-Updates
  überstehen. Gelöscht werden ausschließlich Dateien im eigenen Bilderordner.
- Shop-Links werden nur als `http(s)`-Adressen mit echtem Hostnamen akzeptiert und geöffnet.
- Für die Fotoauswahl wird die System-Auswahl genutzt — die App erhält keinen Zugriff auf die
  gesamte Mediathek. Die Mikrofon-Berechtigung ist deaktiviert.

`npm audit` meldet keine Funde. Dafür erzwingt der Block `overrides` in der `package.json` für
einige Test- und Build-Werkzeuge (Jest, `@expo/fingerprint`) bereits korrigierte Versionen von
`glob` und `minimatch`. Die betroffenen Pakete stecken nicht in der ausgelieferten App. Sobald
Jest und Expo die korrigierten Versionen selbst verlangen, kann der Block wieder entfernt werden
(`overrides` löschen, `npm install`, `npm audit` prüfen).

## Entwicklung

```bash
npm run typecheck   # TypeScript prüfen
npm test            # Unit-Tests (Jest)
npm run icons       # Icon-Daten neu erzeugen (nach Änderungen in scripts/generate-icons.mjs)
```

Die Tests decken Eingabe-Validierung, das Bereinigen und Umstellen gespeicherter Daten,
Speichern/Laden, Bild-Verweise, Backup und Wiederherstellen (auch mit präparierten Dateien),
Packlisten, eigene Arten, Reise- und Trage-Logik sowie den Outfit-Generator ab.

### Farben und Icons

- Farben stehen als Tokens in `src/theme.ts` (je ein Satz für hell und dunkel). Styles werden mit
  `makeStyles((theme) => …)` definiert und passen sich dem aktiven Farbschema an.
- Icons kommen über `<Icon name="…" />` aus `src/ui/Icon.tsx`. Die Formen stammen aus
  [Ionicons](https://ionic.io/ionicons) (MIT-Lizenz) und werden per `npm run icons` in
  `src/ui/icons/ionicons.generated.ts` übernommen; Symbole für Kleidungsarten ohne passendes
  Ionicon liegen in `src/ui/icons/custom.ts`. `@expo/vector-icons` wird bewusst nicht verwendet –
  das Paket ist laut Expo-Dokumentation abgekündigt.

## Lizenz

MIT — siehe [LICENSE](LICENSE). Die Icon-Formen stammen aus Ionicons (MIT License, © Ionic).
