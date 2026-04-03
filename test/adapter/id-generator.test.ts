import { describe, it, expect } from 'vitest'
import { RandomIdGenerator } from '../../src/adapter/id-generator'

describe('RandomIdGenerator', () => {
  const gen = new RandomIdGenerator()

  it('should generate 8-character alphanumeric strings', () => {
    for (let i = 0; i < 100; i++) {
      const id = gen.generate()
      expect(typeof id).toBe('string')
      expect(id.length).toBe(8)
      expect(/^[a-z0-9]+$/.test(id)).toBe(true)
    }
  })

  it('should generate unique IDs (low collision)', () => {
    const ids = new Set<string>()
    const count = 10000

    for (let i = 0; i < count; i++) {
      ids.add(gen.generate())
    }

    // Allow at most 0.1% collision rate
    const collisionRate = 1 - ids.size / count
    expect(collisionRate).toBeLessThan(0.001)
  })
})
