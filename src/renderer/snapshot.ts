/** Deep clone an object */
export function cloneDeep<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T
  if (obj instanceof RegExp) return new RegExp(obj.source, obj.flags) as unknown as T
  if (Array.isArray(obj)) return obj.map(cloneDeep) as unknown as T

  const result = {} as T
  for (const key of Object.keys(obj as object)) {
    ;(result as Record<string, unknown>)[key] = cloneDeep(
      (obj as Record<string, unknown>)[key]
    )
  }
  return result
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
