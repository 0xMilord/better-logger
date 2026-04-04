/**
 * @better-logger/koa — Koa integration for better-logger
 *
 * Usage:
 *   const Koa = require('koa')
 *   const { betterLogger, betterErrorHandler } = require('@better-logger/koa')
 *
 *   const app = new Koa()
 *   app.use(betterLogger())
 *   app.on('error', betterErrorHandler)
 */

const { better } = require('@better-logger/core')

/**
 * Koa middleware for better-logger
 *
 * @param {Object} options
 * @returns {Function} Koa middleware
 */
function betterLogger(options = {}) {
  const {
    logBody = false,
    logHeaders = false,
    redactFields = ['password', 'authorization', 'cookie'],
  } = options

  if (redactFields.length > 0) {
    better.log.redact(redactFields)
  }

  return async function betterLoggerMiddleware(ctx, next) {
    const start = Date.now()
    const requestId = ctx.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    ctx.set('X-Request-ID', requestId)

    const flow = better.flow(`http:${ctx.method}:${ctx.path}`, {
      tags: ['koa', 'http', ctx.method.toLowerCase()],
      initialContext: {
        requestId,
        method: ctx.method,
        path: ctx.path,
        query: ctx.query,
      }
    })

    const requestData = {
      method: ctx.method,
      path: ctx.path,
      query: ctx.query,
    }

    if (logBody && ctx.method !== 'GET') {
      requestData.body = ctx.request.body
    }

    better.log(`${ctx.method} ${ctx.path}`, requestData)

    try {
      await next()

      const duration = Date.now() - start
      const status = ctx.status

      if (status >= 500) {
        better.log.error(`${ctx.method} ${ctx.path} ${status}`, { duration, requestId })
        flow.fail(new Error(`HTTP ${status}`))
      } else if (status >= 400) {
        better.log.warn(`${ctx.method} ${ctx.path} ${status}`, { duration, requestId })
        flow.success()
      } else {
        better.log(`${ctx.method} ${ctx.path} ${status}`, { duration, requestId })
        flow.success()
      }
    } catch (error) {
      const duration = Date.now() - start
      flow.fail(error)
      better.log.error(`Koa Error: ${ctx.method} ${ctx.path}`, {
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
 * Koa error handler
 *
 * @param {Error} error
 * @param {Context} ctx
 */
function betterErrorHandler(error, ctx) {
  better.log.error(`Koa Unhandled Error: ${error.message}`, {
    error: error.message,
    stack: error.stack,
    method: ctx.method,
    path: ctx.path
  })

  ctx.status = error.status || 500
  ctx.body = {
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : error.message
  }
}

module.exports = {
  betterLogger,
  betterErrorHandler,
}
