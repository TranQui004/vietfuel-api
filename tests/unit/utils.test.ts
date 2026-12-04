import { describe, expect, it } from 'vitest';
import {
  deduplicatePrices,
  formatDateDisplay,
  getVietnamTodayISO,
  normalizeFuelName,
  normalizePriceDate,
  parsePrice,
  pickMostLikelyPriceDate,
  toISODate,
} from '../../src/scrapers/utils.js';

describe('scrapers/utils', () => {
  describe('parsePrice', () => {
    it('parses formatted VND strings and numbers', () => {
      expect(parsePrice('24.730')).toBe(24730);
      expect(parsePrice('24,730 đ')).toBe(24730);
      expect(parsePrice(' 19 850 VND ')).toBe(19850);
      expect(parsePrice(21450)).toBe(21450);
    });

    it('rejects invalid or sub-1000 values', () => {
      expect(parsePrice('')).toBeNull();
      expect(parsePrice(null)).toBeNull();
      expect(parsePrice('999')).toBeNull();
      expect(parsePrice('N/A')).toBeNull();
      expect(parsePrice(500)).toBeNull();
    });
  });

  describe('toISODate', () => {
    it('converts ISO and Vietnamese date formats', () => {
      expect(toISODate('2026-05-15')).toBe('2026-05-15');
      expect(toISODate('15/05/2026')).toBe('2026-05-15');
      expect(toISODate('5-4-2026')).toBe('2026-04-05');
      expect(toISODate('02.07.2026')).toBe('2026-07-02');
    });

    it('rejects impossible calendar dates', () => {
      expect(toISODate('31/02/2026')).toBeNull();
      expect(toISODate('2026-13-01')).toBeNull();
      expect(toISODate('not-a-date')).toBeNull();
    });
  });

  describe('Vietnam UTC+7 timezone handling', () => {
    it('computes Vietnam date correctly between 00:00 and 07:00 VN time', () => {
      // 2026-05-15T18:30:00Z is 2026-05-16 01:30:00 in Vietnam (UTC+7)
      const utcNight = new Date('2026-05-15T18:30:00.000Z');
      expect(getVietnamTodayISO(utcNight)).toBe('2026-05-16');

      // Today in VN must NOT be rejected as a future date!
      expect(normalizePriceDate('16/05/2026', { now: utcNight })).toBe('2026-05-16');
      // Tomorrow in VN MUST be rejected
      expect(normalizePriceDate('17/05/2026', { now: utcNight })).toBeNull();
    });

    it('accepts holiday gaps up to 35 days and rejects overly stale dates', () => {
      const now = new Date('2026-05-20T05:00:00.000Z'); // 2026-05-20 VN
      expect(normalizePriceDate('2026-05-01', { now })).toBe('2026-05-01'); // 19 days ago (Tet gap)
      expect(normalizePriceDate('2026-04-01', { now })).toBeNull(); // 49 days ago
    });

    it('picks the most recent valid date candidate', () => {
      const now = new Date('2026-05-20T05:00:00.000Z');
      const picked = pickMostLikelyPriceDate(
        ['01/01/2021', '10/05/2026', '18/05/2026', '25/05/2026'],
        { now }
      );
      expect(picked).toBe('2026-05-18');
    });
  });

  describe('normalizeFuelName & helpers', () => {
    it('normalizes synonymous Vietnamese fuel names consistently', () => {
      expect(normalizeFuelName('Xăng sinh học E5 RON 92 mức 2')).toBe('xăng e5 ron 92-ii');
      expect(normalizeFuelName('Xăng không chì RON 95-3')).toBe('xăng ron 95-iii');
      expect(normalizeFuelName('Dầu điêzen 0.05S-II')).toBe('do 0,05s-ii');
      expect(normalizeFuelName('Dầu DO 0.001S-V')).toBe('do 0,001s-v');
    });

    it('deduplicates prices keeping first occurrence', () => {
      const result = deduplicatePrices([
        { name: 'Xăng RON 95-III', price: 21000 },
        { name: ' xăng ron 95-iii ', price: 22000 },
        { name: 'DO 0,05S-II', price: 19000 },
      ]);
      expect(result).toHaveLength(2);
      expect(result[0]?.price).toBe(21000);
    });

    it('formats ISO date to DD/MM/YYYY', () => {
      expect(formatDateDisplay('2026-05-15')).toBe('15/05/2026');
      expect(formatDateDisplay(null)).toBeNull();
    });
  });
});
