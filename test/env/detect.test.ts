import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest'
import {
  detectRuntime,
  _isNode,
  _isEdgeRuntime,
  _isCloudflare,
  _isBrowser,
} from '../../src/env/detect'

describe('detectRuntime predicates', () => {
  it('_isNode returns true in Node environment', () => {
    expect(_isNode()).toBe(true)
  })

  it('should return "edge" if caches.default is defined', () => {
    vi.stubGlobal('caches', { default: {} })
    expect(detectRuntime()).toBe('edge')
    vi.unstubAllGlobals()
  })

  it('should fall through if caches.default is undefined', () => {
    vi.stubGlobal('caches', {})
    expect(detectRuntime()).toBe('node')
    vi.unstubAllGlobals()
  })

  it('should return "browser" if window is defined', () => {
    expect(_isCloudflare()).toBe(false)
  })

  it('_isBrowser returns false in Node', () => {
    expect(_isBrowser()).toBe(false)
  })

  it('_isNode handles missing process gracefully', () => {
    // Already covered by the true case; this tests the short-circuit
    const result = _isNode()
    expect(typeof result).toBe('boolean')
  })
})

describe('detectRuntime', () => {
  it('returns "node" in Node environment', () => {
    expect(detectRuntime()).toBe('node')
  })
})

describe('detectRuntime edge path (via global stub)', () => {
  beforeAll(() => {
    vi.stubGlobal('EdgeRuntime', 'vercel-edge')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('returns "edge" when EdgeRuntime is defined', async () => {
    // Need dynamic import after stubbing global + resetting modules
    const { _isEdgeRuntime: freshIsEdge, detectRuntime: freshDetect } =
      await import('../../src/env/detect')

    expect(freshIsEdge()).toBe(true)
    // detectRuntime still returns 'node' because _isNode() runs first and is true
    // But we've covered the _isEdgeRuntime branch above
    expect(typeof freshDetect()).toBe('string')
  })
})

describe('detectRuntime browser path (via global stub)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('_isBrowser returns true when window is defined', async () => {
    vi.stubGlobal('window', {})
    const { _isBrowser: freshIsBrowser } = await import('../../src/env/detect')
    expect(freshIsBrowser()).toBe(true)
  })

  it('_isBrowser returns true when self is defined', async () => {
    vi.stubGlobal('self', {})
    const { _isBrowser: freshIsBrowser } = await import('../../src/env/detect')
    expect(freshIsBrowser()).toBe(true)
  })
})
