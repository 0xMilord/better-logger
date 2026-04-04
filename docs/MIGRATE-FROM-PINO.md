# Migrating from Pino to better-logger

> **Time**: ~15 minutes for most projects
> **Difficulty**: Easy

---

## Why Migrate?

| Feature | Pino | better-logger |
|---------|------|---------------|
| Dependencies | 8+ | **0** |
| Bundle size | 30KB | **8KB** |
| Auto-flow grouping | ❌ | ✅ |
| Automatic timing | Manual | ✅ |
| Browser support | ❌ | ✅ |
| TypeScript | ✅ | ✅ |

---

## Step 1: Install

```bash
npm uninstall pino
npm install @better-logger/core
```

---

## Step 2: Replace Imports

```diff
- import pino from 'pino'
- const logger = pino()
+ import { better } from '@better-logger/core'
```

---

## Step 3: Replace Logging Calls

```diff
- logger.info('User created', { email: user.email })
+ better.log.info('User created', { email: user.email })

- logger.warn('Slow query', { duration: 250 })
+ better.log.warn('Slow query', { duration: 250 })

- logger.error('Payment failed', error)
+ better.log.error('Payment failed', error)

- logger.debug('Debug info', data)
+ better.log('Debug info', data)
```

---

## Step 4: Replace Child Loggers

```diff
- const childLogger = logger.child({ requestId })
- childLogger.info('Processing request')
+ better.log('Processing request', { requestId })
```

---

## Step 5: Replace Transports

### File Transport

```diff
- const logger = pino({
-   transport: {
-     target: 'pino/file',
-     options: { destination: './app.log' }
-   }
- })
+ better.log.toFile('./app.log', { append: true })
```

### HTTP Transport

```diff
- const logger = pino({
-   transport: {
-     target: 'pino-http-send',
-     options: { url: 'https://api.example.com/logs' }
-   }
- })
+ better.log.toHttp('https://api.example.com/logs')
```

---

## Step 6: Replace Redaction

```diff
- const logger = pino({
-   redact: ['password', 'ssn']
- })
+ better.log.redact(['password', 'ssn'])
```

---

## Step 7: Replace Custom Serializers

```diff
- const logger = pino({
-   serializers: {
-     req: (req) => ({ method: req.method, url: req.url })
-   }
- })
+ // better-logger auto-serializes data safely
+ better.log('Request', { method: req.method, url: req.url })
```

---

## Step 8: Express Integration

```diff
- const pinoHttp = require('pino-http')
- app.use(pinoHttp())
+ const { betterLogger } = require('@better-logger/express')
+ app.use(betterLogger())
```

---

## Quick Reference

| Pino | better-logger |
|------|---------------|
| `logger.info(msg, obj)` | `better.log.info(msg, obj)` |
| `logger.warn(msg, obj)` | `better.log.warn(msg, obj)` |
| `logger.error(msg, obj)` | `better.log.error(msg, obj)` |
| `logger.child(obj)` | `better.log(msg, obj)` or `better.flow(name, { initialContext: obj })` |
| `pino({ transport })` | `better.log.toFile()` / `better.log.toHttp()` |
| `pino({ redact })` | `better.log.redact()` |
| `pino({ level })` | Not needed — severity is explicit via `.warn()`, `.error()` |
| `pino({ serializers })` | Auto-serialized via `safeSerialize()` |

---

## That's It!

better-logger requires zero configuration. Your logs will now be grouped into flows with automatic timing.

```
// Before (pino):
{"level":30,"time":1712102400000,"msg":"User created","email":"test@example.com"}
{"level":30,"time":1712102400100,"msg":"Payment processed","amount":99.99}

// After (better-logger):
🚀 [flow:default] (tid: abc123)
  → User created
    data: { email: "test@example.com" }
  ✓ User created (12ms)
  → Payment processed
    data: { amount: 99.99 }
  ✓ Payment processed (88ms)
🏁 [flow:default] success (100ms)
```
