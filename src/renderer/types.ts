import { FlowTrace } from '../core/types'
export type { Clock, IdGenerator } from '../adapter'
export type { NoOpFlowHandle, NoOpStepHandle } from '../adapter/noop-singletons'

/** Contract for all renderer implementations */
export interface FlowRenderer {
  /** Render a frozen snapshot of a completed flow */
  render(snapshot: Readonly<FlowTrace>): void

  /** Optional name for debugging/identification — V2 */
  name?: string
}

/**
 * Global renderer registry — V2
 * Allows custom renderers to be set globally.
 */
let _globalRenderer: FlowRenderer | null = null

/**
 * Set the global renderer. V2 feature.
 * @param renderer - The renderer to use for all new flows
 */
export function setRenderer(renderer: FlowRenderer): void {
  _globalRenderer = renderer
}

/**
 * Get the current global renderer, or null if none set. V2 feature.
 */
export function getRenderer(): FlowRenderer | null {
  return _globalRenderer
}

/**
 * Internal helper: get renderer to use for a flow.
 * Uses global renderer if set, otherwise falls back to provided default.
 */
export function _getActiveRenderer(defaultRenderer: FlowRenderer): FlowRenderer {
  return _globalRenderer ?? defaultRenderer
}
