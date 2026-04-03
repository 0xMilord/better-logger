/** No-op function placeholder */
const noop = () => {}

/**
 * NoOp StepHandle shape — reused across all disabled/guarded paths.
 * Defined inline to avoid circular dependency with flow-handle.ts.
 */
export interface NoOpStepHandle {
  success(): void
  fail(error?: unknown): void
}

/**
 * NoOp FlowHandle shape — reused across all disabled/guarded paths.
 * Defined inline to avoid circular dependency with flow-handle.ts.
 */
export interface NoOpFlowHandle {
  step(): NoOpStepHandle
  child(): NoOpFlowHandle
  tag(name: string): void
  tags(): string[]
  setContext(context: Record<string, unknown>): void
  getContext(): Record<string, unknown>
  success(): void
  fail(error?: unknown): void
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
}
