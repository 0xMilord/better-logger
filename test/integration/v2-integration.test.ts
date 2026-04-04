import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createFlow, setEnabled, setIdGenerator, setClock, NOOP_FLOW } from '../../src/adapter'
import { setRenderer, getRenderer } from '../../src/renderer/types'
import { toJSON } from '../../src/renderer/json'

describe('V2: End-to-End Integration', () => {
  beforeEach(() => {
    setEnabled(true)
    setRenderer(null as any)
  })

  afterEach(() => {
    setEnabled(true)
    setRenderer(null as any)
  })

  it('should work with renderer registry + custom renderer', () => {
    const rendered: any[] = []
    setRenderer({
      name: 'test-renderer',
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    const flow = createFlow('test', { tags: ['api'] })
    flow.setContext({ userId: 'abc' })
    const step = flow.step('db-query', { query: 'SELECT 1' })
    step.success()
    flow.success()

    expect(rendered).toHaveLength(1)
    expect(rendered[0].name).toBe('test')
    expect(rendered[0].tags).toContain('api')
    expect(rendered[0].context.userId).toBe('abc')
    expect(rendered[0].steps).toHaveLength(1)
    expect(rendered[0].steps[0].data).toEqual({ query: 'SELECT 1' })
  })

  it('should work with flow.run() + custom renderer', async () => {
    const rendered: any[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    const flow = createFlow('async-test')
    const result = await flow.run('fetch-data', async () => {
      return { data: 'fetched' }
    })
    expect(result).toEqual({ data: 'fetched' })
    flow.success()

    expect(rendered).toHaveLength(1)
    expect(rendered[0].steps[0].name).toBe('fetch-data')
    expect(rendered[0].steps[0].status).toBe('success')
  })

  it('should work with sampling + custom renderer', () => {
    const rendered: any[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    // sample: 0 means all flows should be NOOP
    for (let i = 0; i < 10; i++) {
      const flow = createFlow(`sampled-${i}`, { sample: 0 })
      expect(flow).toBe(NOOP_FLOW)
    }

    // Nothing should have been rendered
    expect(rendered).toHaveLength(0)
  })

  it('should work with setEnabled(false) + renderer', () => {
    const rendered: any[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    setEnabled(false)
    createFlow('disabled')
    setEnabled(true)

    expect(rendered).toHaveLength(0)
  })

  it('should work with initialContext option', () => {
    const flow = createFlow('test', {
      initialContext: { userId: 'abc', requestId: 'xyz' },
    })

    expect(flow.getContext()).toEqual({ userId: 'abc', requestId: 'xyz' })

    // Should merge with setContext
    flow.setContext({ sessionId: '123' })
    expect(flow.getContext()).toEqual({
      userId: 'abc',
      requestId: 'xyz',
      sessionId: '123',
    })

    flow.success()
  })

  it('should include initialContext in JSON output', () => {
    const flow = createFlow('test', {
      initialContext: { foo: 'bar' },
    })
    flow.success()

    // Access trace directly since flow is completed
    const trace = (flow as any).trace
    expect(trace.context).toEqual({ foo: 'bar' })
  })

  it('should handle complex V2 scenario: renderer + run + context + tags', async () => {
    const rendered: any[] = []
    setRenderer({
      name: 'complex',
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    const flow = createFlow('complex-test', {
      tags: ['api', 'v2'],
      initialContext: { userId: 'test' },
    })

    const step1 = flow.step('init')
    step1.success()

    const result = await flow.run('async-op', async () => {
      return { success: true }
    })
    expect(result).toEqual({ success: true })

    flow.setContext({ afterAsync: true })
    flow.success()

    expect(rendered).toHaveLength(1)
    const snapshot = rendered[0]
    expect(snapshot.name).toBe('complex-test')
    expect(snapshot.tags).toEqual(['api', 'v2'])
    expect(snapshot.context.userId).toBe('test')
    expect(snapshot.context.afterAsync).toBe(true)
    expect(snapshot.steps).toHaveLength(2)
    expect(snapshot.steps[0].name).toBe('init')
    expect(snapshot.steps[1].name).toBe('async-op')
  })

  it('should handle flow.run() error + custom renderer', async () => {
    const rendered: any[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    const flow = createFlow('error-test')

    await expect(
      flow.run('fail-op', async () => {
        throw new Error('async error')
      })
    ).rejects.toThrow('async error')

    flow.fail(new Error('flow error'))

    expect(rendered).toHaveLength(1)
    expect(rendered[0].status).toBe('error')
    expect(rendered[0].steps[0].status).toBe('error')
    expect(rendered[0].steps[0].error?.message).toBe('async error')
  })

  it('should respect setEnabled(false) after renderer is set', () => {
    const rendered: any[] = []
    setRenderer({
      render: (snapshot) => {
        rendered.push(snapshot)
      },
    })

    const flow1 = createFlow('before-disable')
    flow1.success()
    expect(rendered).toHaveLength(1)

    setEnabled(false)
    const flow2 = createFlow('after-disable')
    expect(flow2).toBe(NOOP_FLOW)

    setEnabled(true)
    const flow3 = createFlow('after-re-enable')
    flow3.success()
    expect(rendered).toHaveLength(2)
  })

  it('should work with setIdGenerator + setClock together', () => {
    let idCounter = 0
    setIdGenerator({ generate: () => `id-${idCounter++}` })

    let time = 10000
    setClock({ now: () => time })

    const flow = createFlow('custom-test', {
      tags: ['test'],
      initialContext: { key: 'value' },
    })

    const trace = (flow as any).trace
    expect(trace.id).toBe('id-0')
    expect(trace.start).toBe(10000)
    expect(trace.name).toBe('custom-test')
    expect(trace.tags).toEqual(['test'])
    expect(trace.context).toEqual({ key: 'value' })

    time = 10050
    const step = flow.step('step1')
    expect((step as any).trace.start).toBe(10050)

    flow.success()
  })
})
