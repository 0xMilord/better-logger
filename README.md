# better-logger

**Track what your app *did*, not what it *said*.**

Execution flow debugger for modern apps. Zero deps. Works everywhere. <10KB.

```bash
npm install @better-logger/core
```

## Stop debugging like this:

```typescript
console.log('start')
console.log('user', user)
console.log('after db')
console.log('done')
```

And trying to mentally reconstruct what happened, in what order, and how long each thing took.

## Your app is not a list of messages. It's a flow.

```typescript
import { better } from '@better-logger/core'

// Replace console.log — zero learning curve
better.log('User created', { email: 'test@example.com' })
better.log.warn('Slow query detected', { duration: 250 })
better.log.error('Payment failed', error)

// When you need structure
const flow = better.flow('user-onboarding', { tags: ['auth'] })
const step = flow.step('create-user', { email })
await createUser(email)
step.success()
flow.success()
```

**What you get:**

```
🚀 [flow:user-onboarding] [auth] (tid: a1b2c3d4)
  → create-user
    data: { email: "test@example.com" }
  ✓ create-user (45ms)
🏁 [flow:user-onboarding] success (45ms)
```

## Why this exists

Debugging today is broken:

| Problem | better-logger solution |
|---------|----------------------|
| `console.log` → flat noise, no structure | Hierarchical flows with automatic timing |
| No automatic timing | Every step and flow tracks duration |
| No context propagation | `flow.setContext()` shares metadata across all steps |
| Async flows become impossible to follow | Deferred atomic rendering — one output per flow |
| Need to learn new API | `better.log()` is `console.log()` — just add `.log` |

## Quick Start

### 1. Drop-in replacement

Replace `console.log` with `better.log`:

```typescript
// Before
console.log('Server started on port 3000')
console.error('Database connection failed', error)

// After
import { better } from '@better-logger/core'

better.log('Server started on port 3000')
better.log.error('Database connection failed', error)
```

That's it. You now get structured, timed output for free.

### 2. When you need structure

For important operations, use explicit flows:

```typescript
const flow = better.flow('process-payment', { tags: ['billing'] })
flow.setContext({ orderId: 'ord-123', userId: 'user-456' })

const step = flow.step('charge-card', { amount: 99.99 })
const result = await paymentGateway.charge({ amount: 99.99 })
step.success(result)

flow.success()
better.log(`Payment processed: ${result.transactionId}`)
```

### 3. Async made easy

```typescript
const flow = better.flow('data-export')

const data = await flow.run('fetch-data', async () => {
  return await db.users.find({})
})

const file = await flow.run('generate-file', async () => {
  return await exportToCSV(data)
})

flow.success()
```

## API Reference

### `better.log()` — The simple way

```typescript
better.log('message')                           // Simple message
better.log('message', data)                     // Message with data
better.log.info('message', data)                // Info (same as log)
better.log.warn('message', data)                // Warning (auto-tags flow)
better.log.error('message', error)              // Error (fails flow)
```

### `better.flow()` — The structured way

```typescript
const flow = better.flow('name', {
  tags: ['tag1', 'tag2'],           // Indexing labels
  maxSteps: 100,                     // Safety limit
  initialContext: { key: 'value' }   // Shared metadata
})

flow.setContext({ userId: 'abc' })   // Add context
flow.getContext()                    // Get context copy

flow.step('step-name', data)         // Create step
  .success()                         // Mark success
  .fail(error)                       // Mark failure

flow.success()                       // Complete flow
flow.fail(error)                     // Fail flow
```

### `better.flow.run()` — Async helper

```typescript
const result = await flow.run('async-step', async () => {
  return await fetchData()  // Auto-completes step on success/fail
})
```

### Configuration

```typescript
better.log.setIdleTimeout(200)           // Auto-complete timeout (ms)
better.log.setFlowName('my-app')         // Default flow name
better.log.setDefaultTags(['app', 'v3']) // Tags on all flows
better.log.flush()                       // Force complete current flow
better.setEnabled(false)                 // Disable all logging
better.isEnabled()                       // Check if enabled
```

## Real-World Examples

We've included 10 comprehensive examples showing better-logger in real applications:

| Example | What it shows |
|---------|--------------|
| `01-express-rest-api.js` | Express middleware, CRUD endpoints, error handling |
| `02-background-job-processor.js` | Job queue, retry logic, nested flows |
| `03-authentication-flow.js` | Login, token refresh, password reset, security logging |
| `04-ecommerce-order-processing.js` | Multi-step checkout, inventory, payment, shipping |
| `05-cli-tool.js` | CLI commands, progress tracking, file processing |
| `06-api-integration-client.js` | HTTP client, retry logic, rate limiting, batch ops |
| `07-microservice-distributed-tracing.js` | Trace context, downstream calls, health checks |
| `08-testing-utilities.js` | Test runner, assertions, performance testing |
| `09-data-pipeline.js` | ETL pipelines, transforms, validation, aggregation |
| `10-full-application.js` | Complete Node.js app with all patterns combined |

## Features

### Zero Friction
- `better.log()` is a drop-in for `console.log()`
- No configuration needed — import and use immediately
- Auto-flow management groups rapid calls together
- Idle timeout auto-completes flows (100ms default)

### Structured Output
- Hierarchical flows with visual nesting
- Automatic timing for every step and flow
- Context propagation across all steps
- Tags for filtering and grouping
- JSON export for downstream systems

### Production-Grade
- Zero dependencies — nothing to break
- <10KB bundle — won't bloat your app
- Works in Node.js 18+, browsers, Edge runtimes
- Full TypeScript support
- 100% test coverage

### Forgiving
- Call methods after completion — silent no-ops
- Pass any data type — handled gracefully
- Circular references — won't crash
- Concurrent flows — no interleaving
- Error anywhere — won't break your app

## Migration from console.log

```typescript
// Before
console.log('User created:', user)
console.warn('Slow query', { duration: 250 })
console.error('Payment failed:', error)

// After (literally just add "better.")
import { better } from '@better-logger/core'

better.log('User created:', user)
better.log.warn('Slow query', { duration: 250 })
better.log.error('Payment failed:', error)
```

**Migration effort:** 10 minutes to replace all console.log. Hours to days to adopt flows strategically where they add value.

## What's NOT included

- ❌ Log levels (debug, info, warn, error) — execution tracing ≠ log routing
- ❌ Transport layers (file, HTTP, Elasticsearch) — zero-config philosophy
- ❌ SaaS dashboards — we emit data, we don't host it
- ❌ Auto-instrumentation — devs control what they trace

## Package Health

| Metric | Value |
|--------|-------|
| Bundle size | <10KB minified |
| Dependencies | 0 |
| Test coverage | 100% |
| TypeScript | Full support |
| Runtimes | Node 18+, Browser, Edge |

## License

MIT
