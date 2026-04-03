import { NormalizedError } from '../core/types'

/**
 * Normalizes any error input into a consistent NormalizedError shape.
 *
 * Rules:
 * - Error instance → { name, message, stack }
 * - String → { name: 'Error', message }
 * - Other → { name: 'Error', message: String(input) }
 * - undefined/no arg → { name: 'Error', message: 'Unknown error' }
 */
export function normalizeError(input: unknown): NormalizedError {
  if (input === undefined) {
    return { name: 'Error', message: 'Unknown error' }
  }

  if (input instanceof Error) {
    return {
      name: input.name,
      message: input.message,
      stack: input.stack,
    }
  }

  if (typeof input === 'string') {
    return { name: 'Error', message: input }
  }

  return { name: 'Error', message: String(input) }
}
