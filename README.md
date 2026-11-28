# Smardrobes 👗

Ein digitaler Kleiderschrank als Expo-/React-Native-App. Kleidungsstücke fotografieren,
Outfits zusammenstellen, Wäsche und Reisegepäck im Blick behalten — alles lokal auf dem Gerät,
ohne Account und ohne Cloud-Backend.

## Features

- **Kleiderschrank** — Kleidungsstücke mit Foto, Kategorie, Unterkategorie, Farben, Größe und Stil-Tags anlegen. Suche, Sortierung (neueste / meistgetragen / lange nicht getragen) und Filter-Modal.
- **Outfits** — regelbasierter Outfit-Generator, der Wetter von morgen, Farben, Kategorien und Stil-Konflikte berücksichtigt. Outfits lassen sich auch von Hand zusammenstellen.
- **Wäsche** 🧺 — Teile per Linkswisch in den Wäschekorb legen. Ampelsystem zeigt anhand kategoriespezifischer Schwellwerte, was gewaschen werden sollte. Dazu eine Referenzseite, die die Pflegesymbole erklärt.
- **Urlaub** 🧳 — Reisen mit Zeitraum und Ziel anlegen, inklusive Wettervorhersage (Open-Meteo) und automatischem Packlisten-Vorschlag.
- **Wunschliste** 💖 — Wunsch-Kleidungsstücke mit Foto, Preis und Shop-Link sammeln und beim Kauf direkt in den Kleiderschrank übernehmen.
- **Statistik** 📊 — meistgetragene Outfits und Lieblingsstücke, filterbar nach Jahr und Jahreszeit.
- **Erinnerungen** — lokale Benachrichtigungen, wenn der Wäschekorb voll ist oder eine Reise bevorsteht.

## Tech-Stack

- [Expo](https://expo.dev) SDK 57 · React Native 0.86 · TypeScript
- `expo-router` für die Navigation (Tabs + Modals)
- `AsyncStorage` für Daten, `expo-file-system` für Fotos — bewusst rein lokal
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

### Optional: Hintergrund-Entfernung bei Fotos

Die App kann den Hintergrund von Kleidungsfotos automatisch entfernen. Dafür einen kostenlosen
Key unter [remove.bg/api](https://www.remove.bg/api) erstellen (Free-Tier: 50 Bilder/Monat),
die Datei `.env.example` nach `.env` kopieren und den Key eintragen:

```
EXPO_PUBLIC_REMOVEBG_API_KEY=dein_key
```

Danach `npx expo start` neu starten — Metro liest Environment-Variablen nur beim Start.
Ohne Key funktioniert die App normal weiter und speichert einfach das Originalfoto.

## Lizenz

MIT — siehe [LICENSE](LICENSE).
