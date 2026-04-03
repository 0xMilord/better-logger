import { describe, it, expect } from 'vitest'
import { ConsoleRenderer } from '../../src/renderer/console'
import { createSnapshot } from '../../src/renderer/snapshot'
import type { FlowTrace } from '../../src/core/types'

describe('ConsoleRenderer', () => {
  it('should render a successful flow with correct format', () => {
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
    const lines: string[] = []
    const origLog = console.log
    console.log = (msg: string) => lines.push(msg)

    new ConsoleRenderer().render(snapshot)
    console.log = origLog

    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('🚀')
    expect(lines[0]).toContain('[flow:test-flow]')
    expect(lines[0]).toContain('[auth]')
    expect(lines[0]).toContain('tid: abc12345')
    expect(lines[0]).toContain('🏁')
    expect(lines[0]).toContain('success')
    expect(lines[0]).toContain('500ms')
  })

  it('should render a failed flow with error message', () => {
    const trace: FlowTrace = {
      id: 'abc12345',
      name: 'fail-flow',
      state: 'completed',
      status: 'error',
      tags: [],
      start: 1000,
      end: 2000,
      error: { name: 'Error', message: 'timeout' },
      context: {},
      steps: [],
    }
    const snapshot = createSnapshot(trace)
    const lines: string[] = []
    const origErr = console.error
    console.error = (msg: string) => lines.push(msg)

    new ConsoleRenderer().render(snapshot)
    console.error = origErr

    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('🔥')
    expect(lines[0]).toContain('[flow:fail-flow]')
    expect(lines[0]).toContain('failed')
    expect(lines[0]).toContain('timeout')
  })

  it('should render steps with status and duration', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'success',
      tags: [],
      start: 1000,
      end: 3000,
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
          end: 2500,
          error: { name: 'Error', message: 'fail' },
          children: [],
        },
      ],
    }
    const snapshot = createSnapshot(trace)
    const lines: string[] = []
    const origLog = console.log
    console.log = (msg: string) => lines.push(msg)

    new ConsoleRenderer().render(snapshot)
    console.log = origLog

    const output = lines.join('\n')
    expect(output).toContain('→ step-a')
    expect(output).toContain('✓ step-a')
    expect(output).toContain('400ms')
    expect(output).toContain('→ step-b')
    expect(output).toContain('✗ step-b')
    expect(output).toContain('error: fail')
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
    const lines: string[] = []
    const origLog = console.log
    console.log = (msg: string) => lines.push(msg)

    new ConsoleRenderer().render(snapshot)
    console.log = origLog

    const output = lines.join('\n')
    expect(output).toContain('data:')
    expect(output).toContain('query')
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
    const lines: string[] = []
    const origLog = console.log
    console.log = (msg: string) => lines.push(msg)

    new ConsoleRenderer().render(snapshot)
    console.log = origLog

    expect(lines[0]).toContain('maxSteps exceeded')
  })

  it('should NOT render without tags when tags empty', () => {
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
    }
    const snapshot = createSnapshot(trace)
    const lines: string[] = []
    const origLog = console.log
    console.log = (msg: string) => lines.push(msg)

    new ConsoleRenderer().render(snapshot)
    console.log = origLog

    expect(lines[0]).not.toContain('[]')
  })

  it('should use console.error for failures', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'error',
      tags: [],
      start: 1000,
      end: 2000,
      error: { name: 'Error', message: 'x' },
      context: {},
      steps: [],
    }
    let errorCalled = false
    const origErr = console.error
    console.error = () => { errorCalled = true }

    new ConsoleRenderer().render(createSnapshot(trace))
    console.error = origErr

    expect(errorCalled).toBe(true)
  })
})
