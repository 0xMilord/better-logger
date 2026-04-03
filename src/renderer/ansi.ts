import { detectRuntime } from '../env/detect'

const RESET = '\x1b[0m'
const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const YELLOW = '\x1b[33m'
const CYAN = '\x1b[36m'
const MAGENTA = '\x1b[35m'
const DIM = '\x1b[2m'

function colorsEnabled(): boolean {
  const runtime = detectRuntime()
  if (runtime === 'browser') return false
  if (typeof process !== 'undefined' && process.env?.NO_COLOR) return false
  return true
}

const useColors = colorsEnabled()

/** Apply green formatting */
export function green(s: string): string {
  return useColors ? `${GREEN}${s}${RESET}` : s
}

/** Apply red formatting */
export function red(s: string): string {
  return useColors ? `${RED}${s}${RESET}` : s
}

/** Apply yellow formatting */
export function yellow(s: string): string {
  return useColors ? `${YELLOW}${s}${RESET}` : s
}

/** Apply cyan formatting */
export function cyan(s: string): string {
  return useColors ? `${CYAN}${s}${RESET}` : s
}

/** Apply magenta formatting */
export function magenta(s: string): string {
  return useColors ? `${MAGENTA}${s}${RESET}` : s
}

/** Apply dim formatting */
export function dim(s: string): string {
  return useColors ? `${DIM}${s}${RESET}` : s
}
