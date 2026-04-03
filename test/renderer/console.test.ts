import { describe, it, expect } from 'vitest'
import { ConsoleRenderer } from '../../src/renderer/console'
import { createSnapshot } from '../../src/renderer/snapshot'
import type { FlowTrace } from '../../src/core/types'

describe('ConsoleRenderer', () => {
  it('should render a successful flow', () => {
    const trace: FlowTrace = {
      id: 'abc12345',
      name: 'test-flow',
      state: 'completed',
      status: 'success',
      tags: ['auth'],
      start: 1000,
      end: 1500,
      context: {},
      steps: [],
    }

    const snapshot = createSnapshot(trace)
    const renderer = new ConsoleRenderer()

    // Should not throw
    expect(() => renderer.render(snapshot)).not.toThrow()
  })

  it('should render a failed flow', () => {
    const trace: FlowTrace = {
      id: 'abc12345',
      name: 'test-flow',
      state: 'completed',
      status: 'error',
      tags: [],
      start: 1000,
      end: 1500,
      error: { name: 'Error', message: 'timeout' },
      context: {},
      steps: [],
    }

    const snapshot = createSnapshot(trace)
    const renderer = new ConsoleRenderer()

    expect(() => renderer.render(snapshot)).not.toThrow()
  })

  it('should render steps with status', () => {
    const trace: FlowTrace = {
      id: 'abc12345',
      name: 'test',
      state: 'completed',
      status: 'success',
      tags: [],
      start: 1000,
      end: 2000,
      context: {},
      steps: [
        {
          id: 's1',
          name: 'step-a',
          sequence: 0,
          state: 'completed',
          status: 'success',
          start: 1100,
          end: 1500,
          children: [],
        },
        {
          id: 's2',
          name: 'step-b',
          sequence: 1,
          state: 'completed',
          status: 'error',
          start: 1500,
          end: 1900,
          error: { name: 'Error', message: 'fail' },
          children: [],
        },
      ],
    }

    const snapshot = createSnapshot(trace)
    const renderer = new ConsoleRenderer()

    expect(() => renderer.render(snapshot)).not.toThrow()
  })

  it('should render inline data for steps', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'success',
      tags: [],
      start: 1000,
      end: 2000,
      context: {},
      steps: [
        {
          id: 's1',
          name: 'db-query',
          sequence: 0,
          state: 'completed',
          status: 'success',
          start: 1100,
          end: 1500,
          data: { query: 'SELECT * FROM users', result: 42 },
          children: [],
        },
      ],
    }

    const snapshot = createSnapshot(trace)
    const renderer = new ConsoleRenderer()

    expect(() => renderer.render(snapshot)).not.toThrow()
  })

  it('should render maxSteps warning', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'success',
      tags: [],
      start: 1000,
      end: 2000,
      context: {},
      steps: [],
      meta: { maxStepsExceeded: true },
    }

    const snapshot = createSnapshot(trace)
    const renderer = new ConsoleRenderer()

    expect(() => renderer.render(snapshot)).not.toThrow()
  })
})
