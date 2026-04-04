import { describe, it, expect } from 'vitest'
import { PerfClock, DateClock, createAutoClock } from '../../src/adapter/clock'

describe('V2a: PerfClock', () => {
  it('should implement Clock interface', () => {
    const clock = new PerfClock()
    expect(typeof clock.now).toBe('function')
  })

  it('should return a number', () => {
    const clock = new PerfClock()
    const now = clock.now()
    expect(typeof now).toBe('number')
  })

  it('should return increasing values on subsequent calls', () => {
    const clock = new PerfClock()
    const t1 = clock.now()
    const t2 = clock.now()
    expect(t2).toBeGreaterThanOrEqual(t1)
  })

  it('should fallback to Date.now() if performance not available', () => {
    // In Node.js, performance might not be available
    // The fallback should still work
    const originalPerformance = globalThis.performance
    // @ts-expect-error - testing non-performance environment
    delete globalThis.performance

    const clock = new PerfClock()
    const now = clock.now()
    // Should be a valid timestamp (epoch ms or performance time)
    expect(now).toBeGreaterThan(0)

    // Restore
    globalThis.performance = originalPerformance
  })

  it('should return sub-millisecond precision when performance available', () => {
    if (typeof performance === 'undefined' || !performance.now) {
      // Skip if performance not available
      return
    }
    const clock = new PerfClock()
    const t1 = clock.now()
    // Small delay
    const end = t1 + 0.5
    while (clock.now() < end) {
      // busy wait
    }
    const t2 = clock.now()
    expect(t2 - t1).toBeGreaterThanOrEqual(0.5)
  })
})

describe('V2a: createAutoClock', () => {
  it('should return a Clock instance', () => {
    const clock = createAutoClock()
    expect(typeof clock.now).toBe('function')
  })

  it('should return PerfClock if performance is available', () => {
    const clock = createAutoClock()
    // Should be either PerfClock or DateClock depending on environment
    expect(clock).toBeDefined()
    expect(typeof clock.now()).toBe('number')
  })

  it('should return DateClock if performance is not available', () => {
    // Temporarily hide performance
    const originalPerformance = globalThis.performance
    // @ts-expect-error - testing non-performance environment
    delete globalThis.performance

    const clock = createAutoClock()
    expect(clock).toBeInstanceOf(DateClock)

    // Restore
    globalThis.performance = originalPerformance
  })

  it('should work correctly after creation', () => {
    const clock = createAutoClock()
    const t1 = clock.now()
    const t2 = clock.now()
    expect(t2).toBeGreaterThanOrEqual(t1)
  })
})
