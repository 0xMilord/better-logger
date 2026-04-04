import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { better } from '../../src/log'
import { setRenderer, FlowRenderer, FlowTrace } from '../../src/renderer/types'
import { createFlow, setEnabled } from '../../src/adapter'

describe('V3: better() API', () => {
  beforeEach(() => {
    better.flush()
    better.setIdleTimeout(50)
    better.setFlowName('default')
    better.setDefaultTags([])
    setRenderer(null as unknown as FlowRenderer)
  })

  afterEach(() => {
    better.flush()
    setRenderer(null as unknown as FlowRenderer)
  })

  describe('Basic logging', () => {
    it('should log a simple message', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Hello world')
      better.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].name).toBe('default')
      expect(rendered[0].steps).toHaveLength(1)
      expect(rendered[0].steps[0].name).toBe('Hello world')
    })

    it('should log a message with data', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('User created', { email: 'test@example.com' })
      better.flush()

      expect(rendered[0].steps[0].data).toEqual({ email: 'test@example.com' })
    })

    it('should handle multiple log calls in same flow', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Step 1')
      better('Step 2', { data: 'value' })
      better('Step 3')
      better.flush()

      expect(rendered[0].steps).toHaveLength(3)
      expect(rendered[0].steps.map((s) => s.name)).toEqual(['Step 1', 'Step 2', 'Step 3'])
    })

    it('should auto-complete after idle timeout', async () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Auto flow')
      await new Promise((r) => setTimeout(r, 100))

      expect(rendered).toHaveLength(1)
    })
  })

  describe('Severity methods', () => {
    it('should log with warn tag', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better.warn('Warning message', { slow: true })
      better.flush()

      expect(rendered[0].tags).toContain('warn')
    })

    it('should log with error tag and fail step', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better.error('Error occurred', new Error('test error'))
      better.flush()

      expect(rendered[0].tags).toContain('error')
      expect(rendered[0].steps[0].status).toBe('error')
      expect(rendered[0].status).toBe('error')
    })
  })

  describe('Configuration', () => {
    it('should set custom flow name', () => {
      better.setFlowName('custom-flow')

      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Test message')
      better.flush()

      expect(rendered[0].name).toBe('custom-flow')
    })

    it('should set default tags', () => {
      better.setDefaultTags(['app', 'v3'])

      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Tagged message')
      better.flush()

      expect(rendered[0].tags).toContain('app')
      expect(rendered[0].tags).toContain('v3')
    })
  })

  describe('Flow management', () => {
    it('should return active flow', () => {
      better('Test')
      expect(better.activeFlow()).not.toBeNull()
      better.flush()
    })

    it('should return null after flush', () => {
      better('Test')
      better.flush()
      expect(better.activeFlow()).toBeNull()
    })

    it('should force flush', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Force flush')
      better.flush()

      expect(rendered).toHaveLength(1)
    })

    it('should handle multiple flushes safely', () => {
      better('Test')
      better.flush()
      better.flush()
      better.flush()
      // Should not throw
    })
  })

  describe('Per-call options', () => {
    it('should override flow name per call', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      better('Message in custom flow', { flow: 'custom-flow' })
      better.flush()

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

      better('Custom renderer test')
      better.flush()

      expect(called).toBe(true)
    })
  })
})
