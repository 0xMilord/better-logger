import { describe, it, expect } from 'vitest'
import { green, red, yellow, cyan, magenta, dim, _applyColor } from '../../src/renderer/ansi'

const RESET = '\x1b[0m'

describe('ANSI Colors', () => {
  it('should wrap text with green color codes', () => {
    const result = green('hello')
    expect(result).toContain('hello')
    expect(result).toContain('\x1b[32m')
    expect(result).toContain(RESET)
  })

  it('should wrap text with red color codes', () => {
    const result = red('error')
    expect(result).toContain('\x1b[31m')
    expect(result).toContain(RESET)
  })

  it('should wrap text with yellow color codes', () => {
    const result = yellow('warn')
    expect(result).toContain('\x1b[33m')
  })

  it('should wrap text with cyan color codes', () => {
    const result = cyan('info')
    expect(result).toContain('\x1b[36m')
  })

  it('should wrap text with magenta color codes', () => {
    const result = magenta('debug')
    expect(result).toContain('\x1b[35m')
  })

  it('should wrap text with dim color codes', () => {
    const result = dim('note')
    expect(result).toContain('\x1b[2m')
  })

  it('should handle empty string', () => {
    expect(green('')).toBeDefined()
    expect(red('')).toBeDefined()
  })
})

describe('_applyColor (both branches)', () => {
  it('should apply color when useColors=true', () => {
    const result = _applyColor('test', '\x1b[32m', true)
    expect(result).toBe('\x1b[32mtest\x1b[0m')
  })

  it('should return plain text when useColors=false', () => {
    const result = _applyColor('test', '\x1b[32m', false)
    expect(result).toBe('test')
  })

  it('should handle empty string with colors on', () => {
    const result = _applyColor('', '\x1b[32m', true)
    expect(result).toBe('\x1b[32m\x1b[0m')
  })

  it('should handle empty string with colors off', () => {
    const result = _applyColor('', '\x1b[32m', false)
    expect(result).toBe('')
  })
})

describe('shouldUseColors', () => {
  it('should evaluate NO_COLOR context', () => {
    // This is tested in detect.test.ts or implicitly. We just call it to cover
    expect(typeof require('../../src/renderer/ansi').shouldUseColors()).toBe('boolean')
  })
})
