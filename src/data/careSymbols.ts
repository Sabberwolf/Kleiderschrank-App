export interface CareSymbolDef {
  icon: string;
  title: string;
  description: string;
}

export const CARE_SYMBOL_GROUPS: { title: string; symbols: CareSymbolDef[] }[] = [
  {
    title: '🪣 Waschen',
    symbols: [
      {
        icon: '🪣 30/40/60/95',
        title: 'Waschzuber mit Zahl',
        description: 'Maximale Waschtemperatur in °C (z. B. „30" = höchstens 30 Grad waschen).',
      },
      {
        icon: '🪣 ✋',
        title: 'Waschzuber mit Hand',
        description: 'Nur Handwäsche, nicht in die Waschmaschine.',
      },
      {
        icon: '🪣 🚫',
        title: 'Waschzuber mit Kreuz',
        description: 'Nicht waschbar – weder Maschine noch Hand.',
      },
    ],
  },
  {
    title: '🔺 Bleichen',
    symbols: [
      {
        icon: '🔺',
        title: 'Leeres Dreieck',
        description: 'Bleichen ist erlaubt.',
      },
      {
        icon: '🔺 🚫',
        title: 'Dreieck mit Kreuz',
        description: 'Nicht bleichen.',
      },
    ],
  },
  {
    title: '⬜ Trockner',
    symbols: [
      {
        icon: '⬜ ⭕',
        title: 'Quadrat mit Kreis',
        description: 'Für den Wäschetrockner geeignet (Punkte im Kreis = niedrige/hohe Temperatur).',
      },
      {
        icon: '⬜ 🚫',
        title: 'Quadrat mit Kreuz',
        description: 'Nicht für den Trockner geeignet – lufttrocknen lassen.',
      },
    ],
  },
  {
    title: '♨️ Bügeln',
    symbols: [
      {
        icon: '♨️ •',
        title: 'Bügeleisen, 1 Punkt',
        description: 'Niedrige Temperatur bügeln (z. B. Kunstfaser).',
      },
      {
        icon: '♨️ ••',
        title: 'Bügeleisen, 2 Punkte',
        description: 'Mittlere Temperatur bügeln (z. B. Wolle, Polyester).',
      },
      {
        icon: '♨️ •••',
        title: 'Bügeleisen, 3 Punkte',
        description: 'Hohe Temperatur bügeln (z. B. Baumwolle, Leinen).',
      },
      {
        icon: '♨️ 🚫',
        title: 'Bügeleisen mit Kreuz',
        description: 'Nicht bügeln.',
      },
    ],
  },
  {
    title: '⭕ Chemische Reinigung',
    symbols: [
      {
        icon: '⭕',
        title: 'Kreis',
        description: 'Nur chemische Reinigung – nicht zu Hause waschen.',
      },
      {
        icon: '⭕ 🚫',
        title: 'Kreis mit Kreuz',
        description: 'Keine chemische Reinigung möglich.',
      },
    ],
  },
];
