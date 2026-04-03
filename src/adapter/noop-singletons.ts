import { FlowHandle } from './flow-handle'
import { StepHandle } from './step-handle'

const noop = () => {}

/**
 * NoOp StepHandle — reused across all disabled/guarded paths.
 * Zero per-call allocations.
 */
export const NOOP_STEP: StepHandle = {
  success: noop,
  fail: noop,
}

/**
 * NoOp FlowHandle — reused across all disabled/guarded paths.
 * Zero per-call allocations.
 */
export const NOOP_FLOW: FlowHandle = {
  step: () => NOOP_STEP,
  child: () => NOOP_FLOW,
  tag: noop,
  tags: () => [],
  setContext: noop,
  getContext: () => ({}),
  success: noop,
  fail: noop,
}
