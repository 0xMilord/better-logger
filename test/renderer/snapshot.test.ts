import { describe, it, expect } from 'vitest'
import { createSnapshot, deepFreeze, cloneDeep } from '../../src/renderer/snapshot'

describe('Snapshot', () => {
  it('should deep clone an object', () => {
    const original = { a: { b: 1 } }
    const cloned = cloneDeep(original)

    expect(cloned).toEqual(original)
    expect(cloned).not.toBe(original)
    expect(cloned.a).not.toBe(original.a)
  })

  it('should deep freeze an object', () => {
    const obj = { a: { b: 1 } }
    const frozen = deepFreeze(obj)

    expect(Object.isFrozen(frozen)).toBe(true)
    expect(Object.isFrozen(frozen.a)).toBe(true)
  })

  it('should create immutable snapshots', () => {
    const trace = {
      id: 'abc',
      name: 'test',
      nested: { value: 1 },
    }

    const snapshot = createSnapshot(trace)

    expect(Object.isFrozen(snapshot)).toBe(true)
    expect(Object.isFrozen((snapshot as any).nested)).toBe(true)
  })

  it('should clone Date objects', () => {
    const date = new Date('2026-01-01')
    const cloned = cloneDeep({ d: date })

    expect(cloned.d).toEqual(date)
    expect(cloned.d).not.toBe(date)
  })

  it('should clone RegExp objects', () => {
    const re = /test/gi
    const cloned = cloneDeep({ r: re })

    expect(cloned.r.source).toBe('test')
    expect(cloned.r.flags).toBe('gi')
    expect(cloned.r).not.toBe(re)
  })

  it('should handle circular references in cloneDeep', () => {
    const obj: Record<string, unknown> = { a: 1 }
    obj.self = obj

    const cloned = cloneDeep(obj)
    // Circular ref should resolve to the cloned root
    expect((cloned as any).self).toBe(cloned)
  })

  it('should deep freeze arrays', () => {
    const arr = [1, { x: 2 }]
    const frozen = deepFreeze(arr)

    expect(Object.isFrozen(frozen)).toBe(true)
    expect(Object.isFrozen(frozen[1])).toBe(true)
  })

  it('should clone arrays with nested objects', () => {
    const arr = [{ a: 1 }, { b: 2 }]
    const cloned = cloneDeep(arr)

    expect(cloned).toEqual(arr)
    expect(cloned).not.toBe(arr)
    expect(cloned[0]).not.toBe(arr[0])
  })
})
