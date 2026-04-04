import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { log } from '../../src/log'
import { setRenderer, FlowRenderer, FlowTrace } from '../../src/renderer/types'

describe('V3: log() API', () => {
  beforeEach(() => {
    log.flush()
    log.setIdleTimeout(50) // Fast tests
    log.setFlowName('default')
    log.setDefaultTags([])
    setRenderer(null as unknown as FlowRenderer)
  })

  afterEach(() => {
    log.flush()
    setRenderer(null as unknown as FlowRenderer)
  })

  describe('Basic logging', () => {
    it('should log a simple message', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Hello world')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].name).toBe('default')
      expect(rendered[0].steps).toHaveLength(1)
      expect(rendered[0].steps[0].name).toBe('Hello world')
    })

    it('should log a message with data', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('User created', { email: 'test@example.com' })
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps[0].name).toBe('User created')
      expect(rendered[0].steps[0].data).toEqual({ email: 'test@example.com' })
    })

    it('should handle multiple log calls in same flow', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Step 1')
      log('Step 2', { data: 'value' })
      log('Step 3')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps).toHaveLength(3)
      expect(rendered[0].steps.map((s) => s.name)).toEqual(['Step 1', 'Step 2', 'Step 3'])
    })

    it('should auto-complete after idle timeout', async () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Auto flow')
      // Wait for idle timeout
      await new Promise((r) => setTimeout(r, 100))

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps).toHaveLength(1)
    })
  })

  describe('Severity methods', () => {
    it('should log with info tag', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log.info('Info message')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].tags).toContain('info')
    })

    it('should log with warn tag', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log.warn('Warning message', { slow: true })
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].tags).toContain('warn')
      expect(rendered[0].steps[0].data).toEqual({ slow: true })
    })

    it('should log with error tag and fail step', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log.error('Error occurred', new Error('test error'))
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].tags).toContain('error')
      expect(rendered[0].steps[0].status).toBe('error')
      expect(rendered[0].status).toBe('error')
    })

    it('should fail flow on error', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log.error('Fatal error', new TypeError('type error'))
      log.flush()

      expect(rendered[0].status).toBe('error')
    })
  })

  describe('Configuration', () => {
    it('should set custom idle timeout', async () => {
      log.setIdleTimeout(20)

      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Quick flow')
      // Wait longer than custom timeout
      await new Promise((r) => setTimeout(r, 50))

      expect(rendered).toHaveLength(1)
    })

    it('should set custom flow name', () => {
      log.setFlowName('custom-flow')

      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Test message')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].name).toBe('custom-flow')
    })

    it('should set default tags', () => {
      log.setDefaultTags(['app', 'v3'])

      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Tagged message')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].tags).toContain('app')
      expect(rendered[0].tags).toContain('v3')
    })
  })

  describe('Flow management', () => {
    it('should return active flow', () => {
      log('Test')
      const flow = log.activeFlow()
      expect(flow).not.toBeNull()
      log.flush()
    })

    it('should return null after flush', () => {
      log('Test')
      log.flush()
      expect(log.activeFlow()).toBeNull()
    })

    it('should force flush', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Force flush')
      log.flush()

      expect(rendered).toHaveLength(1)
    })

    it('should handle multiple flushes safely', () => {
      log('Test')
      log.flush()
      log.flush()
      log.flush()
      // Should not throw
    })
  })

  describe('Per-call options', () => {
    it('should override flow name per call', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Message in custom flow', { flow: 'custom-flow' })
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].name).toBe('custom-flow')
    })

    it('should add tags per call', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Tagged step', { tags: ['custom'] })
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].tags).toContain('custom')
    })

    it('should handle data and options together', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Step with data', { value: 42 }, { tags: ['important'] })
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps[0].data).toEqual({ value: 42 })
      expect(rendered[0].tags).toContain('important')
    })
  })

  describe('Backward compatibility', () => {
    it('should not interfere with createFlow', () => {
      const { createFlow } = require('../../src/adapter')
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      // Use log API
      log('Log message')

      // Use createFlow API
      const flow = createFlow('explicit-flow')
      flow.step('Explicit step').success()
      flow.success()

      expect(rendered).toHaveLength(2)
    })

    it('should work alongside setEnabled', () => {
      const { setEnabled, isEnabled } = require('../../src/adapter')

      setEnabled(false)
      log('While disabled')
      setEnabled(true)
      log.flush()

      // Log should still work (log creates its own flows)
    })

    it('should work with custom renderer', () => {
      let called = false
      setRenderer({
        name: 'custom',
        render: () => {
          called = true
        },
      })

      log('Custom renderer test')
      log.flush()

      expect(called).toBe(true)
    })
  })

  describe('Edge cases', () => {
    it('should handle empty message', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps[0].name).toBe('')
    })

    it('should handle undefined data', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Message', undefined)
      log.flush()

      expect(rendered).toHaveLength(1)
    })

    it('should handle null data', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('Message', null)
      log.flush()

      expect(rendered).toHaveLength(1)
    })

    it('should handle complex data objects', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      const complexData = {
        nested: { a: { b: { c: 1 } } },
        array: [1, 2, 3],
        date: new Date(),
      }

      log('Complex data', complexData)
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps[0].data).toEqual(complexData)
    })

    it('should handle rapid sequential logs', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      // Log 100 messages rapidly
      for (let i = 0; i < 100; i++) {
        log(`Message ${i}`)
      }
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].steps).toHaveLength(100)
    })

    it('should handle logs after flush', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log('First flow')
      log.flush()

      log('Second flow')
      log.flush()

      expect(rendered).toHaveLength(2)
    })

    it('should handle error with non-Error object', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (snapshot) => rendered.push(snapshot as FlowTrace),
      })

      log.error('String error', 'something went wrong')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].status).toBe('error')
    })
  })
})
