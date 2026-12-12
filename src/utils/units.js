/**
 * Imperial ↔ metric helpers used by onboarding. The UI collects imperial
 * values; profiles also store metric so prompts and calculations have one unit.
 */
export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;

/** Feet + inches → whole centimetres, or '' if nothing was entered. */
export function feetInchesToCm(feet, inches) {
  const ft = parseFloat(feet) || 0;
  const inch = parseFloat(inches) || 0;
  if (ft <= 0 && inch <= 0) return '';
  return String(Math.round((ft * 12 + inch) * CM_PER_INCH));
}

/** Pounds → whole kilograms, or '' for empty / non-positive input. */
export function lbsToKg(lbsValue) {
  const lbs = parseFloat(lbsValue);
  if (!lbs || lbs <= 0) return '';
  return String(Math.round(lbs * KG_PER_LB));
}

/**
 * Parses a free-text height like 5'9", 5' 9, 5 9 or 5ft9in into
 * `{ feet, inches }` strings. Inches over 11 are rolled into feet.
 */
export function parseHeightInput(text) {
  const cleaned = (text || '').replace(/["”″]|in(ches)?\b/gi, '').trim();
  const match = cleaned.match(/^(\d+)\s*(?:'|’|ft|feet)?\s*(\d+)?$/i);
  if (!match) return { feet: '', inches: '' };
  let feet = parseInt(match[1], 10);
  let inches = match[2] ? parseInt(match[2], 10) : 0;
  feet += Math.floor(inches / 12);
  inches %= 12;
  return { feet: String(feet), inches: String(inches) };
}
