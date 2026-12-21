export type Band = 'Excellent' | 'Good' | 'Fair' | 'Poor';

export function band(score: number | null | undefined): Band {
  const s = score ?? 0;
  if (s >= 80) return 'Excellent';
  if (s >= 60) return 'Good';
  if (s >= 40) return 'Fair';
  return 'Poor';
}

/** Dark teal (dead) -> lit amber (strong). Brighter room = stronger signal. */
export function scoreColor(score: number | null | undefined): string {
  if (score == null) return 'hsl(190 20% 70%)';
  const t = Math.max(0, Math.min(1, score / 100));
  const h = 192 - t * 151; // 192 -> 41
  const s = 55 + t * 41;
  const l = 14 + t * 46;
  return `hsl(${h.toFixed(0)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`;
}

export function scoreText(score: number | null | undefined): string {
  return (score ?? 0) >= 45 ? 'hsl(192 62% 11%)' : 'hsl(44 50% 94%)';
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function rsrpScore(dbm: number) { return clamp(((dbm + 125) / 45) * 100, 0, 100); }
export function sinrScore(db: number) { return clamp(((db + 5) / 30) * 100, 0, 100); }
export function speedScore(mbps: number) { return clamp((Math.log10(Math.max(mbps, 1)) / Math.log10(500)) * 100, 0, 100); }

export function draftScore(rsrp: number, sinr: number, dl: number) {
  const a = rsrpScore(rsrp), b = sinrScore(sinr), c = speedScore(dl);
  return { rsrp: a, sinr: b, speed: c, total: Math.round(a * 0.4 + b * 0.3 + c * 0.3) };
}
