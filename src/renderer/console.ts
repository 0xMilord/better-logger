import { FlowTrace, StepTrace } from '../core/types'
import { FlowRenderer } from './types'
import { green, red, cyan, dim } from './ansi'
import { safeSerialize } from '../adapter/safe-serializer'

/** Format duration as human-readable string */
function formatDuration(start: number, end?: number): string {
  if (end === undefined) return '—'
  const ms = Math.round(end - start)
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(1)}s`
  }
  return `${ms}ms`
}

/** Render a single step with indentation */
function renderStep(
  step: Readonly<StepTrace>,
  indent: number,
  lines: string[]
): void {
  const prefix = '  '.repeat(indent)

  // Step start
  lines.push(`${prefix}${cyan('→')} ${step.name}`)

  // Inline data if present
  if (step.data !== undefined) {
    const serialized = safeSerialize(step.data, { maxLength: 80 })
    lines.push(`${prefix}  ${dim('data:')} ${serialized}`)
  }

  // Step completion
  const duration = formatDuration(step.start, step.end)
  if (step.status === 'success') {
    lines.push(`${prefix}${green('✓')} ${step.name} (${duration})`)
  } else if (step.status === 'error') {
    const errorMsg = step.error?.message ?? 'Unknown error'
    lines.push(`${prefix}${red('✗')} ${step.name} (error: ${errorMsg})`)
  } else {
    lines.push(`${prefix}  ${step.name} (${duration})`)
  }

  // Render children recursively
  for (const child of step.children) {
    renderStep(child, indent + 1, lines)
  }
}

/**
 * ConsoleRenderer — deferred, atomic console output with ANSI colors.
 *
 * Produces entire output in a single console.log call on flow completion.
 */
export class ConsoleRenderer implements FlowRenderer {
  render(snapshot: Readonly<FlowTrace>): void {
    const lines: string[] = []

    // Flow header
    const tagsStr =
      snapshot.tags.length > 0
        ? ` [${snapshot.tags.join(', ')}]`
        : ''
    const headerIcon = snapshot.status === 'error' ? '🔥' : '🚀'
    lines.push(
      `${headerIcon} [flow:${snapshot.name}]${tagsStr} (${dim('tid:')} ${snapshot.id})`
    )

    // Steps
    for (const step of snapshot.steps) {
      renderStep(step, 1, lines)
    }

    // Flow completion
    const duration = formatDuration(snapshot.start, snapshot.end)
    if (snapshot.status === 'success') {
      let footer = `🏁 [flow:${snapshot.name}] ${green('success')} (${duration})`
      if (snapshot.meta?.maxStepsExceeded) {
        footer += ` ${red('⚠️ maxSteps exceeded')}`
      }
      lines.push(footer)
    } else if (snapshot.status === 'error') {
      const errorMsg = snapshot.error?.message ?? 'Unknown error'
      let footer = `🏁 [flow:${snapshot.name}] ${red('failed')} (${duration}, error: ${errorMsg})`
      if (snapshot.meta?.maxStepsExceeded) {
        footer += ` ${red('⚠️ maxSteps exceeded')}`
      }
      lines.push(footer)
    }

    // Atomic write — single console call
    const output = lines.join('\n')
    if (snapshot.status === 'error') {
      console.error(output)
    } else {
      console.log(output)
    }
  }
}
