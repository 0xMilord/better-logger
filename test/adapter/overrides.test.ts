import { describe, it, expect, vi } from 'vitest'
import { createFlow, setEnabled, setIdGenerator, setClock } from '../../src/adapter/index'

describe('V2a/V2c: Global Overrides and Options', () => {
  it('should respect global setEnabled(false)', () => {
    setEnabled(false)
    const flow = createFlow('test')
    // NOOP_FLOW
    expect(flow.getContext()).toEqual({})
    
    setEnabled(true)
    const flow2 = createFlow('test')
    // Real Flow
    flow2.setContext({ a: 1 })
    expect(flow2.getContext()).toEqual({ a: 1 })
  })

  it('should use custom ID generator if set', () => {
    const mockIdGen = { generate: () => 'custom-id' }
    setIdGenerator(mockIdGen)
    
    // We can verify this via JSON output or subscribe
    const { toJSON } = require('../../src/renderer/json')
    const flow = createFlow('test')
    flow.success()
    const json = toJSON(flow)
    expect(json.flow.id).toBe('custom-id')
    
    // Reset
    const { RandomIdGenerator } = require('../../src/adapter/id-generator')
    setIdGenerator(new RandomIdGenerator())
  })

  it('should use custom clock if set', () => {
    const mockClock = { now: () => 12345 }
    setClock(mockClock)
    
    const { toJSON } = require('../../src/renderer/json')
    const flow = createFlow('test')
    flow.success()
    const json = toJSON(flow)
    expect(json.flow.start).toBe(12345)
    expect(json.flow.end).toBe(12345)
    
    // Reset
    const { DateClock } = require('../../src/adapter/clock')
    setClock(new DateClock())
  })

  it('should respect sample option (0.0 means never run)', () => {
    const flow = createFlow('test', { sample: 0.0 })
    // It should be a NOOP_FLOW
    expect(flow.step('x').success).toBeTypeOf('function')
    flow.setContext({ a: 1 })
    expect(flow.getContext()).toEqual({}) // NOOP_FLOW returns empty object
  })

  it('should respect sample option (1.0 means always run)', () => {
    const flow = createFlow('test', { sample: 1.0 })
    flow.setContext({ a: 1 })
    expect(flow.getContext()).toEqual({ a: 1 })
  })

  it('should respect initialContext option', () => {
    const flow = createFlow('test', { initialContext: { initial: true } })
    expect(flow.getContext()).toEqual({ initial: true })
    flow.setContext({ additional: true })
    expect(flow.getContext()).toEqual({ initial: true, additional: true })
  })
})
