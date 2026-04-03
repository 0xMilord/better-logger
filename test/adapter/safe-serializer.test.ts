import { describe, it, expect } from 'vitest'
import { safeSerialize } from '../../src/adapter/safe-serializer'

describe('safeSerialize', () => {
  it('should serialize plain objects', () => {
    const result = safeSerialize({ a: 1, b: 'hello' })
    expect(result).toBe('{"a":1,"b":"hello"}')
  })

  it('should serialize arrays', () => {
    const result = safeSerialize([1, 2, 3])
    expect(result).toBe('[1,2,3]')
  })

  it('should handle circular references', () => {
    const obj: Record<string, unknown> = { a: 1 }
    obj.self = obj

    const result = safeSerialize(obj)
    expect(result).toContain('[Circular]')
  })

  it('should handle deep circular references', () => {
    const obj: Record<string, unknown> = { a: { b: {} } }
    ;(obj.a as any).b.parent = obj

    const result = safeSerialize(obj)
    // At maxDepth=2, the depth limiter catches it before circular ref detection
    expect(result).toMatch(/\[Circular\]|\[\.\.\.\]/)
  })

  it('should truncate long output', () => {
    const longString = 'x'.repeat(200)
    const result = safeSerialize(longString)

    expect(result.length).toBeLessThanOrEqual(81) // 80 + '…'
  })

  it('should handle Map', () => {
    const map = new Map([['a', 1]])
    const result = safeSerialize(map)
    expect(result).toBe('"{Map(1)}"')
  })

  it('should handle Set', () => {
    const set = new Set([1, 2, 3])
    const result = safeSerialize(set)
    expect(result).toBe('"{Set(3)}"')
  })

  it('should handle Symbol', () => {
    const sym = Symbol('test')
    const result = safeSerialize({ s: sym })
    expect(result).toContain('Symbol(test)')
  })

  it('should handle Symbol at top level (replacer converts to string)', () => {
    const sym = Symbol('test')
    const result = safeSerialize(sym)
    expect(result).toBe('"Symbol(test)"')
  })

  it('should handle Function', () => {
    const fn = function testFn() {}
    const result = safeSerialize(fn)
    expect(result).toBe('"[Fn:testFn]"')
  })

  it('should handle null', () => {
    const result = safeSerialize(null)
    expect(result).toBe('null')
  })

  it('should handle undefined', () => {
    const result = safeSerialize(undefined)
    expect(result).toBe(undefined)
  })

  it('should handle Date', () => {
    const date = new Date('2026-01-01T00:00:00.000Z')
    const result = safeSerialize(date)
    expect(result).toBe('"2026-01-01T00:00:00.000Z"')
  })

  it('should handle RegExp at top level', () => {
    const re = /test/gi
    const result = safeSerialize(re)
    expect(result).toBe('"/test/gi"')
  })

  it('should respect maxDepth option', () => {
    const deep = { a: { b: { c: { d: 1 } } } }
    const result = safeSerialize(deep, { maxDepth: 1 })
    expect(result).toContain('[...]')
  })

  it('should never throw', () => {
    const weird = { fn: () => {}, sym: Symbol('x'), map: new Map() }
    expect(() => safeSerialize(weird)).not.toThrow()
  })

  it('should handle BigInt without crashing (triggers catch)', () => {
    const result = safeSerialize(BigInt(9007199254740991))
    expect(result).toBe('[Unserializable]')
  })

  it('should handle anonymous functions', () => {
    // A function with no explicitly defined name or empty name string
    const f = new Function('return true;')
    Object.defineProperty(f, 'name', { value: '' })
    const result = safeSerialize(f)
    expect(result).toBe('"[Fn:?]"')
  })

  it('should handle primitives at maxDepth', () => {
    const result = safeSerialize({ a: { b: { c: 42 } } }, { maxDepth: 2 })
    // depth 1: a, 2: b, 3: c: 42 -> 42 is primitive, should be serialized as 42
    expect(result).toBe('{"a":{"b":{"c":42}}}')
  })
})
