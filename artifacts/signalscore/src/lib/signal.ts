export type Band = 'Excellent' | 'Good' | 'Fair' | 'Poor';

export function band(score: number | null | undefined): Band {
  const s = score ?? 0;
  if (s >= 80) return 'Excellent';
  if (s >= 60) return 'Good';
  if (s >= 40) return 'Fair';
  return 'Poor';
}

/** Autonomous Systems ramp: obsidian charcoal (dead) -> warm steel -> Autonomous Orange (strong). */
export function scoreColor(score: number | null | undefined): string {
  if (score == null) return 'hsl(220 10% 72%)';
  const t = Math.max(0, Math.min(1, score / 100));
  if (t < 0.4) {
    const k = t / 0.4;
    return `hsl(${Math.round(220 - k * 200)} ${Math.round(14 + k * 46)}% ${Math.round(16 + k * 18)}%)`;
  }
  const k = (t - 0.4) / 0.6;
  const h = 20 + k * 10; // 20 -> 30 (rich burnt orange -> bright Autonomous orange)
  const s = 68 + k * 27; // 68% -> 95%
  const l = 38 + k * 19; // 38% -> 57%
  return `hsl(${h.toFixed(0)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`;
}

export function scoreText(score: number | null | undefined): string {
  return (score ?? 0) >= 62 ? 'hsl(220 14% 7%)' : 'hsl(0 0% 98%)';
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function rsrpScore(dbm: number) { return clamp(((dbm + 125) / 45) * 100, 0, 100); }
export function sinrScore(db: number) { return clamp(((db + 5) / 30) * 100, 0, 100); }
export function speedScore(mbps: number) { return clamp((Math.log10(Math.max(mbps, 1)) / Math.log10(500)) * 100, 0, 100); }

export function draftScore(rsrp: number, sinr: number, dl: number) {
  const a = rsrpScore(rsrp), b = sinrScore(sinr), c = speedScore(dl);
  return { rsrp: a, sinr: b, speed: c, total: Math.round(a * 0.4 + b * 0.3 + c * 0.3) };
}
