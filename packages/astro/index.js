/**
 * @better-logger/astro — Astro integration for better-logger
 *
 * Usage:
 *   // astro.config.mjs
 *   import { defineConfig } from 'astro/config'
 *   import betterLogger from '@better-logger/astro'
 *
 *   export default defineConfig({
 *     integrations: [betterLogger()]
 *   })
 */

const { better } = require('@better-logger/core')

/**
 * Astro integration
 *
 * @param {Object} options
 * @returns {Object} Astro integration
 */
function betterLogger(options = {}) {
  const {
    redactFields = [],
    logBuild = true,
    logDev = true,
  } = options

  if (redactFields.length > 0) {
    better.log.redact(redactFields)
  }

  return {
    name: '@better-logger/astro',
    hooks: {
      'astro:config:setup'({ logger, config, command }) {
        if (logBuild && command === 'build') {
          better.log('Astro build started')
        }
        if (logDev && command === 'dev') {
          better.log('Astro dev server started')
        }
      },
      'astro:build:start'() {
        if (logBuild) {
          const flow = better.flow('astro-build', { tags: ['astro', 'build'] })
          better.log('Building Astro site')
        }
      },
      'astro:build:done'({ pages, assets }) {
        if (logBuild) {
          better.log('Astro build complete', {
            pages: pages.length,
            assets: assets.length
          })
        }
      },
      'astro:server:setup'({ server }) {
        server.middlewares.use((req, res, next) => {
          const start = Date.now()
          const flow = better.flow(`http:${req.method}:${req.url}`, {
            tags: ['astro', 'dev'],
            initialContext: { method: req.method, url: req.url }
          })

          better.log(`${req.method} ${req.url}`)

          res.on('finish', () => {
            const duration = Date.now() - start
            if (res.statusCode >= 400) {
              better.log.warn(`${req.method} ${req.url} ${res.statusCode}`, { duration })
            } else {
              better.log(`${req.method} ${req.url} ${res.statusCode}`, { duration })
            }
            flow.success()
          })

          next()
        })
      }
    }
  }
}

module.exports = betterLogger
