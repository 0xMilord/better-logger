/**
 * @better-logger/core — Execution flow debugger for modern apps.
 *
 * Zero deps. Works everywhere. <10KB.
 *
 * @packageDocumentation
 */

// V3: Zero-friction better.log API
export { better } from './log'
export type { LogAPI as BetterLogAPI, LogCallOptions } from './log'

// V1/V2: Explicit flow API
export {
  createFlow,
  subscribe,
  setEnabled,
  isEnabled,
  setIdGenerator,
  setClock,
  NOOP_FLOW,
  NOOP_STEP,
} from './adapter'
export type { FlowListener } from './adapter/flow-handle'
export { toJSON, safeSerialize, normalizeError } from './renderer'
export type { SerializeOptions } from './adapter/safe-serializer'
export { setRenderer, getRenderer } from './renderer/types'
export {
  FlowTrace,
  StepTrace,
  FlowOptions,
  FlowState,
  FlowStatus,
  StepStatus,
  NormalizedError,
} from './core'
export type {
  FlowRenderer,
  Clock,
  IdGenerator,
  NoOpFlowHandle,
  NoOpStepHandle,
} from './renderer/types'
