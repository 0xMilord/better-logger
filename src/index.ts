/**
 * @better-logger/core — Execution flow debugger for modern apps.
 *
 * Zero deps. Works everywhere. <10KB.
 *
 * @packageDocumentation
 */

// V3: Zero-friction log API
export { log } from './log'
export type { LogAPI, LogCallOptions } from './log'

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
export { toJSON } from './renderer'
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
export type { FlowRenderer } from './renderer/types'
export type { Clock, IdGenerator } from './adapter'
