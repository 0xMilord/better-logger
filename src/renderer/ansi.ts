import { detectRuntime } from '../env/detect'

const RESET = '\x1b[0m'
const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const YELLOW = '\x1b[33m'
const CYAN = '\x1b[36m'
const MAGENTA = '\x1b[35m'
const DIM = '\x1b[2m'

/** Evaluate whether colors should be used — exported for testability */
export function shouldUseColors(): boolean {
  const runtime = detectRuntime()
  if (runtime === 'browser') return false
  if (typeof process !== 'undefined' && process.env?.NO_COLOR) return false
  return true
}

const _useColors = shouldUseColors()

function applyColor(s: string, code: string): string {
  return _useColors ? `${code}${s}${RESET}` : s
}

/** Apply green formatting */
export function green(s: string): string {
  return applyColor(s, GREEN)
}

/** Apply red formatting */
export function red(s: string): string {
  return applyColor(s, RED)
}

/** Apply yellow formatting */
export function yellow(s: string): string {
  return applyColor(s, YELLOW)
}

/** Apply cyan formatting */
export function cyan(s: string): string {
  return applyColor(s, CYAN)
}

/** Apply magenta formatting */
export function magenta(s: string): string {
  return applyColor(s, MAGENTA)
}

/** Apply dim formatting */
export function dim(s: string): string {
  return applyColor(s, DIM)
}

/** Apply a color code — exported for testability of both branches */
export function _applyColor(s: string, code: string, useColors: boolean): string {
  return useColors ? `${code}${s}${RESET}` : s
}
