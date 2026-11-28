import type { CareSymbolKind } from '../ui/CareSymbol';

export interface CareSymbolDef {
  kind: CareSymbolKind;
  title: string;
  description: string;
}

export const CARE_SYMBOL_GROUPS: { title: string; symbols: CareSymbolDef[] }[] = [
  {
    title: 'Waschen',
    symbols: [
      {
        kind: 'wash',
        title: 'Waschzuber mit Zahl',
        description: 'Maximale Waschtemperatur in °C (z. B. „30“ = höchstens 30 Grad waschen).',
      },
      {
        kind: 'washHand',
        title: 'Waschzuber mit Hand',
        description: 'Nur Handwäsche, nicht in die Waschmaschine.',
      },
      {
        kind: 'washNo',
        title: 'Waschzuber mit Kreuz',
        description: 'Nicht waschbar – weder Maschine noch Hand.',
      },
    ],
  },
  {
    title: 'Bleichen',
    symbols: [
      {
        kind: 'bleach',
        title: 'Leeres Dreieck',
        description: 'Bleichen ist erlaubt.',
      },
      {
        kind: 'bleachNo',
        title: 'Dreieck mit Kreuz',
        description: 'Nicht bleichen.',
      },
    ],
  },
  {
    title: 'Trockner',
    symbols: [
      {
        kind: 'tumble',
        title: 'Quadrat mit Kreis',
        description:
          'Für den Wäschetrockner geeignet (Punkte im Kreis = niedrige/hohe Temperatur).',
      },
      {
        kind: 'tumbleNo',
        title: 'Quadrat mit Kreuz',
        description: 'Nicht für den Trockner geeignet – lufttrocknen lassen.',
      },
    ],
  },
  {
    title: 'Bügeln',
    symbols: [
      {
        kind: 'iron1',
        title: 'Bügeleisen, 1 Punkt',
        description: 'Niedrige Temperatur bügeln (z. B. Kunstfaser).',
      },
      {
        kind: 'iron2',
        title: 'Bügeleisen, 2 Punkte',
        description: 'Mittlere Temperatur bügeln (z. B. Wolle, Polyester).',
      },
      {
        kind: 'iron3',
        title: 'Bügeleisen, 3 Punkte',
        description: 'Hohe Temperatur bügeln (z. B. Baumwolle, Leinen).',
      },
      {
        kind: 'ironNo',
        title: 'Bügeleisen mit Kreuz',
        description: 'Nicht bügeln.',
      },
    ],
  },
  {
    title: 'Chemische Reinigung',
    symbols: [
      {
        kind: 'dryClean',
        title: 'Kreis',
        description: 'Nur chemische Reinigung – nicht zu Hause waschen.',
      },
      {
        kind: 'dryCleanNo',
        title: 'Kreis mit Kreuz',
        description: 'Keine chemische Reinigung möglich.',
      },
    ],
  },
];
