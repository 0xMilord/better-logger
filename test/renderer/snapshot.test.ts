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
})
