/**
 * V3: Zero-Friction better.log API
 *
 * Drop-in console.log replacement with auto-flow management.
 *
 * Usage:
 *   better.log('message')
 *   better.log('message', data)
 *   better.log.warn('warning', data)
 *   better.log.error('error', error)
 *   better.flow('explicit-flow', { tags: ['auth'] })
 */

import { createFlow, FlowHandle, isEnabled, setEnabled } from './adapter'

/** Log severity levels — used as tags, NOT for routing */
type LogSeverity = 'info' | 'warn' | 'error'

/** Options for individual log calls */
export interface LogCallOptions {
  /** Override the active flow name */
  flow?: string
  /** Additional tags for this step */
  tags?: string[]
}

/** Options for creating an explicit flow via better.flow() */
export interface BetterFlowOptions {
  tags?: string[]
  maxSteps?: number
  sample?: number
  initialContext?: Record<string, unknown>
}

/** Configuration for the better API */
interface BetterConfig {
  /** Idle timeout in ms before auto-completing implicit flow (default: 100) */
  idleTimeout: number
  /** Default flow name for implicit flows */
  flowName: string
  /** Default tags applied to all implicit flows */
  defaultTags: string[]
}

/** Internal state for implicit flow management */
interface ImplicitFlowState {
  flow: FlowHandle
  timer: ReturnType<typeof setTimeout> | null
  lastError: unknown | null
  completed: boolean
}

/**
 * Check if an object looks like LogCallOptions (has flow/tags keys).
 */
function _isLogOptions(obj: unknown): obj is LogCallOptions {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    ('flow' in obj || 'tags' in obj)
  )
}

/**
 * Create or get the current implicit flow.
 * Creates a new flow if none exists or if the current one is completed.
 */
function _getOrCreateImplicitFlow(
  config: BetterConfig,
  state: { current: ImplicitFlowState | null },
  flowName?: string
): FlowHandle {
  // If we have an active, non-completed flow with matching name, reuse it
  if (state.current && flowName === undefined && !state.current.completed) {
    return state.current.flow
  }

  // Create new implicit flow
  const name = flowName ?? config.flowName
  const flow = createFlow(name, {
    tags: [...config.defaultTags],
  })

  state.current = {
    flow,
    timer: null,
    lastError: null,
    completed: false,
  }

  return flow
}

/**
 * Reset the idle timer for the current implicit flow.
 */
function _resetIdleTimer(
  config: BetterConfig,
  state: { current: ImplicitFlowState | null }
): void {
  if (!state.current) return

  // Clear existing timer
  if (state.current.timer) {
    clearTimeout(state.current.timer)
  }

  // Set new timer
  state.current.timer = setTimeout(() => {
    _completeImplicitFlow(state)
  }, config.idleTimeout)
}

/**
 * Complete the current implicit flow.
 */
function _completeImplicitFlow(state: { current: ImplicitFlowState | null }): void {
  if (!state.current || state.current.completed) return

  // Clear timer
  if (state.current.timer) {
    clearTimeout(state.current.timer)
    state.current.timer = null
  }

  // Mark as completed
  state.current.completed = true

  // Complete flow — use fail if we logged an error, otherwise success
  if (state.current.lastError) {
    state.current.flow.fail(state.current.lastError)
  } else {
    state.current.flow.success()
  }

  state.current = null
}

/**
 * Core log function implementation.
 */
function _logInternal(
  config: BetterConfig,
  state: { current: ImplicitFlowState | null },
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions,
  severity?: LogSeverity
): void {
  // Check global enabled state
  if (!isEnabled()) return

  // Parse arguments: handle both (msg, data, options) and (msg, options) forms
  let data: unknown
  let callOptions: LogCallOptions | undefined

  if (dataOrOptions === undefined) {
    data = undefined
    callOptions = undefined
  } else if (_isLogOptions(dataOrOptions)) {
    if (options === undefined) {
      data = undefined
      callOptions = dataOrOptions as LogCallOptions
    } else {
      data = undefined
      callOptions = { ...dataOrOptions, ...options }
    }
  } else {
    data = dataOrOptions
    callOptions = options
  }

  // Determine flow name
  const flowName = callOptions?.flow

  // Get or create implicit flow
  const flow = _getOrCreateImplicitFlow(config, state, flowName)

  // Apply call options tags to flow
  if (callOptions?.tags) {
    for (const tag of callOptions.tags) {
      flow.tag(tag)
    }
  }

  // Create step with severity tag
  const stepName = severity && severity !== 'info' ? `${message} [${severity}]` : message
  const step = flow.step(stepName, data)

  // Auto-complete step immediately (log calls are fire-and-forget)
  if (severity === 'error') {
    step.fail(data)
    if (state.current) state.current.lastError = data
    // Tag flow with error severity
    flow.tag('error')
  } else {
    step.success()
    if (severity && severity !== 'info') {
      // Tag flow with warn severity
      flow.tag(severity)
    }
  }

  // Reset idle timer
  _resetIdleTimer(config, state)
}

// ============================================================
// Build the better API
// ============================================================

// Shared state
const _config: BetterConfig = {
  idleTimeout: 100,
  flowName: 'default',
  defaultTags: [],
}

const _state: { current: ImplicitFlowState | null } = { current: null }

// Create the log function with methods
function logFn(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): void {
  _logInternal(_config, _state, message, dataOrOptions, options)
}

// Severity methods
logFn.info = (message: string, dataOrOptions?: unknown, options?: LogCallOptions): void =>
  _logInternal(_config, _state, message, dataOrOptions, options, 'info')

logFn.warn = (message: string, dataOrOptions?: unknown, options?: LogCallOptions): void =>
  _logInternal(_config, _state, message, dataOrOptions, options, 'warn')

logFn.error = (message: string, dataOrOptions?: unknown, options?: LogCallOptions): void =>
  _logInternal(_config, _state, message, dataOrOptions, options, 'error')

// Configuration methods
logFn.setIdleTimeout = (ms: number): void => {
  _config.idleTimeout = ms
}

logFn.setFlowName = (name: string): void => {
  _config.flowName = name
}

logFn.setDefaultTags = (tags: string[]): void => {
  _config.defaultTags = tags
}

// Flow management
logFn.activeFlow = (): FlowHandle | null => {
  return _state.current?.flow ?? null
}

logFn.flush = (): void => {
  _completeImplicitFlow(_state)
}

// Create the main better object
const betterBase = (
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): void => {
  // Direct call: better('message') — same as better.log('message')
  logFn(message, dataOrOptions, options)
}

// Attach log as the primary interface
betterBase.log = logFn

// Attach flow for explicit flows
betterBase.flow = (name: string, options?: BetterFlowOptions): FlowHandle => {
  return createFlow(name, options)
}

// Attach all configuration methods
betterBase.setIdleTimeout = logFn.setIdleTimeout
betterBase.setFlowName = logFn.setFlowName
betterBase.setDefaultTags = logFn.setDefaultTags
betterBase.activeFlow = logFn.activeFlow
betterBase.flush = logFn.flush

// Re-export setEnabled/isEnabled for convenience
betterBase.setEnabled = setEnabled

import { isEnabled as _isEnabled } from './adapter'
betterBase.isEnabled = _isEnabled

// Export the better object
export { betterBase as better }
