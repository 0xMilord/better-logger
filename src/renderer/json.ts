import { FlowTrace, StepTrace } from '../core/types'
import { FlowRenderer } from './types'
import { safeSerialize } from '../adapter/safe-serializer'

/**
 * JSONRenderer — portable FlowTrace serialization.
 *
 * Outputs versioned JSON structure suitable for downstream consumption.
 */
export class JSONRenderer implements FlowRenderer {
  readonly name = 'json'

  render(snapshot: Readonly<FlowTrace>): void {
    const json = toJSON(snapshot)
    console.log(json)
  }
}

/** Check if input is a FlowHandle-like object with a .trace property */
function hasTraceProperty(
  input: unknown
): input is { trace: Readonly<FlowTrace> } {
  return (
    typeof input === 'object' &&
    input !== null &&
    'trace' in input &&
    typeof (input as Record<string, unknown>).trace === 'object' &&
    (input as Record<string, unknown>).trace !== null
  )
}

/**
 * Serialize a FlowTrace to versioned JSON string.
 * Accepts either a FlowTrace directly or a FlowHandle (extracts .trace).
 * Omits undefined values for clean output.
 */
export function toJSON(input: Readonly<FlowTrace> | { trace: Readonly<FlowTrace> }): string {
  const trace: Readonly<FlowTrace> = hasTraceProperty(input) ? input.trace : input

  return JSON.stringify(
    {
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
        steps: trace.steps.map(renderStep),
        ...(trace.meta !== undefined && { meta: trace.meta }),
      },
    },
    null,
    2
  )
}

function renderStep(step: Readonly<StepTrace>): unknown {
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
    // Use safeSerialize to handle circular refs, then parse back to object for JSON
    try {
      obj.data = JSON.parse(safeSerialize(step.data))
    } catch {
      obj.data = '[Circular or unserializable]'
    }
  }
  if (step.error !== undefined) obj.error = step.error
  if (step.children.length > 0) {
    obj.children = step.children.map(renderStep)
  }

  return obj
}
