/**
 * @better-logger/sveltekit — SvelteKit integration for better-logger
 *
 * Usage:
 *   // hooks.server.js
 *   import { betterLogger } from '@better-logger/sveltekit'
 *   export const handle = betterLogger()
 *
 *   // +page.server.js
 *   import { serverLogger } from '@better-logger/sveltekit'
 *   const logger = serverLogger('load')
 *   export async function load() {
 *     logger.log('Page loaded')
 *   }
 */

const { better } = require('@better-logger/core')

/**
 * SvelteKit server hook
 *
 * @param {Object} options
 * @returns {Function} SvelteKit handle function
 */
function betterLogger(options = {}) {
  const {
    redactFields = ['password', 'authorization', 'cookie'],
  } = options

  if (redactFields.length > 0) {
    better.log.redact(redactFields)
  }

  return async function handle({ event, resolve }) {
    const start = Date.now()
    const requestId = event.request.headers.get('x-request-id') || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    const flow = better.flow(`http:${event.request.method}:${event.url.pathname}`, {
      tags: ['sveltekit', 'http', event.request.method.toLowerCase()],
      initialContext: {
        requestId,
        method: event.request.method,
        path: event.url.pathname,
      }
    })

    better.log(`${event.request.method} ${event.url.pathname}`)

    // Add request ID to response
    const response = await resolve(event, {
      transformPageChunk: ({ html }) => {
        return html.replace('<head>', `<head><meta name="x-request-id" content="${requestId}">`)
      }
    })

    const duration = Date.now() - start
    const status = response.status

    if (status >= 500) {
      better.log.error(`${event.request.method} ${event.url.pathname} ${status}`, { duration, requestId })
      flow.fail(new Error(`HTTP ${status}`))
    } else if (status >= 400) {
      better.log.warn(`${event.request.method} ${event.url.pathname} ${status}`, { duration, requestId })
      flow.success()
    } else {
      better.log(`${event.request.method} ${event.url.pathname} ${status}`, { duration, requestId })
      flow.success()
    }

    return response
  }
}

/**
 * Server-side logger for SvelteKit
 *
 * @param {string} contextName
 * @returns {Object} Logger methods
 */
function serverLogger(contextName) {
  return {
    log(message, data) {
      better.log(`${contextName}: ${message}`, data)
    },
    warn(message, data) {
      better.log.warn(`${contextName}: ${message}`, data)
    },
    error(message, error) {
      better.log.error(`${contextName}: ${message}`, error)
    }
  }
}

module.exports = {
  betterLogger,
  serverLogger,
}
