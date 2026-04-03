import { describe, it, expect } from 'vitest'
import { NoOpRenderer } from '../../src/renderer/noop'
import { createSnapshot } from '../../src/renderer/snapshot'
import type { FlowTrace } from '../../src/core/types'

describe('NoOpRenderer', () => {
  it('should swallow output without error', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'success',
      tags: ['x'],
      start: 1000,
      end: 2000,
      context: {},
      steps: [],
    }
    const snapshot = createSnapshot(trace)
    const renderer = new NoOpRenderer()

    expect(() => renderer.render(snapshot)).not.toThrow()
  })

  it('should produce no console output', () => {
    const logSpy = vi.spyOn(console, 'log')
    const errorSpy = vi.spyOn(console, 'error')

    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'error',
      tags: [],
      start: 1000,
      end: 2000,
      error: { name: 'Error', message: 'fail' },
      context: {},
      steps: [],
    }

    new NoOpRenderer().render(createSnapshot(trace))

    expect(logSpy).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()

    logSpy.mockRestore()
    errorSpy.mockRestore()
  })
})
