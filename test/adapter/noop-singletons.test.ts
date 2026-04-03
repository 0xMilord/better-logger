import { describe, it, expect } from 'vitest'
import { NOOP_FLOW, NOOP_STEP } from '../../src/adapter/noop-singletons'

describe('NoOp Singletons', () => {
  it('should return same NOOP_STEP reference', () => {
    const a = NOOP_STEP
    const b = NOOP_STEP
    expect(a).toBe(b)
  })

  it('should return same NOOP_FLOW reference', () => {
    const a = NOOP_FLOW
    const b = NOOP_FLOW
    expect(a).toBe(b)
  })

  it('should have no-op methods that do not throw', () => {
    expect(() => NOOP_STEP.success()).not.toThrow()
    expect(() => NOOP_STEP.fail('err')).not.toThrow()
    expect(() => NOOP_FLOW.step('x')).not.toThrow()
    expect(() => NOOP_FLOW.child('y')).not.toThrow()
    expect(() => NOOP_FLOW.tag('z')).not.toThrow()
    expect(() => NOOP_FLOW.tags()).not.toThrow()
    expect(() => NOOP_FLOW.setContext({})).not.toThrow()
    expect(() => NOOP_FLOW.getContext()).not.toThrow()
    expect(() => NOOP_FLOW.success()).not.toThrow()
    expect(() => NOOP_FLOW.fail('err')).not.toThrow()
  })

  it('should return NOOP_STEP from step() and NOOP_FLOW from child()', () => {
    expect(NOOP_FLOW.step('x')).toBe(NOOP_STEP)
    expect(NOOP_FLOW.child('y')).toBe(NOOP_FLOW)
  })

  it('should return empty array from tags()', () => {
    expect(NOOP_FLOW.tags()).toEqual([])
  })

  it('should return empty object from getContext()', () => {
    expect(NOOP_FLOW.getContext()).toEqual({})
  })
})
