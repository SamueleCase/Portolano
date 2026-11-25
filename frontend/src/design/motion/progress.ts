/** A share of 0–100, clamped. */
export function percent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/** `000%` to `100%`, always three figures. */
export function formatPercent(value: number): string {
  return `${String(Math.round(percent(value))).padStart(3, "0")}%`;
}
