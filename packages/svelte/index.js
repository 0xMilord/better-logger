/**
 * @better-logger/svelte — Svelte integration for better-logger
 *
 * Usage:
 *   // component.svelte
 *   import { useLogger, track } from '@better-logger/svelte'
 *   const logger = useLogger('MyComponent')
 *   $: logger.log('Count updated', { count })
 */

const { better } = require('@better-logger/core')

/**
 * Svelte function for component logging
 *
 * @param {string} componentName - Name of the component
 * @returns {Object} Logger methods
 */
function useLogger(componentName) {
  const _componentName = componentName || 'UnknownComponent'

  return {
    log(message, data) {
      better.log(`${_componentName}: ${message}`, data)
    },
    warn(message, data) {
      better.log.warn(`${_componentName}: ${message}`, data)
    },
    error(message, error) {
      better.log.error(`${_componentName}: ${message}`, error)
    },
    lifecycle(event, data) {
      better.log(`${_componentName} [${event}]`, data)
    }
  }
}

/**
 * Track an async operation with automatic timing
 *
 * @param {string} operationName
 * @param {Function} fn
 * @returns {Promise<any>}
 */
async function track(operationName, fn) {
  const flow = better.flow(operationName, { tags: ['svelte', 'async'] })

  try {
    const result = await fn()
    flow.success()
    return result
  } catch (error) {
    flow.fail(error)
    throw error
  }
}

module.exports = {
  useLogger,
  track,
}
