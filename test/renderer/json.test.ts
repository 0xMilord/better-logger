import { describe, it, expect } from 'vitest'
import { JSONRenderer, toJSON } from '../../src/renderer/json'
import type { FlowTrace } from '../../src/core/types'

describe('JSONRenderer', () => {
  it('should render a valid JSON output', () => {
    const trace: FlowTrace = {
      id: 'abc12345',
      name: 'test-flow',
      state: 'completed',
      status: 'success',
      tags: ['auth'],
      start: 1000,
      end: 1500,
      context: { userId: 'abc' },
      steps: [],
    }
    const renderer = new JSONRenderer()
    expect(() => renderer.render(trace)).not.toThrow()
  })

  it('should produce versioned output', () => {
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

    const json = JSON.parse(toJSON(trace))
    expect(json.version).toBe(1)
  })

  it('should include all flow fields', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'completed',
      status: 'error',
      tags: ['api'],
      start: 1000,
      end: 2000,
      error: { name: 'Error', message: 'fail' },
      context: { key: 'val' },
      steps: [],
      meta: { maxStepsExceeded: true },
    }

    const json = JSON.parse(toJSON(trace))
    expect(json.flow.id).toBe('abc')
    expect(json.flow.name).toBe('test')
    expect(json.flow.state).toBe('completed')
    expect(json.flow.status).toBe('error')
    expect(json.flow.tags).toEqual(['api'])
    expect(json.flow.start).toBe(1000)
    expect(json.flow.end).toBe(2000)
    expect(json.flow.error.message).toBe('fail')
    expect(json.flow.context).toEqual({ key: 'val' })
    expect(json.flow.meta.maxStepsExceeded).toBe(true)
  })

  it('should omit undefined values', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'test',
      state: 'running',
      tags: [],
      start: 1000,
      context: {},
      steps: [],
    }

    const json = JSON.parse(toJSON(trace))
    expect(json.flow.end).toBeUndefined()
    expect(json.flow.status).toBeUndefined()
    expect(json.flow.error).toBeUndefined()
    expect(json.flow.meta).toBeUndefined()
  })

  it('should serialize steps with sequence numbers', () => {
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
          error: { name: 'Error', message: 'boom' },
          children: [],
        },
      ],
    }

    const json = JSON.parse(toJSON(trace))
    expect(json.flow.steps).toHaveLength(2)
    expect(json.flow.steps[0].sequence).toBe(0)
    expect(json.flow.steps[1].sequence).toBe(1)
    expect(json.flow.steps[1].error.message).toBe('boom')
  })

  it('should handle step data as raw data (not serialized)', () => {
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
          data: { query: 'SELECT 1' },
          children: [],
        },
      ],
    }

    const json = JSON.parse(toJSON(trace))
    // Data is safeSerialized (string), then parsed back to object
    expect(json.flow.steps[0].data).toEqual({ query: 'SELECT 1' })
  })

  it('should handle child steps', () => {
    const trace: FlowTrace = {
      id: 'abc',
      name: 'parent',
      state: 'completed',
      status: 'success',
      tags: [],
      start: 1000,
      end: 3000,
      context: {},
      steps: [
        {
          id: 's1',
          name: 'outer',
          sequence: 0,
          state: 'completed',
          status: 'success',
          start: 1100,
          end: 2500,
          children: [
            {
              id: 'c1',
              name: 'inner',
              sequence: 0,
              state: 'completed',
              status: 'success',
              start: 1200,
              end: 2000,
              children: [],
            },
          ],
        },
      ],
    }

    const json = JSON.parse(toJSON(trace))
    expect(json.flow.steps[0].children).toHaveLength(1)
    expect(json.flow.steps[0].children[0].name).toBe('inner')
  })

  it('should include parentId when present', () => {
    const trace: FlowTrace = {
      id: 'child-id',
      name: 'child-flow',
      parentId: 'parent-id',
      state: 'completed',
      status: 'success',
      tags: [],
      start: 1000,
      end: 2000,
      context: {},
      steps: [],
    }

    const json = JSON.parse(toJSON(trace))
    expect(json.flow.parentId).toBe('parent-id')
  })

  it('should omit children when empty', () => {
    const trace: FlowTrace = {
      id: 'abc', name: 'test',
      state: 'completed', status: 'success',
      tags: [], start: 1000, end: 2000,
      context: {},
      steps: [
        {
          id: 's1', name: 'step', sequence: 0,
          state: 'completed', status: 'success',
          start: 1100, end: 1500,
          children: [],
        },
      ],
    }

    const json = JSON.parse(toJSON(trace))
    // Empty children should NOT be included
    expect(json.flow.steps[0].children).toBeUndefined()
  })

  it('should omit end when step is pending', () => {
    const trace: FlowTrace = {
      id: 'abc', name: 'test',
      state: 'running', tags: [],
      start: 1000, context: {},
      steps: [
        {
          id: 's1', name: 'pending-step', sequence: 0,
          state: 'running', status: 'pending',
          start: 1100, children: [],
        },
      ],
    }

    const json = JSON.parse(toJSON(trace))
    expect(json.flow.steps[0].end).toBeUndefined()
  })
})
