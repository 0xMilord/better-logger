import { FlowTrace } from '../core/types'
import { FlowRenderer } from './types'

/**
 * NoOpRenderer — swallows all output.
 * Used for testing or production environments where rendering is disabled.
 */
export class NoOpRenderer implements FlowRenderer {
  readonly name = 'noop'

  render(_snapshot: Readonly<FlowTrace>): void {
    void _snapshot // intentional: zero side effects
  }
}
