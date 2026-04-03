import { describe, it, expect } from 'vitest'
import { detectRuntime } from '../../src/env/detect'

describe('detectRuntime', () => {
  it('should return "node" in current environment', () => {
    const runtime = detectRuntime()
    expect(runtime).toBe('node')
  })

  it('should return a valid runtime string', () => {
    const runtime = detectRuntime()
    expect(['node', 'browser', 'edge']).toContain(runtime)
  })
})
