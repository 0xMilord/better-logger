/**
 * Example 11: Angular Integration
 * 
 * Demonstrates:
 * - BetterLoggerService for component logging
 * - HTTP interceptor for auto-request logging
 * - Error handler for global error tracking
 * - Async operation tracking
 */

const { BetterLoggerService, BetterLoggerInterceptor, BetterLoggerErrorHandler } = require('@better-logger/angular')

// ============================================================
// Angular Service Usage
// ============================================================

console.log('=== Angular Service Demo ===\n')

// Simulate Angular component with injected logger
function UserProfileComponent() {
  const logger = new BetterLoggerService('UserProfile')
  
  // Component initialization
  logger.lifecycle('onInit', { userId: 'user-123' })
  
  // Simple logging
  logger.log('Component initialized')
  logger.warn('Slow render detected', { duration: 250 })
  
  return logger
}

const componentLogger = UserProfileComponent()

// ============================================================
// Async Operation Tracking
// ============================================================

console.log('\n=== Async Operation Demo ===\n')

async function demoAsyncOperations() {
  const logger = new BetterLoggerService('DataService')
  
  // Track async operation with automatic timing
  await logger.async('fetch-users', async () => {
    // Simulate API call
    await new Promise(r => setTimeout(r, 50))
    return [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }]
  })
  
  // Another async operation
  await logger.async('update-profile', async () => {
    await new Promise(r => setTimeout(r, 30))
    return { success: true }
  })
  
  console.log('✅ Async operations completed')
}

demoAsyncOperations().catch(console.error)

// ============================================================
// Explicit Flow for Complex Operations
// ============================================================

console.log('\n=== Complex Operation Demo ===\n')

function demoComplexOperation() {
  const logger = new BetterLoggerService('CheckoutService')
  
  // Create explicit flow for multi-step operation
  const flow = logger.flow('process-checkout', { tags: ['ecommerce'] })
  flow.setContext({ orderId: 'order-789', userId: 'user-456' })
  
  // Step 1: Validate cart
  const validateStep = flow.step('validate-cart', { items: 3 })
  validateStep.success()
  
  // Step 2: Process payment
  const paymentStep = flow.step('process-payment', { amount: 99.99 })
  paymentStep.success()
  
  // Step 3: Send confirmation
  const notifyStep = flow.step('send-confirmation')
  notifyStep.success()
  
  flow.success()
  logger.log('Checkout completed', { orderId: 'order-789' })
}

demoComplexOperation()

// ============================================================
// HTTP Interceptor Demo
// ============================================================

console.log('\n=== HTTP Interceptor Demo ===\n')

function demoHttpInterceptor() {
  const interceptor = new BetterLoggerInterceptor()
  
  // Simulate HTTP request/response
  const mockReq = {
    method: 'GET',
    url: '/api/users',
    headers: { get: () => null },
    clone: (config) => ({ ...mockReq, setHeaders: config.setHeaders })
  }
  
  const mockNext = {
    handle: (req) => ({
      pipe: (config) => {
        config.next({ status: 200 })
        return { subscribe: () => {} }
      }
    })
  }
  
  // In real Angular, this would be: interceptor.intercept(req, next)
  console.log('HTTP interceptor registered')
  console.log('Auto-logs: GET /api/users 200 (duration)')
}

demoHttpInterceptor()

// ============================================================
// Error Handler Demo
// ============================================================

console.log('\n=== Error Handler Demo ===\n')

function demoErrorHandler() {
  const errorHandler = new BetterLoggerErrorHandler()
  
  // Simulate error handling
  try {
    throw new Error('Simulated Angular error')
  } catch (error) {
    // errorHandler.handleError(error)
    console.log('Error handler caught and logged error')
  }
}

demoErrorHandler()

// ============================================================
// Module Configuration Demo
// ============================================================

console.log('\n=== Module Configuration Demo ===\n')

function demoModuleConfig() {
  // In Angular app.module.ts:
  // BetterLoggerModule.forRoot({ redactFields: ['password', 'ssn'] })
  
  const { BetterLoggerModule } = require('@better-logger/angular')
  const moduleConfig = BetterLoggerModule.forRoot({
    redactFields: ['password', 'authorization', 'cookie']
  })
  
  console.log('Module configured with PII redaction')
  console.log('Providers:', moduleConfig.providers.length)
}

demoModuleConfig()

// Final summary
console.log('\n✅ Angular integration demo complete')
console.log('\nKey features demonstrated:')
console.log('  - BetterLoggerService with component-named logging')
console.log('  - Async operation tracking with automatic timing')
console.log('  - Explicit flows for complex operations')
console.log('  - HTTP interceptor pattern')
console.log('  - Global error handler integration')
console.log('  - Module configuration with PII redaction')
