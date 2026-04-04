import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setIdGenerator, setClock, _getIdGen, _getClock, createFlow } from '../../src/adapter'
import { RandomIdGenerator, IdGenerator, Clock, DateClock } from '../../src/adapter'

describe('V2a: setIdGenerator', () => {
  let originalIdGen: IdGenerator

  beforeEach(() => {
    originalIdGen = _getIdGen()
  })

  afterEach(() => {
    // Reset to original
    setIdGenerator(originalIdGen)
  })

  it('should use default RandomIdGenerator initially', () => {
    const idGen = _getIdGen()
    expect(idGen).toBeInstanceOf(RandomIdGenerator)
  })

  it('should override ID generator for new flows', () => {
    const customIdGen: IdGenerator = { generate: () => 'custom-id' }
    setIdGenerator(customIdGen)

    const flow = createFlow('test')
    expect((flow as any).trace?.id).toBe('custom-id')
  })

  it('should not affect in-flight flows', () => {
    const flow1 = createFlow('test1')
    const id1 = (flow1 as any).trace?.id

    const customIdGen: IdGenerator = { generate: () => 'new-id' }
    setIdGenerator(customIdGen)

    const flow2 = createFlow('test2')
    const id2 = (flow2 as any).trace?.id

    expect(id1).not.toBe('new-id')
    expect(id2).toBe('new-id')
  })

  it('should generate unique IDs with custom generator', () => {
    let counter = 0
    const customIdGen: IdGenerator = { generate: () => `id-${counter++}` }
    setIdGenerator(customIdGen)

    const flow1 = createFlow('test1')
    const flow2 = createFlow('test2')

    expect((flow1 as any).trace?.id).toBe('id-0')
    expect((flow2 as any).trace?.id).toBe('id-1')
  })

  it('should work with crypto.randomUUID if available', () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      const cryptoIdGen: IdGenerator = { generate: () => crypto.randomUUID() }
      setIdGenerator(cryptoIdGen)

      const flow = createFlow('test')
      const id = (flow as any).trace?.id
      // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    }
  })
})

describe('V2a: setClock', () => {
  let originalClock: Clock

  beforeEach(() => {
    originalClock = _getClock()
  })

  afterEach(() => {
    // Reset to original
    setClock(originalClock)
  })

  it('should use default DateClock initially', () => {
    const clock = _getClock()
    expect(clock).toBeInstanceOf(DateClock)
  })

  it('should override clock for new flows', () => {
    const customClock: Clock = { now: () => 12345 }
    setClock(customClock)

    const flow = createFlow('test')
    expect((flow as any).trace?.start).toBe(12345)
  })

  it('should not affect in-flight flows', () => {
    const flow1 = createFlow('test1')
    const start1 = (flow1 as any).trace?.start

    const customClock: Clock = { now: () => 99999 }
    setClock(customClock)

    const flow2 = createFlow('test2')
    const start2 = (flow2 as any).trace?.start

    expect(start1).not.toBe(99999)
    expect(start2).toBe(99999)
  })

  it('should use custom clock for step creation', () => {
    let time = 1000
    const customClock: Clock = { now: () => time }
    setClock(customClock)

    const flow = createFlow('test')
    expect((flow as any).trace?.start).toBe(1000)

    time = 2000
    const step = flow.step('x')
    expect((step as any).trace?.start).toBe(2000)

    flow.success()
  })

  it('should work with performance.now clock', () => {
    if (typeof performance !== 'undefined' && performance.now) {
      const perfClock: Clock = { now: () => performance.now() }
      setClock(perfClock)

      const flow = createFlow('test')
      const start = (flow as any).trace?.start
      expect(typeof start).toBe('number')
      expect(start).toBeGreaterThanOrEqual(0)

      flow.success()
    }
  })
})
