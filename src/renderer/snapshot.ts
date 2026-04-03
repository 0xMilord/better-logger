/** Deep clone an object with circular reference protection */
export function cloneDeep<T>(obj: T): T {
  const seen = new WeakMap<object, unknown>()

  function clone(value: unknown): unknown {
    if (value === null || typeof value !== 'object') return value
    if (value instanceof Date) return new Date(value.getTime())
    if (value instanceof RegExp) return new RegExp(value.source, value.flags)

    if (seen.has(value as object)) {
      return seen.get(value as object)
    }

    if (Array.isArray(value)) {
      const arr: unknown[] = []
      seen.set(value as object, arr)
      for (let i = 0; i < value.length; i++) {
        arr.push(clone(value[i]))
      }
      return arr
    }

    const result: Record<string, unknown> = {}
    seen.set(value as object, result)

    for (const key of Object.keys(value)) {
      result[key] = clone((value as Record<string, unknown>)[key])
    }
    return result as T
  }

  return clone(obj) as T
}

/** Recursively freeze an object via Object.freeze */
export function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj === null || typeof obj !== 'object') return obj

  Object.freeze(obj)

  if (Array.isArray(obj)) {
    for (const item of obj) {
      deepFreeze(item)
    }
  } else {
    for (const key of Object.keys(obj)) {
      const value = (obj as Record<string, unknown>)[key]
      if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        deepFreeze(value)
      }
    }
  }

  return obj
}

/** Create an immutable snapshot of a FlowTrace */
export function createSnapshot<T extends object>(trace: T): Readonly<T> {
  const cloned = cloneDeep(trace)
  return deepFreeze(cloned)
}
