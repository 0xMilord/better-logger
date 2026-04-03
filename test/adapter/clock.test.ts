import { describe, it, expect } from 'vitest'
import { DateClock } from '../../src/adapter/clock'

describe('DateClock', () => {
  const clock = new DateClock()

  it('should return current timestamp', () => {
    const before = Date.now()
    const now = clock.now()
    const after = Date.now()

    expect(now).toBeGreaterThanOrEqual(before)
    expect(now).toBeLessThanOrEqual(after)
  })

  it('should return a number', () => {
    expect(typeof clock.now()).toBe('number')
  })
})
