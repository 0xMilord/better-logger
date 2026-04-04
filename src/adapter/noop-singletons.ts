/** No-op function placeholder */
const noop = () => {}

/**
 * NoOp StepHandle — reused across all disabled/guarded paths.
 * Type matches FlowHandle's StepHandle exactly.
 */
export interface NoOpStepHandle {
  success(): void
  fail(error?: unknown): void
}

/**
 * NoOp FlowHandle — reused across all disabled/guarded paths.
 * Type signature matches FlowHandle interface exactly.
 */
export interface NoOpFlowHandle {
  step(name: string, data?: unknown): NoOpStepHandle
  child(name: string): NoOpFlowHandle
  tag(name: string): void
  tags(): string[]
  setContext(context: Record<string, unknown>): void
  getContext(): Record<string, unknown>
  success(): void
  fail(error?: unknown): void
  run<T>(name: string, fn: () => Promise<T>): Promise<T>
}

export const NOOP_STEP: NoOpStepHandle = {
  success: noop,
  fail: noop,
}

export const NOOP_FLOW: NoOpFlowHandle = {
  step: () => NOOP_STEP,
  child: () => NOOP_FLOW,
  tag: noop,
  tags: () => [],
  setContext: noop,
  getContext: () => ({}),
  success: noop,
  fail: noop,
  run: <T>(_: string, fn: () => Promise<T>): Promise<T> => {
    // Execute fn and ensure result is wrapped in Promise for type safety
    try {
      const result = fn()
      // If fn returns a Promise, return it; otherwise wrap in resolved Promise
      return result instanceof Promise ? result : Promise.resolve(result)
    } catch (err) {
      return Promise.reject(err)
    }
  },
}
