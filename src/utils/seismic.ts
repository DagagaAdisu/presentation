export const G0 = 9.80665; // m/s^2

/**
 * Exact empirical estimate from PDF Section 6.3:
 * PGA(M) = 0.015 * 10^(0.5 * (M - 4)), clipped to [0.005, 1.2] g.
 */
export function computePgaFromMagnitude(magnitude: number): number {
  const raw = 0.015 * Math.pow(10, 0.5 * (magnitude - 4));
  return Math.min(1.2, Math.max(0.005, raw));
}

/**
 * Exact Worden et al. formula from PDF Section 2.4:
 * MMI = 3.66 * log10(PGA_cm/s^2) - 1.66, clipped to [1, 12].
 */
export function computeMmiFromPgaG(pgaG: number): number {
  const safeG = Math.max(0.0002, pgaG);
  const pgaCmS2 = safeG * G0 * 100; // 1 g = 980.665 cm/s^2
  const raw = 3.66 * Math.log10(pgaCmS2) - 1.66;
  return Math.min(12, Math.max(1, raw));
}

const ROMAN_MAP = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

export function toRoman(level: number): string {
  const idx = Math.min(11, Math.max(0, Math.round(level) - 1));
  return ROMAN_MAP[idx];
}

export interface MmiInfo {
  level: number;
  roman: string;
  label: string;
  alertText: string;
  severity: 'low' | 'moderate' | 'strong' | 'severe';
}

/**
 * Exact notification precaution messages from PDF Section 4.3.
 */
export function getMmiInfo(mmiFloat: number): MmiInfo {
  const level = Math.min(12, Math.max(1, Math.round(mmiFloat)));
  const roman = toRoman(level);

  if (level < 4) {
    return {
      level,
      roman,
      label: level <= 2 ? 'Weak' : 'Light',
      alertText: 'Drop, Cover, Hold On. Shaking is weak but stay alert.',
      severity: 'low',
    };
  }
  if (level <= 5) {
    return {
      level,
      roman,
      label: 'Moderate',
      alertText: 'Light shaking — avoid windows.',
      severity: 'moderate',
    };
  }
  if (level <= 7) {
    return {
      level,
      roman,
      label: 'Strong',
      alertText: 'Strong shaking — stay away from glass and heavy objects.',
      severity: 'strong',
    };
  }
  return {
    level,
    roman,
    label: level >= 10 ? 'Extreme' : 'Very strong',
    alertText: 'Very strong — protect your head; expect damage nearby.',
    severity: 'severe',
  };
}

export interface DamageInfo {
  cls: string;
  effect: string;
}

/**
 * Exact qualitative damage table from PDF Section 6.6.
 */
export function getDamageInfo(magnitude: number): DamageInfo {
  if (magnitude < 2.0) return { cls: 'Micro', effect: 'Not felt; seismograph only' };
  if (magnitude < 3.0) return { cls: 'Minor', effect: 'Rarely felt' };
  if (magnitude < 4.0) return { cls: 'Minor', effect: 'Felt near epicenter; rarely damage' };
  if (magnitude < 5.0) return { cls: 'Light', effect: 'Indoor sway; minor damage' };
  if (magnitude < 6.0) return { cls: 'Moderate', effect: 'Poorly built structures damaged' };
  if (magnitude < 7.0) return { cls: 'Strong', effect: 'Severe damage to weak buildings' };
  if (magnitude < 8.0) return { cls: 'Major', effect: 'Widespread damage; ground cracks' };
  return { cls: 'Great', effect: 'Catastrophic regional devastation' };
}

/**
 * Exact Gaussian-enveloped synthetic waveform formula from PDF Section 6.4:
 * a(t) = PGA* * exp(-(t - mu)^2 / (2 * sigma^2)) * sin(2*pi*f0*t) + noise(t)
 * where mu = 0.4 * T and sigma = 0.25 * T.
 */
export function synthesizeSeismicSample(
  tSec: number,
  durationSec: number,
  pgaG: number,
  frequencyHz: number,
  noiseSeed = 0
): number {
  const T = Math.max(1, durationSec);
  if (tSec < 0 || tSec > T) return 0;
  const mu = 0.4 * T;
  const sigma = 0.25 * T;
  const envelope = Math.exp(-Math.pow(tSec - mu, 2) / (2 * sigma * sigma));
  const carrier =
    Math.sin(2 * Math.PI * frequencyHz * tSec) * 0.8 +
    Math.sin(2 * Math.PI * (frequencyHz * 1.93) * tSec + 0.7) * 0.2;
  const noise = Math.sin(tSec * 47.3 + noiseSeed) * 0.03 * pgaG;
  return pgaG * envelope * carrier + noise;
}
