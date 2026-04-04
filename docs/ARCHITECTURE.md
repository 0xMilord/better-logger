# Architecture Document

## 1. System Overview

```mermaid
graph LR
  Core[Core Model\nPure TS, Zero Deps] --> Adapter[Runtime Adapter\nEnvironment Abstraction]
  Adapter --> Renderer[Output Renderer\nFormatting + Display]

  Core -.->|"Data: FlowTrace / StepTrace"| Adapter
  Adapter -.->|"Environment: Clock, IdGen"| Renderer
  Renderer -.->|"Formatted Output"| Console[Terminal / Browser]
```

```
┌─────────────────────────────────────────────────────────┐
│                    better-logger                        │
│                                                         │
│  ┌─────────────┐    ┌──────────────┐    ┌────────────┐ │
│  │  Core Model │───▶│   Runtime    │───▶│   Output   │ │
│  │  (Pure TS)  │    │  Adapter     │    │  Renderer  │ │
│  └─────────────┘    └──────────────┘    └────────────┘ │
│        │                  │                  │          │
│   Data Structures   Environment         Formatting     │
│   Flow/Step/Tree    Abstraction         + Display      │
└─────────────────────────────────────────────────────────┘
```

The architecture enforces strict separation of concerns:

1. **Core Model**: Pure data structures, zero environment assumptions
2. **Runtime Adapter**: Environment-specific implementation (Node, Browser, Edge)
3. **Output Renderer**: Pluggable rendering strategies

---

## 2. Layer Specifications

### 2.1 Core Model Layer (`/src/core/`)

**Responsibility**: Define the immutable data model for execution flows.

**Dependencies**: None. Zero. Not even `crypto` or `performance`.

**Types**:

```typescript
type FlowState = 'running' | 'completed'
type FlowStatus = 'success' | 'error'
type StepStatus = 'pending' | 'success' | 'error'

interface FlowTrace {
  id: string                    // Unique trace identifier (tid)
  name: string                  // Human-readable flow name
  parentId?: string             // Parent flow ID (for child flows)
  state: FlowState              // 'running' | 'completed'
  status?: FlowStatus           // 'success' | 'error' (set when completed)
  tags: string[]                // Indexing/filtering labels
  start: number                 // Epoch timestamp (ms)
  end?: number                  // Epoch timestamp when completed
  error?: NormalizedError       // Normalized error if failed
  context: Record<string, unknown>  // Shared context across steps
  steps: StepTrace[]
  meta?: { maxStepsExceeded: boolean }  // Overflow flag
}

interface StepTrace {
  id: string                    // Unique step identifier
  name: string                  // Human-readable step name
  sequence: number              // Monotonic insertion order (0, 1, 2…)
  state: FlowState              // 'running' | 'completed'
  status: StepStatus            // 'pending' | 'success' | 'error'
  start: number                 // Epoch timestamp (ms)
  end?: number                  // Epoch timestamp when completed
  data?: unknown                // Arbitrary payload (rendered inline when present)
  error?: NormalizedError       // Normalized error if failed
  children: StepTrace[]         // Nested sub-steps
}

interface NormalizedError {
  name: string
  message: string
  stack?: string
}
```

**Design Principles**:

- Serializable to JSON without transformation
- No methods, only data
- No environment-specific types (no `Error`, no `PerformanceEntry`)
- Time stored as raw numbers (caller provides timestamp source)
- Errors always normalized to `NormalizedError` shape (never raw `Error` objects)
- Context stored as flat `Record<string, unknown>` for cross-step correlation
- Explicit lifecycle state (`running` → `completed`) — one-way transition, never reverts
- Step status starts as `pending`, resolves to `success` or `error`
- Tags are pure metadata — zero logic, zero runtime cost

---

### 2.2 Runtime Adapter Layer (`/src/adapter/`)

**Responsibility**: Bridge between Core Model and runtime environment.

**Components**:

#### 2.2.1 ID Generator

```typescript
interface IdGenerator {
  generate(): string
}
```

Implementations:
- `RandomIdGenerator`: `Math.random().toString(36).slice(2, 10)` (universal)
- `CryptoIdGenerator`: `crypto.randomUUID()` (Node/Browser with Web Crypto)

#### 2.2.2 Clock

```typescript
interface Clock {
  now(): number
}
```

Implementations:
- `DateClock`: `Date.now()` (universal, lower precision)
- `PerfClock`: `performance.now()` (high precision, requires environment support)

**Polyfill strategy**: `PerfClock` is only used in V2. In V1, `DateClock` is the universal default.
When V2 introduces `PerfClock`, the adapter auto-detects: if `typeof performance !== 'undefined' && performance.now` → use PerfClock, else fall back to DateClock.
No polyfill shipped in V1.

#### 2.2.3 Flow Factory

```typescript
interface FlowOptions {
  enabled?: boolean              // Default: true. If false, all operations are no-ops
  tags?: string[]                // Indexing labels for grouping/filtering
  maxSteps?: number              // Safety limit for step count (default: unlimited)
}

interface FlowFactory {
  create(name: string, options?: FlowOptions): FlowHandle
}
```

Creates `FlowHandle` instances that manage step lifecycle.

#### 2.2.4 Flow Handle

```typescript
interface FlowHandle {
  step(name: string, data?: unknown): StepHandle
  child(name: string): FlowHandle
  tag(tag: string): void
  tags(): string[]
  setContext(context: Record<string, unknown>): void
  getContext(): Record<string, unknown>
  success(): void
  fail(error?: unknown): void
}
```

#### 2.2.5 Step Handle

```typescript
interface StepHandle {
  success(): void
  fail(error?: unknown): void
}
```

#### 2.2.6 Error Normalizer

```typescript
function normalizeError(input: unknown): NormalizedError
```

Converts any input (Error object, string, primitive) into consistent `{ name, message, stack? }` shape.

Rules:
- `Error` instance → `{ name: error.name, message: error.message, stack: error.stack }`
- String → `{ name: 'Error', message: input }`
- Other → `{ name: 'Error', message: String(input) }`

#### 2.2.7 Safe Data Serializer

```typescript
function safeSerialize(data: unknown, options?: SerializeOptions): string
```

Safely converts arbitrary data to a JSON string for rendering, protecting against:
- Circular references (detected and replaced with `"[Circular]"`)
- Excessive nesting (maxDepth: 2, strips beyond)
- Excessive output length (maxLength: 80, truncates with `…`)
- Non-serializable types (Map, Set, Symbol → stringified)
- Class instances (serialized as `{ constructor: "ClassName" }`)

#### 2.2.8 NoOp Singletons

```typescript
const NOOP_STEP: StepHandle = { success: noop, fail: noop }
const NOOP_FLOW: FlowHandle = { step: () => NOOP_STEP, child: () => NOOP_FLOW, tag: noop, ... }
```

Reused across all disabled/guarded paths. Zero **per-call** allocations — singletons are created once at module load.

#### 2.2.9 OnComplete Hook (Internal)

```typescript
interface OnCompleteOptions {
  onComplete?: (flow: FlowTrace) => void
}
```

Internal-only callback invoked after flow completion, before rendering. Not exposed in public V1 API. Reserved for:
- DevTools bridge (V3)
- Testing utilities
- Optional telemetry (opt-in, zero-config default)

---

### 2.3 Output Renderer Layer (`/src/renderer/`)

**Responsibility**: Transform completed `FlowTrace` into human-readable output.

**Interface**:

```typescript
interface FlowRenderer {
  render(snapshot: Readonly<FlowTrace>): void
}
```

**Key Contract**: Renderer receives a frozen snapshot of the flow trace (see 2.3.4).

#### 2.3.1 ConsoleRenderer

Primary output for development terminals.

Features:
- ANSI color codes (Node.js) / CSS colors (Browser console)
- Unicode emoji markers
- Hierarchical indentation
- Duration formatting

Output format:

```
🚀 [flow:user-onboarding] [auth, ai] (tid: a1b2c3)
  → create-user
    data: { email: "test@example.com" }
  ✓ create-user (45ms)
  → generate-ai-profile
  ✓ generate-ai-profile (410ms)
  → save-db
  ✗ save-db (error: timeout)
🏁 [flow:user-onboarding] success (532ms)
```

#### 2.3.2 JSONRenderer

Portable serialization for downstream consumption.

**Full output schema** is defined in FEATURES.md §F-032. Summary:

```json
{
  "version": 1,
  "flow": {
    "id": "string",
    "name": "string",
    "parentId": "string | undefined",
    "state": "completed",
    "status": "success | error",
    "tags": ["string"],
    "start": "number",
    "end": "number",
    "context": {},
    "error": { "name": "string", "message": "string", "stack": "string" },
    "steps": [
      {
        "id": "string",
        "name": "string",
        "sequence": 0,
        "state": "completed",
        "status": "success | error | pending",
        "start": "number",
        "end": "number | undefined",
        "data": "unknown",
        "error": { "name": "string", "message": "string" },
        "children": []
      }
    ],
    "meta": { "maxStepsExceeded": true }
  }
}
```

See [FEATURES.md §F-032](./FEATURES.md#f-032-json-renderer) for field-level descriptions and serialization rules.

#### 2.3.3 NoOpRenderer

Swallow output. Used for testing or production environments where rendering is disabled.

#### 2.3.4 Snapshot-on-Render

Before rendering, FlowHandle creates an immutable snapshot:

```typescript
const snapshot = deepFreeze(cloneDeep(flowTrace))
renderer.render(snapshot)
```

**Guarantees**:
- Renderer cannot mutate the original trace
- Prevents accidental mutation bugs in render logic
- Output integrity guaranteed — what was rendered is what existed at completion time
- Async renderers (future V2) receive stable reference
- No performance impact: clone is cheap (~0.1ms for typical flows)

#### 2.3.5 Subscribe Event Tap

```typescript
function subscribe(listener: (flow: FlowTrace) => void): () => void
```

Observability hook that fires with a frozen snapshot every time a flow completes.

**Use cases**:
- DevTools integration (V3)
- CLI viewers
- External tooling bridges
- Testing assertions

**Design**:
- Zero overhead when no listeners registered
- Listener receives frozen snapshot (same as renderer)
- Returns unsubscribe function
- Multiple listeners supported
- Does NOT break zero-dependency guarantee (pure JS, no imports)

---

## 3. Module Structure

```
better-logger/
├── src/
│   ├── core/
│   │   ├── types.ts           # FlowTrace, StepTrace, FlowState, StepStatus
│   │   └── index.ts           # Re-export types
│   │
│   ├── adapter/
│   │   ├── id-generator.ts    # IdGenerator interface + implementations
│   │   ├── clock.ts           # Clock interface + implementations
│   │   ├── error-normalizer.ts  # normalizeError()
│   │   ├── safe-serializer.ts  # safeSerialize() for arbitrary data
│   │   ├── noop-singletons.ts  # NOOP_STEP, NOOP_FLOW (zero-allocation)
│   │   ├── flow-handle.ts     # FlowHandle implementation
│   │   ├── step-handle.ts     # StepHandle implementation
│   │   └── index.ts           # createFlow, subscribe
│   │
│   ├── renderer/
│   │   ├── types.ts           # FlowRenderer interface
│   │   ├── console.ts         # ConsoleRenderer
│   │   ├── json.ts            # JSONRenderer
│   │   ├── noop.ts            # NoOpRenderer
│   │   ├── ansi.ts            # ANSI color utilities
│   │   ├── snapshot.ts        # deepFreeze(clone(flowTrace))
│   │   └── index.ts           # Re-export renderers
│   │
│   ├── env/
│   │   └── detect.ts          # Runtime detection (Node/Browser/Edge)
│   │
│   └── index.ts               # Public API entry point
│
├── test/
│   ├── core/
│   ├── adapter/
│   ├── renderer/
│   └── integration/
│
├── package.json
├── tsconfig.json
└── README.md
```

---

## 4. Data Flow

### 4.1 Flow Creation

```
User calls createFlow("user-onboarding", { enabled: true, tags: ["auth"] })
  │
  ▼
If { enabled: false } → return NoOp FlowHandle (near-zero overhead)
  │
  ▼
FlowFactory creates FlowTrace {
  id, name, state: 'running', status: undefined,
  tags: options.tags ?? [], start, context: {},
  steps: []  // preallocated with capacity 8
}
  │
  ▼
FlowHandle wraps FlowTrace + Clock + IdGenerator + Renderer
  │
  ▼
Return FlowHandle to user (or NOOP_FLOW singleton if enabled: false)
```

### 4.2 Step Execution (Deferred)

```
User calls flow.step("create-user", { email })
  │
  ▼
Guard check: if flow.state === 'completed' → return NOOP_STEP (zero alloc)
  │
  ▼
Guard check: if maxSteps reached → set meta.maxStepsExceeded = true
             → return NOOP_STEP (zero alloc)
  │
  ▼
FlowHandle creates StepTrace {
  id, name, sequence: nextSequence++, state: 'running',
  status: 'pending', start, data
}
  │
  ▼
StepTrace pushed to FlowTrace.steps (buffered, NOT rendered)
  │
  ▼
Return StepHandle { success(), fail() }
```

### 4.3 Step Completion (Deferred)

```
User calls step.success()
  │
  ▼
Guard check: if step.state === 'completed' → silent no-op
  │
  ▼
StepHandle sets step.end = clock.now(), step.state = 'completed', step.status = 'success'
  │
  ▼
NO OUTPUT YET — stored in flow-local buffer
```

### 4.4 Flow Completion (Atomic Render + Snapshot + Subscribe)

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant FH as FlowHandle
  participant FT as FlowTrace
  participant Sub as Subscribers
  participant Render as Renderer
  participant Console

  Dev->>FH: flow.success()
  FH->>FT: Guard: state === 'completed'?
  alt Already completed
    FH-->>Dev: silent no-op
  else Running
    FH->>FT: state = 'completed', status = 'success'
    FH->>FT: snapshot = deepFreeze(cloneDeep())
    FH->>Sub: for each listener: listener(snapshot)
    FH->>Render: render(snapshot)
    Render->>Console: console.log (atomic write)
    FH-->>Dev: done — flow locked
  end
```

```
User calls flow.success()
  │
  ▼
Guard check: if flow.state === 'completed' → silent no-op
  │
  ▼
FlowHandle sets flow.end, flow.state = 'completed', flow.status = 'success'
  │
  ▼
Create immutable snapshot:
  snapshot = deepFreeze(cloneDeep(flowTrace))
  │
  ▼
Fire subscribe listeners (if any) with snapshot:
  for (const listener of listeners) listener(snapshot)
  │
  ▼
Invoke onComplete hook (if registered) with snapshot
  │
  ▼
Render entire flow tree from snapshot in single atomic pass:
  - Flow header with tags
  - Each step with inline data (safeSerialize'd)
  - Duration for each step
  - Flow completion summary
  │
  ▼
Output sent to console in one block (no interleaving)
  │
  ▼
Flow is now LOCKED — all subsequent calls return NOOP singletons
```

### 4.5 Context Propagation

```
User calls flow.setContext({ userId: 'abc', requestId: 'xyz' })
  │
  ▼
Context stored in FlowTrace.context (shallow merge)
  │
  ▼
All subsequent steps have implicit access to context
  │
  ▼
Context included in JSON output for correlation
  │
  ▼
Child flows inherit parent context (shallow merge, child wins on conflicts)
```

### 4.6 Silent Mode (NoOp Path)

```
User calls createFlow("x", { enabled: false })
  │
  ▼
FlowHandle returned wraps NoOp adapter
  │
  ▼
All methods are no-op stubs
  │
  ▼
Overhead: <0.05ms per operation
```

### 4.7 Guarded Finalization

```
After flow.success() / flow.fail():
  │
  ▼
flow.state = 'completed' (one-way transition)
  │
  ▼
All subsequent calls to flow.step(), flow.success(), flow.fail(), flow.child():
  - Return NoOp handles where applicable
  - Zero side effects (no mutations, no renders)
  - No errors thrown

After step.success() / step.fail():
  │
  ▼
step.state = 'completed' (one-way transition)
  │
  ▼
All subsequent calls to step.success() / step.fail():
  - Silent no-op
  - Zero side effects
```

### 4.8 Max Steps Safety Guard

```
User calls createFlow("x", { maxSteps: 1000 })
  │
  ▼
On each flow.step():
  - If steps.length >= maxSteps:
    - Set meta.maxStepsExceeded = true
    - Return NoOp StepHandle (no allocation)
    - Silent no-op
  - Else:
    - Create StepTrace normally
```

---

## 5. Runtime Detection Strategy

```typescript
// src/env/detect.ts

export type Runtime = 'node' | 'browser' | 'edge'

export function detectRuntime(): Runtime {
  if (typeof process !== 'undefined' && process.versions?.node) {
    return 'node'
  }
  // Vercel Edge Functions
  if (typeof EdgeRuntime !== 'undefined') {
    return 'edge'
  }
  // Cloudflare Workers (check for CF-specific globals)
  if (typeof caches !== 'undefined' && typeof caches.default !== 'undefined') {
    return 'edge'
  }
  if (typeof window !== 'undefined' || typeof self !== 'undefined') {
    return 'browser'
  }
  return 'node' // fallback
}
```

This drives:
- Which `IdGenerator` to use
- Which `Clock` to use
- Whether ANSI colors are supported
- Console styling approach

---

## 6. Dependency Graph

```mermaid
graph TD
  Index["index.ts"] --> AdapterIdx["adapter/index.ts\n(createFlow, subscribe)"]
  AdapterIdx --> CoreTypes["core/types.ts"]
  AdapterIdx --> FlowHdl["adapter/flow-handle.ts"]
  AdapterIdx --> StepHdl["adapter/step-handle.ts"]
  FlowHdl --> CoreTypes
  FlowHdl --> StepHdl
  FlowHdl --> IdGen["adapter/id-generator.ts"]
  FlowHdl --> Clock["adapter/clock.ts"]
  StepHdl --> CoreTypes
  StepHdl --> Clock
  IdGen --> CoreTypes
  Clock --> CoreTypes
  AdapterIdx --> ConsoleRdr["renderer/console.ts"]
  ConsoleRdr --> RdrTypes["renderer/types.ts"]
  ConsoleRdr --> Ansi["renderer/ansi.ts"]
  RdrTypes --> CoreTypes
```

```
index.ts
  └── adapter/index.ts (createFlow)
        ├── core/types.ts
        ├── adapter/flow-handle.ts
        │     ├── core/types.ts
        │     ├── adapter/step-handle.ts
        │     │     └── core/types.ts
        │     ├── adapter/id-generator.ts
        │     └── adapter/clock.ts
        └── renderer/console.ts
              ├── renderer/types.ts
              └── renderer/ansi.ts
```

No circular dependencies. Strict unidirectional flow.

---

## 7. Performance Characteristics

| Operation | Expected Cost | Measurement |
|-----------|--------------|-------------|
| `createFlow()` (enabled) | <0.1ms | Object allocation + timestamp + preallocated array |
| `createFlow()` (disabled) | <0.001ms | Returns NOOP_FLOW singleton (zero alloc) |
| `flow.step()` | <0.05ms | Object allocation + sequence increment + push |
| `flow.step()` (overflow) | <0.001ms | Guard check only, returns NOOP_STEP |
| `flow.step()` (completed flow) | <0.001ms | Guard check only, returns NOOP_STEP |
| `step.success()` | <0.02ms | Timestamp + state/status transition (no I/O) |
| `step.success()` (already completed) | <0.001ms | Guard check only |
| `flow.success()` | <1.5ms | Timestamp + snapshot (~0.1ms) + render + console write |
| `flow.success()` (with subscribers) | +0.05ms/listener | Each listener receives snapshot |
| Memory per flow | ~300 bytes | FlowTrace + context + tags + preallocated steps |
| Memory per step | ~130 bytes | StepTrace + sequence number |
| Silent mode overhead | ~0ms | Returns NOOP_FLOW/NOOP_STEP singletons |
| Post-completion call | <0.001ms | Guard check, returns singleton |
| safeSerialize(data) | <0.05ms | Circular ref detection + depth limiting + truncation |
| Snapshot clone | ~0.1ms | deepFreeze(cloneDeep(flowTrace)) |

**Performance Strategy**:
1. **Deferred rendering** — all output buffered until `flow.success/fail()`, reducing console I/O to single call
2. **Flow-local buffer** — each flow stores its own output lines, preventing async interleaving
3. **Silent mode singletons** — `enabled: false` returns NOOP_FLOW/NOOP_STEP (zero allocation)
4. **Error normalization at fail time** — not at step creation, keeping hot path lean
5. **No string building until render** — raw data stored, `safeSerialize` only during atomic render
6. **Preallocated steps array** — `new Array(8)` initial capacity reduces reallocations for typical flows
7. **Guarded finalization** — one-way state transitions enable cheap guard checks (<0.001ms)
8. **Max steps guard** — overflow detected at step creation, zero allocation for dropped steps
9. **NoOp singletons** — NOOP_STEP, NOOP_FLOW reused across all disabled/guarded paths
10. **Immutable snapshots** — `deepFreeze(cloneDeep())` at render time prevents mutation bugs
11. **Safe serializer** — circular refs, depth limits, truncation prevent crashes from arbitrary data
12. **Subscribe tap** — zero overhead when no listeners; O(n) per listener when active

---

## 8. Extensibility Points

### 8.1 Custom Renderers

```typescript
import { FlowTrace, setRenderer } from '@better-logger/core'

class MyRenderer implements FlowRenderer {
  render(flow: FlowTrace) {
    // Custom output logic
  }
}

setRenderer(new MyRenderer())
```

### 8.2 Custom ID Generation

```typescript
import { setIdGenerator } from '@better-logger/core'

setIdGenerator({
  generate: () => myUuidV4()
})
```

### 8.3 Custom Clock

```typescript
import { setClock } from '@better-logger/core'

setClock({
  now: () => performance.now()
})
```

All extension points are **opt-in**. Defaults work everywhere.

---

## 9. V3: Simple Log API Architecture

### 9.1 `log()` Function Design

The V3 `log()` API provides a zero-friction entry point that automatically manages flows behind the scenes.

**Core Concept**: Instead of requiring explicit flow creation, `log()` maintains an **implicit active flow** that auto-completes after idle timeout.

```typescript
// Simple usage — no flow setup needed
log('User created', { email: 'test@example.com' })
log.warn('Slow query', { duration: 250 })
log.error('Connection failed', error)
```

**Behind the Scenes**:

```
log('message', data)
  │
  ▼
Check: Is there an active implicit flow?
  │
  ├─ No → Create implicit flow: createFlow('default', { tags: ['auto'] })
  │         Start step with message/data
  │         Start idle timer (100ms)
  │
  └─ Yes → Add new step to active flow
            Reset idle timer
            If idle timer expires → flow.success() and render
```

### 9.2 Log Severity Tags

`log()` provides severity methods that auto-tag steps:

| Method | Auto-Tag | Use Case |
|--------|----------|----------|
| `log(msg, data)` | None (info) | General logging |
| `log.info(msg, data)` | `['info']` | Explicit info |
| `log.warn(msg, data)` | `['warn']` | Warnings |
| `log.error(msg, data)` | `['error']` | Errors |

These are **metadata tags**, NOT log levels. They don't affect routing or filtering — they're just visual markers in output.

### 9.3 Idle Timer Behavior

- **Default timeout**: 100ms
- **Configurable via**: `log.setIdleTimeout(ms)`
- **On timeout**: Calls `flow.success()` if flow is still running, or `flow.fail(error)` if error was logged
- **On new log**: Resets timer, adds step to active flow
- **Zero overhead**: Timer only active when implicit flow exists

### 9.4 Implicit Flow Naming

- Default name: `'default'`
- Customizable: `log.setFlowName('my-flow')`
- Per-call override: `log('message', { flow: 'custom-name' })`

### 9.5 API Surface

```typescript
interface LogAPI {
  // Basic logging
  (message: string, data?: unknown): void
  info(message: string, data?: unknown): void
  warn(message: string, data?: unknown): void
  error(message: string, error?: unknown): void

  // Configuration
  setIdleTimeout(ms: number): void
  setFlowName(name: string): void
  setDefaultTags(tags: string[]): void

  // Flow access
  activeFlow(): FlowHandle | null
  flush(): void  // Force complete current implicit flow
}
```

### 9.6 Backward Compatibility

- `createFlow()` continues to work exactly as before
- `log()` creates **implicit** flows — separate from explicit `createFlow()` calls
- Both APIs can coexist in same codebase
- `log()` does NOT interfere with explicit flows

---

## 10. Constraints & Guardrails

| Constraint | Enforcement Mechanism |
|-----------|----------------------|
| Zero dependencies | `package.json` `dependencies: {}`, lint rule |
| No global state (except config) | Each `FlowHandle` owns its `FlowTrace`; only `setEnabled()` and `subscribe()` touch global |
| No async magic | `step()` returns synchronous handle; dev calls `success/fail`; `run()` is opt-in V2 |
| No framework bindings | No React, Next.js, Express imports anywhere |
| No log levels | API has no `level` parameter or concept |
| <10KB bundle | Size check in CI build |
| Deferred rendering mandatory | No intermediate console calls in step lifecycle |
| Error normalization mandatory | All errors passed to `fail()` run through `normalizeError()` |
| Context always present | `FlowTrace.context` initialized to `{}` on creation, never undefined |
| Tags always present | `FlowTrace.tags` initialized to `[]` on creation, never undefined |
| Lifecycle state mandatory | `state` field on every flow and step; one-way `running` → `completed` |
| Guarded finalization mandatory | Post-completion calls return NOOP singletons; no errors, no mutations |
| Max steps guard | When configured, overflow steps silently dropped, returns NOOP_STEP |
| Sequence numbers mandatory | Every step has monotonically increasing `sequence` field |
| Immutable render snapshot | Renderer receives `Readonly<FlowTrace>` from `deepFreeze(cloneDeep())` |
| Safe data serialization | `safeSerialize()` used for all inline data rendering; never throws |
| NoOp singletons | `NOOP_STEP` and `NOOP_FLOW` reused for all disabled/guarded paths |
| Subscribe is zero-overhead | No listener = no branch taken; O(1) check at render time |

---

*Document Version: 1.0 | Last Updated: 2026-04-03 | Status: Draft*
