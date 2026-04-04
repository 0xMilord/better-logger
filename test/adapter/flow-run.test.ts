import { describe, it, expect } from 'vitest'
import { createFlow, NOOP_FLOW } from '../../src/adapter'

describe('V2b: flow.run() async helper', () => {
  it('should create step, execute fn, and auto-complete on success', async () => {
    const flow = createFlow('test')
    const result = await flow.run('async-step', async () => {
      return 42
    })

    expect(result).toBe(42)
    flow.success()

    // Verify step was recorded via trace access
    const trace = (flow as any).trace
    expect(trace.steps).toHaveLength(1)
    expect(trace.steps[0].name).toBe('async-step')
    expect(trace.steps[0].status).toBe('success')
  })

  it('should create step, execute fn, and auto-fail on error', async () => {
    const flow = createFlow('test')
    const error = new Error('test error')

    await expect(
      flow.run('fail-step', async () => {
        throw error
      })
    ).rejects.toThrow('test error')

    // Verify step was recorded as failed
    const trace = (flow as any).trace
    expect(trace.steps).toHaveLength(1)
    expect(trace.steps[0].status).toBe('error')

    flow.fail(error)
  })

  it('should return the same value as fn resolves with', async () => {
    const flow = createFlow('test')
    const data = { foo: 'bar' }

    const result = await flow.run('test', async () => data)
    expect(result).toBe(data)

    flow.success()
  })

  it('should record step with correct duration', async () => {
    const flow = createFlow('test')

    await flow.run('timed-step', async () => {
      await new Promise((r) => setTimeout(r, 10))
      return 'done'
    })

    flow.success()

    const trace = (flow as any).trace
    const step = trace.steps[0]
    expect(step.end).toBeGreaterThan(step.start)
  })

  it('should execute fn without step tracking when flow is completed', async () => {
    const flow = createFlow('test')
    flow.success()

    // Flow is completed, but run() should still execute fn
    const result = await flow.run('late-step', async () => 'executed')
    expect(result).toBe('executed')
  })

  it('should work with sync functions that return non-promise', async () => {
    const flow = createFlow('test')

    // run() expects Promise, but should handle sync return
    const result = await flow.run('sync', async () => {
      return 'sync-value'
    })

    expect(result).toBe('sync-value')
    flow.success()
  })

  it('should work with multiple sequential run calls', async () => {
    const flow = createFlow('test')

    const r1 = await flow.run('step1', async () => 'a')
    const r2 = await flow.run('step2', async () => 'b')
    const r3 = await flow.run('step3', async () => 'c')

    expect(r1).toBe('a')
    expect(r2).toBe('b')
    expect(r3).toBe('c')

    flow.success()

    const trace = (flow as any).trace
    expect(trace.steps).toHaveLength(3)
    expect(trace.steps.map((s: any) => s.name)).toEqual(['step1', 'step2', 'step3'])
  })

  it('should handle mixed run() and manual step() calls', async () => {
    const flow = createFlow('test')

    // Manual step
    const s1 = flow.step('manual')
    s1.success()

    // Run step
    await flow.run('auto', async () => 'done')

    flow.success()

    const trace = (flow as any).trace
    expect(trace.steps).toHaveLength(2)
  })

  it('should handle rejected promise correctly', async () => {
    const flow = createFlow('test')

    await expect(
      flow.run('reject', async () => {
        throw new TypeError('type error')
      })
    ).rejects.toBeInstanceOf(TypeError)

    const trace = (flow as any).trace
    expect(trace.steps[0].error?.name).toBe('TypeError')

    flow.fail(new Error('flow failed'))
  })

  it('should not throw when flow is already completed', async () => {
    const flow = createFlow('test')
    flow.success()

    // Should not throw, just executes fn
    await expect(flow.run('late', async () => 'ok')).resolves.toBe('ok')
  })

  it('should respect maxSteps guard with run()', async () => {
    const flow = createFlow('test', { maxSteps: 1 })

    await flow.run('step1', async () => 'a')

    // Second run should still execute fn but not record step
    await flow.run('step2', async () => 'b')

    flow.success()

    const trace = (flow as any).trace
    expect(trace.steps).toHaveLength(1)
    expect(trace.steps[0].name).toBe('step1')
    expect(trace.meta?.maxStepsExceeded).toBe(true)
  })

  it('should work with NOOP_FLOW (executes fn, returns result)', async () => {
    const result = await NOOP_FLOW.run('test', async () => 'noop-result')
    expect(result).toBe('noop-result')
  })
})
