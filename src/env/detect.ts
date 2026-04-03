export type Runtime = 'node' | 'browser' | 'edge'

/** Runtime detection predicates — exported for testability */
export const _isNode = () =>
  typeof process !== 'undefined' &&
  process.versions !== undefined &&
  process.versions.node !== undefined

export const _isEdgeRuntime = () => typeof EdgeRuntime !== 'undefined'

export const _isCloudflare = () =>
  typeof caches !== 'undefined' &&
  'default' in (caches as Record<string, unknown>)

export const _isBrowser = () =>
  typeof window !== 'undefined' || typeof self !== 'undefined'

declare const EdgeRuntime: string | undefined
declare const caches: { default?: unknown } | undefined

/**
 * Detect the current runtime environment.
 *
 * Checks:
 * 1. Node.js — process.versions.node exists
 * 2. Edge — EdgeRuntime or Cloudflare Workers (caches.default)
 * 3. Browser — window or self exists
 * 4. Fallback — node
 */
export function detectRuntime(): Runtime {
  if (_isNode()) return 'node'
  if (_isEdgeRuntime()) return 'edge'
  if (_isCloudflare()) return 'edge'
  if (_isBrowser()) return 'browser'
  return 'node' // fallback
}
