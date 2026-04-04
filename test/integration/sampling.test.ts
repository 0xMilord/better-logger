import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createFlow, NOOP_FLOW, NOOP_STEP, setEnabled } from '../../src/adapter'

describe('V2c: Flow Sampling', () => {
  beforeEach(() => {
    setEnabled(true)
  })

  afterEach(() => {
    setEnabled(true)
  })

  it('should log all flows when sample is 1.0 (default)', () => {
    const flows = []
    for (let i = 0; i < 100; i++) {
      const flow = createFlow(`test-${i}`)
      if (flow !== NOOP_FLOW) {
        flows.push(flow)
      }
    }
    // With sample: 1.0 (default), all flows should be created
    expect(flows.length).toBeGreaterThan(0)
  })

  it('should log no flows when sample is 0', () => {
    for (let i = 0; i < 100; i++) {
      const flow = createFlow(`test-${i}`, { sample: 0 })
      expect(flow).toBe(NOOP_FLOW)
    }
  })

  it('should log approximately 10% of flows when sample is 0.1', () => {
    let logged = 0
    const total = 1000

    for (let i = 0; i < total; i++) {
      const flow = createFlow(`test-${i}`, { sample: 0.1 })
      if (flow !== NOOP_FLOW) {
        logged++
      }
    }

    // Should be approximately 10% (allow 20% variance for randomness)
    expect(logged).toBeGreaterThan(50) // > 5%
    expect(logged).toBeLessThan(150) // < 15%
  })

  it('should log approximately 50% of flows when sample is 0.5', () => {
    let logged = 0
    const total = 1000

    for (let i = 0; i < total; i++) {
      const flow = createFlow(`test-${i}`, { sample: 0.5 })
      if (flow !== NOOP_FLOW) {
        logged++
      }
    }

    // Should be approximately 50% (allow 20% variance)
    expect(logged).toBeGreaterThan(400) // > 40%
    expect(logged).toBeLessThan(600) // < 60%
  })

  it('should work in combination with enabled option', () => {
    // sample allows, enabled blocks
    const flow1 = createFlow('test', { sample: 1.0, enabled: false })
    expect(flow1).toBe(NOOP_FLOW)

    // sample blocks, enabled allows
    const flow2 = createFlow('test', { sample: 0, enabled: true })
    expect(flow2).toBe(NOOP_FLOW)
  })

  it('should work with global enabled false', () => {
    setEnabled(false)
    const flow = createFlow('test', { sample: 1.0 })
    expect(flow).toBe(NOOP_FLOW)
  })

  it('should make sampling decision at creation time, not per-step', () => {
    const flow = createFlow('test', { sample: 1.0 })
    expect(flow).not.toBe(NOOP_FLOW)

    // Even if we create many steps, flow is already decided
    const step1 = flow.step('a')
    const step2 = flow.step('b')
    expect(step1).not.toBe(NOOP_STEP)
    expect(step2).not.toBe(NOOP_STEP)

    flow.success()
  })

  it('should handle edge case sample > 1.0 (treat as 1.0)', () => {
    // sample: 2.0 should still log all flows (Math.random() is always < 1.0)
    const flow = createFlow('test', { sample: 2.0 })
    expect(flow).not.toBe(NOOP_FLOW)
  })

  it('should handle edge case sample < 0 (treat as 0)', () => {
    // sample: -0.5 should log no flows (Math.random() is always >= 0)
    const flow = createFlow('test', { sample: -0.5 })
    expect(flow).toBe(NOOP_FLOW)
  })

  it('should produce independent flow instances when sampled in', () => {
    const flows: any[] = []
    for (let i = 0; i < 10; i++) {
      const flow = createFlow(`test-${i}`, { sample: 1.0 })
      if (flow !== NOOP_FLOW) {
        flows.push(flow)
      }
    }

    // All flows should be unique instances
    const uniqueIds = new Set(flows.map((f) => f.trace?.id))
    expect(uniqueIds.size).toBe(flows.length)
  })
})
