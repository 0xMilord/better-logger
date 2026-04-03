// Core type definitions for better-logger
// Pure data structures — zero dependencies, zero environment assumptions

/** Lifecycle state for flows and steps */
export type FlowState = 'running' | 'completed'

/** Final status of a completed flow */
export type FlowStatus = 'success' | 'error'

/** Final status of a completed step */
export type StepStatus = 'pending' | 'success' | 'error'

/** Normalized error shape — all errors converge to this */
export interface NormalizedError {
  name: string
  message: string
  stack?: string
}

/** Complete execution flow trace */
export interface FlowTrace {
  id: string
  name: string
  parentId?: string
  state: FlowState
  status?: FlowStatus
  tags: string[]
  start: number
  end?: number
  error?: NormalizedError
  context: Record<string, unknown>
  steps: StepTrace[]
  meta?: { maxStepsExceeded: boolean }
}

/** Individual step within a flow */
export interface StepTrace {
  id: string
  name: string
  sequence: number
  state: FlowState
  status: StepStatus
  start: number
  end?: number
  data?: unknown
  error?: NormalizedError
  children: StepTrace[]
}

/** Options for creating a flow */
export interface FlowOptions {
  /** Enable/disable this flow. Default: true. If false, all operations are no-ops */
  enabled?: boolean
  /** Indexing labels for grouping/filtering */
  tags?: string[]
  /** Safety limit for step count (default: unlimited) */
  maxSteps?: number
  /** Sampling rate (0.0 to 1.0). Default: 1.0 (all flows logged). V2 */
  sample?: number
  /** Initial context to seed the flow with. V2 */
  initialContext?: Record<string, unknown>
}
