/**
 * @better-logger/fastify — Fastify plugin for better-logger
 *
 * Usage:
 *   const fastify = require('fastify')()
 *   await fastify.register(require('@better-logger/fastify'))
 */

const fp = require('fastify-plugin')
const { better } = require('@better-logger/core')

async function betterLoggerPlugin(fastify, options = {}) {
  const {
    logBody = false,
    logHeaders = false,
    redactFields = ['password', 'authorization', 'cookie'],
  } = options

  // Set default tags for this app
  better.log.setDefaultTags(['fastify'])
  better.log.setFlowName('fastify-app')

  // Apply redaction if configured
  if (redactFields.length > 0) {
    better.log.redact(redactFields)
  }

  // onRequest hook
  fastify.addHook('onRequest', async (request, reply) => {
    const start = Date.now()
    request.startTime = start
    request.requestId = request.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    // Create flow for this request
    request.betterFlow = better.flow(`http:${request.method}:${request.url}`, {
      tags: ['http', 'fastify', request.method.toLowerCase()],
      initialContext: {
        requestId: request.requestId,
        method: request.method,
        url: request.url,
        query: request.query,
        ip: request.ip,
      }
    })

    const requestData = {
      method: request.method,
      url: request.url,
      query: request.query,
    }

    if (logBody && request.body) {
      requestData.body = request.body
    }

    if (logHeaders && request.headers) {
      requestData.headers = request.headers
    }

    better.log(`${request.method} ${request.url}`, requestData)

    // Add request ID to response
    reply.header('X-Request-ID', request.requestId)
  })

  // onResponse hook
  fastify.addHook('onResponse', async (request, reply) => {
    const duration = Date.now() - request.startTime
    const statusCode = reply.statusCode

    const responseData = {
      statusCode,
      duration,
      requestId: request.requestId,
    }

    if (statusCode >= 500) {
      better.log.error(`${request.method} ${request.url} ${statusCode}`, responseData)
      request.betterFlow.fail(new Error(`HTTP ${statusCode}`))
    } else if (statusCode >= 400) {
      better.log.warn(`${request.method} ${request.url} ${statusCode}`, responseData)
      request.betterFlow.success()
    } else {
      better.log(`${request.method} ${request.url} ${statusCode}`, responseData)
      request.betterFlow.success()
    }
  })

  // Error handler
  fastify.setErrorHandler((error, request, reply) => {
    better.log.error(`Fastify Error: ${error.message}`, {
      method: request.method,
      url: request.url,
      stack: error.stack,
      statusCode: error.statusCode || 500,
      requestId: request.requestId,
    })

    request.betterFlow.fail(error)

    reply.status(error.statusCode || 500).send({
      error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : error.message,
    })
  })
}

module.exports = fp(betterLoggerPlugin, {
  fastify: '4.x',
  name: '@better-logger/fastify',
})
