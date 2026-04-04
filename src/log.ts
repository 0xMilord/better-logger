/**
 * V3: Zero-Friction Log API
 *
 * Drop-in console.log replacement with auto-flow management.
 *
 * Usage:
 *   log('message')
 *   log('message', { data: 'value' })
 *   log.warn('warning', data)
 *   log.error('error', error)
 */

import { createFlow, FlowHandle } from './adapter'
import { FlowTrace, FlowOptions } from './core/types'

/** Log severity levels — used as tags, NOT for routing */
type LogSeverity = 'info' | 'warn' | 'error'

/** Options for individual log calls */
interface LogCallOptions {
  /** Override the active flow name */
  flow?: string
  /** Additional tags for this step */
  tags?: string[]
}

/** Configuration for the log API */
interface LogConfig {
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
}

/** Public Log API */
interface LogAPI {
  // Core logging methods
  (message: string, data?: unknown): void
  (message: string, options?: LogCallOptions): void
  (message: string, data?: unknown, options?: LogCallOptions): void

  info: LogFn
  warn: LogFn
  error: LogFn

  // Configuration
  setIdleTimeout(ms: number): void
  setFlowName(name: string): void
  setDefaultTags(tags: string[]): void

  // Flow management
  activeFlow(): FlowHandle | null
  flush(): void
}

type LogFn = (message: string, dataOrOptions?: unknown, options?: LogCallOptions) => void

// Default configuration
const _config: LogConfig = {
  idleTimeout: 100,
  flowName: 'default',
  defaultTags: [],
}

// Implicit flow state
let _implicitState: ImplicitFlowState | null = null

/**
 * Create or get the current implicit flow.
 * Creates a new flow if none exists or if the current one is completed.
 */
function _getOrCreateImplicitFlow(flowName?: string): FlowHandle {
  // If we have an active, non-completed flow with matching name, reuse it
  if (_implicitState && flowName === undefined) {
    // Check if flow is still usable (not completed)
    const trace = (_implicitState.flow as any).trace
    if (trace && trace.state !== 'completed') {
      return _implicitState.flow
    }
  }

  // Create new implicit flow
  const name = flowName ?? _config.flowName
  const flow = createFlow(name, {
    tags: [..._config.defaultTags],
  })

  _implicitState = {
    flow,
    timer: null,
    lastError: null,
  }

  return flow
}

/**
 * Reset the idle timer for the current implicit flow.
 */
function _resetIdleTimer(): void {
  if (!_implicitState) return

  // Clear existing timer
  if (_implicitState.timer) {
    clearTimeout(_implicitState.timer)
  }

  // Set new timer
  _implicitState.timer = setTimeout(() => {
    _completeImplicitFlow()
  }, _config.idleTimeout)
}

/**
 * Complete the current implicit flow.
 */
function _completeImplicitFlow(): void {
  if (!_implicitState) return

  // Clear timer
  if (_implicitState.timer) {
    clearTimeout(_implicitState.timer)
    _implicitState.timer = null
  }

  // Complete flow — use fail if we logged an error, otherwise success
  const trace = (_implicitState.flow as any).trace
  if (_implicitState.lastError && trace.state !== 'completed') {
    _implicitState.flow.fail(_implicitState.lastError)
  } else if (trace.state !== 'completed') {
    _implicitState.flow.success()
  }

  _implicitState = null
}

/**
 * Parse log call arguments to extract message, data, and options.
 */
function _parseArgs(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): { data?: unknown; callOptions?: LogCallOptions } {
  // If second arg looks like options (has flow/tags keys) and third arg is undefined
  if (
    dataOrOptions &&
    typeof dataOrOptions === 'object' &&
    !Array.isArray(dataOrOptions) &&
    ('flow' in dataOrOptions || 'tags' in dataOrOptions) &&
    options === undefined
  ) {
    return { callOptions: dataOrOptions as LogCallOptions }
  }

  // If second arg has 'tags' key and looks like options, treat as options
  if (
    dataOrOptions &&
    typeof dataOrOptions === 'object' &&
    !Array.isArray(dataOrOptions) &&
    'tags' in dataOrOptions &&
    !('email' in dataOrOptions || 'value' in dataOrOptions || 'slow' in dataOrOptions || 'message' in dataOrOptions)
  ) {
    return { callOptions: dataOrOptions as LogCallOptions }
  }

  // Otherwise, second arg is data, third is options
  return { data: dataOrOptions, callOptions: options }
}

/**
 * Core log function implementation.
 */
function _log(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions,
  severity?: LogSeverity
): void {
  const { data, callOptions } = _parseArgs(message, dataOrOptions, options)

  // Determine flow name
  const flowName = callOptions?.flow

  // Get or create implicit flow
  const flow = _getOrCreateImplicitFlow(flowName)

  // Apply severity tag to flow
  if (severity && severity !== 'info') {
    const trace = (flow as any).trace
    if (!trace.tags.includes(severity)) {
      trace.tags.push(severity)
    }
  }

  // Apply call options tags to flow
  if (callOptions?.tags) {
    const trace = (flow as any).trace
    for (const tag of callOptions.tags) {
      if (!trace.tags.includes(tag)) {
        trace.tags.push(tag)
      }
    }
  }

  // Create step
  const step = flow.step(message, data)

  // Auto-complete step immediately (log calls are fire-and-forget)
  // If this was an error log, mark the step as failed
  if (severity === 'error') {
    step.fail(data)
    _implicitState!.lastError = data
  } else {
    step.success()
  }

  // Reset idle timer
  _resetIdleTimer()
}

// Build the log API object
const logBase = (
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): void => _log(message, dataOrOptions, options)

const log = logBase as LogAPI

// Severity methods
log.info = (message, dataOrOptions, options) =>
  _log(message, dataOrOptions, options, 'info')

log.warn = (message, dataOrOptions, options) =>
  _log(message, dataOrOptions, options, 'warn')

log.error = (message, dataOrOptions, options) =>
  _log(message, dataOrOptions, options, 'error')

// Configuration methods
log.setIdleTimeout = (ms: number): void => {
  _config.idleTimeout = ms
}

log.setFlowName = (name: string): void => {
  _config.flowName = name
}

log.setDefaultTags = (tags: string[]): void => {
  _config.defaultTags = tags
}

// Flow management
log.activeFlow = (): FlowHandle | null => {
  return _implicitState?.flow ?? null
}

log.flush = (): void => {
  _completeImplicitFlow()
}

export { log, LogAPI, LogCallOptions }
