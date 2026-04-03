# @better-logger/core

> Track what your app *did*, not what it *said*.

Execution flow debugger for modern apps. Zero deps. Works everywhere. <10KB.

![CI](https://github.com/0xmilord/better-logger/actions/workflows/ci.yml/badge.svg)
[![npm version](https://badge.fury.io/js/@better-logger%2Fcore.svg)](https://badge.fury.io/js/@better-logger%2Fcore)
[![Bundle Size](https://img.shields.io/badge/minzip-%3C10KB-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)]()

```bash
npm install @better-logger/core
```

---

Stop debugging like this:

```ts
console.log('start')
console.log('user', user)
console.log('after db')
console.log('done')
```

Your app is not a list of messages. It's a **flow**.

## What you get

```
🚀 [flow:user-onboarding] [auth] (tid: a1b2c3d4)
  → create-user
    data: { email: "test@example.com" }
  ✓ create-user (45ms)
  → generate-ai-profile
  ✓ generate-ai-profile (410ms)
  → save-db
  ✗ save-db (error: timeout)
🏁 [flow:user-onboarding] failed (532ms)
```

```ts
import { createFlow } from '@better-logger/core'

const flow = createFlow('user-onboarding', { tags: ['auth'] })
flow.setContext({ userId: 'abc', requestId: 'xyz' })

const s1 = flow.step('create-user', { email })
await createUser(email)
s1.success()

const s2 = flow.step('save-db')
await saveUser()
s2.fail(new Error('timeout'))

flow.fail(new Error('save-db failed'))
```

## Why this exists

| Problem | better-logger |
|---------|--------------|
| `console.log` → flat noise, no structure | Hierarchical execution trees |
| No automatic timing | Exact duration for every step |
| No context propagation | Shared metadata across steps |
| Async flows become impossible to follow | Deferred atomic rendering — zero interleaving |

## Quick start

```ts
import { createFlow } from '@better-logger/core'

const flow = createFlow('request', { tags: ['api'] })

const step = flow.step('db')
await db.query()
step.success()

flow.success()
```

That's it.

## Features

### Core
`createFlow` · `step` · `success/fail` · `child` · `toJSON`

### Advanced
Context propagation · Tags · Inline data snapshots · Subscribe event tap · Deferred atomic rendering · Immutable snapshots

### Safety
Guarded finalization · `maxSteps` overflow protection · Lifecycle states · Safe data serializer · NoOp singletons

## What's NOT included

- ❌ Log levels (debug, info, warn)
- ❌ Transports (file, HTTP, Elasticsearch)
- ❌ SaaS dashboards
- ❌ Auto-instrumentation

This is a developer debugging tool, not observability infrastructure.

## API

### `createFlow(name, options?)`

```ts
createFlow('name', { tags?: string[], maxSteps?: number, enabled?: boolean })
```

### `flow.step(name, data?)`

Returns a `StepHandle` with `.success()` and `.fail(error?)`.

### `flow.child(name)`

Creates a nested flow with context inheritance.

### `flow.setContext()` / `flow.getContext()`

Shared metadata propagation.

### `flow.tag(name)` / `flow.tags()`

Indexing labels for grouping/filtering.

### `subscribe(fn)`

Register listener for frozen snapshots on flow completion.

### `toJSON(flow)`

Portable versioned JSON serialization.

## Test Coverage

[View detailed coverage report](./COVERAGE.md)

| Category | Coverage |
|----------|----------|
| Functions | 92% |
| Branches | 88% |
| Statements | 91% |
| Lines | 91% |

Run `npm run test` to verify.

## Roadmap

| Version | Focus |
|---------|-------|
| **V1** | Core flow debugger — this release |
| **V2** | Custom renderers, `flow.run()`, sampling |
| **V3** | Browser DevTools timeline panel |
| **V4+** | Python / Go / Rust ports |

## License

MIT

Published under **@better-logger** org (owned by [0xmilord](https://github.com/0xmilord)).
