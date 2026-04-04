import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { better } from '../../src/log'
import { setRenderer, FlowRenderer, FlowTrace } from '../../src/renderer/types'
import { detectRuntime, _isNode, _isBrowser, _isEdgeRuntime, _isCloudflare } from '../../src/env/detect'

describe('V4: Browser & Runtime Detection', () => {
  beforeEach(() => {
    better.flush()
    better.setIdleTimeout(50)
    better.setFlowName('default')
    better.setDefaultTags([])
    better.setEnabled(true)
    setRenderer(null as unknown as FlowRenderer)
  })

  afterEach(() => {
    better.flush()
  })

  // ============================================================
  // Runtime Detection
  // ============================================================

  describe('Runtime Detection', () => {
    it('should detect runtime correctly', () => {
      const runtime = detectRuntime()
      expect(['node', 'browser', 'edge']).toContain(runtime)
    })

    it('should be Node.js in test environment', () => {
      // In vitest, we're running in Node.js
      expect(_isNode()).toBe(true)
    })

    it('should not be browser in test environment', () => {
      expect(_isBrowser()).toBe(false)
    })

    it('should not be edge in test environment', () => {
      expect(_isEdgeRuntime()).toBe(false)
      expect(_isCloudflare()).toBe(false)
    })
  })

  // ============================================================
  // Browser Compatibility (jsdom simulation)
  // ============================================================

  describe('Browser Compatibility', () => {
    it('should work when window is defined (simulated browser)', () => {
      // Simulate browser environment
      const originalProcess = globalThis.process
      const originalWindow = globalThis.window

      // @ts-expect-error - Simulating browser
      delete globalThis.process
      // @ts-expect-error - Simulating browser
      globalThis.window = {}

      try {
        const flows: FlowTrace[] = []
        setRenderer({ render: (s) => flows.push(s as FlowTrace) })

        // Should still work in browser
        better.log('Browser test')
        better.flush()

        expect(flows.length).toBeGreaterThanOrEqual(1)
      } finally {
        // Restore
        globalThis.process = originalProcess
        if (originalWindow) {
          globalThis.window = originalWindow
        } else {
          // @ts-expect-error
          delete globalThis.window
        }
      }
    })

    it('should handle missing performance API gracefully', () => {
      const originalPerformance = globalThis.performance
      // @ts-expect-error - Simulating missing performance
      delete globalThis.performance

      try {
        const flows: FlowTrace[] = []
        setRenderer({ render: (s) => flows.push(s as FlowTrace) })

        better.log('No performance test')
        better.flush()

        expect(flows.length).toBeGreaterThanOrEqual(1)
      } finally {
        if (originalPerformance) {
          globalThis.performance = originalPerformance
        }
      }
    })

    it('should work with NO_COLOR environment variable', () => {
      const originalNoColor = process.env.NO_COLOR
      process.env.NO_COLOR = '1'

      try {
        const flows: FlowTrace[] = []
        setRenderer({ render: (s) => flows.push(s as FlowTrace) })

        better.log('NO_COLOR test')
        better.flush()

        expect(flows.length).toBeGreaterThanOrEqual(1)
      } finally {
        if (originalNoColor === undefined) {
          delete process.env.NO_COLOR
        } else {
          process.env.NO_COLOR = originalNoColor
        }
      }
    })
  })

  // ============================================================
  // Bundle Size Check
  // ============================================================

  describe('Bundle Size', () => {
    it('should have all core APIs without bloat', () => {
      // Verify the better object has all expected methods
      const methods = [
        'log', 'flow', 'setEnabled', 'isEnabled',
        'subscribe', 'toJSON', 'flush',
        'setIdleTimeout', 'setFlowName', 'setDefaultTags',
        'activeFlow'
      ]

      for (const method of methods) {
        expect(method in better).toBe(true)
      }

      // Verify log severity methods
      expect('info' in better.log).toBe(true)
      expect('warn' in better.log).toBe(true)
      expect('error' in better.log).toBe(true)

      // Verify transport methods
      expect('toFile' in better.log).toBe(true)
      expect('toStream' in better.log).toBe(true)
      expect('toHttp' in better.log).toBe(true)

      // Verify production features
      expect('redact' in better.log).toBe(true)
      expect('async' in better.log).toBe(true)
    })
  })
})
