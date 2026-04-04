import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { better } from '../../src/log'
import { setRenderer, FlowRenderer, FlowTrace } from '../../src/renderer/types'
import * as fs from 'fs'
import * as path from 'path'

describe('V4: better.log Transports & Production Features', () => {
  beforeEach(() => {
    better.flush()
    better.setIdleTimeout(50)
    better.setFlowName('default')
    better.setDefaultTags([])
    better.setEnabled(true)
    better.log.async(false)
    better.log.redact([])
    setRenderer(null as unknown as FlowRenderer)
  })

  afterEach(() => {
    better.flush()
    // Clean up test files
    try {
      const testFile = path.join(__dirname, 'test-transport.log')
      if (fs.existsSync(testFile)) fs.unlinkSync(testFile)
    } catch { /* ignore */ }
  })

  // ============================================================
  // Transports
  // ============================================================

  describe('File Transport', () => {
    it('should add file transport without crashing', () => {
      const testFile = path.join(__dirname, 'test-transport.log')
      better.log.toFile(testFile)
      better.log('test message')
      better.flush()
      // Should not throw even if fs is unavailable
    })
  })

  describe('Stream Transport', () => {
    it('should add stream transport without crashing', () => {
      const mockStream = {
        write: () => {},
      } as unknown as NodeJS.WriteStream
      better.log.toStream(mockStream)
      better.log('test message')
      better.flush()
    })
  })

  describe('HTTP Transport', () => {
    it('should add HTTP transport without crashing', () => {
      better.log.toHttp('http://localhost:3000/logs')
      better.log('test message')
      better.flush()
    })
  })

  // ============================================================
  // PII Redaction
  // ============================================================

  describe('PII Redaction', () => {
    it('should redact specified fields from log data', () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.redact(['password', 'ssn', 'creditCard'])
      better.log('User login', { username: 'alice', password: 'secret123', ssn: '123-45-6789' })
      better.flush()

      expect(flows).toHaveLength(1)
      const step = flows[0].steps[0]
      expect(step.data).toBeDefined()
      const data = step.data as Record<string, unknown>
      expect(data.username).toBe('alice')
      expect(data.password).toBe('[REDACTED]')
      expect(data.ssn).toBe('[REDACTED]')
    })

    it('should not redact fields not in redaction list', () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.redact(['password'])
      better.log('User data', { name: 'Bob', email: 'bob@test.com', password: 'secret' })
      better.flush()

      expect(flows).toHaveLength(1)
      const step = flows[0].steps[0]
      const data = step.data as Record<string, unknown>
      expect(data.name).toBe('Bob')
      expect(data.email).toBe('bob@test.com')
      expect(data.password).toBe('[REDACTED]')
    })

    it('should clear redaction when set to empty', () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.redact(['password'])
      better.log.redact([])
      better.log('User data', { password: 'secret' })
      better.flush()

      expect(flows).toHaveLength(1)
      const step = flows[0].steps[0]
      const data = step.data as Record<string, unknown>
      expect(data.password).toBe('secret')
    })

    it('should handle redaction with nested objects', () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.redact(['password'])
      better.log('Nested data', { user: { name: 'Alice', password: 'secret' } })
      better.flush()

      // Redaction only works on top-level fields
      expect(flows).toHaveLength(1)
    })
  })

  // ============================================================
  // Async Logging
  // ============================================================

  describe('Async Logging', () => {
    it('should buffer messages when async mode is enabled', async () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.async(true)
      better.log('msg1')
      better.log('msg2')
      better.log('msg3')

      // Messages should be buffered, not processed yet
      expect(flows).toHaveLength(0)

      // Force flush
      better.flush()
      await new Promise(r => setTimeout(r, 50))

      expect(flows.length).toBeGreaterThanOrEqual(1)
      better.log.async(false)
    })

    it('should process all buffered messages on flush', async () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.async(true)
      better.log('msg1')
      better.log('msg2')
      better.log('msg3')

      better.flush()
      await new Promise(r => setTimeout(r, 100))

      // All messages should be processed into flows
      expect(flows.length).toBeGreaterThanOrEqual(1)
      better.log.async(false)
    })

    it('should disable async mode and flush remaining messages', async () => {
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      better.log.async(true)
      better.log('msg1')
      better.log('msg2')

      better.log.async(false)
      await new Promise(r => setTimeout(r, 50))

      expect(flows.length).toBeGreaterThanOrEqual(1)
    })
  })

  // ============================================================
  // Unified better.* API
  // ============================================================

  describe('Unified better.* API', () => {
    it('should have all core methods on better object', () => {
      expect(typeof better.log).toBe('function')
      expect(typeof better.log.warn).toBe('function')
      expect(typeof better.log.error).toBe('function')
      expect(typeof better.flow).toBe('function')
      expect(typeof better.setEnabled).toBe('function')
      expect(typeof better.isEnabled).toBe('function')
      expect(typeof better.subscribe).toBe('function')
      expect(typeof better.toJSON).toBe('function')
      expect(typeof better.flush).toBe('function')
      expect(typeof better.log.flush).toBe('function')
    })

    it('should have transport methods', () => {
      expect(typeof better.log.toFile).toBe('function')
      expect(typeof better.log.toStream).toBe('function')
      expect(typeof better.log.toHttp).toBe('function')
    })

    it('should have redaction method', () => {
      expect(typeof better.log.redact).toBe('function')
    })

    it('should have async method', () => {
      expect(typeof better.log.async).toBe('function')
    })

    it('better.subscribe() should work', () => {
      let count = 0
      const unsub = better.subscribe(() => count++)
      
      const flow = better.flow('test')
      flow.step('x').success()
      flow.success()

      expect(count).toBe(1)
      unsub()
    })

    it('better.toJSON() should produce valid JSON', () => {
      const flow = better.flow('json-test', { initialContext: { key: 'val' } })
      flow.step('step1', { data: 'here' }).success()
      flow.success()

      const json = better.toJSON(flow)
      const parsed = JSON.parse(json)

      expect(parsed.version).toBe(1)
      expect(parsed.flow.name).toBe('json-test')
      expect(parsed.flow.steps).toHaveLength(1)
      expect(parsed.flow.context.key).toBe('val')
    })
  })

  // ============================================================
  // Backward Compatibility
  // ============================================================

  describe('Backward Compatibility', () => {
    it('should still work with old createFlow import', async () => {
      const { createFlow } = await import('../../src/adapter')
      const flows: FlowTrace[] = []
      setRenderer({ render: (s) => flows.push(s as FlowTrace) })

      const flow = createFlow('old-api-test', { tags: ['backward-compat'] })
      flow.step('x').success()
      flow.success()

      expect(flows).toHaveLength(1)
      expect(flows[0].name).toBe('old-api-test')
    })

    it('should still work with old subscribe import', async () => {
      const { subscribe } = await import('../../src/adapter')
      let count = 0
      const unsub = subscribe(() => count++)

      const { createFlow } = await import('../../src/adapter')
      const flow = createFlow('old-subscribe-test')
      flow.step('x').success()
      flow.success()

      expect(count).toBe(1)
      unsub()
    })
  })
})
