export { FlowHandle } from './flow-handle'
export { StepHandle } from './step-handle'
export { RandomIdGenerator, type IdGenerator } from './id-generator'
export { DateClock, PerfClock, createAutoClock, type Clock } from './clock'
export { normalizeError } from './error-normalizer'
export { safeSerialize, SerializeOptions } from './safe-serializer'
export { NOOP_FLOW, NOOP_STEP, NoOpStepHandle, NoOpFlowHandle } from './noop-singletons'

import { FlowTrace, FlowOptions } from '../core/types'
import { FlowHandle, FlowHandleImpl, subscribe } from './flow-handle'
import { RandomIdGenerator, IdGenerator } from './id-generator'
import { DateClock, Clock } from './clock'
import { ConsoleRenderer } from '../renderer/console'
import { _getActiveRenderer } from '../renderer/types'
import { NOOP_FLOW } from './noop-singletons'

// Default instances
let _defaultIdGen: IdGenerator = new RandomIdGenerator()
let _defaultClock: Clock = new DateClock()
const _defaultRenderer = new ConsoleRenderer()

// Global enabled flag — V2
let _globalEnabled = true

/**
 * Set the global enabled state for all new flows. V2 feature.
 * Affects only flows created after this call — in-flight flows retain their state.
 *
 * @param enabled - true to enable, false to disable all new flows
 */
export function setEnabled(enabled: boolean): void {
  _globalEnabled = enabled
}

/**
 * Get the current global enabled state. V2 feature.
 */
export function isEnabled(): boolean {
  return _globalEnabled
}

/**
 * Override the default ID generator. V2 feature.
 * Affects only flows created after this call.
 *
 * @param idGen - The ID generator to use
 */
export function setIdGenerator(idGen: IdGenerator): void {
  _defaultIdGen = idGen
}

/**
 * Override the default clock. V2 feature.
 * Affects only flows created after this call.
 *
 * @param clock - The clock to use
 */
export function setClock(clock: Clock): void {
  _defaultClock = clock
}

/**
 * Get the current default ID generator (for testing). Internal.
 */
export function _getIdGen(): IdGenerator {
  return _defaultIdGen
}

/**
 * Get the current default clock (for testing). Internal.
 */
export function _getClock(): Clock {
  return _defaultClock
}

/**
 * Create a new execution flow with a human-readable name and optional configuration.
 *
 * @param name - Human-readable flow name
 * @param options - Optional configuration (enabled, tags, maxSteps, sample, initialContext)
 * @returns FlowHandle for interacting with the flow
 */
export function createFlow<Data = unknown>(name: string, options?: FlowOptions): FlowHandle<Data> {
  // V2: Check global enabled state
  if (!_globalEnabled) {
    return NOOP_FLOW
  }

  // V2: Check sampling
  const sampleRate = options?.sample ?? 1.0
  if (sampleRate < 1.0 && Math.random() > sampleRate) {
    return NOOP_FLOW
  }

  // Silent mode — return NoOp singleton
  if (options?.enabled === false) {
    return NOOP_FLOW
  }

  // V2: Use active renderer (global or default)
  const renderer = _getActiveRenderer(_defaultRenderer)

  const trace: FlowTrace = {
    id: _defaultIdGen.generate(),
    name,
    state: 'running',
    tags: options?.tags ?? [],
    start: _defaultClock.now(),
    context: options?.initialContext ? { ...options.initialContext } : {},
    steps: [],
  }

  return new FlowHandleImpl(
    trace,
    _defaultClock,
    _defaultIdGen,
    renderer,
    options ?? {}
  )
}

export { subscribe }
