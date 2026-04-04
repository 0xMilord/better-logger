import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  createFlow,
  subscribe,
  setEnabled,
  isEnabled,
  setIdGenerator,
  setClock,
  NOOP_FLOW,
  NOOP_STEP,
} from '../../src/adapter'
import { better } from '../../src/log'
import { setRenderer, getRenderer, FlowRenderer, FlowTrace } from '../../src/renderer/types'
import { toJSON, safeSerialize, normalizeError } from '../../src/renderer'
import { FlowListener } from '../../src/adapter/flow-handle'

/**
 * V3: Cross-cutting integration tests
 * Verifies V1 + V2 + V3 APIs work together seamlessly
 */
describe('V3: V1/V2/V3 Cross-Cutting Integration', () => {
  beforeEach(() => {
    better.flush()
    better.setIdleTimeout(50)
    better.setFlowName('default')
    better.setDefaultTags([])
    setEnabled(true)
    setRenderer(null as unknown as FlowRenderer)
  })

  afterEach(() => {
    better.flush()
    setEnabled(true)
    setRenderer(null as unknown as FlowRenderer)
  })

  describe('V1 createFlow + V3 better.log() coexistence', () => {
    it('should allow mixing explicit flows and implicit log flows', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        name: 'test',
        render: (s) => rendered.push(s as FlowTrace),
      })

      // V1: Explicit flow
      const flow = createFlow('explicit', { tags: ['v1'] })
      flow.step('step1').success()
      flow.success()

      // V3: Implicit log flow
      better.log('log message', { data: 'value' })
      better.flush()

      expect(rendered).toHaveLength(2)
      expect(rendered[0].name).toBe('explicit')
      expect(rendered[1].name).toBe('default')
    })

    it('should not interfere with each other state', () => {
      const rendered: FlowTrace[] = []
      setRenderer({
        render: (s) => rendered.push(s as FlowTrace),
      })

      // V2: Set custom clock
      let time = 5000
      setClock({ now: () => time })

      // V1: Create flow with custom clock
      const flow = createFlow('timed', { tags: ['v2'] })
      expect((flow as any).trace.start).toBe(5000)

      time = 5100
      flow.step('x').success()

      time = 5200
      flow.success()

      // V3: Log should use same clock
      better.log('logged')
      better.flush()

      expect(rendered).toHaveLength(2)
      expect(rendered[0].start).toBe(5000)
      expect(rendered[0].end).toBe(5200)
    })

    it('should share renderer between V1 and V3', () => {
      const rendered: FlowTrace[] = []
      const customRenderer: FlowRenderer = {
        name: 'custom',
        render: (s) => rendered.push(s as FlowTrace),
      }
      setRenderer(customRenderer)

      // V1: Uses global renderer
      const flow = createFlow('v1-flow')
      flow.step('x').success()
      flow.success()

      // V3: Also uses global renderer
      better.log('v3-log')
      better.flush()

      expect(rendered).toHaveLength(2)
      expect(getRenderer()).toBe(customRenderer)
    })
  })

  describe('V2 features + V3 log integration', () => {
    it('should respect setEnabled() for both createFlow and log', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      // Enable both
      setEnabled(true)
      better.log('enabled log')
      better.flush()

      const flow1 = createFlow('enabled-flow')
      flow1.step('x').success()
      flow1.success()

      expect(rendered).toHaveLength(2)
      rendered.length = 0

      // Disable both
      setEnabled(false)
      better.log('disabled log')
      better.flush()

      const flow2 = createFlow('disabled-flow')
      expect(flow2).toBe(NOOP_FLOW)

      expect(rendered).toHaveLength(0)
    })

    it('should work with setIdGenerator for both APIs', () => {
      let idCounter = 0
      setIdGenerator({ generate: () => `id-${idCounter++}` })

      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      // V1: createFlow uses custom ID gen
      const flow = createFlow('v1')
      expect((flow as any).trace.id).toBe('id-0')
      flow.step('x').success()
      flow.success()

      // V3: log uses same ID gen — creates a new flow
      better.log('v3')
      better.flush()

      expect(rendered).toHaveLength(2)
      expect(rendered[0].id).toBe('id-0')
      // log creates its own flow, so it gets the next ID
      expect(rendered[1].id.startsWith('id-')).toBe(true)
    })

    it('should work with sampling for createFlow and independent log flows', () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      // V2: Sampled flow
      const flow = createFlow('sampled', { sample: 0 })
      expect(flow).toBe(NOOP_FLOW)

      // V3: Log still works
      better.log('unsampled log')
      better.flush()

      expect(rendered).toHaveLength(1)
      expect(rendered[0].name).toBe('default')
    })
  })

  describe('Subscribe + better.log() integration', () => {
    it('should receive snapshots from both createFlow and log flows', () => {
      const snapshots: FlowTrace[] = []
      const unsubscribe = subscribe((s) => snapshots.push(s as FlowTrace))

      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      // V1: Explicit flow
      const flow = createFlow('explicit')
      flow.step('x').success()
      flow.success()

      // V3: Log flow
      better.log('implicit')
      better.flush()

      expect(snapshots).toHaveLength(2)
      expect(snapshots[0].name).toBe('explicit')
      expect(snapshots[1].name).toBe('default')

      unsubscribe()
    })

    it('should work with custom renderer for subscribe', () => {
      let subscribeCount = 0
      let renderCount = 0

      const customRenderer: FlowRenderer = {
        name: 'custom-subscribe',
        render: () => { renderCount++ },
      }
      setRenderer(customRenderer)

      const unsubscribe = subscribe(() => { subscribeCount++ })

      // V1: Explicit flow
      const flow = createFlow('test')
      flow.step('x').success()
      flow.success()

      expect(subscribeCount).toBe(1)
      expect(renderCount).toBe(1)

      unsubscribe()
    })
  })

  describe('V2 run() + V3 better.log() integration', () => {
    it('should handle async flow.run() and better.log() in same codebase', async () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      // V2: Async flow.run()
      const flow = createFlow('async-flow')
      const result = await flow.run('fetch', async () => {
        await new Promise((r) => setTimeout(r, 10))
        return { data: 'fetched' }
      })
      expect(result).toEqual({ data: 'fetched' })
      flow.success()

      // V3: Log after async
      better.log('after async', { result })
      better.flush()

      expect(rendered).toHaveLength(2)
      expect(rendered[0].steps[0].name).toBe('fetch')
      expect(rendered[0].steps[0].status).toBe('success')
    })

    it('should handle error in flow.run() and better.log.error() together', async () => {
      const rendered: FlowTrace[] = []
      setRenderer({ render: (s) => rendered.push(s as FlowTrace) })

      // V2: Async flow.run() that fails
      const flow = createFlow('error-flow')
      await expect(
        flow.run('fail', async () => {
          throw new Error('async error')
        })
      ).rejects.toThrow('async error')
      flow.fail(new Error('flow failed'))

      // V3: Log error
      better.log.error('something broke', new Error('log error'))
      better.flush()

      expect(rendered).toHaveLength(2)
      expect(rendered[0].status).toBe('error')
      expect(rendered[1].status).toBe('error')
    })
  })

  describe('Full V1+V2+V3 scenario: Real-world app', () => {
    it('should handle a complete user onboarding flow with mixed APIs', async () => {
      const rendered: FlowTrace[] = []
      const snapshots: FlowTrace[] = []
      const unsubscribe = subscribe((s) => snapshots.push(s as FlowTrace))

      setRenderer({
        name: 'app',
        render: (s) => rendered.push(s as FlowTrace),
      })

      // Setup: V2 customizations
      let idCounter = 0
      setIdGenerator({ generate: () => `trace-${idCounter++}` })
      setClock({ now: () => Date.now() })

      // V3: Log before flow
      better.log('Starting onboarding', { userId: 'user-123' })
      better.flush()

      // V1: Main onboarding flow
      const onboarding = createFlow('user-onboarding', {
        tags: ['auth', 'v1'],
        initialContext: { userId: 'user-123' },
      })

      // V2: Async step
      const userData = await onboarding.run('create-user', async () => {
        await new Promise((r) => setTimeout(r, 5))
        return { id: 'user-123', email: 'test@example.com' }
      })

      // V1: Manual step
      const profileStep = onboarding.step('create-profile', userData)
      profileStep.success()

      // V3: Log during flow
      better.log.warn('Profile created slowly', { duration: 5 })

      onboarding.success()

      // Verify everything worked
      expect(rendered.length).toBeGreaterThanOrEqual(2)
      expect(snapshots.length).toBeGreaterThanOrEqual(2)

      // Find flows by name
      const logFlow = rendered.find((r) => r.name === 'default')
      const mainFlow = rendered.find((r) => r.name === 'user-onboarding')

      // Main flow should have correct data
      expect(mainFlow).toBeDefined()
      expect(mainFlow?.tags).toContain('auth')
      expect(mainFlow?.tags).toContain('v1')
      expect(mainFlow?.context.userId).toBe('user-123')
      expect(mainFlow?.steps).toHaveLength(2)
      expect(mainFlow?.steps[0].name).toBe('create-user')
      expect(mainFlow?.steps[1].name).toBe('create-profile')

      // Log flow should exist (may have warn tag depending on flow separation)
      expect(logFlow).toBeDefined()

      unsubscribe()
    })
  })

  describe('Type safety and exports', () => {
    it('should export all necessary types', () => {
      // Verify all expected exports exist
      expect(typeof createFlow).toBe('function')
      expect(typeof better).toBe('function')
      expect(typeof subscribe).toBe('function')
      expect(typeof setEnabled).toBe('function')
      expect(typeof isEnabled).toBe('function')
      expect(typeof setIdGenerator).toBe('function')
      expect(typeof setClock).toBe('function')
      expect(typeof setRenderer).toBe('function')
      expect(typeof getRenderer).toBe('function')
      expect(typeof toJSON).toBe('function')
      expect(typeof safeSerialize).toBe('function')
      expect(typeof normalizeError).toBe('function')
      expect(NOOP_FLOW).toBeDefined()
      expect(NOOP_STEP).toBeDefined()
    })
  })
})
