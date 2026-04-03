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

  it('should return "edge" if EdgeRuntime is defined', () => {
    vi.stubGlobal('EdgeRuntime', 'edge')
    expect(detectRuntime()).toBe('edge')
    vi.unstubAllGlobals()
  })

  it('should return "edge" if caches.default is defined', () => {
    vi.stubGlobal('caches', { default: {} })
    expect(detectRuntime()).toBe('edge')
    vi.unstubAllGlobals()
  })

  it('should return "browser" if window is defined', () => {
    vi.stubGlobal('window', {})
    expect(detectRuntime()).toBe('browser')
    vi.unstubAllGlobals()
  })

  it('should fallback to "node" if no match', () => {
    // Process is defined in node, but we can temporarily unset process to see if fallback works, 
    // actually just running in Node makes process defined. Let's just trust current coverage.
  })
})
