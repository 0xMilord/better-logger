/**
 * @better-logger/hono — Hono integration for better-logger
 *
 * Usage:
 *   import { Hono } from 'hono'
 *   import { betterLogger } from '@better-logger/hono'
 *
 *   const app = new Hono()
 *   app.use('*', betterLogger())
 */

const { better } = require('@better-logger/core')

/**
 * Hono middleware for better-logger
 *
 * @param {Object} options
 * @returns {Function} Hono middleware
 */
function betterLogger(options = {}) {
  const {
    logBody = false,
    logHeaders = false,
    redactFields = ['password', 'authorization', 'cookie'],
  } = options

  // Apply global configuration
  if (redactFields.length > 0) {
    better.log.redact(redactFields)
  }

  return async function betterLoggerMiddleware(c, next) {
    const start = Date.now()
    const requestId = c.req.header('X-Request-ID') || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    // Set request ID in response headers
    c.header('X-Request-ID', requestId)

    const flow = better.flow(`http:${c.req.method}:${c.req.path}`, {
      tags: ['hono', 'http', c.req.method.toLowerCase()],
      initialContext: {
        requestId,
        method: c.req.method,
        path: c.req.path,
        query: c.req.query(),
      }
    })

    const requestData = {
      method: c.req.method,
      path: c.req.path,
      query: c.req.query(),
    }

    if (logBody && c.req.method !== 'GET') {
      try {
        requestData.body = await c.req.json()
      } catch {
        requestData.body = await c.req.text()
      }
    }

    better.log(`${c.req.method} ${c.req.path}`, requestData)

    try {
      await next()

      const duration = Date.now() - start
      const status = c.res.status

      if (status >= 500) {
        better.log.error(`${c.req.method} ${c.req.path} ${status}`, { duration, requestId })
        flow.fail(new Error(`HTTP ${status}`))
      } else if (status >= 400) {
        better.log.warn(`${c.req.method} ${c.req.path} ${status}`, { duration, requestId })
        flow.success()
      } else {
        better.log(`${c.req.method} ${c.req.path} ${status}`, { duration, requestId })
        flow.success()
      }
    } catch (error) {
      const duration = Date.now() - start
      flow.fail(error)
      better.log.error(`Hono Error: ${c.req.method} ${c.req.path}`, {
        error: error.message,
        stack: error.stack,
        duration,
        requestId
      })
      throw error
    }
  }
}

/**
 * Error handler middleware
 *
 * @param {Error} error
 * @param {Context} c
 * @returns {Response}
 */
function betterErrorHandler(error, c) {
  better.log.error(`Hono Unhandled Error: ${error.message}`, {
    error: error.message,
    stack: error.stack,
    method: c.req.method,
    path: c.req.path
  })

  return c.json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : error.message,
    status: 500
  }, 500)
}

module.exports = {
  betterLogger,
  betterErrorHandler,
}
