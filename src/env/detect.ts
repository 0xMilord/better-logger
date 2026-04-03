export type Runtime = 'node' | 'browser' | 'edge'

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
  // Node.js
  if (
    typeof process !== 'undefined' &&
    process.versions !== undefined &&
    process.versions.node !== undefined
  ) {
    return 'node'
  }

  // Vercel Edge Functions
  if (typeof EdgeRuntime !== 'undefined') {
    return 'edge'
  }

  // Cloudflare Workers
  if (
    typeof caches !== 'undefined' &&
    caches?.default !== undefined
  ) {
    return 'edge'
  }

  // Browser
  if (typeof window !== 'undefined' || typeof self !== 'undefined') {
    return 'browser'
  }

  return 'node' // fallback
}
