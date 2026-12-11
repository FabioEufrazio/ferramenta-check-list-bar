import { describe, expect, it } from 'vitest';
import {
  BLANK_DATE_PLACEHOLDER,
  BLANK_RESPONSIBLE_PLACEHOLDER,
  formatDateBR,
  formatResponsibleDisplay,
  getTodayISO,
} from './dateUtils';

describe('dateUtils', () => {
  it('formats valid ISO dates to Brazilian DD/MM/AAAA format', () => {
    expect(formatDateBR('2026-12-10')).toBe('10/12/2026');
    expect(formatDateBR('2025-01-05')).toBe('05/01/2025');
  });

  it('returns blank placeholder for empty, null, undefined, or malformed dates', () => {
    expect(formatDateBR('')).toBe(BLANK_DATE_PLACEHOLDER);
    expect(formatDateBR('   ')).toBe(BLANK_DATE_PLACEHOLDER);
    expect(formatDateBR(null)).toBe(BLANK_DATE_PLACEHOLDER);
    expect(formatDateBR(undefined)).toBe(BLANK_DATE_PLACEHOLDER);
    expect(formatDateBR('10/12/2026')).toBe(BLANK_DATE_PLACEHOLDER);
  });

  it('formats responsible display and falls back to underline placeholder when empty', () => {
    expect(formatResponsibleDisplay('  Raul Silva  ')).toBe('Raul Silva');
    expect(formatResponsibleDisplay('')).toBe(BLANK_RESPONSIBLE_PLACEHOLDER);
    expect(formatResponsibleDisplay('   ')).toBe(BLANK_RESPONSIBLE_PLACEHOLDER);
    expect(formatResponsibleDisplay(null)).toBe(BLANK_RESPONSIBLE_PLACEHOLDER);
  });

  it('returns today in valid YYYY-MM-DD format', () => {
    const today = getTodayISO();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
