import { FlowTrace } from '../core/types'

/** Contract for all renderer implementations */
export interface FlowRenderer {
  /** Render a frozen snapshot of a completed flow */
  render(snapshot: Readonly<FlowTrace>): void
}
