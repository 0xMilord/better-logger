# Features Specification

> **Last Updated**: 2026-04-04
> **Current Version**: 0.8.0
> **Status**: ✅ V1, V2, V3, V4 Phase 1 — ALL SHIPPED

## Shipped Features Summary

| Feature | Version | Status |
|---------|---------|--------|
| `better.log()` drop-in | V3 | ✅ Shipped |
| `better.log.warn()` / `.error()` | V3 | ✅ Shipped |
| Auto-flow grouping | V3 | ✅ Shipped |
| `better.flow()` explicit | V3 | ✅ Shipped |
| File/Stream/HTTP transports | V4 | ✅ Shipped |
| PII redaction | V4 | ✅ Shipped |
| Async logging | V4 | ✅ Shipped |
| Express/Fastify/Next.js/React/Angular/CLI | V4 | ✅ Shipped |
| ESLint plugin | V4 | ✅ Shipped |
| VS Code extension | V4 | ✅ Shipped |
| Browser testing | V4 | ✅ Shipped |
| 280 tests, 96% coverage | V4 | ✅ Shipped |
| GitHub Pages docs site | V4 | ✅ Shipped |
| Multi-page documentation | V4 | ✅ Shipped |
| Migration guides (console.log, Pino, Winston) | V4 | ✅ Shipped |

---

## Feature Registry

All features are classified by priority, status, and version target.

**Priority Levels**:
- `P0` — Critical path. Must ship in V1.
- `P1` — Important. Ships in V1 or V1.x patch.
- `P2` — Valuable. Planned for V2.
- `P3` — Nice to have. Future consideration.

**Status**:
- `Planned` — Specified, not implemented
- `In Progress` — Under active development
- `Shipped` — Available in published version
- `Deferred` — Moved to future version

---

## V3: Zero-Friction `better.log()` API

### F-035: `better.log(message, data?)`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Shipped |
| Version | V3 |

**Description**: Drop-in replacement for `console.log()` with auto-flow management.

**Signature**:
```typescript
better.log(message: string, data?: unknown): void
better.log(message: string, options?: LogCallOptions): void
better.log(message: string, data?: unknown, options?: LogCallOptions): void
```

**Behavior**:
- Creates implicit flow on first call
- Groups rapid calls (within 100ms) into same flow
- Auto-completes flow on idle timeout
- Zero config needed

**Acceptance Criteria**:
- [x] Works as drop-in for `console.log()`
- [x] Auto-groups rapid calls
- [x] Auto-completes on idle
- [x] Configurable idle timeout

---

### F-036: Severity Methods — `better.log.warn()`, `better.log.error()`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Shipped |
| Version | V3 |

**Description**: Severity-tagged logging methods.

**Signature**:
```typescript
better.log.warn(message: string, data?: unknown): void
better.log.error(message: string, error?: unknown): void
```

**Behavior**:
- `warn()` auto-tags flow with `[warn]`
- `error()` auto-tags flow with `[error]` and fails the flow
- Step name includes severity: `message [warn]`

---

### F-037: Auto-Flow Management

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Shipped |
| Version | V3 |

**Description**: Implicit flow creation and auto-completion.

**Behavior**:
- First `better.log()` creates implicit flow
- Subsequent calls join same flow (within idle timeout)
- Flow auto-completes after 100ms idle (configurable)
- Separate from explicit `better.flow()` calls

---

### F-038: Explicit Flows via `better.flow()`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Shipped |
| Version | V3 |

**Description**: Create explicit flows for structured logging.

**Signature**:
```typescript
better.flow(name: string, options?: BetterFlowOptions): FlowHandle
```

**Behavior**:
- Same as `createFlow()` but unified under `better` object
- Supports all V1/V2 options (tags, maxSteps, sample, initialContext)

---

## V4: Production Features

### F-039: File Transport

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: Write logs to file without external dependencies.

**Signature**:
```typescript
better.log.toFile(path: string, options?: { append?: boolean }): void
```

**Behavior**:
- Zero dependencies (uses Node fs directly)
- Append or overwrite mode
- Silently ignored in browser (fs unavailable)

---

### F-040: Stream Transport

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: Write logs to any writable stream.

**Signature**:
```typescript
better.log.toStream(stream: NodeJS.WriteStream): void
```

**Behavior**:
- Works with any `Writable` stream
- Useful for custom output destinations

---

### F-041: HTTP Transport

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: POST logs to HTTP endpoint.

**Signature**:
```typescript
better.log.toHttp(url: string, options?: { method?: string; headers?: Record<string, string> }): void
```

**Behavior**:
- POSTs JSON to specified URL
- Configurable method and headers
- Useful for remote log aggregation

---

### F-042: PII Redaction

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: Auto-strip sensitive fields from log data.

**Signature**:
```typescript
better.log.redact(fields: string[]): void
```

**Behavior**:
- Replaces specified top-level fields with `[REDACTED]`
- Clear with `better.log.redact([])`
- Applies to all subsequent log calls

**Acceptance Criteria**:
- [x] Redacts specified fields
- [x] Non-redacted fields preserved
- [x] Clearable with empty array

---

### F-043: Async Logging

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: Non-blocking buffered logging for high-throughput scenarios.

**Signature**:
```typescript
better.log.async(enabled?: boolean): void
```

**Behavior**:
- Buffers messages when enabled
- Flushes on interval or manual `better.log.flush()`
- Disabling auto-flushes remaining messages

**Acceptance Criteria**:
- [x] Buffers messages in async mode
- [x] Flushes on flush() call
- [x] Auto-flushes when disabled
- [x] No message loss

---

### F-044: Express Middleware

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: Auto-log Express requests with better-logger.

**Package**: `packages/express/index.js`

**Usage**:
```typescript
const { betterLogger, betterErrorHandler } = require('@better-logger/express')
app.use(betterLogger({ logBody: false, redactFields: ['password'] }))
app.use(betterErrorHandler)
```

**Behavior**:
- Creates flow per request
- Logs method, path, status, duration
- Auto-captures request ID

---

### F-045: React Hooks

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: React integration for component lifecycle logging.

**Package**: `packages/react/index.js`

**Hooks**:
- `useComponentLogger(name)` — Mount/unmount/update/error logging
- `useAsyncLogger(operationName)` — Async operation tracking
- `useRenderLogger(name)` — Render counting
- `useStateLogger(name, value, prevValue)` — State change logging
- `BetterErrorBoundary` — Error boundary component

---

### F-046: Browser Testing & Runtime Detection

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Shipped |
| Version | V4 |

**Description**: Verified browser compatibility with jsdom tests.

**Tests**: `test/browser/runtime-browser.test.ts`

**Coverage**:
- [x] jsdom simulation
- [x] Missing performance API handling
- [x] NO_COLOR environment variable support
- [x] Runtime detection (Node vs Browser vs Edge)

---

### F-047: Unified better.* API (≤ 5 Core Functions)

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Shipped |
| Version | V4 |

**Description**: Simplified API surface for easier adoption.

**Core Functions**:
1. `better.log()` — Drop-in for console.log
2. `better.flow()` — Explicit flows
3. `better.setEnabled()` — Global toggle
4. `better.subscribe()` — Flow completion events
5. `better.toJSON()` — Export flow as JSON

**Deprecated (backward compatible)**:
- `createFlow()` → use `better.flow()`
- `subscribe()` → use `better.subscribe()`
- `toJSON()` → use `better.toJSON()`
- `setEnabled()` → use `better.setEnabled()`

---

### F-048: Angular Integration

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Shipped |
| Version | V4 |

**Description**: Angular integration with service, HTTP interceptor, and error handler.

**Package**: `packages/angular/index.js`

**Features**:
- `BetterLoggerService` — Injectable service with component-named logging
- `BetterLoggerInterceptor` — HTTP interceptor for auto-logging requests
- `BetterLoggerErrorHandler` — Global error handler integration
- `BetterLoggerModule.forRoot()` — Module configuration factory
- `provideBetterLogger(componentName)` — Factory for component-scoped logger

**Usage**:
```typescript
// app.module.ts
import { BetterLoggerModule } from '@better-logger/angular'

@NgModule({
  imports: [BetterLoggerModule.forRoot({ redactFields: ['password'] })],
  providers: [{
    provide: HTTP_INTERCEPTORS,
    useClass: BetterLoggerInterceptor,
    multi: true
  }, {
    provide: ErrorHandler,
    useClass: BetterLoggerErrorHandler
  }]
})
export class AppModule {}

// component.ts
constructor(private logger: BetterLoggerService) {}
this.logger.log('Component initialized')
await this.logger.async('fetch-data', () => api.getData())
```

---

## 1. Core Flow API

### F-001: `createFlow(name, options?)`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Create a new execution flow with a human-readable name and optional configuration.

**Signature**:
```typescript
function createFlow(name: string, options?: FlowOptions): FlowHandle

interface FlowOptions {
  enabled?: boolean        // Default: true. If false, all operations are no-ops
  tags?: string[]          // Indexing labels for grouping/filtering
  maxSteps?: number        // Safety limit for step count (default: unlimited)
}
```

**Behavior**:
- Generates unique trace ID (`tid`)
- Records start timestamp
- Initializes empty `context: {}` and `tags: []`
- Sets `state: 'running'`
- Returns `FlowHandle` for interaction
- If `enabled: false`, returns NoOp handle with near-zero overhead
- Isolates state from all other flows

**Acceptance Criteria**:
- [ ] Each call returns independent `FlowHandle`
- [ ] Each flow has unique `id`
- [ ] `start` timestamp recorded on creation
- [ ] `context` initialized to `{}`
- [ ] `tags` initialized to `[]`
- [ ] `state` initialized to `'running'`
- [ ] `maxSteps` stored if provided
- [ ] No global state mutation
- [ ] `enabled: false` returns NoOp handle (<0.05ms per operation)
- [ ] Works in Node.js 18+
- [ ] Works in modern browsers
- [ ] Works in Edge runtimes

---

### F-002: `flow.step(name, data?)`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Record the start of a named step within a flow.

**Signature**:
```typescript
flow.step(name: string, data?: unknown): StepHandle
```

**Behavior**:
- Creates `StepTrace` with unique ID
- Records start timestamp
- Attaches optional `data` payload
- Returns `StepHandle` for completion

**Acceptance Criteria**:
- [ ] Returns `StepHandle` with `success()` and `fail()` methods
- [ ] Step recorded in parent flow's `steps` array
- [ ] Optional `data` stored without mutation (rendered inline when present)
- [ ] Step `state` set to `'running'`, `status` set to `'pending'`
- [ ] Sub-millisecond overhead
- [ ] If flow is completed, returns NoOp StepHandle (guarded finalization)
- [ ] If `maxSteps` exceeded, returns NoOp StepHandle (overflow guard)

---

### F-003: `step.success()`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Mark a step as successfully completed.

**Signature**:
```typescript
step.success(): void
```

**Behavior**:
- Guard check: if step `state` is `'completed'`, silent no-op
- Records end timestamp
- Sets `state` to `'completed'`
- Sets `status` to `'success'`

**Acceptance Criteria**:
- [ ] `end` timestamp set
- [ ] `state` set to `'completed'`
- [ ] `status` set to `'success'`
- [ ] Idempotent (second call is silent no-op, zero side effects)
- [ ] No error thrown if called multiple times

---

### F-004: `step.fail(error?)`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Mark a step as failed with optional error context.

**Signature**:
```typescript
step.fail(error?: unknown): void
```

**Behavior**:
- Guard check: if step `state` is `'completed'`, silent no-op
- Records end timestamp
- Sets `state` to `'completed'`
- Sets `status` to `'error'`
- Normalizes error via `normalizeError()` before storage

**Acceptance Criteria**:
- [ ] `end` timestamp set
- [ ] `state` set to `'completed'`
- [ ] `status` set to `'error'`
- [ ] Error normalized and stored
- [ ] Idempotent (second call is silent no-op, zero side effects)

---

### F-005: `flow.success()`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Mark entire flow as successfully completed.

**Signature**:
```typescript
flow.success(): void
```

**Behavior**:
- Guard check: if flow `state` is `'completed'`, silent no-op
- Records end timestamp
- Sets `state` to `'completed'`
- Sets `status` to `'success'`
- Triggers full flow render (atomic, deferred)

**Acceptance Criteria**:
- [ ] `end` timestamp set
- [ ] `state` set to `'completed'`
- [ ] `status` set to `'success'`
- [ ] Full flow tree rendered via active renderer
- [ ] Idempotent (second call is silent no-op, zero side effects)
- [ ] Flow locked after completion (all subsequent calls no-ops)

---

### F-006: `flow.fail(error?)`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Mark entire flow as failed.

**Signature**:
```typescript
flow.fail(error?: unknown): void
```

**Behavior**:
- Guard check: if flow `state` is `'completed'`, silent no-op
- Records end timestamp
- Sets `state` to `'completed'`
- Sets `status` to `'error'`
- Normalizes error via `normalizeError()`
- Renders full failure summary

**Acceptance Criteria**:
- [ ] `end` timestamp set
- [ ] `state` set to `'completed'`
- [ ] `status` set to `'error'`
- [ ] Error normalized and stored
- [ ] Full flow tree rendered with failure indicator
- [ ] Idempotent (second call is silent no-op, zero side effects)
- [ ] Flow locked after completion (all subsequent calls no-ops)

---

### F-007: `flow.child(name)`

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Create a nested child flow for hierarchical execution trees.

**Signature**:
```typescript
flow.child(name: string): FlowHandle
```

**Behavior**:
- Creates child `FlowTrace` with `parentId` reference
- Inherits trace context (not state)
- Child completion auto-renders within parent hierarchy
- Visual indentation in output

**Acceptance Criteria**:
- [ ] Child flow has reference to parent `id`
- [ ] Child steps render with increased indentation
- [ ] Parent flow remains independent (child completion doesn't auto-complete parent)
- [ ] Arbitrary nesting depth supported
- [ ] Child flow can call `success()`/`fail()` independently

---

## 1.1 Context Propagation

### F-008: `flow.setContext(context)`

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Attach shared metadata to a flow that persists across all steps.

**Signature**:
```typescript
flow.setContext(context: Record<string, unknown>): void
```

**Behavior**:
- Merges provided context into `FlowTrace.context` (shallow merge)
- Subsequent calls merge, not replace
- Context available via `flow.getContext()`
- Child flows inherit parent context at creation time (shallow merge, child wins conflicts)

**Acceptance Criteria**:
- [ ] Context stored in `FlowTrace.context`
- [ ] Multiple `setContext()` calls merge, not replace
- [ ] `getContext()` returns current context snapshot
- [ ] Child flow receives parent context at creation
- [ ] Context included in JSON output
- [ ] No mutation of input object

---

### F-009: `flow.getContext()`

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Retrieve the current shared context for a flow.

**Signature**:
```typescript
flow.getContext(): Record<string, unknown>
```

**Behavior**:
- Returns shallow copy of `FlowTrace.context`
- Returns `{}` if no context set

**Acceptance Criteria**:
- [ ] Returns copy, not reference
- [ ] Returns `{}` for flows with no context
- [ ] Reflects all prior `setContext()` calls

---

## 1.2 Silent Mode

### F-009a: Per-Flow Silent Mode

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Create a flow that performs zero rendering with near-zero overhead.

**Signature**:
```typescript
const flow = createFlow('x', { enabled: false })
```

**Behavior**:
- Returns NoOp `FlowHandle`
- All methods (`step`, `success`, `fail`, `child`, `setContext`) are no-ops
- Still tracks internal state for potential `toJSON()` extraction
- Overhead: <0.05ms per operation

**Acceptance Criteria**:
- [ ] No console output produced
- [ ] All methods safe to call (no errors)
- [ ] Internal state still accessible via `toJSON()`
- [ ] Overhead <0.05ms per operation

---

### F-009b: Global Enable/Disable

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Globally enable or disable all flow tracing.

**Signature**:
```typescript
import { setEnabled } from 'better-logger'
setEnabled(false)  // all flows become no-ops
setEnabled(true)   // new flows work normally
```

**Behavior**:
- Affects only flows created after the call
- In-flight flows retain their original enabled state
- Thread-safe

**Acceptance Criteria**:
- [ ] Global flag checked at `createFlow()` time
- [ ] Existing flows unaffected
- [ ] Thread-safe (no race conditions)

---

## 3.7 Subscribe Event Tap

### F-033: Subscribe (Observability Hook)

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Register listeners that receive flow snapshots on completion.

**Signature**:
```typescript
import { subscribe } from 'better-logger'

const unsubscribe = subscribe((flow: FlowTrace) => {
  // Receive frozen snapshot of completed flow
})

unsubscribe() // stop listening
```

**Behavior**:
- Zero overhead when no listeners registered
- Fires with frozen snapshot after `flow.success()` / `flow.fail()`
- Fires before renderer executes
- Multiple listeners supported (FIFO order)
- Listener receives same `Readonly<FlowTrace>` as renderer
- Returns unsubscribe function

**Acceptance Criteria**:
- [ ] Listener fires exactly once per completed flow
- [ ] Listener receives frozen snapshot
- [ ] No overhead when zero listeners
- [ ] Multiple listeners all receive snapshot
- [ ] `unsubscribe()` prevents future calls
- [ ] Listener errors don't crash the flow or other listeners

---

## 3.8 Immutable Render Snapshot

### F-034: Snapshot-on-Render

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Renderer receives a deep-cloned, frozen copy of the FlowTrace to guarantee output integrity.

**Behavior**:
- On `flow.success()` / `flow.fail()`:
  1. Flow state transitions to `'completed'`
  2. `deepFreeze(cloneDeep(flowTrace))` creates snapshot
  3. Snapshot passed to renderer
  4. Original FlowTrace remains unchanged but locked by state
- Snapshot is `Readonly<FlowTrace>` at type level
- Prevents renderer from mutating the trace
- Guarantees: "what was rendered is what existed at completion"
- Enables future async renderers with stable references

**Acceptance Criteria**:
- [ ] Renderer cannot mutate snapshot (frozen via `Object.freeze`)
- [ ] Snapshot is deep clone (nested steps/children are frozen too)
- [ ] Clone overhead <0.1ms for typical flows
- [ ] Original FlowTrace state is `'completed'` (guarded from mutations)
- [ ] Subscribe listeners receive same snapshot as renderer

---

## 1.3 Flow Tags

### F-026: Flow Tags

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Attach indexing labels to a flow for grouping, filtering, and future DevTools integration.

**Signature**:
```typescript
flow.tag(name: string): void
flow.tags(): string[]

// Or at creation:
createFlow('name', { tags: ['ai', 'billing'] })
```

**Behavior**:
- `tag(name)` appends to `FlowTrace.tags` array (deduplicates)
- `tags()` returns shallow copy of tags array
- Tags included in console output: `[flow:name] [tag1, tag2] (tid: ...)`
- Tags included in JSON output
- Zero runtime cost beyond array push — pure metadata

**Acceptance Criteria**:
- [ ] `tag('auth')` adds to tags array
- [ ] Duplicate tags deduplicated (calling `tag('auth')` twice → one entry)
- [ ] `tags()` returns copy, not reference
- [ ] Tags present in console output header
- [ ] Tags present in JSON output
- [ ] No performance overhead beyond O(1) array operation

---

## 1.4 Lifecycle States

### F-027: Flow & Step Lifecycle States

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Every flow and step has explicit `state` field tracking lifecycle progression.

**States**:
- Flow: `'running'` → `'completed'`
- Step: `status` starts as `'pending'`, resolves to `'success'` or `'error'`
- Step: `state` mirrors flow: `'running'` → `'completed'`

```mermaid
stateDiagram-v2
  [*] --> FlowRunning: createFlow()
  FlowRunning --> FlowCompleted: flow.success() / flow.fail()
  FlowCompleted --> [*]

  state "Flow" as Flow {
    FlowRunning
    FlowCompleted
  }

  [*] --> StepRunning: flow.step()
  StepRunning --> StepSuccess: step.success()
  StepRunning --> StepError: step.fail()
  StepSuccess --> [*]
  StepError --> [*]

  state "Step" as Step {
    StepRunning --> StepSuccess
    StepRunning --> StepError
  }
```

**Behavior**:
- State transitions are one-way — never revert
- `state` included in JSON output
- Enables DevTools V3 to show live execution progress
- Enables debugging the debugger (inspecting in-flight vs completed flows)

**Acceptance Criteria**:
- [ ] Flow created with `state: 'running'`
- [ ] Step created with `state: 'running'`, `status: 'pending'`
- [ ] `success()` / `fail()` transitions to `state: 'completed'`
- [ ] State never reverts once `'completed'`
- [ ] `state` serialized to JSON
- [ ] `status` serialized to JSON

---

## 1.5 Guarded Finalization

### F-028: Guarded Finalization

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Once a flow or step is completed, it locks. Post-completion calls are silent no-ops.

**Behavior**:
- `flow.state === 'completed'` → `flow.step()` returns NoOp StepHandle
- `flow.state === 'completed'` → `flow.success()` / `flow.fail()` silent no-op
- `flow.state === 'completed'` → `flow.child()` returns NoOp FlowHandle
- `step.state === 'completed'` → `step.success()` / `step.fail()` silent no-op
- No errors thrown, no mutations, no renders
- Guard check is <0.01ms (single state comparison)

**Rationale**:
- Prevents inconsistent traces from race conditions
- Prevents double-rendering
- Enables safe concurrent flow usage without explicit locking

**Acceptance Criteria**:
- [ ] Post-completion `flow.step()` returns NoOp handle
- [ ] Post-completion `flow.success()` is no-op (no second render)
- [ ] Post-completion `flow.child()` returns NoOp handle
- [ ] Post-completion `step.success()` / `step.fail()` is no-op
- [ ] No errors thrown in any scenario
- [ ] No state mutations after completion
- [ ] Guard overhead <0.01ms per call

---

## 1.6 Max Steps Safety Guard

### F-029: Max Steps Guard

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V1 |

**Description**: Optional safety limit that prevents memory blowups from runaway step creation.

**Signature**:
```typescript
createFlow('x', { maxSteps: 1000 })
```

**Behavior**:
- When `maxSteps` set, each `flow.step()` checks `steps.length`
- If `steps.length >= maxSteps`:
  - Sets `meta.maxStepsExceeded = true`
  - Returns NoOp StepHandle (zero allocation)
  - Silent no-op
- If `maxSteps` not set, unlimited steps allowed (default behavior)

**Rationale**:
- Prevents accidental DOS from loop-based step creation
- Protects against memory blowups
- Zero cost when not configured

**Acceptance Criteria**:
- [ ] `maxSteps: 100` allows exactly 100 steps
- [ ] 101st step returns NoOp handle
- [ ] `meta.maxStepsExceeded` set to `true`
- [ ] No error thrown
- [ ] No allocation for overflow steps
- [ ] `meta` included in JSON output when set

---

## 1.7 Inline Data Snapshots

### F-030: Inline Data Snapshots in Output

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: When a step has `data` payload, the renderer displays it inline for debug visibility.

**Behavior**:
- If `step.data` is present, ConsoleRenderer renders it below step entry:
  ```
  → db-query
    data: { query: "SELECT * FROM users", result: 42 }
  ✓ db-query (45ms)
  ```
- Data displayed as compact JSON (single line, truncated if >80 chars)
- Data always stored, only rendered when present
- No rendering overhead when data absent

**Rationale**:
- Closes the "what were the values?" gap
- Eliminates need for separate `console.log` alongside flow steps
- Dev gets full debug context from flow output alone

**Acceptance Criteria**:
- [ ] Step with `data` shows inline data in output
- [ ] Step without `data` shows no extra line
- [ ] Data formatted as compact JSON
- [ ] Data truncated to 80 chars if longer (with `…` suffix)
- [ ] No performance impact when data absent

---

## 2. Automatic Timing

### F-010: Duration Tracking

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Automatically calculate duration for every step and flow.

**Behavior**:
- Start timestamp captured on creation
- End timestamp captured on `success()`/`fail()`
- Duration = `end - start`
- Displayed in milliseconds in output

**Acceptance Criteria**:
- [ ] All steps report duration
- [ ] All flows report total duration
- [ ] Format: `Nms` for <1000ms, `N.Ns` for >=1000ms
- [ ] Precision: integer milliseconds

---

### F-011: High-Precision Clock (Optional)

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Use `performance.now()` where available for sub-millisecond precision.

**Acceptance Criteria**:
- [ ] Auto-detected per runtime
- [ ] Falls back to `Date.now()` where unavailable
- [ ] Backward compatible with existing traces

---

## 3. Trace Correlation

### F-020: Trace ID Generation

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Every flow receives a unique trace identifier for correlation.

**Behavior**:
- Default: `Math.random().toString(36).slice(2, 10)` (8-char alphanumeric)
- Customizable via `setIdGenerator()` extension point

**Acceptance Criteria**:
- [ ] 8-character alphanumeric string
- [ ] Low collision probability for dev usage
- [ ] Displayed in flow header: `(tid: a1b2c3d4)`
- [ ] Serializable to JSON output

---

### F-021: Parent-Child Trace Linking

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Child flows reference parent trace ID for correlation chain.

**Acceptance Criteria**:
- [ ] Child `FlowTrace` stores `parentId`
- [ ] JSON output preserves hierarchy
- [ ] Rendered output shows visual nesting

---

## 3.1 Error Normalization

### F-022: Error Normalization

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: All errors passed to `step.fail()` / `flow.fail()` are normalized to a consistent structure.

**Normalization Rules**:
| Input | Output |
|-------|--------|
| `Error` instance | `{ name: error.name, message: error.message, stack: error.stack }` |
| String | `{ name: 'Error', message: input }` |
| Other (object, number, null) | `{ name: 'Error', message: String(input) }` |
| `undefined` / no arg | `{ name: 'Error', message: 'Unknown error' }` |

**Behavior**:
- Applied internally before storing in `FlowTrace.error` or `StepTrace.error`
- Renderer extracts `message` for display
- JSON renderer includes full normalized structure

**Acceptance Criteria**:
- [ ] `Error` objects preserve `name`, `message`, `stack`
- [ ] Strings wrapped as `{ name: 'Error', message: ... }`
- [ ] Primitive values converted to string message
- [ ] `undefined` produces `{ name: 'Error', message: 'Unknown error' }`
- [ ] Normalized shape serializable to JSON
- [ ] Renderer displays `message` for all error types

---

## 3.2 Deferred Rendering

### F-023: Deferred (Atomic) Rendering

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Flow output is buffered internally and rendered atomically on `flow.success()` / `flow.fail()`.

**Behavior**:
- `step()` does NOT produce console output
- `step.success()` / `step.fail()` does NOT produce console output
- All rendering deferred until `flow.success()` / `flow.fail()`
- Single atomic console write prevents interleaving in async environments
- Child flows render their output within parent's atomic render pass

**Rationale**:
- Console I/O is the single biggest performance bottleneck
- Async operations cause interleaved, unreadable output
- Atomic render guarantees clean, scannable output

**Acceptance Criteria**:
- [ ] No console output during step lifecycle
- [ ] Full flow tree rendered on completion
- [ ] No interleaving with concurrent flows
- [ ] Child flows rendered within parent's output
- [ ] Output matches spec format exactly

---

## 3.3 Flow Sampling

### F-024: Flow Sampling (Optional)

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Log only a percentage of flows to reduce console spam in high-frequency scenarios.

**Signature**:
```typescript
const flow = createFlow('request', { sample: 0.1 }) // 10% of flows logged
```

**Behavior**:
- When `sample < 1.0`, flow randomly decides whether to be enabled
- Random check performed at `createFlow()` time
- If sampled out, behaves as `enabled: false`
- Default: `sample: 1.0` (all flows logged)

**Acceptance Criteria**:
- [ ] `sample: 0.1` logs ~10% of flows
- [ ] `sample: 1.0` (default) logs all flows
- [ ] `sample: 0` logs no flows
- [ ] Sampling decision made at creation, not per-step
- [ ] Works in combination with `enabled` (both must allow for flow to be active)

---

## 3.4 Async Boundary Helper

### F-025: `flow.run(name, fn)`

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Convenience wrapper that creates a step, executes an async function, and auto-completes the step.

**Signature**:
```typescript
flow.run<T>(name: string, fn: () => Promise<T>): Promise<T>
```

**Behavior**:
- Creates step with `name`
- Records start timestamp
- Executes `fn()`
- On resolve: calls `step.success()`, returns result
- On reject: calls `step.fail(error)`, re-throws error
- Does NOT wrap the promise — dev still `await`s explicitly

**Rationale**:
- Reduces boilerplate for common pattern: `step → await → success/fail`
- Maintains explicit control (dev chooses what to `await`)
- No magic async wrapping behind the scenes

**Example**:
```typescript
const result = await flow.run('db-query', () => db.query(sql))
// Internally: step created, executed, completed based on fn result
```

**Acceptance Criteria**:
- [ ] Returns same value as `fn()` resolves with
- [ ] Rejects with same error as `fn()` throws
- [ ] Step recorded with correct duration
- [ ] Step status set to `success` or `error` based on `fn()` outcome
- [ ] Works with sync functions too (non-promise return)
- [ ] No performance overhead vs. manual step/success pattern

---

## 3.5 Stable Step Ordering

### F-031: Sequence Numbers

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Every step receives a monotonically increasing `sequence` number at creation time.

**Behavior**:
- Flow maintains internal counter starting at 0
- Each `flow.step()` increments counter and assigns `sequence` to new step
- Overflow steps (when `maxSteps` hit) do NOT increment counter
- Sequence preserved in JSON output
- Enables deterministic rendering, sorting, debugging race conditions

**Acceptance Criteria**:
- [ ] First step has `sequence: 0`
- [ ] Each subsequent step increments by 1
- [ ] Sequence included in JSON output
- [ ] Overflow steps don't affect sequence counter
- [ ] Child flows have independent sequence counters

---

## 3.6 Safe Data Serializer

### F-032: Safe Serialize for Inline Data

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Safely serialize arbitrary data for inline rendering without crashes or garbage output.

**Signature**:
```typescript
safeSerialize(data: unknown, options?: { maxDepth?: number; maxLength?: number }): string
```

**Rules**:
- Circular references → replaced with `"[Circular]"`
- Nesting beyond `maxDepth` (default: 2) → stripped
- Output beyond `maxLength` (default: 80 chars) → truncated with `…` suffix
- Map/Set → serialized as `"[Map(3)]"`, `"[Set(2)]"`
- Symbol → serialized as `"Symbol(description)"`
- Class instances → serialized as `{ constructor: "ClassName" }`
- Functions → serialized as `"[Function]"`
- `undefined` → omitted (not rendered)

**Acceptance Criteria**:
- [ ] Circular object serializes without error
- [ ] Deeply nested object truncated at maxDepth
- [ ] Long output truncated to maxLength
- [ ] Non-serializable types handled gracefully
- [ ] Never throws regardless of input
- [ ] Output is always valid JSON string

### F-030: Console Renderer

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Primary human-readable output with ANSI colors and emoji markers.

**Output Format**:
```
🚀 [flow:user-onboarding] [auth, ai] (tid: a1b2c3d4)
  → create-user
    data: { email: "test@example.com" }
  ✓ create-user (45ms)
  → generate-ai-profile
  ✓ generate-ai-profile (410ms)
  → save-db
  ✗ save-db (error: timeout)
🏁 [flow:user-onboarding] success (532ms)
```

With `meta.maxStepsExceeded`:
```
🚀 [flow:batch-process] (tid: a1b2c3d4)
  ... (1000/1000 steps shown, 500 overflow dropped)
🏁 [flow:batch-process] success (1.2s) ⚠️ maxSteps exceeded
```

**Emoji Legend**:
| Emoji | Meaning |
|-------|---------|
| 🚀 | Flow started |
| → | Step started |
| ✓ | Step succeeded |
| ✗ | Step failed |
| 🏁 | Flow completed |

**Acceptance Criteria**:
- [ ] ANSI color codes in Node.js terminals
- [ ] Graceful degradation in browsers (no ANSI)
- [ ] Consistent indentation (2 spaces per level)
- [ ] Error messages truncated to single line if >80 chars
- [ ] Output sent to `console.log` (not `console.error` for success, `console.error` for failures)

---

### F-031: ANSI Color Palette

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Description**: Semantic color coding for output clarity.

**Palette**:
| Element | Color | ANSI Code |
|---------|-------|-----------|
| Flow name | Cyan | `\x1b[36m` |
| Trace ID | Gray/Dim | `\x1b[90m` |
| Step arrow (→) | Yellow | `\x1b[33m` |
| Success (✓) | Green | `\x1b[32m` |
| Error (✗) | Red | `\x1b[31m` |
| Duration | Magenta | `\x1b[35m` |
| Error message | Red + Italic | `\x1b[31m\x1b[3m` |

**Acceptance Criteria**:
- [ ] All colors reset after each token (`\x1b[0m`)
- [ ] Colors disabled in browser environment
- [ ] Colors disabled when `NO_COLOR` env var set

---

### F-032: JSON Renderer

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Serialize flow trace to portable JSON structure.

**Signature**:
```typescript
import { toJSON } from 'better-logger'
const json = toJSON(flow)
```

**Output Schema**:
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
    "context": { },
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

**Acceptance Criteria**:
- [ ] Valid JSON output
- [ ] All fields from FlowTrace included
- [ ] `undefined` values omitted (not serialized as `null`)
- [ ] Schema version included
- [ ] Error objects serialized as `{ name, message, stack? }`

---

### F-033: Custom Renderer Registration

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Allow consumers to register custom output renderers.

**Signature**:
```typescript
import { setRenderer } from 'better-logger'
setRenderer(new MyCustomRenderer())
```

**Acceptance Criteria**:
- [ ] Single active renderer at a time
- [ ] Default console renderer ships out of box
- [ ] Custom renderer receives complete `FlowTrace`
- [ ] Thread-safe (renderer swap doesn't corrupt in-flight flows)

---

## 5. Runtime Support

### F-040: Node.js Support

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Target**: Node.js 18+ (LTS and current)

**Acceptance Criteria**:
- [ ] ESM import works
- [ ] CommonJS require works
- [ ] ANSI colors rendered
- [ ] No deprecated API usage
- [ ] Passes test suite on Node 18, 20, 22

---

### F-041: Browser Support

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Target**: Modern browsers (Chrome 90+, Firefox 90+, Safari 15+, Edge 90+)

**Acceptance Criteria**:
- [ ] No Node.js-specific APIs used
- [ ] Bundle works with Vite, Webpack, esbuild
- [ ] Colors gracefully degrade (CSS console colors or plain text)
- [ ] No `process`, no `require`, no `module` in browser bundle
- [ ] Tested in Chrome, Firefox, Safari (Playwright)

---

### F-042: Edge Runtime Support

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Target**: Vercel Edge, Cloudflare Workers, Deno

**Acceptance Criteria**:
- [ ] No `process.env` access
- [ ] No `fs`, `net`, `crypto` (Node builtins)
- [ ] Works in Vercel Edge Functions
- [ ] Works in Cloudflare Workers
- [ ] Bundle size remains <10KB

---

## 6. TypeScript Support

### F-050: Full Type Definitions

| Attribute | Value |
|-----------|-------|
| Priority | P0 |
| Status | Planned |
| Version | V1 |

**Acceptance Criteria**:
- [ ] `strict: true` compatible
- [ ] No `any` in public API surface
- [ ] `FlowTrace`, `StepTrace` types exported
- [ ] Inline JSDoc for all public functions
- [ ] `types` field in `package.json` exports

---

### F-051: Generic Step Data

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Allow typed step data payloads.

**Signature**:
```typescript
const flow = createFlow<UserData>('user-flow')
flow.step('validate', { email: 'test@example.com' })
```

**Acceptance Criteria**:
- [ ] Generic parameter on `createFlow<T>`
- [ ] Step data typed as `T | undefined`
- [ ] Backward compatible (no breaking change for non-generic usage)

---

## 7. Extension Points

### F-060: Custom ID Generator

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Override default trace ID generation.

**Signature**:
```typescript
import { setIdGenerator } from 'better-logger'
setIdGenerator({ generate: () => uuid() })
```

**Acceptance Criteria**:
- [ ] Global override before any flow creation
- [ ] Interface: `{ generate(): string }`
- [ ] Default implementation uses `Math.random()`

---

### F-061: Custom Clock

| Attribute | Value |
|-----------|-------|
| Priority | P2 |
| Status | Planned |
| Version | V2 |

**Description**: Override default timestamp source.

**Signature**:
```typescript
import { setClock } from 'better-logger'
setClock({ now: () => performance.now() })
```

**Acceptance Criteria**:
- [ ] Global override before any flow creation
- [ ] Interface: `{ now(): number }`
- [ ] Default implementation uses `Date.now()`

---

### F-062: NO_COLOR Support

| Attribute | Value |
|-----------|-------|
| Priority | P1 |
| Status | Planned |
| Version | V1 |

**Description**: Respect the `NO_COLOR` environment variable convention.

**Behavior**:
- When `NO_COLOR` is set (any value), disable ANSI color codes
- Applies to Node.js only

**Acceptance Criteria**:
- [ ] `process.env.NO_COLOR` checked at initialization
- [ ] All color codes stripped when set
- [ ] Output remains readable without colors

---

## 8. Explicitly Excluded Features

| Feature | Reason | Status |
|---------|--------|--------|
| Log levels (debug, info, warn) | Anti-pattern for execution tracing | Permanently excluded |
| Transport layers (file, HTTP, etc.) | Belongs to observability, not debugging | Permanently excluded |
| Auto-instrumentation / APM | Devs should control what they trace | Permanently excluded |
| Theme customization | Distraction from core value | Permanently excluded |
| Emoji customization | Distraction from core value | Permanently excluded |
| Framework integrations | Lock-in, maintenance burden | Permanently excluded |
| Structured querying | Belongs to downstream consumer | Permanently excluded |
| SaaS dashboard | We emit data, don't host it | Permanently excluded |
| Plugins / middleware | Config explosion risk | Permanently excluded |
| Enterprise mode | Wrong audience | Permanently excluded |

**Moved to V2** (not excluded, just deferred):
| Feature | Target Version |
|---------|---------------|
| `flow.run()` async helper | V2 |
| Flow sampling | V2 |
| Global `setEnabled()` | V2 |
| Custom renderer registration | V2 |
| High-precision clock | V2 |

---

## Feature Priority Matrix

```
              High Priority
                    │
    F-001 ──────────┼────────── F-026 (Tags)
    F-002 ──────────┼────────── F-027 (Lifecycle States)
    F-003 ──────────┼────────── F-028 (Guarded Finalization)
    F-004 ──────────┼────────── F-030 (Inline Data)
    F-005 ──────────┼────────── F-008 (Context)
    F-006 ──────────┼────────── F-009 (Get Context)
    F-007 ──────────┼────────── F-009a (Silent Mode)
    F-010 ──────────┼────────── F-023 (Deferred Render)
    F-013 ──────────┼────────── F-022 (Error Normalization)
    F-030 ──────────┼────────── F-032 (JSON Renderer)
                    │
────────────────────┼────────────────────
                    │
    F-029 ──────────┼────────── F-024 (Sampling → V2)
    F-011 ──────────┼────────── F-025 (Async Run → V2)
    F-021 ──────────┼────────── F-009b (Global Enable → V2)
    F-033 ──────────┼────────── F-051 (Generic Data → V2)
    F-042 ──────────┼────────── F-061 (Custom Clock → V2)
    F-041 ──────────┼────────── F-060 (Custom ID)
                    │
              Low Priority
```

---

*Document Version: 1.0 | Last Updated: 2026-04-03 | Status: Draft*
