import { describe, expect, it } from 'vitest';
import { CONSULTANT_EMAIL, isConsultantEmail } from './checklistService';

describe('checklistService consultant helpers', () => {
  it('authorizes the configured consultant email regardless of case or whitespace', () => {
    expect(isConsultantEmail(CONSULTANT_EMAIL)).toBe(true);
    expect(isConsultantEmail('  FABIOEUFRAZIO20@GMAIL.COM  ')).toBe(true);
  });

  it('rejects non-consultant, empty, or nullish emails', () => {
    expect(isConsultantEmail('cliente@bar.com')).toBe(false);
    expect(isConsultantEmail('')).toBe(false);
    expect(isConsultantEmail(null)).toBe(false);
    expect(isConsultantEmail(undefined)).toBe(false);
  });
});
