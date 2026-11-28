import {
  cleanText,
  formatPrice,
  formatPriceInput,
  getUrlHost,
  isISODate,
  normalizeShopUrl,
  parsePrice,
} from '../utils/validation';

describe('parsePrice', () => {
  it('liest deutsche und englische Schreibweisen', () => {
    expect(parsePrice('49,99')).toBe(49.99);
    expect(parsePrice('49.99')).toBe(49.99);
    expect(parsePrice('1.299,00')).toBe(1299);
    expect(parsePrice('1,299.50')).toBe(1299.5);
    expect(parsePrice('1.299')).toBe(1299);
    expect(parsePrice('12 €')).toBe(12);
    expect(parsePrice('0')).toBe(0);
  });

  it('unterscheidet leere von ungültigen Eingaben', () => {
    expect(parsePrice('')).toBeUndefined();
    expect(parsePrice('   ')).toBeUndefined();
    expect(parsePrice('abc')).toBeNull();
    expect(parsePrice('-5')).toBeNull();
    expect(parsePrice('1e9')).toBeNull();
    expect(parsePrice('Infinity')).toBeNull();
    expect(parsePrice('99999999')).toBeNull();
    expect(parsePrice(',')).toBeNull();
  });

  it('rundet auf Cent', () => {
    expect(parsePrice('19,999')).toBe(19999);
    expect(parsePrice('19,9')).toBe(19.9);
    expect(parsePrice('0,105')).toBe(0.11);
    expect(parsePrice('1.234.567')).toBeNull();
    expect(parsePrice('123.456,78')).toBe(123456.78);
  });
});

describe('formatPrice', () => {
  it('formatiert mit Komma und Tausenderpunkt', () => {
    expect(formatPrice(49.9)).toBe('49,90 €');
    expect(formatPrice(1299)).toBe('1.299,00 €');
    expect(formatPriceInput(49.9)).toBe('49,90');
    expect(formatPriceInput(undefined)).toBe('');
  });
});

describe('normalizeShopUrl', () => {
  it('ergänzt https und normalisiert den Host', () => {
    expect(normalizeShopUrl('zara.com/de/jacke')).toBe('https://zara.com/de/jacke');
    expect(normalizeShopUrl('  HTTPS://Shop.Example.DE/a?b=1#c ')).toBe(
      'https://shop.example.de/a?b=1#c'
    );
    expect(normalizeShopUrl('http://shop.de:8080/x')).toBe('http://shop.de:8080/x');
    expect(normalizeShopUrl('shop.de:8080/x')).toBe('https://shop.de:8080/x');
    expect(normalizeShopUrl('')).toBeUndefined();
  });

  it('lehnt gefährliche oder kaputte Adressen ab', () => {
    for (const bad of [
      'javascript:alert(1)',
      'tel:+4912345',
      'intent://scan/#Intent;scheme=zxing;end',
      'file:///etc/passwd',
      'smardrobes://settings',
      'data:text/html,<script>1</script>',
      'https://vertraut.de@boese.example/login',
      'https://user:pw@shop.de',
      'https://localhost/x',
      'https://192.168.0.1/x',
      'https://shop.de/a b',
      'https://shop.de/\nSet-Cookie',
      'nur text',
      'https://',
      'https://shop.de:99999999/',
    ]) {
      expect(normalizeShopUrl(bad)).toBeNull();
    }
  });

  it('liefert den Host für Anzeigezwecke', () => {
    expect(getUrlHost('https://shop.example.de/a/b?c')).toBe('shop.example.de');
  });
});

describe('cleanText', () => {
  it('trimmt, kürzt und entfernt Steuerzeichen', () => {
    expect(cleanText('  Hallo\nWelt\u0000 ', 20)).toBe('Hallo Welt');
    expect(cleanText('abcdef', 3)).toBe('abc');
    expect(cleanText(42, 10)).toBe('');
    expect(cleanText(undefined, 10)).toBe('');
  });
});

describe('isISODate', () => {
  it('akzeptiert nur echte Kalendertage', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2024-02-29')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('2026-13-01')).toBe(false);
    expect(isISODate('2026-1-1')).toBe(false);
    expect(isISODate('2026-01-01&x=1')).toBe(false);
    expect(isISODate(20260101)).toBe(false);
  });
});
