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
