# Migrating from Winston to better-logger

> **Time**: ~20 minutes for most projects
> **Difficulty**: Easy

---

## Why Migrate?

| Feature | Winston | better-logger |
|---------|---------|---------------|
| Dependencies | 20+ | **0** |
| Bundle size | 100KB | **8KB** |
| Auto-flow grouping | ❌ | ✅ |
| Automatic timing | Manual | ✅ |
| Browser support | ❌ | ✅ |
| TypeScript | ✅ | ✅ |
| Configuration | Complex | Zero config |

---

## Step 1: Install

```bash
npm uninstall winston
npm install @better-logger/core
```

---

## Step 2: Replace Logger Instance

```diff
- import winston from 'winston'
-
- const logger = winston.createLogger({
-   level: 'info',
-   format: winston.format.json(),
-   transports: [
-     new winston.transports.File({ filename: 'error.log', level: 'error' }),
-     new winston.transports.File({ filename: 'combined.log' })
-   ]
- })
+ import { better } from '@better-logger/core'
+
+ // Zero configuration needed
+ // Optional: add file transport
+ better.log.toFile('combined.log', { append: true })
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

## Step 4: Replace Transports

### Console (default — no config needed)

better-logger logs to console by default. No setup required.

### File Transport

```diff
- const logger = winston.createLogger({
-   transports: [
-     new winston.transports.File({ filename: 'app.log' })
-   ]
- })
+ better.log.toFile('app.log', { append: true })
```

### Multiple Transports

```diff
- const logger = winston.createLogger({
-   transports: [
-     new winston.transports.Console(),
-     new winston.transports.File({ filename: 'app.log' }),
-     new winston.transports.Http({ url: 'https://logs.example.com' })
-   ]
- })
+ better.log.toFile('app.log', { append: true })
+ better.log.toHttp('https://logs.example.com')
```

---

## Step 5: Replace Formats

```diff
- const logger = winston.createLogger({
-   format: winston.format.combine(
-     winston.format.timestamp(),
-     winston.format.json()
-   )
- })
+ // better-logger auto-formats with timing and structure
+ // No format configuration needed
```

---

## Step 6: Replace Custom Transports

```diff
- class MyTransport extends winston.Transport {
-   log(info, callback) {
-     process.nextTick(() => this.emit('logged', info))
-     callback()
-   }
- }
-
- const logger = winston.createLogger({
-   transports: [new MyTransport()]
- })
+ // Use stream transport for custom output
+ const { Writable } = require('stream')
+ const myStream = new Writable({
+   write(chunk, encoding, callback) {
+     const log = JSON.parse(chunk)
+     // Custom handling
+     callback()
+   }
+ })
+ better.log.toStream(myStream)
```

---

## Step 7: Replace Log Levels

Winston uses log levels (`silly`, `debug`, `verbose`, `http`, `info`, `warn`, `error`).
better-logger uses explicit severity methods instead:

```diff
- logger.silly('Very verbose')
- logger.debug('Debug')
- logger.verbose('Verbose')
- logger.http('HTTP request')
- logger.info('Info')
- logger.warn('Warning')
- logger.error('Error')
+ better.log('Very verbose')
+ better.log('Debug')
+ better.log('Verbose')
+ better.log('HTTP request')
+ better.log.info('Info')
+ better.log.warn('Warning')
+ better.log.error('Error')
```

---

## Step 8: Replace Child Loggers

```diff
- const childLogger = logger.child({ requestId: 'abc123' })
- childLogger.info('Processing request')
+ better.log('Processing request', { requestId: 'abc123' })
```

---

## Step 9: Replace Exception Handling

```diff
- logger.exceptions.handle(
-   new winston.transports.File({ filename: 'exceptions.log' })
- )
-
- process.on('uncaughtException', (error) => {
-   logger.error('Uncaught Exception', error)
-   process.exit(1)
- })
+ // better-logger auto-logs errors with structured output
+ better.log.error('Uncaught Exception', error)
```

---

## Step 10: Express Integration

```diff
- const expressWinston = require('express-winston')
- app.use(expressWinston.logger({
-   winstonInstance: logger
- }))
+ const { betterLogger } = require('@better-logger/express')
+ app.use(betterLogger())
```

---

## Quick Reference

| Winston | better-logger |
|---------|---------------|
| `logger.info(msg, meta)` | `better.log.info(msg, meta)` |
| `logger.warn(msg, meta)` | `better.log.warn(msg, meta)` |
| `logger.error(msg, meta)` | `better.log.error(msg, meta)` |
| `logger.child(meta)` | `better.log(msg, meta)` or `better.flow(name, { initialContext: meta })` |
| `winston.transports.File` | `better.log.toFile()` |
| `winston.transports.Http` | `better.log.toHttp()` |
| `winston.format.*` | Auto-formatted — no config needed |
| `winston.createLogger()` | Zero config — import and use |
| `logger.level = 'debug'` | Not needed — severity is explicit |

---

## That's It!

better-logger requires zero configuration. Your logs will now be grouped into flows with automatic timing.

```
// Before (Winston):
{"level":"info","message":"User created","email":"test@example.com","timestamp":"2024-04-03T12:00:00.000Z"}
{"level":"info","message":"Payment processed","amount":99.99,"timestamp":"2024-04-03T12:00:00.100Z"}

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
