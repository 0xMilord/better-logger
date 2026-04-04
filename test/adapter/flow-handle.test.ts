import { describe, it, expect } from 'vitest'
import { createFlow, subscribe, NOOP_FLOW, NOOP_STEP } from '../../src/adapter'
import { DateClock } from '../../src/adapter/clock'
import { RandomIdGenerator } from '../../src/adapter/id-generator'
import { FlowHandleImpl } from '../../src/adapter/flow-handle'
import { NoOpRenderer } from '../../src/renderer/noop'

describe('FlowHandle', () => {
  it('should start incomplete', () => {
    const flow = createFlow('test')
    expect((flow as FlowHandleImpl).isCompleted).toBe(false)
  })

  it('should expose trace', () => {
    const flow = createFlow('test')
    const trace = (flow as FlowHandleImpl).trace
    expect(trace.name).toBe('test')
    expect(trace.state).toBe('running')
  })

  it('should mark completed after success', () => {
    const flow = createFlow('test')
    flow.success()
    expect((flow as FlowHandleImpl).isCompleted).toBe(true)
  })

  it('should disable child when parent has enabled:false', () => {
    // createFlow returns NOOP_FLOW for enabled:false, so test FlowHandleImpl directly
    const trace: any = {
      id: 'p1', name: 'parent', state: 'running',
      tags: [], start: Date.now(), context: {}, steps: [],
    }
    const flow = new FlowHandleImpl(
      trace,
      new DateClock(),
      new RandomIdGenerator(),
      new NoOpRenderer(),
      { enabled: false }
    )
    expect(flow.child('child')).toBe(NOOP_FLOW)
  })

  it('should create a flow with running state', () => {
    const flow = createFlow('test')
    const trace = (flow as FlowHandleImpl).trace
    expect(trace.state).toBe('running')
    expect(trace.name).toBe('test')
    expect(trace.tags).toEqual([])
    expect(trace.context).toEqual({})
    expect(trace.steps).toEqual([])
  })

  it('should create a flow with tags', () => {
    const flow = createFlow('test', { tags: ['auth', 'api'] })
    expect((flow as FlowHandleImpl).trace.tags).toEqual(['auth', 'api'])
  })

  it('should return NOOP_FLOW when disabled', () => {
    const flow1 = createFlow('x', { enabled: false })
    const flow2 = createFlow('y', { enabled: false })
    expect(flow1).toBe(NOOP_FLOW)
    expect(flow2).toBe(NOOP_FLOW)
  })

  it('should create steps with sequence numbers', () => {
    const flow = createFlow('test')
    const s1 = flow.step('first')
    const s2 = flow.step('second')

    const trace = (flow as FlowHandleImpl).trace
    expect(trace.steps[0].sequence).toBe(0)
    expect(trace.steps[1].sequence).toBe(1)
  })

  it('should complete step successfully', () => {
    const flow = createFlow('test')
    const step = flow.step('x')
    step.success()

    const trace = (flow as FlowHandleImpl).trace
    expect(trace.steps[0].state).toBe('completed')
    expect(trace.steps[0].status).toBe('success')
    expect(trace.steps[0].end).toBeDefined()
  })

  it('should fail step with normalized error', () => {
    const flow = createFlow('test')
    const step = flow.step('x')
    step.fail(new Error('timeout'))

    const trace = (flow as FlowHandleImpl).trace
    expect(trace.steps[0].status).toBe('error')
    expect(trace.steps[0].error?.message).toBe('timeout')
  })

  it('should complete flow successfully', () => {
    const flow = createFlow('test')
    flow.success()

    const trace = (flow as FlowHandleImpl).trace
    expect(trace.state).toBe('completed')
    expect(trace.status).toBe('success')
    expect(trace.end).toBeDefined()
  })

  it('should fail flow with normalized error', () => {
    const flow = createFlow('test')
    flow.fail(new Error('crash'))

    const trace = (flow as FlowHandleImpl).trace
    expect(trace.state).toBe('completed')
    expect(trace.status).toBe('error')
    expect(trace.error?.message).toBe('crash')
  })

  it('should guard against double completion', () => {
    const flow = createFlow('test')
    flow.success()
    // Second call should be silent no-op
    expect(() => flow.success()).not.toThrow()
  })

  it('should return NOOP_STEP after flow completion', () => {
    const flow = createFlow('test')
    flow.success()
    expect(flow.step('late')).toBe(NOOP_STEP)
  })

  it('should manage context', () => {
    const flow = createFlow('test')
    flow.setContext({ userId: 'abc' })
    flow.setContext({ requestId: 'xyz' })

    const ctx = flow.getContext()
    expect(ctx.userId).toBe('abc')
    expect(ctx.requestId).toBe('xyz')
  })

  it('should manage tags with deduplication', () => {
    const flow = createFlow('test')
    flow.tag('auth')
    flow.tag('auth') // duplicate
    flow.tag('api')

    const tags = flow.tags()
    expect(tags).toEqual(['auth', 'api'])
    expect(tags).not.toBe((flow as FlowHandleImpl).trace.tags) // returns copy
  })

  it('should enforce maxSteps guard', () => {
    const flow = createFlow('test', { maxSteps: 2 })
    const s1 = flow.step('a')
    const s2 = flow.step('b')
    const s3 = flow.step('c') // should be NOOP_STEP

    expect(s1).not.toBe(NOOP_STEP)
    expect(s2).not.toBe(NOOP_STEP)
    expect(s3).toBe(NOOP_STEP)

    const trace = (flow as FlowHandleImpl).trace
    expect(trace.meta?.maxStepsExceeded).toBe(true)
  })

  it('should create child flows', () => {
    const parent = createFlow('parent')
    const child = parent.child('child')

    expect(child).not.toBe(NOOP_FLOW)
    const childTrace = (child as FlowHandleImpl).trace
    expect(childTrace.parentId).toBe((parent as FlowHandleImpl).trace.id)
    expect(childTrace.context).toEqual({}) // inherits empty from parent
  })

  it('should inherit context in child flows', () => {
    const parent = createFlow('parent')
    parent.setContext({ userId: 'abc' })
    const child = parent.child('child')

    const childCtx = child.getContext()
    expect(childCtx.userId).toBe('abc')
  })

  it('should keep flows independent', () => {
    const f1 = createFlow('flow1')
    const f2 = createFlow('flow2')

    f1.setContext({ a: 1 })
    f2.setContext({ b: 2 })

    expect(f1.getContext()).toEqual({ a: 1 })
    expect(f2.getContext()).toEqual({ b: 2 })
  })

  it('should fire subscribers on completion', () => {
    let received = false
    const unsubscribe = subscribe((snapshot) => {
      received = true
      expect(snapshot.state).toBe('completed')
    })

    try {
      const flow = createFlow('test')
      flow.success()
      expect(received).toBe(true)
    } finally {
      unsubscribe()
    }
  })

  it('should allow unsubscribe', () => {
    let count = 0
    const unsubscribe = subscribe(() => {
      count++
    })

    const flow1 = createFlow('test1')
    flow1.success()
    expect(count).toBe(1)

    unsubscribe()

    const flow2 = createFlow('test2')
    flow2.success()
    expect(count).toBe(1) // should not increment
  })

  it('should execute flow.run() and auto-complete step on success', async () => {
    const flow = createFlow('test')
    const result = await (flow as any).run('async-step', async () => 'done')
    expect(result).toBe('done')
    flow.success()
  })

  it('should execute flow.run() and auto-fail step on error', async () => {
    const flow = createFlow('test')
    await expect(
      (flow as any).run('fail-step', async () => {
        throw new Error('fail')
      })
    ).rejects.toThrow('fail')
    flow.fail(new Error('flow failed'))
  })

  it('should execute flow.run() without step tracking when flow is completed', async () => {
    const flow = createFlow('test')
    flow.success()
    const result = await (flow as any).run('late', async () => 'executed')
    expect(result).toBe('executed')
  })
})
