import { describe, it, expect } from 'vitest'
import { normalizeError } from '../../src/adapter/error-normalizer'

describe('normalizeError', () => {
  it('should normalize Error instances', () => {
    const err = new TypeError('test message')
    const result = normalizeError(err)

    expect(result.name).toBe('TypeError')
    expect(result.message).toBe('test message')
    expect(result.stack).toBeDefined()
    expect(typeof result.stack).toBe('string')
  })

  it('should normalize strings', () => {
    const result = normalizeError('something went wrong')

    expect(result.name).toBe('Error')
    expect(result.message).toBe('something went wrong')
  })

  it('should normalize undefined', () => {
    const result = normalizeError(undefined)

    expect(result.name).toBe('Error')
    expect(result.message).toBe('Unknown error')
  })

  it('should normalize null', () => {
    const result = normalizeError(null)

    expect(result.name).toBe('Error')
    expect(result.message).toBe('null')
  })

  it('should normalize numbers', () => {
    const result = normalizeError(42)

    expect(result.name).toBe('Error')
    expect(result.message).toBe('42')
  })

  it('should normalize objects', () => {
    const result = normalizeError({ code: 500 })

    expect(result.name).toBe('Error')
    expect(result.message).toBe('[object Object]')
  })
})
