/**
 * @better-logger/react — React hooks for better-logger
 *
 * Usage:
 *   import { useLogger, useAsyncLogger } from '@better-logger/react'
 */

const { better } = require('@better-logger/core')
const { useState, useEffect, useRef, useCallback } = require('react')

/**
 * Hook for logging component lifecycle
 *
 * @param {string} componentName - Name of the component
 * @returns {Object} Logger methods
 */
function useComponentLogger(componentName) {
  const logger = useRef({
    mount: (data) => {
      better.log(`${componentName} mounted`, data)
    },
    unmount: (data) => {
      better.log(`${componentName} unmounting`, data)
    },
    update: (data) => {
      better.log(`${componentName} updated`, data)
    },
    error: (error, data) => {
      better.log.error(`${componentName} error: ${error.message}`, {
        ...data,
        stack: error.stack,
      })
    },
  })

  useEffect(() => {
    logger.current.mount()
    return () => {
      logger.current.unmount()
    }
  }, [])

  return logger.current
}

/**
 * Hook for logging async operations
 *
 * @param {string} operationName - Name of the operation
 * @returns {Function} Async logger function
 */
function useAsyncLogger(operationName) {
  const run = useCallback(async (fn, context) => {
    const flow = better.flow(operationName, { tags: ['react', 'async'] })
    flow.setContext(context || {})

    try {
      better.log(`Starting: ${operationName}`, context)
      const result = await fn()
      flow.step('complete', { result }).success()
      flow.success()
      better.log(`Completed: ${operationName}`, { result })
      return result
    } catch (error) {
      flow.fail(error)
      better.log.error(`Failed: ${operationName}`, {
        error: error.message,
        context,
      })
      throw error
    }
  }, [operationName])

  return run
}

/**
 * Hook for logging component renders
 *
 * @param {string} componentName - Name of the component
 * @returns {void}
 */
function useRenderLogger(componentName) {
  const renderCount = useRef(0)

  renderCount.current++
  better.log(`${componentName} rendered`, { renderCount: renderCount.current })
}

/**
 * Hook for logging state changes
 *
 * @param {string} stateName - Name of the state variable
 * @param {*} value - Current value
 * @param {*} prevValue - Previous value
 */
function useStateLogger(stateName, value, prevValue) {
  useEffect(() => {
    better.log(`State changed: ${stateName}`, {
      from: prevValue,
      to: value,
    })
  }, [stateName, value, prevValue])
}

/**
 * Error Boundary component
 * Catches React errors and logs them with better-logger
 */
class BetterErrorBoundary extends require('react').Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    better.log.error(`React Error Boundary: ${error.message}`, {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    })
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || require('react').createElement('div', null, 'Something went wrong')
    }
    return this.props.children
  }
}

module.exports = {
  useComponentLogger,
  useAsyncLogger,
  useRenderLogger,
  useStateLogger,
  BetterErrorBoundary,
}
