export interface SerializeOptions {
  maxDepth?: number
  maxLength?: number
}

/**
 * Safely serialize arbitrary data to a JSON string.
 *
 * Protects against:
 * - Circular references → replaced with "[Circular]"
 * - Excessive nesting → maxDepth: 2, strips beyond
 * - Excessive output length → maxLength: 80, truncates with "…"
 * - Non-serializable types → Map, Set, Symbol, Function → stringified
 * - Never throws
 */
export function safeSerialize(
  data: unknown,
  options?: SerializeOptions
): string {
  const maxDepth = options?.maxDepth ?? 2
  const maxLength = options?.maxLength ?? 80
  const seen = new WeakSet<object>()

  function replacer(key: string, value: unknown): unknown {
    if (value === null) return null
    if (value === undefined) return undefined

    if (typeof value === 'function') {
      return `[Function: ${value.name || 'anonymous'}]`
    }

    if (typeof value === 'symbol') {
      return value.toString()
    }

    if (value instanceof Map) {
      return `{Map(${value.size})}`
    }

    if (value instanceof Set) {
      return `{Set(${value.size})}`
    }

    if (value instanceof Date) {
      return value.toISOString()
    }

    if (value instanceof RegExp) {
      return value.toString()
    }

    if (typeof value === 'object') {
      if (seen.has(value as object)) {
        return '[Circular]'
      }
    }

    return value
  }

  function serializeWithDepth(obj: unknown, depth: number): unknown {
    if (depth > maxDepth) {
      if (obj && typeof obj === 'object') {
        return '[...]'
      }
      return obj
    }

    if (obj === null || typeof obj !== 'object') {
      return obj
    }

    if (obj instanceof Map) {
      return `{Map(${obj.size})}`
    }

    if (obj instanceof Set) {
      return `{Set(${obj.size})}`
    }

    if (obj instanceof Date) {
      return obj.toISOString()
    }

    if (obj instanceof RegExp) {
      return obj.toString()
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => serializeWithDepth(item, depth + 1))
    }

    const result: Record<string, unknown> = {}
    seen.add(obj)

    for (const key of Object.keys(obj)) {
      const value = (obj as Record<string, unknown>)[key]
      if (typeof value === 'function') {
        result[key] = `[Function: ${value.name || 'anonymous'}]`
      } else if (typeof value === 'symbol') {
        result[key] = value.toString()
      } else if (value && typeof value === 'object' && seen.has(value as object)) {
        result[key] = '[Circular]'
      } else {
        result[key] = serializeWithDepth(value, depth + 1)
      }
    }

    return result
  }

  try {
    const depthLimited = serializeWithDepth(data, 0)
    const json = JSON.stringify(depthLimited, replacer, 0)

    if (json && json.length > maxLength) {
      return json.slice(0, maxLength) + '…'
    }

    return json
  } catch {
    return '[Unserializable]'
  }
}
