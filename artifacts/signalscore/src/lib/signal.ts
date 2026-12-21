export type Band = 'Excellent' | 'Good' | 'Fair' | 'Poor';

export function band(score: number | null | undefined): Band {
  const s = score ?? 0;
  if (s >= 80) return 'Excellent';
  if (s >= 60) return 'Good';
  if (s >= 40) return 'Fair';
  return 'Poor';
}

/** Wireless-industry stoplight ramp: Red (<40 Poor) -> Yellow/Amber (40-59 Fair) -> Lime (60-79 Good) -> Emerald Green (80-100 Excellent). */
export function scoreColor(score: number | null | undefined): string {
  if (score == null) return 'hsl(220 10% 72%)';
  const s = clamp(score, 0, 100);
  if (s < 40) {
    // Deep crimson -> bright red
    const k = s / 40;
    return `hsl(${Math.round(0 + k * 6)} ${Math.round(72 + k * 8)}% ${Math.round(36 + k * 12)}%)`;
  }
  if (s < 60) {
    // Warm amber -> stoplight yellow
    const k = (s - 40) / 20;
    return `hsl(${Math.round(36 + k * 14)} 94% ${Math.round(52 + k * 3)}%)`;
  }
  if (s < 80) {
    // Stoplight yellow-green -> fresh lime
    const k = (s - 60) / 20;
    return `hsl(${Math.round(76 + k * 28)} ${Math.round(72 - k * 8)}% ${Math.round(48 - k * 5)}%)`;
  }
  // Rich emerald signal green (80-100)
  const k = (s - 80) / 20;
  return `hsl(${Math.round(142 + k * 6)} ${Math.round(70 + k * 6)}% ${Math.round(38 - k * 5)}%)`;
}

export function scoreText(score: number | null | undefined): string {
  if (score == null) return 'hsl(220 14% 7%)';
  if (score < 40 || score >= 80) return 'hsl(0 0% 99%)';
  return 'hsl(220 14% 7%)';
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function rsrpScore(dbm: number) { return clamp(((dbm + 125) / 45) * 100, 0, 100); }
export function sinrScore(db: number) { return clamp(((db + 5) / 30) * 100, 0, 100); }
export function speedScore(mbps: number) { return clamp((Math.log10(Math.max(mbps, 1)) / Math.log10(500)) * 100, 0, 100); }

export function draftScore(rsrp: number, sinr: number, dl: number) {
  const a = rsrpScore(rsrp), b = sinrScore(sinr), c = speedScore(dl);
  return { rsrp: a, sinr: b, speed: c, total: Math.round(a * 0.4 + b * 0.3 + c * 0.3) };
}
