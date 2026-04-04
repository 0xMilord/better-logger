import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { log } from '../../src/log'
import { setRenderer, FlowRenderer, FlowTrace } from '../../src/renderer/types'
import { createFlow, setEnabled } from '../../src/adapter'

describe('V3: log() API', () => {
  beforeEach(() => {
    log.flush()
    log.setIdleTimeout(50)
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
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('Hello world')
      log.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].name).toBe('default')
      expect(rendered[0].steps).toHaveLength(1)
      expect(rendered[0].steps[0].name).toBe('Hello world')
    })

    it('should log a message with data', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('User created', { email: 'test@example.com' })
      log.flush()

      expect(rendered[0].steps[0].data).toEqual({ email: 'test@example.com' })
    })

    it('should handle multiple log calls in same flow', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('Step 1')
      log('Step 2', { data: 'value' })
      log('Step 3')
      log.flush()

      expect(rendered[0].steps).toHaveLength(3)
      expect(rendered[0].steps.map((s) => s.name)).toEqual(['Step 1', 'Step 2', 'Step 3'])
    })

    it('should auto-complete after idle timeout', async () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('Auto flow')
      await new Promise((r) => setTimeout(r, 100))

      expect(rendered).toHaveLength(1)
    })
  })

  describe('Severity methods', () => {
    it('should log with warn tag', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log.warn('Warning message', { slow: true })
      log.flush()

      expect(rendered[0].tags).toContain('warn')
    })

    it('should log with error tag and fail step', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log.error('Error occurred', new Error('test error'))
      log.flush()

      expect(rendered[0].tags).toContain('error')
      expect(rendered[0].steps[0].status).toBe('error')
      expect(rendered[0].status).toBe('error')
    })
  })

  describe('Configuration', () => {
    it('should set custom flow name', () => {
      log.setFlowName('custom-flow')

      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('Test message')
      log.flush()

      expect(rendered[0].name).toBe('custom-flow')
    })

    it('should set default tags', () => {
      log.setDefaultTags(['app', 'v3'])

      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('Tagged message')
      log.flush()

      expect(rendered[0].tags).toContain('app')
      expect(rendered[0].tags).toContain('v3')
    })
  })

  describe('Flow management', () => {
    it('should return active flow', () => {
      log('Test')
      expect(log.activeFlow()).not.toBeNull()
      log.flush()
    })

    it('should return null after flush', () => {
      log('Test')
      log.flush()
      expect(log.activeFlow()).toBeNull()
    })

    it('should force flush', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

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
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      log('Message in custom flow', { flow: 'custom-flow' })
      log.flush()

      expect(rendered[0].name).toBe('custom-flow')
    })
  })

  describe('Backward compatibility', () => {
    it('should work with custom renderer', () => {
      let called = false
      setRenderer({
        name: 'custom',
        render: () => { called = true },
      })

      log('Custom renderer test')
      log.flush()

      expect(called).toBe(true)
    })
  })
})
