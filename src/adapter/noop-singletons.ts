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
  run: (_, fn) => fn(),
}
