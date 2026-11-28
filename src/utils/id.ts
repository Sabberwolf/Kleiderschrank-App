let counter = 0;

/**
 * Erzeugt eine lokal eindeutige ID. Der Zähler verhindert Kollisionen, wenn mehrere
 * Einträge in derselben Millisekunde angelegt werden. Nicht für Sicherheitszwecke gedacht.
 */
export function createId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now()}-${counter.toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
