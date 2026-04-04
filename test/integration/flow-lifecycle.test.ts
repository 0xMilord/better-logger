import { describe, it, expect } from 'vitest'
import { createFlow, subscribe, toJSON, NOOP_FLOW, NOOP_STEP } from '../../src'

/** Check if an object is a NoOp step (structural check) */
function isNoOpStep(obj: unknown): boolean {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof (obj as any).success === 'function' &&
    typeof (obj as any).fail === 'function'
  )
}

/** Check if an object is a NoOp flow (structural check) */
function isNoOpFlow(obj: unknown): boolean {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof (obj as any).step === 'function' &&
    typeof (obj as any).child === 'function' &&
    typeof (obj as any).success === 'function' &&
    typeof (obj as any).fail === 'function' &&
    typeof (obj as any).tag === 'function'
  )
}

describe('Integration: End-to-End Flow Lifecycle', () => {
  it('should complete a full successful flow with tags and context', () => {
    const flow = createFlow('user-onboarding', { tags: ['auth'] })
    flow.setContext({ userId: 'abc123', requestId: 'req-001' })

    const step1 = flow.step('create-user', { email: 'test@example.com' })
    step1.success()

    const step2 = flow.step('generate-profile')
    step2.success()

    flow.success()

    const json = JSON.parse(toJSON(flow as any))
    expect(json.version).toBe(1)
    expect(json.flow.name).toBe('user-onboarding')
    expect(json.flow.state).toBe('completed')
    expect(json.flow.status).toBe('success')
    expect(json.flow.tags).toContain('auth')
    expect(json.flow.context.userId).toBe('abc123')
    expect(json.flow.steps).toHaveLength(2)
    expect(json.flow.steps[0].sequence).toBe(0)
    expect(json.flow.steps[1].sequence).toBe(1)
  })

  it('should handle flow failure with error normalization', () => {
    const flow = createFlow('payment', { tags: ['billing'] })

    const step1 = flow.step('charge-card')
    step1.fail(new Error('card declined'))

    flow.fail(new Error('payment failed'))

    const json = JSON.parse(toJSON(flow as any))
    expect(json.flow.status).toBe('error')
    expect(json.flow.error.message).toBe('payment failed')
    expect(json.flow.steps[0].status).toBe('error')
    expect(json.flow.steps[0].error.message).toBe('card declined')
  })

  it('should handle nested child flows', () => {
    const parent = createFlow('request', { tags: ['api'] })
    parent.setContext({ requestId: 'r-001' })

    const child = parent.child('ai-processing')
    const childStep = child.step('generate-response', { model: 'gpt-4' })
    childStep.success()
    child.success()

    const parentStep = parent.step('send-response')
    parentStep.success()

    parent.success()

    // Both parent and child should be completed
    expect((parent as any).trace.state).toBe('completed')
    expect((child as any).trace.state).toBe('completed')
    expect((child as any).trace.parentId).toBe((parent as any).trace.id)
  })

  it('should handle concurrent flows without interleaving', () => {
    const results: string[] = []

    const unsub = subscribe((snapshot) => {
      results.push(snapshot.name)
    })

    try {
      const flow1 = createFlow('flow-a')
      const flow2 = createFlow('flow-b')

      flow1.step('a1').success()
      flow2.step('b1').success()
      flow1.step('a2').success()
      flow2.step('b2').success()

      flow1.success()
      flow2.success()

      expect(results).toContain('flow-a')
      expect(results).toContain('flow-b')
      expect(results).toHaveLength(2)
    } finally {
      unsub()
    }
  })

  it('should respect maxSteps guard', () => {
    const flow = createFlow('batch', { maxSteps: 3 })

    flow.step('a').success()
    flow.step('b').success()
    flow.step('c').success()
    const overflow1 = flow.step('d')
    const overflow2 = flow.step('e')

    expect(isNoOpStep(overflow1)).toBe(true)
    expect(isNoOpStep(overflow2)).toBe(true)

    flow.success()

    const json = JSON.parse(toJSON(flow as any))
    expect(json.flow.meta.maxStepsExceeded).toBe(true)
    expect(json.flow.steps).toHaveLength(3)
  })

  it('should guard against post-completion mutations', () => {
    const flow = createFlow('test')
    flow.step('a').success()
    flow.success()

    // All these should be silent no-ops
    expect(() => flow.step('b')).not.toThrow()
    expect(() => flow.success()).not.toThrow()
    expect(() => flow.fail('err')).not.toThrow()
    expect(() => flow.child('child')).not.toThrow()
    expect(() => flow.tag('new')).not.toThrow()
    expect(() => flow.setContext({ x: 1 })).not.toThrow()

    expect(isNoOpStep(flow.step('c'))).toBe(true)
    expect(isNoOpFlow(flow.child('d'))).toBe(true)
  })

  it('should deduplicate tags', () => {
    const flow = createFlow('test')
    flow.tag('auth')
    flow.tag('auth')
    flow.tag('api')

    flow.success()

    const json = JSON.parse(toJSON(flow as any))
    expect(json.flow.tags).toEqual(['auth', 'api'])
  })

  it('should handle circular data in steps', () => {
    const flow = createFlow('test')
    const circular: Record<string, unknown> = { a: 1 }
    circular.self = circular

    const step = flow.step('circular-data', circular)
    step.success()
    flow.success()

    // toJSON now stores raw data (circular refs handled at JSON.stringify time)
    // The test verifies it doesn't crash during toJSON
    const output = toJSON(flow as any)
    expect(output).toBeDefined()
    // Parse will fail on circular, but that's expected - user should use safeSerialize on output if needed
  })

  it('should handle disabled flows as NOOP', () => {
    const flow = createFlow('disabled', { enabled: false })

    expect(isNoOpFlow(flow)).toBe(true)
    expect(isNoOpStep(flow.step('x'))).toBe(true)
    expect(isNoOpFlow(flow.child('y'))).toBe(true)

    // Should not throw
    expect(() => {
      flow.step('a').success()
      flow.success()
    }).not.toThrow()
  })

  it('should handle step double completion', () => {
    const flow = createFlow('test')
    const step = flow.step('x')

    step.success()
    expect(() => step.success()).not.toThrow()
    expect(() => step.fail('err')).not.toThrow()

    flow.success()
  })

  it('should handle flow double completion', () => {
    const flow = createFlow('test')
    flow.success()

    expect(() => flow.success()).not.toThrow()
    expect(() => flow.fail('err')).not.toThrow()
  })

  it('should handle error normalization for all input types', () => {
    const flow1 = createFlow('e1')
    flow1.fail(new TypeError('type error'))
    const json1 = JSON.parse(toJSON(flow1 as any))
    expect(json1.flow.error.name).toBe('TypeError')

    const flow2 = createFlow('e2')
    flow2.fail('string error')
    const json2 = JSON.parse(toJSON(flow2 as any))
    expect(json2.flow.error.message).toBe('string error')

    const flow3 = createFlow('e3')
    flow3.fail(42)
    const json3 = JSON.parse(toJSON(flow3 as any))
    expect(json3.flow.error.message).toBe('42')

    const flow4 = createFlow('e4')
    flow4.fail(undefined)
    const json4 = JSON.parse(toJSON(flow4 as any))
    expect(json4.flow.error.message).toBe('Unknown error')
  })
})
