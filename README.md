# @better-logger/core

> Track what your app *did*, not what it *said*.

Execution flow debugger for modern apps. Zero deps. Works everywhere. <10KB.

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

And trying to mentally reconstruct what happened, in what order, and how long each thing took.

Your app is not a list of messages.

It's a **flow**.

---

## What you actually get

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

const s1 = flow.step('create-user', { email })
await createUser(email)
s1.success()

const s2 = flow.step('save-db')
await saveUser()
s2.fail(new Error('timeout'))

flow.fail(new Error('save-db failed'))
```

You didn't write logs.

You defined the **execution**.

better-logger turns your code into a timeline of what actually happened.

Output is deferred until `flow.success()` / `flow.fail()` — one atomic write, zero interleaving, even in async chaos.

---

## Why this exists

Debugging today is broken:

- `console.log` → flat noise, no structure
- No automatic timing
- No context propagation
- Async flows become impossible to follow

You don't debug code.

You debug **guesses about what happened**.

better-logger removes the guesswork. Instead of scattering `console.log` across your code and reconstructing timelines mentally, you define the flow upfront and get a structured narrative back — with timing, context, and clear failure markers.

---

## What changes

Instead of guessing:
- "did this run?"
- "what ran first?"
- "where did it fail?"
- "why is it slow?"

You **see**:

- 🧠 A full execution narrative
- ⏱ Exact timing for every step
- 🌳 Nested flows (real hierarchy, not flat logs)
- 🧾 Data at the moment it mattered
- 🧵 Shared context across the entire flow
- 🏷 Tags to group and filter
- 🧱 Guaranteed consistency — no race-condition bugs
- 🔒 Immutable render snapshots — output can't be corrupted

This replaces `console.log` for anything non-trivial.

---

## Why not just use something else?

| Tool | Reality |
|------|--------|
| `console.log` | You reconstruct flows manually like it's 2005 |
| `pino` / `winston` | Built for shipping logs, not understanding execution |
| `debug` | Namespaces ≠ structure |
| OpenTelemetry | Powerful, but heavy and not built for everyday debugging |

**@better-logger/core** sits in the missing gap:

→ instant, local, zero-config execution tracing

---

## Usage

```ts
const flow = createFlow('request', { tags: ['api'] })

const step = flow.step('db')
await db.query()
step.success()

flow.success()
```

That's it.

---

## How it works

```mermaid
graph TD
  Start[createFlow] --> Step[step]
  Step --> Complete[success / fail]
  Complete --> FlowEnd[flow.success / flow.fail]
  FlowEnd --> Render[Atomic Render]
```

---

## When should you use this

Use it when:

- your flow has more than 2 steps
- async logic gets confusing
- debugging requires more than one `console.log`
- timing matters
- you need to know "what ran" and "what didn't"

If a single `console.log` feels enough, you don't need this.

If it doesn't… this replaces it.

---

## Advanced

### Child Flows

```ts
const flow = createFlow('request')

const ai = flow.child('ai-call')
const s = ai.step('generate')
await generate()
s.success()
ai.success()

flow.success()
```

```
🚀 [flow:request] (tid: a1b2c3d4)
  └─ 🚀 [flow:ai-call] (tid: x9y8z7w6)
       → generate
       ✓ generate (210ms)
     🏁 [flow:ai-call] success (215ms)
🏁 [flow:request] success (340ms)
```

### Context Propagation

```ts
flow.setContext({ userId: 'abc', requestId: 'xyz' })
// Available across all steps and child flows
```

### Silent Mode

```ts
const flow = createFlow('task', { enabled: false })
// Near-zero overhead. All operations are no-ops.
```

### Max Steps Guard

```ts
const flow = createFlow('batch', { maxSteps: 1000 })
// Prevents memory blowups from runaway loops
```

### Subscribe (DevTools / Testing)

```ts
import { subscribe, toJSON } from '@better-logger/core'

subscribe((trace) => {
  // Frozen snapshot of every completed flow
  console.log(toJSON(trace))
})
```

### JSON Output

```ts
import { toJSON } from '@better-logger/core'

const json = toJSON(flow)
// { version: 1, flow: { id, name, state, status, tags, steps, context, ... } }
```

Portable, structured trace for tooling, testing, and future integrations.

---

## Features

### Core
`createFlow` · `step` · `success/fail` · `child` · `toJSON`

### Advanced
Context propagation · Tags · Inline data snapshots · Subscribe event tap · Deferred atomic rendering · Immutable snapshots

### Safety
Guarded finalization · `maxSteps` overflow protection · Lifecycle states (`running` → `completed`) · Safe data serializer (circular refs, deep nesting) · NoOp singletons (zero-allocation silent mode)

---

## What's not included

- ❌ Log levels (debug, info, warn)
- ❌ Transports (file, HTTP, Elasticsearch)
- ❌ SaaS dashboards
- ❌ Auto-instrumentation

This is a developer debugging tool, not observability infrastructure.

---

## Roadmap

| Version | Focus |
|---------|-------|
| **V1** | Core flow debugger — this release |
| **V2** | Custom renderers, `flow.run()` async helper, flow sampling |
| **V3** | Browser DevTools timeline panel |
| **V4+** | Python / Go / Rust ports, shared tracing schema |

---

## Organization

Published under the **@better-logger** org, owned by [0xmilord](https://github.com/0xmilord).

```bash
npm install @better-logger/core
```

All packages in this org share the same execution tracing schema.

---

## Test Coverage

**100%** across all metrics — statements, branches, functions, lines.

[View detailed coverage report](./COVERAGE.md) | [Testing Strategy](./docs/TESTING-STRATEGY.md)

## License

MIT
