export interface SerializeOptions {
  maxDepth?: number
  maxLength?: number
}

/** Safely serialize arbitrary data to JSON string. Never throws. */
export function safeSerialize(data: unknown, options?: SerializeOptions): string {
  const maxDepth = options?.maxDepth ?? 2
  const maxLength = options?.maxLength ?? 80
  const seen = new WeakSet<object>()

  function ser(obj: unknown, depth: number): unknown {
    if (typeof obj === 'function') return `[Fn:${obj.name || '?'}]`
    if (typeof obj === 'symbol') return obj.toString()
    if (depth > maxDepth) return obj && typeof obj === 'object' ? '[...]' : obj
    if (obj === null || typeof obj !== 'object') return obj
    if (obj instanceof Map) return `{Map(${obj.size})}`
    if (obj instanceof Set) return `{Set(${obj.size})}`
    if (obj instanceof Date) return obj.toISOString()
    if (obj instanceof RegExp) return obj.toString()
    if (seen.has(obj)) return '[Circular]'
    seen.add(obj)
    if (Array.isArray(obj)) return obj.map((v) => ser(v, depth + 1))
    const r: Record<string, unknown> = {}
    for (const k of Object.keys(obj)) {
      const v = (obj as Record<string, unknown>)[k]
      r[k] = ser(v, depth + 1)
    }
    return r
  }

  try {
    const json = JSON.stringify(ser(data, 0))
    return json && json.length > maxLength ? json.slice(0, maxLength) + '\u2026' : json
  } catch {
    return '[Unserializable]'
  }
}
