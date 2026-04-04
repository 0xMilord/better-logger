/** Contract for clock implementations */
export interface Clock {
  now(): number
}

/** Universal clock — Date.now() works everywhere */
export class DateClock implements Clock {
  now(): number {
    return Date.now()
  }
}

/** High-precision clock using performance.now() — V2 */
export class PerfClock implements Clock {
  now(): number {
    if (typeof performance !== 'undefined' && 'now' in performance) {
      return performance.now()
    }
    // Fallback to Date.now() if performance not available
    return Date.now()
  }
}

/**
 * Auto-detecting clock: uses PerfClock if available, falls back to DateClock.
 * V2 — recommended default for environments with performance API support.
 */
export function createAutoClock(): Clock {
  if (typeof performance !== 'undefined' && 'now' in performance) {
    return new PerfClock()
  }
  return new DateClock()
}
