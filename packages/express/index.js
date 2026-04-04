/**
 * @better-logger/express — Express middleware for better-logger
 *
 * Usage:
 *   const { betterLogger } = require('@better-logger/express')
 *   app.use(betterLogger())
 */

const { better } = require('@better-logger/core')

/**
 * Express middleware that auto-logs requests with better-logger
 *
 * @param {Object} options
 * @param {boolean} options.logBody - Log request body (default: false)
 * @param {boolean} options.logHeaders - Log request headers (default: false)
 * @param {string[]} options.redactFields - Fields to redact in logs
 * @returns {Function} Express middleware
 */
function betterLogger(options = {}) {
  const {
    logBody = false,
    logHeaders = false,
    redactFields = ['password', 'authorization', 'cookie'],
  } = options

  return function betterLoggerMiddleware(req, res, next) {
    const start = Date.now()
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    // Add request ID to response headers
    res.setHeader('X-Request-ID', requestId)

    // Create flow for this request
    const flow = better.flow(`http:${req.method}:${req.path}`, {
      tags: ['http', 'express', req.method.toLowerCase()],
      initialContext: {
        requestId,
        method: req.method,
        path: req.path,
        query: req.query,
        ip: req.ip,
      }
    })

    // Log request start
    const requestData = {
      method: req.method,
      path: req.path,
      query: req.query,
    }

    if (logBody && req.body) {
      requestData.body = req.body
    }

    if (logHeaders && req.headers) {
      requestData.headers = req.headers
    }

    better.log(`${req.method} ${req.path}`, requestData)

    // Log response when complete
    res.on('finish', () => {
      const duration = Date.now() - start
      const responseData = {
        statusCode: res.statusCode,
        duration,
        requestId,
      }

      if (res.statusCode >= 500) {
        better.log.error(`${req.method} ${req.path} ${res.statusCode}`, responseData)
        flow.fail(new Error(`HTTP ${res.statusCode}`))
      } else if (res.statusCode >= 400) {
        better.log.warn(`${req.method} ${req.path} ${res.statusCode}`, responseData)
        flow.success()
      } else {
        better.log(`${req.method} ${req.path} ${res.statusCode}`, responseData)
        flow.success()
      }
    })

    // Apply redaction if configured
    if (redactFields.length > 0) {
      better.log.redact(redactFields)
    }

    next()
  }
}

/**
 * Error handling middleware
 */
function betterErrorHandler(err, req, res, next) {
  better.log.error(`Express Error: ${err.message}`, {
    method: req.method,
    path: req.path,
    stack: err.stack,
    statusCode: err.status || 500,
  })

  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
  })
}

/**
 * Async route handler wrapper
 * Catches errors and passes them to Express error handler
 */
function asyncRoute(fn) {
  return function asyncRouteWrapper(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

module.exports = {
  betterLogger,
  betterErrorHandler,
  asyncRoute,
}
