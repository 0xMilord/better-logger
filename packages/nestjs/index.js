/**
 * @better-logger/nestjs — NestJS integration for better-logger
 *
 * Usage:
 *   // app.module.ts
 *   import { BetterLoggerModule } from '@better-logger/nestjs'
 *
 *   @Module({
 *     imports: [BetterLoggerModule.forRoot({ redactFields: ['password'] })]
 *   })
 *   export class AppModule {}
 *
 *   // service.ts
 *   import { InjectLogger, BetterLoggerService } from '@better-logger/nestjs'
 *   constructor(@InjectLogger('UserService') private logger: BetterLoggerService) {}
 */

const { better } = require('@better-logger/core')

/**
 * NestJS Injectable Logger Service
 */
class BetterLoggerService {
  constructor(contextName) {
    this._contextName = contextName || 'Application'
  }

  log(message, ...args) {
    better.log(`${this._contextName}: ${message}`, args.length > 0 ? args : undefined)
  }

  warn(message, ...args) {
    better.log.warn(`${this._contextName}: ${message}`, args.length > 0 ? args : undefined)
  }

  error(message, trace, ...args) {
    better.log.error(`${this._contextName}: ${message}`, {
      error: message,
      stack: trace,
      details: args.length > 0 ? args : undefined
    })
  }

  debug(message, ...args) {
    better.log(`${this._contextName} [DEBUG]: ${message}`, args.length > 0 ? args : undefined)
  }

  verbose(message, ...args) {
    better.log(`${this._contextName}: ${message}`, args.length > 0 ? args : undefined)
  }
}

/**
 * Injectable decorator factory for better-logger
 *
 * @param {string} context
 * @returns {Function}
 */
function InjectLogger(context) {
  return function(target, propertyKey, parameterIndex) {
    // Return BetterLoggerService instance
    return new BetterLoggerService(context || target.name)
  }
}

/**
 * NestJS HTTP Interceptor
 *
 * Usage:
 *   @Injectable()
 *   export class AppController {
 *     @UseInterceptors(BetterLoggerInterceptor)
 *     async getUsers() { ... }
 *   }
 */
class BetterLoggerInterceptor {
  async intercept(context, next) {
    const req = context.switchToHttp().getRequest()
    const res = context.switchToHttp().getResponse()
    const start = Date.now()

    const flow = better.flow(`http:${req.method}:${req.url}`, {
      tags: ['nestjs', 'http', req.method.toLowerCase()],
      initialContext: {
        method: req.method,
        url: req.url,
        query: req.query,
      }
    })

    better.log(`${req.method} ${req.url}`, { url: req.url })

    try {
      const result = await next.handle().toPromise()

      const duration = Date.now() - start
      if (res.statusCode >= 500) {
        better.log.error(`${req.method} ${req.url} ${res.statusCode}`, { duration })
        flow.fail(new Error(`HTTP ${res.statusCode}`))
      } else {
        better.log(`${req.method} ${req.url} ${res.statusCode}`, { duration })
        flow.success()
      }

      return result
    } catch (error) {
      const duration = Date.now() - start
      flow.fail(error)
      better.log.error(`NestJS Error: ${req.method} ${req.url}`, {
        error: error.message,
        stack: error.stack,
        duration
      })
      throw error
    }
  }
}

/**
 * NestJS Exception Filter
 *
 * Usage:
 *   @UseFilters(BetterLoggerExceptionFilter)
 */
class BetterLoggerExceptionFilter {
  catch(exception, host) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse()
    const request = ctx.getRequest()

    const status = exception.getStatus?.() || 500

    better.log.error(`NestJS Exception: ${exception.message}`, {
      error: exception.message,
      stack: exception.stack,
      method: request.method,
      url: request.url,
      status
    })

    response.status(status).json({
      statusCode: status,
      message: exception.message,
      timestamp: new Date().toISOString()
    })
  }
}

/**
 * NestJS Global Module
 *
 * Usage:
 *   BetterLoggerModule.forRoot({ redactFields: ['password'] })
 */
class BetterLoggerModule {
  static forRoot(config = {}) {
    const { redactFields = [], defaultTags = [] } = config

    if (redactFields.length > 0) {
      better.log.redact(redactFields)
    }
    if (defaultTags.length > 0) {
      better.setDefaultTags(defaultTags)
    }

    return {
      module: BetterLoggerModule,
      providers: [
        {
          provide: BetterLoggerService,
          useFactory: () => new BetterLoggerService(),
          global: true
        }
      ],
      exports: [BetterLoggerService]
    }
  }

  static forFeature(contextName) {
    return {
      module: BetterLoggerModule,
      providers: [
        {
          provide: BetterLoggerService,
          useFactory: () => new BetterLoggerService(contextName)
        }
      ],
      exports: [BetterLoggerService]
    }
  }
}

module.exports = {
  BetterLoggerService,
  BetterLoggerModule,
  BetterLoggerInterceptor,
  BetterLoggerExceptionFilter,
  InjectLogger,
}
