/**
 * @better-logger/angular — Angular integration for better-logger
 *
 * Usage:
 *   // app.module.ts
 *   import { BetterLoggerModule } from '@better-logger/angular'
 *   @NgModule({
 *     imports: [BetterLoggerModule.forRoot({ redactFields: ['password'] })]
 *   })
 *   export class AppModule {}
 *
 *   // component.ts
 *   import { BetterLoggerService, LogDirective } from '@better-logger/angular'
 *   constructor(private logger: BetterLoggerService) {}
 *   this.logger.log('Component initialized')
 */

const { better } = require('@better-logger/core')

/**
 * Angular Service for better-logger
 *
 * Provides methods for logging within Angular components and services.
 * Automatically tags logs with component name and lifecycle events.
 */
class BetterLoggerService {
  constructor(componentName) {
    this._componentName = componentName || 'unknown'
    better.log.setDefaultTags(['angular', this._componentName])
  }

  /**
   * Log an info message
   * @param {string} message
   * @param {*} data
   */
  log(message, data) {
    better.log(`${this._componentName}: ${message}`, data)
  }

  /**
   * Log a warning
   * @param {string} message
   * @param {*} data
   */
  warn(message, data) {
    better.log.warn(`${this._componentName}: ${message}`, data)
  }

  /**
   * Log an error
   * @param {string} message
   * @param {Error} error
   */
  error(message, error) {
    better.log.error(`${this._componentName}: ${message}`, error)
  }

  /**
   * Log component lifecycle event
   * @param {string} event - 'onInit', 'onDestroy', 'onChange', etc.
   * @param {*} data
   */
  lifecycle(event, data) {
    better.log(`${this._componentName} [${event}]`, data)
  }

  /**
   * Log an async operation with automatic timing
   * @param {string} operationName
   * @param {Function} fn
   * @returns {Promise<any>}
   */
  async async(operationName, fn) {
    const flow = better.flow(`${this._componentName}:${operationName}`, {
      tags: ['angular', 'async']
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
  }

  /**
   * Create an explicit flow for complex operations
   * @param {string} name
   * @param {Object} options
   * @returns {FlowHandle}
   */
  flow(name, options = {}) {
    return better.flow(`${this._componentName}:${name}`, {
      tags: ['angular', ...(options.tags || [])],
      ...options
    })
  }
}

/**
 * HTTP Interceptor for Angular
 * Auto-logs all HTTP requests and responses with timing.
 *
 * Usage:
 *   providers: [{
 *     provide: HTTP_INTERCEPTORS,
 *     useClass: BetterLoggerInterceptor,
 *     multi: true
 *   }]
 */
class BetterLoggerInterceptor {
  intercept(req, next) {
    const start = Date.now()
    const requestId = req.headers.get('X-Request-ID') || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    const flow = better.flow(`http:${req.method}:${req.url}`, {
      tags: ['angular', 'http', req.method.toLowerCase()],
      initialContext: {
        requestId,
        method: req.method,
        url: req.url,
      }
    })

    better.log(`${req.method} ${req.url}`, { url: req.url })

    // Add request ID to headers
    const authReq = req.clone({
      setHeaders: { 'X-Request-ID': requestId }
    })

    return next.handle(authReq).pipe(
      tap({
        next: (event) => {
          const duration = Date.now() - start
          better.log(`${req.method} ${req.url} 200`, { duration, requestId })
          flow.success()
        },
        error: (error) => {
          const duration = Date.now() - start
          better.log.error(`${req.method} ${req.url} ${error.status || 500}`, {
            duration,
            requestId,
            error: error.message
          })
          flow.fail(error)
        }
      })
    )
  }
}

/**
 * Error Handler for Angular
 * Catches unhandled errors and logs them with better-logger.
 *
 * Usage:
 *   providers: [{
 *     provide: ErrorHandler,
 *     useClass: BetterLoggerErrorHandler
 *   }]
 */
class BetterLoggerErrorHandler {
  handleError(error) {
    better.log.error('Angular ErrorHandler', {
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    })
    // Re-throw to preserve default behavior
    throw error
  }
}

/**
 * Factory function to create BetterLoggerService with component name
 *
 * Usage in component:
 *   constructor(
 *     @Inject(BETTER_LOGGER_TOKEN) private logger: BetterLoggerService
 *   ) {}
 */
function provideBetterLogger(componentName) {
  return {
    provide: 'BetterLoggerService',
    useFactory: () => new BetterLoggerService(componentName)
  }
}

// Export Angular module-compatible factory
function BetterLoggerModule.forRoot(config = {}) {
  const { redactFields = [] } = config

  if (redactFields.length > 0) {
    better.log.redact(redactFields)
  }

  return {
    ngModule: 'BetterLoggerModule',
    providers: [
      { provide: 'BetterLoggerService', useFactory: () => new BetterLoggerService() },
      { provide: 'BetterLoggerInterceptor', useClass: BetterLoggerInterceptor, multi: true },
      { provide: 'BetterLoggerErrorHandler', useClass: BetterLoggerErrorHandler }
    ]
  }
}

module.exports = {
  BetterLoggerService,
  BetterLoggerInterceptor,
  BetterLoggerErrorHandler,
  BetterLoggerModule,
  provideBetterLogger,
}
