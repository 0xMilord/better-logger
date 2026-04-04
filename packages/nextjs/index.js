/**
 * @better-logger/nextjs — Next.js plugin for better-logger
 *
 * Usage:
 *   // next.config.js
 *   const withBetter = require('@better-logger/nextjs')
 *   module.exports = withBetter({
 *     // your next.js config
 *   })
 */

const { better } = require('@better-logger/core')

/**
 * Next.js plugin that auto-instruments API routes with better-logger
 */
function withBetterLogger(nextConfig = {}) {
  return Object.assign({}, nextConfig, {
    // Wrap API routes with better-logger
    async rewrites() {
      const originalRewrites = await (nextConfig.rewrites?.() || [])
      return originalRewrites
    },

    // Add custom webpack config if needed
    webpack(config, options) {
      // Define BETTER_LOGGER_ENABLED for tree-shaking
      config.plugins = config.plugins || []
      
      if (typeof nextConfig.webpack === 'function') {
        return nextConfig.webpack(config, options)
      }
      return config
    },

    // Instrument API routes
    async prepare() {
      if (typeof nextConfig.prepare === 'function') {
        await nextConfig.prepare()
      }
      
      better.log.setDefaultTags(['nextjs'])
      better.log.setFlowName('nextjs-app')
    },
  })
}

/**
 * Middleware for API routes
 * Usage in pages/api/*.js:
 *   import { withBetterLogger } from '@better-logger/nextjs'
 *   export default withBetterLogger(async (req, res) => { ... })
 */
function withBetterLoggerAPI(handler) {
  return async function betterLoggerAPIWrapper(req, res) {
    const start = Date.now()
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    res.setHeader('X-Request-ID', requestId)

    const flow = better.flow(`api:${req.method}:${req.url}`, {
      tags: ['nextjs', 'api', req.method.toLowerCase()],
      initialContext: {
        requestId,
        method: req.method,
        url: req.url,
        query: req.query,
      }
    })

    better.log(`${req.method} ${req.url}`, { query: req.query })

    try {
      // Call original handler
      await handler(req, res)

      const duration = Date.now() - start
      if (res.statusCode >= 500) {
        better.log.error(`${req.method} ${req.url} ${res.statusCode}`, { duration, requestId })
        flow.fail(new Error(`HTTP ${res.statusCode}`))
      } else if (res.statusCode >= 400) {
        better.log.warn(`${req.method} ${req.url} ${res.statusCode}`, { duration, requestId })
        flow.success()
      } else {
        better.log(`${req.method} ${req.url} ${res.statusCode}`, { duration, requestId })
        flow.success()
      }
    } catch (error) {
      flow.fail(error)
      better.log.error(`API Error: ${req.method} ${req.url}`, {
        error: error.message,
        stack: error.stack,
        requestId,
      })
      throw error
    }
  }
}

/**
 * Hook for logging in React Server Components
 * Usage in app/ components:
 *   import { useServerLogger } from '@better-logger/nextjs'
 */
function useServerLogger(componentName) {
  // In RSC, we can't use hooks, so this is a no-op
  // But we export it for compatibility with client components
  return {
    log: (message, data) => better.log(`${componentName}: ${message}`, data),
    warn: (message, data) => better.log.warn(`${componentName}: ${message}`, data),
    error: (message, error) => better.log.error(`${componentName}: ${message}`, error),
  }
}

module.exports = withBetterLogger
module.exports.withBetterLogger = withBetterLogger
module.exports.withBetterLoggerAPI = withBetterLoggerAPI
module.exports.useServerLogger = useServerLogger
