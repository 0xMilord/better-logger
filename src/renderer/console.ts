import { FlowTrace, StepTrace } from '../core/types'
import { FlowRenderer } from './types'
import { green, red, cyan, dim } from './ansi'
import { safeSerialize } from '../adapter/safe-serializer'

function formatDuration(start: number, end?: number): string {
  if (end === undefined) return '—'
  const ms = Math.round(end - start)
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`
}

function renderStep(step: Readonly<StepTrace>, indent: number, lines: string[]): void {
  const pfx = '  '.repeat(indent)
  lines.push(`${pfx}${cyan('→')} ${step.name}`)

  if (step.data !== undefined) {
    lines.push(`${pfx}  ${dim('data:')} ${safeSerialize(step.data, { maxLength: 80 })}`)
  }

  const dur = formatDuration(step.start, step.end)
  if (step.status === 'success') {
    lines.push(`${pfx}${green('✓')} ${step.name} (${dur})`)
  } else if (step.status === 'error') {
    lines.push(`${pfx}${red('✗')} ${step.name} (error: ${step.error?.message ?? 'Unknown error'})`)
  } else {
    lines.push(`${pfx}  ${step.name} (${dur})`)
  }

  for (const child of step.children) {
    renderStep(child, indent + 1, lines)
  }
}

/** Deferred, atomic console output with ANSI colors */
export class ConsoleRenderer implements FlowRenderer {
  readonly name = 'console'

  render(snapshot: Readonly<FlowTrace>): void {
    const lines: string[] = []
    const tags = snapshot.tags.length > 0 ? ` [${snapshot.tags.join(', ')}]` : ''
    const icon = snapshot.status === 'error' ? '🔥' : '🚀'
    lines.push(`${icon} [flow:${snapshot.name}]${tags} (${dim('tid:')} ${snapshot.id})`)

    for (const step of snapshot.steps) {
      renderStep(step, 1, lines)
    }

    const dur = formatDuration(snapshot.start, snapshot.end)
    const maxSteps = snapshot.meta?.maxStepsExceeded ? ` ${red('⚠️ maxSteps exceeded')}` : ''

    if (snapshot.status === 'error') {
      lines.push(`🏁 [flow:${snapshot.name}] ${red('failed')} (${dur}, error: ${snapshot.error?.message ?? 'Unknown error'})${maxSteps}`)
      console.error(lines.join('\n'))
    } else {
      lines.push(`🏁 [flow:${snapshot.name}] ${green('success')} (${dur})${maxSteps}`)
      console.log(lines.join('\n'))
    }
  }
}
