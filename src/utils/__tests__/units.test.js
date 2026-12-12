import { feetInchesToCm, lbsToKg, parseHeightInput } from '../units';

describe('feetInchesToCm', () => {
  it('converts feet and inches to whole centimetres', () => {
    expect(feetInchesToCm('5', '9')).toBe('175');
    expect(feetInchesToCm(6, 0)).toBe('183');
  });

  it('treats missing inches as zero', () => {
    expect(feetInchesToCm('5', '')).toBe('152');
  });

  it('returns empty string when nothing was entered', () => {
    expect(feetInchesToCm('', '')).toBe('');
    expect(feetInchesToCm('abc', undefined)).toBe('');
  });
});

describe('lbsToKg', () => {
  it('converts pounds to whole kilograms', () => {
    expect(lbsToKg('180')).toBe('82');
    expect(lbsToKg(100)).toBe('45');
  });

  it('rejects empty, zero and negative values', () => {
    expect(lbsToKg('')).toBe('');
    expect(lbsToKg('0')).toBe('');
    expect(lbsToKg('-5')).toBe('');
  });
});

describe('parseHeightInput', () => {
  it.each([
    [`5'9"`, { feet: '5', inches: '9' }],
    [`5' 9`, { feet: '5', inches: '9' }],
    ['5 9', { feet: '5', inches: '9' }],
    ['5ft9in', { feet: '5', inches: '9' }],
    ['6 ft 1 inches', { feet: '6', inches: '1' }],
    [`5'`, { feet: '5', inches: '0' }],
    ['6', { feet: '6', inches: '0' }],
  ])('parses %s', (input, expected) => {
    expect(parseHeightInput(input)).toEqual(expected);
  });

  it('rolls 12+ inches over into feet', () => {
    expect(parseHeightInput('5 14')).toEqual({ feet: '6', inches: '2' });
  });

  it('returns empty values for unparseable input', () => {
    expect(parseHeightInput('')).toEqual({ feet: '', inches: '' });
    expect(parseHeightInput('tall')).toEqual({ feet: '', inches: '' });
    expect(parseHeightInput(undefined)).toEqual({ feet: '', inches: '' });
  });
});
