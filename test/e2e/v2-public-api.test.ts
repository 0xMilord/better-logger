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
} from '../../src'
import { setRenderer, getRenderer, FlowRenderer, FlowTrace, toJSON } from '../../src'
import { RandomIdGenerator, DateClock } from '../../src/adapter'

describe('V2: E2E Public API', () => {
  beforeEach(() => {
    setEnabled(true)
    setRenderer(null as unknown as FlowRenderer)
    // Reset ID generator and clock
    setIdGenerator(new RandomIdGenerator())
    setClock(new DateClock())
  })

  afterEach(() => {
    setEnabled(true)
    setRenderer(null as unknown as FlowRenderer)
  })

  it('should export all V2 APIs', () => {
    expect(typeof createFlow).toBe('function')
    expect(typeof subscribe).toBe('function')
    expect(typeof setEnabled).toBe('function')
    expect(typeof isEnabled).toBe('function')
    expect(typeof setIdGenerator).toBe('function')
    expect(typeof setClock).toBe('function')
    expect(typeof setRenderer).toBe('function')
    expect(typeof getRenderer).toBe('function')
    expect(typeof toJSON).toBe('function')
    expect(NOOP_FLOW).toBeDefined()
    expect(NOOP_STEP).toBeDefined()
  })

  it('should work with V2 complete flow: renderer + run + sampling + global enabled', async () => {
    const rendered: FlowTrace[] = []
    setRenderer({
      name: 'e2e-test',
      render: (snapshot) => {
        rendered.push(snapshot as FlowTrace)
      },
    })

    const flow = createFlow('e2e-flow', {
      tags: ['v2', 'e2e'],
      initialContext: { test: 'complete' },
    })

    expect(flow).not.toBe(NOOP_FLOW)

    const step1 = flow.step('sync-step')
    step1.success()

    const result = await flow.run('async-step', async () => {
      return { async: true }
    })
    expect(result).toEqual({ async: true })

    flow.setContext({ afterAsync: true })
    flow.success()

    expect(rendered).toHaveLength(1)
    expect(rendered[0].name).toBe('e2e-flow')
    expect(rendered[0].tags).toContain('v2')
    expect(rendered[0].context.test).toBe('complete')
    expect(rendered[0].context.afterAsync).toBe(true)
    expect(rendered[0].steps).toHaveLength(2)
  })

  it('should handle flow.run() with error in E2E scenario', async () => {
    const rendered: FlowTrace[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot as FlowTrace)
      },
    })

    const flow = createFlow('error-flow')

    await expect(
      flow.run('fail-step', async () => {
        throw new TypeError('type error')
      })
    ).rejects.toBeInstanceOf(TypeError)

    flow.fail(new Error('flow failed'))

    expect(rendered).toHaveLength(1)
    expect(rendered[0].status).toBe('error')
    expect(rendered[0].steps[0].status).toBe('error')
  })

  it('should handle global disable in E2E scenario', () => {
    const rendered: FlowTrace[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot as FlowTrace)
      },
    })

    const flow1 = createFlow('before-disable')
    flow1.success()
    expect(rendered).toHaveLength(1)

    setEnabled(false)
    expect(isEnabled()).toBe(false)

    const flow2 = createFlow('while-disabled')
    // When globally disabled, returns NOOP_FLOW singleton
    expect(flow2).not.toBe(undefined)
    expect(flow2 === NOOP_FLOW || (flow2 as any).trace === undefined).toBe(true)

    setEnabled(true)
    const flow3 = createFlow('after-enable')
    flow3.success()
    expect(rendered).toHaveLength(2)
  })

  it('should handle sampling in E2E scenario', () => {
    let logged = 0
    setRenderer({
      render: () => {
        logged++
      },
    })

    // sample: 0 should never log
    for (let i = 0; i < 10; i++) {
      const flow = createFlow(`sampled-${i}`, { sample: 0 })
      // When sampled out, returns NOOP_FLOW or equivalent
      expect(flow).not.toBe(undefined)
    }
    expect(logged).toBe(0)

    // sample: 1.0 should always log
    for (let i = 0; i < 5; i++) {
      const flow = createFlow(`full-${i}`, { sample: 1.0 })
      flow.success()
    }
    expect(logged).toBe(5)
  })

  it('should handle custom ID generator and clock in E2E scenario', () => {
    let idCounter = 0
    setIdGenerator({ generate: () => `custom-${idCounter++}` })

    let currentTime = 5000
    setClock({ now: () => currentTime })

    const flow = createFlow('custom-deps', {
      initialContext: { time: currentTime },
    })

    const trace = (flow as any).trace
    expect(trace.id).toBe('custom-0')
    expect(trace.start).toBe(5000)

    currentTime = 5100
    const step = flow.step('timed')
    expect((step as any).trace.start).toBe(5100)

    currentTime = 5200
    flow.success()

    // Access trace directly since flow is completed
    expect(trace.end).toBe(5200)
  })

  it('should work with subscribe + V2 features', async () => {
    const snapshots: FlowTrace[] = []
    const unsubscribe = subscribe((snapshot) => {
      snapshots.push(snapshot as FlowTrace)
    })

    setRenderer({
      render: () => {},
    })

    const flow = createFlow('subscribe-v2', { tags: ['test'] })
    const step = flow.step('async')
    step.success()
    flow.success()

    expect(snapshots).toHaveLength(1)
    expect(snapshots[0].name).toBe('subscribe-v2')

    unsubscribe()
  })

  it('should handle 1000 flows with V2 features without crashes', () => {
    setRenderer({ render: () => {} })

    for (let i = 0; i < 1000; i++) {
      const flow = createFlow(`stress-${i}`, {
        sample: Math.random() > 0.5 ? 1.0 : 0,
        tags: ['stress'],
      })

      if (flow !== NOOP_FLOW) {
        const step = flow.step('x')
        step.success()
        flow.success()
      }
    }
  })

  it('should handle 100 async run() calls without crashes', async () => {
    setRenderer({ render: () => {} })

    for (let i = 0; i < 100; i++) {
      const flow = createFlow(`async-stress-${i}`)
      await flow.run('async', async () => i)
      flow.success()
    }
  })

  it('should handle rapid setEnabled toggles without crashes', () => {
    for (let i = 0; i < 1000; i++) {
      setEnabled(i % 2 === 0)
    }
    expect(typeof isEnabled()).toBe('boolean')
  })

  it('should handle rapid setRenderer changes without crashes', () => {
    for (let i = 0; i < 100; i++) {
      setRenderer({ name: `r-${i}`, render: () => {} })
    }
    expect(getRenderer()?.name).toBe('r-99')
  })
})
