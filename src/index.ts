/**
 * @better-logger/core — Execution flow debugger for modern apps.
 *
 * Zero deps. Works everywhere. <10KB.
 *
 * @packageDocumentation
 */

// ============================================================
// V3+: Unified better.log API (Core ≤ 5 functions)
// ============================================================
export { better } from './log'
export type { LogCallOptions, BetterFlowOptions } from './log'

// ============================================================
// V1/V2: Backward-compatible exports (deprecated — use better.* instead)
// ============================================================

/** @deprecated Use `better.flow()` instead */
export {
  createFlow,
  setEnabled,
  isEnabled,
  setIdGenerator,
  setClock,
  NOOP_FLOW,
  NOOP_STEP,
} from './adapter'

/** @deprecated Use `better.subscribe()` instead */
export { subscribe } from './adapter'
export type { FlowListener } from './adapter/flow-handle'

/** @deprecated Use `better.toJSON()` instead */
export { toJSON, safeSerialize, normalizeError } from './renderer'
export type { SerializeOptions } from './adapter/safe-serializer'

/** @deprecated Use `better.setEnabled()` and `better.subscribe()` instead */
export { setRenderer, getRenderer } from './renderer/types'

// Core types
export {
  FlowTrace,
  StepTrace,
  FlowOptions,
  FlowState,
  FlowStatus,
  StepStatus,
  NormalizedError,
} from './core'

// Type exports
export type {
  FlowRenderer,
  Clock,
  IdGenerator,
  NoOpFlowHandle,
  NoOpStepHandle,
} from './renderer/types'
