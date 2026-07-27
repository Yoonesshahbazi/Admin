import { describe, expect, it } from 'vitest';
import {
  deriveFieldStatus,
  toAsciiDigits,
  validatePassword,
  validatePasswordMatch,
  validatePhone,
  validateRequired,
} from '../components/Field';

describe('Field utils', () => {
  it('toAsciiDigits converts Persian and Arabic digits', () => {
    expect(toAsciiDigits('۰۹۱۲۳۴۵۶۷۸۹')).toBe('09123456789');
    expect(toAsciiDigits('٠١٢')).toBe('012');
  });

  it('validatePhone accepts Iranian mobile numbers', () => {
    expect(validatePhone('09123456789')).toBe('');
    expect(validatePhone('۰۹۱۲۳۴۵۶۷۸۹')).toBe('');
    expect(validatePhone('123')).toMatch(/صحیح نیست/);
  });

  it('validateRequired rejects blank values', () => {
    expect(validateRequired('  ', 'الزامی')).toBe('الزامی');
    expect(validateRequired('Coremega')).toBe('');
  });

  it('validatePassword enforces minimum length', () => {
    expect(validatePassword('12345')).toMatch(/حداقل/);
    expect(validatePassword('123456')).toBe('');
  });

  it('validatePasswordMatch checks equality', () => {
    expect(validatePasswordMatch('abc', 'abd')).toMatch(/یکسان نیست/);
    expect(validatePasswordMatch('abc', 'abc')).toBe('');
  });

  it('deriveFieldStatus prioritizes explicit status then focus/error/success', () => {
    expect(deriveFieldStatus({ value: '', focused: false })).toBe('empty');
    expect(deriveFieldStatus({ value: 'x', focused: true })).toBe('filling');
    expect(deriveFieldStatus({ value: 'x', error: 'bad' })).toBe('error');
    expect(deriveFieldStatus({ value: 'x', success: true })).toBe('success');
  });
});
