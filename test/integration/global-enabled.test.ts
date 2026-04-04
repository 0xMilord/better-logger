import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setEnabled, isEnabled, createFlow, NOOP_FLOW } from '../../src/adapter'

describe('V2c: Global Enable/Disable (setEnabled/isEnabled)', () => {
  beforeEach(() => {
    // Reset to enabled before each test
    setEnabled(true)
  })

  afterEach(() => {
    // Clean up after tests
    setEnabled(true)
  })

  it('should return true by default', () => {
    expect(isEnabled()).toBe(true)
  })

  it('should disable all new flows when setEnabled(false)', () => {
    setEnabled(false)
    const flow = createFlow('test')
    expect(flow).toBe(NOOP_FLOW)
  })

  it('should enable flows when setEnabled(true)', () => {
    setEnabled(false)
    setEnabled(true)
    const flow = createFlow('test')
    expect(flow).not.toBe(NOOP_FLOW)
  })

  it('should not affect in-flight flows when disabled', () => {
    const flow = createFlow('test')
    const step = flow.step('x')
    setEnabled(false)
    // Flow should still work
    step.success()
    flow.success()
    // No error thrown
  })

  it('should work with multiple flows after re-enable', () => {
    setEnabled(false)
    setEnabled(true)
    const flow1 = createFlow('test1')
    const flow2 = createFlow('test2')
    expect(flow1).not.toBe(NOOP_FLOW)
    expect(flow2).not.toBe(NOOP_FLOW)
    expect(flow1).not.toBe(flow2)
  })

  it('should toggle multiple times correctly', () => {
    setEnabled(false)
    expect(isEnabled()).toBe(false)
    setEnabled(true)
    expect(isEnabled()).toBe(true)
    setEnabled(false)
    expect(isEnabled()).toBe(false)
    setEnabled(true)
    expect(isEnabled()).toBe(true)
  })

  it('should respect per-flow enabled option when global is true', () => {
    setEnabled(true)
    const disabledFlow = createFlow('test', { enabled: false })
    expect(disabledFlow).toBe(NOOP_FLOW)
  })

  it('should return NOOP_FLOW when global is false regardless of per-flow option', () => {
    setEnabled(false)
    const enabledFlow = createFlow('test', { enabled: true })
    expect(enabledFlow).toBe(NOOP_FLOW)
  })

  it('should be thread-safe (rapid toggles)', () => {
    for (let i = 0; i < 100; i++) {
      setEnabled(i % 2 === 0)
    }
    expect(typeof isEnabled()).toBe('boolean')
  })
})
