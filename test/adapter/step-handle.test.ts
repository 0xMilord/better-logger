import { describe, it, expect } from 'vitest'
import { StepHandleImpl } from '../../src/adapter/step-handle'
import type { StepTrace } from '../../src/core/types'
import { DateClock } from '../../src/adapter/clock'

function makeStep(): { step: StepHandleImpl; trace: StepTrace } {
  const trace: StepTrace = {
    id: 'step1',
    name: 'test-step',
    sequence: 0,
    state: 'running',
    status: 'pending',
    start: 1000,
    children: [],
  }
  const clock = new DateClock()
  return { step: new StepHandleImpl(trace, clock), trace }
}

describe('StepHandleImpl', () => {
  it('should start incomplete', () => {
    const { step } = makeStep()
    expect(step.isCompleted).toBe(false)
  })

  it('should expose trace', () => {
    const { step, trace } = makeStep()
    expect(step.trace).toBe(trace)
    expect(step.trace.name).toBe('test-step')
  })

  it('should complete successfully', () => {
    const { step, trace } = makeStep()
    step.success()
    expect(step.isCompleted).toBe(true)
    expect(trace.state).toBe('completed')
    expect(trace.status).toBe('success')
    expect(trace.end).toBeDefined()
  })

  it('should complete with error', () => {
    const { step, trace } = makeStep()
    step.fail(new Error('boom'))
    expect(step.isCompleted).toBe(true)
    expect(trace.state).toBe('completed')
    expect(trace.status).toBe('error')
    expect(trace.error?.message).toBe('boom')
  })

  it('should guard double success', () => {
    const { step, trace } = makeStep()
    step.success()
    const end1 = trace.end
    step.success()
    expect(trace.end).toBe(end1) // no second timestamp
  })

  it('should guard success after fail', () => {
    const { step, trace } = makeStep()
    step.fail('err')
    step.success() // should be no-op
    expect(step.isCompleted).toBe(true)
    expect(trace.status).toBe('error') // unchanged
  })

  it('should guard fail after success', () => {
    const { step, trace } = makeStep()
    step.success()
    step.fail('err') // should be no-op
    expect(trace.status).toBe('success') // unchanged
  })

  it('should guard double fail', () => {
    const { step, trace } = makeStep()
    step.fail('err1')
    const end1 = trace.end
    step.fail('err2') // should be no-op
    expect(trace.end).toBe(end1)
    expect(trace.error?.message).toBe('err1') // unchanged
  })

  it('should normalize error on fail', () => {
    const { step, trace } = makeStep()
    step.fail(undefined)
    expect(trace.error?.name).toBe('Error')
    expect(trace.error?.message).toBe('Unknown error')
  })

  it('should handle null error', () => {
    const { step, trace } = makeStep()
    step.fail(null)
    expect(trace.error?.message).toBe('null')
  })
})
