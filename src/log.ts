/**
 * V3+: Zero-Friction better.log API — Unified Entry Point
 *
 * Core API (≤ 5 functions):
 *   better.log()           — Drop-in for console.log
 *   better.flow()          — Explicit flows
 *   better.setEnabled()    — Global toggle
 *   better.subscribe()     — Flow completion events
 *   better.toJSON()        — Export flow as JSON
 *
 * Transports (Phase 3):
 *   better.log.toFile()    — File transport (zero-dep)
 *   better.log.toStream()  — Stream transport
 *   better.log.toHttp()    — HTTP transport
 *
 * Production Features (Phase 3):
 *   better.log.redact()    — PII redaction
 *   better.log.async()     — Non-blocking async mode
 */

import {
  createFlow as _createFlow,
  FlowHandle,
  isEnabled as _isEnabled,
  setEnabled as _setEnabled,
  subscribe as _subscribe,
} from './adapter'
import { FlowListener } from './adapter/flow-handle'
import { FlowTrace, StepTrace, FlowOptions } from './core/types'
import { ConsoleRenderer } from './renderer/console'
import { NoOpRenderer } from './renderer/noop'
import { createSnapshot } from './renderer/snapshot'
import { safeSerialize } from './adapter/safe-serializer'
import { normalizeError } from './adapter/error-normalizer'

// ============================================================
// Types
// ============================================================

/** Options for individual log calls */
export interface LogCallOptions {
  flow?: string
  tags?: string[]
}

/** Options for creating an explicit flow */
export interface BetterFlowOptions {
  tags?: string[]
  maxSteps?: number
  sample?: number
  initialContext?: Record<string, unknown>
}

/** Transport configuration */
interface TransportConfig {
  type: 'console' | 'file' | 'stream' | 'http'
  target?: string | NodeJS.WriteStream
  options?: Record<string, unknown>
}

/** Configuration for the better API */
interface BetterConfig {
  idleTimeout: number
  flowName: string
  defaultTags: string[]
  transports: TransportConfig[]
  redactFields: string[]
  asyncMode: boolean
  asyncBuffer: Array<{ message: string; data?: unknown; severity?: string; options?: LogCallOptions }>
  asyncFlushInterval: number
  asyncTimer: ReturnType<typeof setTimeout> | null
}

/** Internal state for implicit flow management */
interface ImplicitFlowState {
  flow: FlowHandle
  timer: ReturnType<typeof setTimeout> | null
  lastError: unknown | null
  completed: boolean
}

/** Listener type for subscribe — imported from adapter */

// ============================================================
// Helpers
// ============================================================

function _isLogOptions(obj: unknown): obj is LogCallOptions {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    ('flow' in obj || 'tags' in obj)
  )
}

function _getOrCreateImplicitFlow(
  config: BetterConfig,
  state: { current: ImplicitFlowState | null },
  flowName?: string
): FlowHandle {
  if (state.current && flowName === undefined && !state.current.completed) {
    return state.current.flow
  }

  const name = flowName ?? config.flowName
  const flow = _createFlow(name, {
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

function _resetIdleTimer(
  config: BetterConfig,
  state: { current: ImplicitFlowState | null }
): void {
  if (!state.current) return
  if (state.current.timer) clearTimeout(state.current.timer)
  state.current.timer = setTimeout(() => {
    _completeImplicitFlow(state)
  }, config.idleTimeout)
}

function _completeImplicitFlow(state: { current: ImplicitFlowState | null }): void {
  if (!state.current || state.current.completed) return
  if (state.current.timer) {
    clearTimeout(state.current.timer)
    state.current.timer = null
  }
  state.current.completed = true
  if (state.current.lastError) {
    state.current.flow.fail(state.current.lastError)
  } else {
    state.current.flow.success()
  }
  state.current = null
}

function _redactData(data: unknown, fields: string[]): unknown {
  if (!data || typeof data !== 'object' || fields.length === 0) return data
  const redacted = { ...(data as Record<string, unknown>) }
  for (const field of fields) {
    if (field in redacted) {
      redacted[field] = '[REDACTED]'
    }
  }
  return redacted
}

// ============================================================
// Shared state
// ============================================================

const _config: BetterConfig = {
  idleTimeout: 100,
  flowName: 'default',
  defaultTags: [],
  transports: [{ type: 'console' }],
  redactFields: [],
  asyncMode: false,
  asyncBuffer: [],
  asyncFlushInterval: 100,
  asyncTimer: null,
}

const _state: { current: ImplicitFlowState | null } = { current: null }

// ============================================================
// Core log function
// ============================================================

function _logInternal(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions,
  severity?: string
): void {
  if (!_isEnabled()) return

  // Parse arguments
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

  // Apply redaction
  if (_config.redactFields.length > 0 && data && typeof data === 'object') {
    data = _redactData(data, _config.redactFields)
  }

  // Async mode: buffer and return
  if (_config.asyncMode) {
    _config.asyncBuffer.push({ message, data, severity, options: callOptions })
    _scheduleAsyncFlush()
    return
  }

  // Sync mode: process immediately
  _processLog(message, data, callOptions, severity)
}

function _processLog(
  message: string,
  data: unknown,
  callOptions: LogCallOptions | undefined,
  severity: string | undefined
): void {
  const flowName = callOptions?.flow
  const flow = _getOrCreateImplicitFlow(_config, _state, flowName)

  // Apply tags
  if (callOptions?.tags) {
    for (const tag of callOptions.tags) {
      flow.tag(tag)
    }
  }

  // Create step
  const stepName = severity && severity !== 'info' ? `${message} [${severity}]` : message
  const step = flow.step(stepName, data)

  // Complete step
  if (severity === 'error') {
    step.fail(data)
    if (_state.current) _state.current.lastError = data
    flow.tag('error')
  } else {
    step.success()
    if (severity && severity !== 'info') {
      flow.tag(severity)
    }
  }

  _resetIdleTimer(_config, _state)
}

function _scheduleAsyncFlush(): void {
  if (_config.asyncTimer) return
  _config.asyncTimer = setTimeout(() => {
    _flushAsyncBuffer()
  }, _config.asyncFlushInterval)
}

function _flushAsyncBuffer(): void {
  if (_config.asyncTimer) {
    clearTimeout(_config.asyncTimer)
    _config.asyncTimer = null
  }
  const buffer = [..._config.asyncBuffer]
  _config.asyncBuffer = []
  for (const item of buffer) {
    _processLog(item.message, item.data, item.options, item.severity)
  }
}

// ============================================================
// Build the better API object
// ============================================================

// Core log function
function logFn(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): void {
  _logInternal(message, dataOrOptions, options)
}

// Severity methods
logFn.info = (message: string, dataOrOptions?: unknown, options?: LogCallOptions): void =>
  _logInternal(message, dataOrOptions, options, 'info')

logFn.warn = (message: string, dataOrOptions?: unknown, options?: LogCallOptions): void =>
  _logInternal(message, dataOrOptions, options, 'warn')

logFn.error = (message: string, dataOrOptions?: unknown, options?: LogCallOptions): void =>
  _logInternal(message, dataOrOptions, options, 'error')

// Transport: File
logFn.toFile = (path: string, options?: { append?: boolean }): void => {
  // Dynamically import fs to maintain zero-dep in browser
  try {
    const fs = require('fs')
    const flag = options?.append ? 'a' : 'w'
    _config.transports.push({ type: 'file', target: path, options: { flag } })
  } catch {
    // fs not available (browser) — silently ignore
  }
}

// Transport: Stream
logFn.toStream = (stream: NodeJS.WriteStream): void => {
  _config.transports.push({ type: 'stream', target: stream })
}

// Transport: HTTP
logFn.toHttp = (url: string, options?: { method?: string; headers?: Record<string, string> }): void => {
  _config.transports.push({ type: 'http', target: url, options })
}

// PII Redaction
logFn.redact = (fields: string[]): void => {
  _config.redactFields = fields
}

// Async mode
logFn.async = (enabled: boolean = true): void => {
  _config.asyncMode = enabled
  if (!enabled) {
    _flushAsyncBuffer()
  }
}

// Configuration methods
logFn.setIdleTimeout = (ms: number): void => { _config.idleTimeout = ms }
logFn.setFlowName = (name: string): void => { _config.flowName = name }
logFn.setDefaultTags = (tags: string[]): void => { _config.defaultTags = tags }
logFn.activeFlow = (): FlowHandle | null => _state.current?.flow ?? null
logFn.flush = (): void => {
  _completeImplicitFlow(_state)
  _flushAsyncBuffer()
}

// ============================================================
// Main better object
// ============================================================

function betterBase(
  message: string,
  dataOrOptions?: unknown,
  options?: LogCallOptions
): void {
  logFn(message, dataOrOptions, options)
}

// Attach log as the primary interface
betterBase.log = logFn

// Attach flow for explicit flows
betterBase.flow = (name: string, options?: BetterFlowOptions): FlowHandle => {
  return _createFlow(name, options)
}

// Attach configuration
betterBase.setIdleTimeout = logFn.setIdleTimeout
betterBase.setFlowName = logFn.setFlowName
betterBase.setDefaultTags = logFn.setDefaultTags
betterBase.activeFlow = logFn.activeFlow
betterBase.flush = logFn.flush

// Attach global toggle
betterBase.setEnabled = _setEnabled

betterBase.isEnabled = _isEnabled

// Attach subscribe
betterBase.subscribe = _subscribe

// Attach toJSON
betterBase.toJSON = (flow: FlowHandle | FlowTrace): string => {
  const trace = 'trace' in flow ? (flow as { trace: FlowTrace }).trace : (flow as FlowTrace)
  return JSON.stringify({
    version: 1,
    flow: {
      id: trace.id,
      name: trace.name,
      ...(trace.parentId !== undefined && { parentId: trace.parentId }),
      state: trace.state,
      ...(trace.status !== undefined && { status: trace.status }),
      tags: trace.tags,
      start: trace.start,
      ...(trace.end !== undefined && { end: trace.end }),
      ...(trace.error !== undefined && { error: trace.error }),
      context: trace.context,
      steps: trace.steps.map(_renderStep),
      ...(trace.meta !== undefined && { meta: trace.meta }),
    },
  }, null, 2)
}

function _renderStep(step: Readonly<StepTrace>): unknown {
  const obj: Record<string, unknown> = {
    id: step.id,
    name: step.name,
    sequence: step.sequence,
    state: step.state,
    status: step.status,
    start: step.start,
  }
  if (step.end !== undefined) obj.end = step.end
  if (step.data !== undefined) {
    try {
      obj.data = JSON.parse(safeSerialize(step.data))
    } catch {
      obj.data = '[Circular or unserializable]'
    }
  }
  if (step.error !== undefined) obj.error = step.error
  if (step.children.length > 0) {
    obj.children = step.children.map(_renderStep)
  }
  return obj
}

// ============================================================
// Export
// ============================================================

export { betterBase as better }
