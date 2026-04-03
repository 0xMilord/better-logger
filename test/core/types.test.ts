import { describe, it, expect } from 'vitest'
import {
  FlowState,
  FlowStatus,
  StepStatus,
  FlowTrace,
  StepTrace,
  FlowOptions,
  NormalizedError,
} from '../../src/core'

describe('Core Types', () => {
  it('should allow creating a valid FlowTrace', () => {
    const trace: FlowTrace = {
      id: 'abc123',
      name: 'test-flow',
      state: 'running',
      tags: [],
      start: Date.now(),
      context: {},
      steps: [],
    }

    expect(trace.id).toBe('abc123')
    expect(trace.name).toBe('test-flow')
    expect(trace.state).toBe('running')
    expect(trace.tags).toEqual([])
    expect(trace.context).toEqual({})
    expect(trace.steps).toEqual([])
  })

  it('should allow creating a valid StepTrace', () => {
    const step: StepTrace = {
      id: 'step1',
      name: 'test-step',
      sequence: 0,
      state: 'running',
      status: 'pending',
      start: Date.now(),
      children: [],
    }

    expect(step.id).toBe('step1')
    expect(step.sequence).toBe(0)
    expect(step.status).toBe('pending')
    expect(step.children).toEqual([])
  })

  it('should support FlowOptions with all fields', () => {
    const options: FlowOptions = {
      enabled: true,
      tags: ['auth', 'api'],
      maxSteps: 100,
    }

    expect(options.enabled).toBe(true)
    expect(options.tags).toEqual(['auth', 'api'])
    expect(options.maxSteps).toBe(100)
  })

  it('should support NormalizedError shape', () => {
    const error: NormalizedError = {
      name: 'TypeError',
      message: 'Cannot read property of undefined',
      stack: 'at foo.js:1:1',
    }

    expect(error.name).toBe('TypeError')
    expect(error.message).toBe('Cannot read property of undefined')
    expect(error.stack).toBe('at foo.js:1:1')
  })

  it('should support optional fields on FlowTrace', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'success',
      tags: ['test'],
      start: 1000,
      end: 2000,
      error: { name: 'Error', message: 'test' },
      context: { userId: 'abc' },
      steps: [],
      meta: { maxStepsExceeded: true },
    }

    expect(trace.state).toBe('completed')
    expect(trace.status).toBe('success')
    expect(trace.end).toBe(2000)
    expect(trace.meta?.maxStepsExceeded).toBe(true)
  })
})
