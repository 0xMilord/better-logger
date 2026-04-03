export { FlowHandle } from './flow-handle'
export { StepHandle } from './step-handle'
export { RandomIdGenerator } from './id-generator'
export { DateClock } from './clock'
export { normalizeError } from './error-normalizer'
export { safeSerialize, SerializeOptions } from './safe-serializer'
export { NOOP_FLOW, NOOP_STEP, NoOpStepHandle, NoOpFlowHandle } from './noop-singletons'

import { FlowTrace, FlowOptions } from '../core/types'
import { FlowHandle, FlowHandleImpl, FlowListener, subscribe as _subscribe, _fireSubscribers } from './flow-handle'
import { RandomIdGenerator } from './id-generator'
import { DateClock } from './clock'
import { ConsoleRenderer } from '../renderer/console'
import { NOOP_FLOW } from './noop-singletons'
import { subscribe } from './flow-handle'

// Default instances
const _defaultIdGen = new RandomIdGenerator()
const _defaultClock = new DateClock()
const _defaultRenderer = new ConsoleRenderer()

/**
 * Create a new execution flow with a human-readable name and optional configuration.
 *
 * @param name - Human-readable flow name
 * @param options - Optional configuration (enabled, tags, maxSteps)
 * @returns FlowHandle for interacting with the flow
 */
export function createFlow(name: string, options?: FlowOptions): FlowHandle {
  // Silent mode — return NoOp singleton
  if (options?.enabled === false) {
    return NOOP_FLOW
  }

  const trace: FlowTrace = {
    id: _defaultIdGen.generate(),
    name,
    state: 'running',
    tags: options?.tags ?? [],
    start: _defaultClock.now(),
    context: {},
    steps: [],
  }

  return new FlowHandleImpl(
    trace,
    _defaultClock,
    _defaultIdGen,
    _defaultRenderer,
    options ?? {}
  )
}

export { subscribe }
