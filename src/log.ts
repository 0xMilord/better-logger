/**
 * V3: Zero-Friction Log API
 *
 * Drop-in console.log replacement with auto-flow management.
 *
 * Usage:
 *   log('message')
 *   log('message', data)
 *   log('message', { tags: ['x'] })
 *   log('message', data, { tags: ['x'], flow: 'custom' })
 *   log.warn('warning', data)
 *   log.error('error', error)
 */

import { createFlow, FlowHandle, isEnabled } from './adapter'

/** Log severity levels — used as tags, NOT for routing */
type LogSeverity = 'info' | 'warn' | 'error'

/** Options for individual log calls */
export interface LogCallOptions {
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
  completed: boolean
}

/** Public Log API */
export interface LogAPI {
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
  if (_implicitState && flowName === undefined && !_implicitState.completed) {
    return _implicitState.flow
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
    completed: false,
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
  if (!_implicitState || _implicitState.completed) return

  // Clear timer
  if (_implicitState.timer) {
    clearTimeout(_implicitState.timer)
    _implicitState.timer = null
  }

  // Mark as completed
  _implicitState.completed = true

  // Complete flow — use fail if we logged an error, otherwise success
  if (_implicitState.lastError) {
    _implicitState.flow.fail(_implicitState.lastError)
  } else {
    _implicitState.flow.success()
  }

  _implicitState = null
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
 * Core log function implementation.
 */
function _log(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions,
  severity?: LogSeverity
): void {
  // Check global enabled state
  if (!isEnabled()) return;

  // Parse arguments: handle both (msg, data, options) and (msg, options) forms
  let data: unknown
  let callOptions: LogCallOptions | undefined

  if (dataOrOptions === undefined) {
    // log('message')
    data = undefined
    callOptions = undefined
  } else if (_isLogOptions(dataOrOptions)) {
    if (options === undefined) {
      // log('message', { flow, tags })
      data = undefined
      callOptions = dataOrOptions as LogCallOptions
    } else {
      // log('message', { flow, tags }, extraOptions) — merge
      data = undefined
      callOptions = { ...dataOrOptions, ...options }
    }
  } else {
    // log('message', data) or log('message', data, options)
    data = dataOrOptions
    callOptions = options
  }

  // Determine flow name
  const flowName = callOptions?.flow

  // Get or create implicit flow
  const flow = _getOrCreateImplicitFlow(flowName)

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
    _implicitState!.lastError = data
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
  _resetIdleTimer()
}

// Build the better API object
const betterBase = (
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): void => _log(message, dataOrOptions, options)

const better = betterBase as LogAPI

// Severity methods
better.info = (message, dataOrOptions, options) =>
  _log(message, dataOrOptions, options, 'info')

better.warn = (message, dataOrOptions, options) =>
  _log(message, dataOrOptions, options, 'warn')

better.error = (message, dataOrOptions, options) =>
  _log(message, dataOrOptions, options, 'error')

// Configuration methods
better.setIdleTimeout = (ms: number): void => {
  _config.idleTimeout = ms
}

better.setFlowName = (name: string): void => {
  _config.flowName = name
}

better.setDefaultTags = (tags: string[]): void => {
  _config.defaultTags = tags
}

// Flow management
better.activeFlow = (): FlowHandle | null => {
  return _implicitState?.flow ?? null
}

better.flush = (): void => {
  _completeImplicitFlow()
}

export { better }
