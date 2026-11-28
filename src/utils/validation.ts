/** Obergrenzen für Freitext-Eingaben – schützt Speicher und Layout vor Ausreißern. */
export const LIMITS = {
  name: 60,
  size: 20,
  city: 80,
  link: 2000,
  apiKey: 200,
  price: 999_999.99,
};

export const PRICE_ERROR = 'Bitte einen gültigen Preis eingeben, z. B. 49,99';
export const LINK_ERROR = 'Bitte eine gültige Web-Adresse eingeben, z. B. https://shop.de/artikel';

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

/** Entfernt Steuerzeichen, trimmt und kürzt einen Freitext. */
export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS, ' ').trim().slice(0, maxLength);
}

/**
 * Liest einen Preis in deutscher oder englischer Schreibweise
 * ("49,99", "49.99", "1.299,00", "1,299.00", "1 299 €").
 * Gibt `undefined` für leere Eingaben und `null` für ungültige Eingaben zurück.
 */
export function parsePrice(input: string): number | undefined | null {
  let text = input.replace(/[\s€]/g, '');
  if (!text) return undefined;
  if (!/^\d[\d.,]*$/.test(text)) return null;

  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    // Das letzte Trennzeichen ist das Dezimaltrennzeichen, das andere gruppiert Tausender.
    const decimal = lastComma > lastDot ? ',' : '.';
    const group = decimal === ',' ? '.' : ',';
    text = text.split(group).join('').replace(decimal, '.');
  } else if (lastComma !== -1 || lastDot !== -1) {
    const separator = lastComma !== -1 ? ',' : '.';
    const parts = text.split(separator);
    // "1.299" ist ein Tausenderpunkt, "0,105" oder "49,9" dagegen ein Dezimaltrennzeichen.
    const isGrouping =
      parts.length > 2 || (parts[1].length === 3 && /^[1-9]\d{0,2}$/.test(parts[0]));
    text = isGrouping ? parts.join('') : parts.join('.');
  }

  const value = Number(text);
  if (!Number.isFinite(value) || value < 0 || value > LIMITS.price) return null;
  return Math.round(value * 100) / 100;
}

export function formatPrice(price: number): string {
  const [whole, fraction] = price.toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped},${fraction} €`;
}

/** Für Eingabefelder: "49,99" statt "49.99", ohne Währungszeichen. */
export function formatPriceInput(price: number | undefined): string {
  if (price === undefined) return '';
  return price.toFixed(2).replace('.', ',');
}

const HOSTNAME = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

/**
 * Prüft und normalisiert einen Shop-Link. Erlaubt sind ausschließlich http(s)-Adressen mit
 * echtem Hostnamen und ohne eingebettete Zugangsdaten – damit lassen sich über gespeicherte
 * Links keine anderen Apps (tel:, intent:, file: …) ansteuern und keine
 * "vertrauter-name@boese-seite"-Tricks unterbringen.
 * Gibt `undefined` für leere Eingaben und `null` für ungültige Links zurück.
 */
export function normalizeShopUrl(input: string): string | undefined | null {
  const text = input.trim();
  if (!text) return undefined;
  if (text.length > LIMITS.link || /[\s\u0000-\u001F\u007F"<>\\^`{|}]/.test(text)) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/:]+:\d+(\/|$)/.test(text);
  if (hasScheme && !/^https?:\/\//i.test(text)) return null;
  const withScheme = hasScheme ? text : `https://${text}`;

  const match = /^(https?):\/\/([^/?#]+)(.*)$/i.exec(withScheme);
  if (!match) return null;
  const [, scheme, authority, rest] = match;
  if (authority.includes('@')) return null;
  const [host, port, ...extra] = authority.split(':');
  if (extra.length > 0 || !HOSTNAME.test(host)) return null;
  if (port !== undefined && !/^\d{1,5}$/.test(port)) return null;

  const normalizedAuthority = host.toLowerCase() + (port !== undefined ? `:${port}` : '');
  return `${scheme.toLowerCase()}://${normalizedAuthority}${rest}`;
}

/** Hostname eines bereits normalisierten Links – für Bestätigungsdialoge. */
export function getUrlHost(url: string): string {
  const match = /^https?:\/\/([^/?#:]+)/i.exec(url);
  return match ? match[1] : url;
}

export function isISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  );
}
