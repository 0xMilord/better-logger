# Release Notes — v0.1.0

> **Execution flow debugger for modern apps.**  
> Track what your app *did*, not what it *said*.

```bash
npm install @better-logger/core
```

---

## What's New

This is the **first release** of `@better-logger/core`. It ships the complete V1 feature set:

### Execution Flow API

```typescript
import { createFlow, toJSON, subscribe } from '@better-logger/core'

const flow = createFlow('user-onboarding', { tags: ['auth'] })
flow.setContext({ userId: 'abc', requestId: 'xyz' })

const s1 = flow.step('create-user', { email: 'test@example.com' })
await createUser(email)
s1.success()

const s2 = flow.step('generate-ai-profile')
await generateProfile()
s2.success()

flow.success()
```

### Console Output

```
🚀 [flow:user-onboarding] [auth] (tid: a1b2c3d4)
  → create-user
    data: { email: "test@example.com" }
  ✓ create-user (45ms)
  → generate-ai-profile
  ✓ generate-ai-profile (410ms)
🏁 [flow:user-onboarding] success (532ms)
```

### JSON Output

```typescript
const json = toJSON(flow)
// { version: 1, flow: { id, name, state, status, tags, steps, context, ... } }
```

### Subscribe Event Tap

```typescript
const unsubscribe = subscribe((snapshot) => {
  console.log('Flow completed:', snapshot.name)
})
// ... later
unsubscribe()
```

---

## Features

| Feature | Description |
|---------|-------------|
| **Named flows** | `createFlow(name, options?)` with trace ID |
| **Step lifecycle** | `step()` → `success()/fail()` with guarded finalization |
| **Child flows** | `flow.child(name)` with context inheritance |
| **Context propagation** | `setContext()` / `getContext()` across steps |
| **Tags** | Indexing labels for grouping/filtering |
| **Silent mode** | `enabled: false` → near-zero overhead |
| **Deferred rendering** | Atomic output on completion, no interleaving |
| **Error normalization** | All errors → `{ name, message, stack? }` |
| **Lifecycle states** | `running` → `completed`, one-way transitions |
| **Max steps guard** | Prevents memory blowups from runaway loops |
| **Safe serialization** | Circular refs, depth limits, truncation |
| **Subscribe event tap** | Frozen snapshots on flow completion |
| **JSON export** | Versioned portable schema |
| **Console output** | ANSI colors, emoji markers, indentation |
| **NO_COLOR support** | Respects environment convention |
| **TypeScript** | Full strict mode, `.d.ts`, JSDoc |
| **Dual module** | ESM + CommonJS |
| **Zero dependencies** | No runtime deps |

---

## Package Details

| Property | Value |
|----------|-------|
| **Name** | `@better-logger/core` |
| **Version** | `0.1.0` |
| **Size** | 2,434 bytes gzip (<10KB target) |
| **Dependencies** | 0 production |
| **License** | MIT |
| **Engines** | Node.js >=18 |
| **Tests** | 136 passing, 100% coverage |

---

## What's NOT in This Release

These features are planned for V2:
- `flow.run()` async helper
- Flow sampling (`sample` option)
- Global `setEnabled()`
- Custom renderer registration
- Custom ID generator / clock overrides
- `PerfClock` (high-precision timing)
- Edge runtime verification

---

## Known Limitations

- Browser compatibility relies on graceful color degradation (no jsdom/Playwright tests yet)
- Bundle uses `Math.random()` for trace IDs (collision probability acceptable for dev usage)
- No `flow.run()` — steps are manual (by design, V2)

---

## Install & Verify

```bash
npm install @better-logger/core
```

```typescript
import { createFlow } from '@better-logger/core'

const f = createFlow('verify')
f.step('x').success()
f.success()
```

---

## Links

- [Documentation](https://github.com/0xMilord/better-logger/blob/main/README.md)
- [Architecture](https://github.com/0xMilord/better-logger/blob/main/docs/ARCHITECTURE.md)
- [Testing Strategy](https://github.com/0xMilord/better-logger/blob/main/docs/TESTING-STRATEGY.md)
- [Changelog](https://github.com/0xMilord/better-logger/blob/main/CHANGELOG.md)
- [Report a Bug](https://github.com/0xMilord/better-logger/issues)

---

**Published by**: [0xmilord](https://github.com/0xMilord)  
**Date**: 2026-04-03
