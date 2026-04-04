/**
 * @better-logger/vue — Vue 3 integration for better-logger
 *
 * Usage:
 *   // main.js
 *   import { BetterLoggerPlugin } from '@better-logger/vue'
 *   app.use(BetterLoggerPlugin, { redactFields: ['password'] })
 *
 *   // component.vue
 *   import { useLogger } from '@better-logger/vue'
 *   const logger = useLogger('MyComponent')
 *   logger.log('Component mounted')
 */

const { better } = require('@better-logger/core')

/**
 * Vue 3 composable for better-logger
 *
 * @param {string} componentName - Name of the component
 * @returns {Object} Logger methods
 */
function useLogger(componentName) {
  const _componentName = componentName || 'UnknownComponent'

  return {
    /**
     * Log an info message
     * @param {string} message
     * @param {*} data
     */
    log(message, data) {
      better.log(`${_componentName}: ${message}`, data)
    },

    /**
     * Log a warning
     * @param {string} message
     * @param {*} data
     */
    warn(message, data) {
      better.log.warn(`${_componentName}: ${message}`, data)
    },

    /**
     * Log an error
     * @param {string} message
     * @param {Error} error
     */
    error(message, error) {
      better.log.error(`${_componentName}: ${message}`, error)
    },

    /**
     * Track component lifecycle
     * @param {string} event - 'mounted', 'unmounted', 'updated', 'activated', 'deactivated'
     * @param {*} data
     */
    lifecycle(event, data) {
      better.log(`${_componentName} [${event}]`, data)
    },

    /**
     * Track an async operation
     * @param {string} operationName
     * @param {Function} fn
     * @returns {Promise<any>}
     */
    async track(operationName, fn) {
      const flow = better.flow(`${_componentName}:${operationName}`, {
        tags: ['vue', 'async']
      })

      try {
        this.log(`Starting: ${operationName}`)
        const result = await fn()
        flow.success()
        this.log(`Completed: ${operationName}`)
        return result
      } catch (error) {
        flow.fail(error)
        this.error(`Failed: ${operationName}`, error)
        throw error
      }
    },

    /**
     * Create an explicit flow for complex operations
     * @param {string} name
     * @param {Object} options
     * @returns {FlowHandle}
     */
    flow(name, options = {}) {
      return better.flow(`${_componentName}:${name}`, {
        tags: ['vue', ...(options.tags || [])],
        ...options
      })
    }
  }
}

/**
 * Vue 3 Global Plugin
 *
 * Usage:
 *   app.use(BetterLoggerPlugin, {
 *     redactFields: ['password', 'ssn'],
 *     defaultTags: ['vue-app']
 *   })
 */
const BetterLoggerPlugin = {
  install(app, options = {}) {
    const { redactFields = [], defaultTags = [] } = options

    // Apply global configuration
    if (redactFields.length > 0) {
      better.log.redact(redactFields)
    }
    if (defaultTags.length > 0) {
      better.setDefaultTags(defaultTags)
    }

    // Provide useLogger composable globally
    app.provide('useLogger', useLogger)

    // Add global error handler
    app.config.errorHandler = (error, instance, info) => {
      const componentName = instance?.$options?.name || 'UnknownComponent'
      better.log.error(`Vue Error in ${componentName}: ${info}`, {
        error: error.message,
        stack: error.stack,
        component: componentName,
        timestamp: new Date().toISOString()
      })
    }

    // Add global mixin for lifecycle logging (optional, can be noisy)
    if (options.logLifecycle) {
      app.mixin({
        mounted() {
          const name = this.$options?.name || 'AnonymousComponent'
          better.log(`${name} mounted`)
        },
        unmounted() {
          const name = this.$options?.name || 'AnonymousComponent'
          better.log(`${name} unmounted`)
        }
      })
    }
  }
}

/**
 * Vue 2 Plugin (compatible)
 *
 * Usage:
 *   Vue.use(BetterLoggerPluginVue2, { redactFields: ['password'] })
 */
const BetterLoggerPluginVue2 = {
  install(Vue, options = {}) {
    const { redactFields = [], defaultTags = [] } = options

    if (redactFields.length > 0) {
      better.log.redact(redactFields)
    }
    if (defaultTags.length > 0) {
      better.setDefaultTags(defaultTags)
    }

    Vue.mixin({
      methods: {
        $logger(componentName) {
          return useLogger(componentName || this.$options?.name || 'UnknownComponent')
        }
      }
    })

    Vue.config.errorHandler = (error, vm, info) => {
      const componentName = vm?.$options?.name || 'UnknownComponent'
      better.log.error(`Vue Error in ${componentName}: ${info}`, {
        error: error.message,
        stack: error.stack,
        component: componentName
      })
    }
  }
}

module.exports = {
  useLogger,
  BetterLoggerPlugin,
  BetterLoggerPluginVue2,
}
