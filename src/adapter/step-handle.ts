import { StepTrace, FlowState, StepStatus } from '../core/types'
import { Clock } from './clock'
import { normalizeError } from './error-normalizer'

/** Public StepHandle interface */
export interface StepHandle {
  success(): void
  fail(error?: unknown): void
}

/** Internal implementation — not exported publicly */
export class StepHandleImpl implements StepHandle {
  private _completed = false

  constructor(
    private readonly _trace: StepTrace,
    private readonly _clock: Clock
  ) {}

  /** Returns true if this step has been finalized */
  get isCompleted(): boolean {
    return this._completed
  }

  /** Returns the underlying trace for inspection */
  get trace(): Readonly<StepTrace> {
    return this._trace
  }

  success(): void {
    if (this._completed) return // guarded finalization — silent no-op
    this._completed = true
    this._trace.end = this._clock.now()
    this._trace.state = 'completed' as FlowState
    this._trace.status = 'success' as StepStatus
  }

  fail(error?: unknown): void {
    if (this._completed) return // guarded finalization — silent no-op
    this._completed = true
    this._trace.end = this._clock.now()
    this._trace.state = 'completed' as FlowState
    this._trace.status = 'error' as StepStatus
    this._trace.error = normalizeError(error)
  }
}
