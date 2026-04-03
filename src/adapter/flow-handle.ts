import {
  FlowTrace,
  StepTrace,
  FlowOptions,
  FlowState,
  FlowStatus,
} from '../core/types'
import { Clock } from './clock'
import { IdGenerator } from './id-generator'
import { StepHandle, StepHandleImpl } from './step-handle'
import { NOOP_FLOW, NOOP_STEP } from './noop-singletons'
import { normalizeError } from './error-normalizer'
import { createSnapshot } from '../renderer/snapshot'

// Renderer interface — defined locally to avoid cross-layer import
interface Renderer {
  render(snapshot: Readonly<FlowTrace>): void
}

/** Public FlowHandle interface */
export interface FlowHandle<Data = unknown> {
  step(name: string, data?: Data): StepHandle
  child(name: string): FlowHandle
  tag(tag: string): void
  tags(): string[]
  setContext(context: Record<string, unknown>): void
  getContext(): Record<string, unknown>
  success(): void
  fail(error?: unknown): void
  /** V2: Async boundary helper — creates a step, executes fn, auto-completes */
  run<T>(name: string, fn: () => Promise<T> | T): Promise<T>
}

/** Listener type for subscribe */
export type FlowListener = (flow: Readonly<FlowTrace>) => void

/** Global subscriber registry — internal, not exported publicly */
const _listeners = new Set<FlowListener>()

/**
 * Register a listener that receives frozen snapshots on flow completion.
 * Zero overhead when no listeners registered.
 */
export function subscribe(listener: FlowListener): () => void {
  _listeners.add(listener)
  return () => {
    _listeners.delete(listener)
  }
}

/**
 * Fire all registered listeners with a frozen snapshot.
 * Internal — NOT exported from public API.
 */
export function _fireSubscribers(snapshot: Readonly<FlowTrace>): void {
  if (_listeners.size === 0) return
  for (const listener of _listeners) {
    try {
      listener(snapshot)
    } catch {
      // Listener errors must not crash the flow or other listeners
    }
  }
}

/** Internal FlowHandle implementation */
export class FlowHandleImpl<Data = unknown> implements FlowHandle<Data> {
  private _completed = false
  private _sequence = 0

  constructor(
    private readonly _trace: FlowTrace,
    private readonly _clock: Clock,
    private readonly _idGen: IdGenerator,
    private readonly _renderer: Renderer,
    private readonly _options: FlowOptions
  ) {}

  /** Returns true if this flow has been finalized */
  get isCompleted(): boolean {
    return this._completed
  }

  /** Returns the underlying trace for inspection */
  get trace(): Readonly<FlowTrace> {
    return this._trace
  }

  step(name: string, data?: Data): StepHandle {
    // Guard: completed flow → return NOOP_STEP
    if (this._completed) return NOOP_STEP

    // Guard: maxSteps exceeded
    const maxSteps = this._options.maxSteps
    if (maxSteps !== undefined && this._trace.steps.length >= maxSteps) {
      if (this._trace.meta === undefined) {
        this._trace.meta = { maxStepsExceeded: true }
      } else {
        this._trace.meta.maxStepsExceeded = true
      }
      return NOOP_STEP
    }

    const stepTrace: StepTrace = {
      id: this._idGen.generate(),
      name,
      sequence: this._sequence++,
      state: 'running',
      status: 'pending',
      start: this._clock.now(),
      data,
      children: [],
    }

    this._trace.steps.push(stepTrace)
    return new StepHandleImpl(stepTrace, this._clock)
  }

  child(name: string): FlowHandle {
    // Guard: completed flow → return NOOP_FLOW
    if (this._completed) return NOOP_FLOW

    // If this flow is disabled, child is also disabled
    if (this._options.enabled === false) return NOOP_FLOW

    const childTrace: FlowTrace = {
      id: this._idGen.generate(),
      name,
      parentId: this._trace.id,
      state: 'running',
      status: undefined,
      tags: [],
      start: this._clock.now(),
      context: { ...this._trace.context }, // shallow copy — child inherits
      steps: [],
    }

    // Return a new FlowHandle for the child, sharing renderer and dependencies
    return new FlowHandleImpl(
      childTrace,
      this._clock,
      this._idGen,
      this._renderer,
      { ...this._options }
    )
  }

  tag(name: string): void {
    if (this._completed) return
    // Deduplicate tags
    if (!this._trace.tags.includes(name)) {
      this._trace.tags.push(name)
    }
  }

  tags(): string[] {
    return [...this._trace.tags] // return copy
  }

  setContext(context: Record<string, unknown>): void {
    if (this._completed) return
    // Shallow merge — new keys override, existing keys preserved
    Object.assign(this._trace.context, context)
  }

  getContext(): Record<string, unknown> {
    return { ...this._trace.context } // return copy
  }

  success(): void {
    this._finalize('success')
  }

  fail(error?: unknown): void {
    this._trace.error = normalizeError(error)
    this._finalize('error')
  }

  run<T>(name: string, fn: () => Promise<T> | T): Promise<T> {
    // If flow is completed, just execute fn without step tracking
    if (this._completed) {
      return Promise.resolve(fn())
    }

    const stepHandle = this.step(name)
    return Promise.resolve(fn()).then(
      (result) => {
        stepHandle.success()
        return result
      },
      (error) => {
        stepHandle.fail(error)
        throw error
      }
    )
  }

  private _finalize(status: FlowStatus): void {
    if (this._completed) return // guarded finalization — silent no-op
    this._completed = true

    this._trace.end = this._clock.now()
    this._trace.state = 'completed' as FlowState
    this._trace.status = status

    // Create immutable snapshot
    const snapshot = createSnapshot(this._trace)

    // Fire subscribers before render
    _fireSubscribers(snapshot)

    // Atomic render
    this._renderer.render(snapshot)
  }
}
