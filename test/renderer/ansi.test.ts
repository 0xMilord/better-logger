import { describe, it, expect } from 'vitest'
import { green, red, yellow, cyan, magenta, dim } from '../../src/renderer/ansi'

describe('ANSI Colors', () => {
  it('should wrap text with color codes', () => {
    const result = green('hello')
    expect(result).toContain('hello')
    expect(result.length).toBeGreaterThan(5) // includes escape codes
  })

  it('should reset after color', () => {
    const result = red('error')
    expect(result).toContain('\x1b[0m')
  })

  it('should support all color functions', () => {
    expect(typeof green('x')).toBe('string')
    expect(typeof red('x')).toBe('string')
    expect(typeof yellow('x')).toBe('string')
    expect(typeof cyan('x')).toBe('string')
    expect(typeof magenta('x')).toBe('string')
    expect(typeof dim('x')).toBe('string')
  })
})
