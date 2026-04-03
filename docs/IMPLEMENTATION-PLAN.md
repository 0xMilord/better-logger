# Implementation Plan

## Execution Strategy

This document defines the phased delivery order, deliverables per phase, and acceptance criteria for each milestone.

**Guiding Principles**:
1. Each phase ships a working, testable artifact
2. No phase depends on future-phase work
3. Core model is built first, adapters and renderers layered on top
4. Tests written alongside implementation, not after

---

## Phase Overview

### V1 — Core (2026-04 to 2026-07)

```mermaid
gantt
  title V1 Implementation Phases (11 phases)
  dateFormat  YYYY-MM-DD
  axisFormat  %b %d

  section Core
  Phase 0  Project Scaffold         :crit, p0, 2026-04-01, 3d
  Phase 1  Core Model (types)       :crit, p1, after p0, 3d

  section Adapter
  Phase 2  Runtime Adapter          :crit, p2, after p1, 5d

  section Renderers
  Phase 3  Console Renderer         :crit, p3, after p2, 4d
  Phase 4  Trace IDs + Timing       :crit, p4, after p3, 2d
  Phase 5  Child Flows              :crit, p5, after p4, 3d
  Phase 6  JSON Renderer + NO_COLOR :crit, p6, after p5, 3d

  section Polish
  Phase 7  Browser Compatibility    :crit, p7, after p6, 4d
  Phase 8  TS Polish + Package      :crit, p8, after p7, 3d
  Phase 9  Integration Tests+Docs   :crit, p9, after p8, 5d
  Phase 10 Release V1.0.0           :crit, p10, after p9, 2d
```

### V2 — Portable Model (2026-08 to 2027-01)

```mermaid
gantt
  title V2 Implementation Phases (5 phases)
  dateFormat  YYYY-MM
  axisFormat  %b %Y

  section Registry
  V2a  Renderer Registry + ID/Clock overrides  :v2a, 2026-08, 1mo

  section Async
  V2b  flow.run() async helper                 :v2b, 2026-09, 1mo

  section Scale
  V2c  Flow Sampling + Global Enable/Disable   :v2c, 2026-10, 1mo

  section Edge
  V2d  Edge Runtime Verification               :v2d, 2026-11, 1mo

  section Types
  V2e  Generic Step Data                       :v2e, 2026-12, 1mo
```

### V3 — Visual Timeline (2027-01 to 2027-06)

```mermaid
gantt
  title V3 Implementation Phases (4 phases)
  dateFormat  YYYY-MM
  axisFormat  %b %Y

  section Extension
  V3a  DevTools Extension Scaffold             :v3a, 2027-01, 2mo

  section UI
  V3b  Timeline UI + Hotspots                  :v3b, after v3a, 2mo

  section Filtering
  V3c  Step Filtering                          :v3c, after v3b, 1mo

  section Comparison
  V3d  Flow Comparison                         :v3d, after v3c, 1mo
```

### V4+ — Cross-Language (2027-07 to 2028-01)

```mermaid
gantt
  title V4+ Implementation Phases (5 phases)
  dateFormat  YYYY-MM
  axisFormat  %b %Y

  section Schema
  V4a  Schema Registry v1                      :v4a, 2027-07, 1mo

  section Python
  V4b  Python Port                             :v4b, after v4a, 3mo

  section Go
  V4c  Go Port                                 :v4c, after v4b, 2mo

  section Rust
  V4d  Rust Port                               :v4d, after v4c, 2mo

  section CLI
  V4e  Flow Viewer CLI                         :v4e, after v4d, 2mo
```

### Full Dependency Chain

```mermaid
graph TD
  P0[P0: Scaffold] --> P1[P1: Core Model]
  P1 --> P2[P2: Runtime Adapter]
  P2 --> P3[P3: Console Renderer]
  P3 --> P4[P4: Trace IDs + Timing]
  P4 --> P5[P5: Child Flows]
  P5 --> P6[P6: JSON + NO_COLOR]
  P6 --> P7[P7: Browser]
  P7 --> P8[P8: TS + Package]
  P8 --> P9[P9: Tests + Docs]
  P9 --> P10[P10: Release V1]
  P10 --> V2a[V2a: Renderer Registry]
  V2a --> V2b[V2b: Async Helper]
  V2b --> V2c[V2c: Sampling + Global]
  V2c --> V2d[V2d: Edge Verify]
  V2d --> V2e[V2e: Generic Data]
  V2e --> V3a[V3a: DevTools Extension]
  V3a --> V3b[V3b: Timeline UI]
  V3b --> V3c[V3c: Step Filtering]
  V3c --> V3d[V3d: Flow Comparison]
  V3d --> V4a[V4a: Schema Registry]
  V4a --> V4b[V4b: Python Port]
  V4b --> V4c[V4c: Go Port]
  V4c --> V4d[V4d: Rust Port]
  V4d --> V4e[V4e: Flow Viewer CLI]

  style P0 fill:#e1f5fe
  style P10 fill:#e1f5fe
  style V2a fill:#fff3e0
  style V2e fill:#fff3e0
  style V3a fill:#f3e5f5
  style V3d fill:#f3e5f5
  style V4a fill:#e8f5e9
  style V4e fill:#e8f5e9
```

---

## Phase 0: Project Scaffold

**Objective**: Set up repository structure, tooling, and build pipeline.

### Deliverables

| Artifact | Description |
|----------|-------------|
| `package.json` | Project metadata, zero dependencies |
| `tsconfig.json` | TypeScript configuration (strict mode) |
| `tsconfig.build.json` | Production build configuration |
| `.gitignore` | Standard Node.js ignores |
| Build pipeline | `tsup` or manual `tsc` for dual ESM/CJS output |
| Test framework | `vitest` configuration |
| Lint setup | ESLint with TypeScript parser |
| CI workflow | GitHub Actions: test, lint, type-check |

### Tasks

- [ ] Initialize `package.json` with correct metadata
- [ ] Configure TypeScript strict mode
- [ ] Set up `tsup` for bundling (or manual `tsc` for dual output)
- [ ] Configure Vitest
- [ ] Configure ESLint
- [ ] Create GitHub Actions workflow (`.github/workflows/ci.yml`)
- [ ] Create directory structure per ARCHITECTURE.md
- [ ] Verify `npm test` runs green

### Acceptance Criteria

- [ ] `npm install` succeeds with zero production dependencies
- [ ] `npm test` runs (even if no tests exist yet)
- [ ] `npm run build` produces `dist/` directory
- [ ] `npm run lint` passes
- [ ] CI workflow triggers on push

---

## Phase 1: Core Model

**Objective**: Define pure data structures for flow traces. No behavior, no imports.

### Deliverables

| Artifact | Description |
|----------|-------------|
| `src/core/types.ts` | `FlowTrace`, `StepTrace`, `NormalizedError`, `FlowState`, `StepStatus` |
| `src/core/index.ts` | Re-export all core types |
| Unit tests | Type-level tests for data structure correctness |

### Tasks

- [ ] Define `FlowState` type (`'running' | 'completed'`)
- [ ] Define `StepStatus` type (`'pending' | 'success' | 'error'`)
- [ ] Define `NormalizedError` interface (`{ name, message, stack? }`)
- [ ] Define `FlowTrace` interface (includes `state`, `tags`, `context`, `meta?`)
- [ ] Define `StepTrace` interface (includes `sequence`, `state`, `status`, uses `NormalizedError`)
- [ ] Define `FlowStatus` type (`'success' | 'error'`)
- [ ] Define `FlowOptions` interface (`{ enabled?, tags?, maxSteps? }`)
- [ ] Export from `src/core/index.ts`
- [ ] Write unit tests verifying type structure
- [ ] Verify zero imports in core module

### Acceptance Criteria

- [ ] `src/core/types.ts` has zero imports
- [ ] `FlowTrace`, `StepTrace`, `NormalizedError` are serializable to JSON
- [ ] No environment-specific types
- [ ] `state` field on `FlowTrace` and `StepTrace`
- [ ] `status` field on both (`'pending' | 'success' | 'error'` for steps)
- [ ] `sequence: number` field on `StepTrace`
- [ ] `tags: string[]` present on `FlowTrace`
- [ ] `context` field present on `FlowTrace`
- [ ] `meta?` field on `FlowTrace` for overflow flags
- [ ] All type tests pass
- [ ] Build succeeds with strict mode

---

## Phase 2: Runtime Adapter

**Objective**: Implement `createFlow()`, `flow.step()`, `step.success()`, `step.fail()`, `flow.success()`, `flow.fail()`, context propagation, tags, silent mode, error normalization, lifecycle states, guarded finalization, and max steps guard.

### Deliverables

| Artifact | Description |
|----------|-------------|
| `src/adapter/id-generator.ts` | `IdGenerator` interface + `RandomIdGenerator` |
| `src/adapter/clock.ts` | `Clock` interface + `DateClock` |
| `src/adapter/error-normalizer.ts` | `normalizeError()` function |
| `src/adapter/safe-serializer.ts` | `safeSerialize()` for arbitrary data |
| `src/adapter/noop-singletons.ts` | `NOOP_STEP`, `NOOP_FLOW` singletons |
| `src/adapter/step-handle.ts` | `StepHandle` with lifecycle states + guards + sequence |
| `src/adapter/flow-handle.ts` | `FlowHandle` with all features + sequence counter |
| `src/adapter/index.ts` | `createFlow()`, `subscribe()` |
| Unit tests | Tests for all adapter components |

### Tasks

- [ ] Implement `IdGenerator` interface
- [ ] Implement `RandomIdGenerator` (8-char alphanumeric)
- [ ] Implement `Clock` interface
- [ ] Implement `DateClock` (`Date.now()`)
- [ ] Implement `normalizeError(input)`:
  - `Error` instance → `{ name, message, stack }`
  - String → `{ name: 'Error', message }`
  - Other → `{ name: 'Error', message: String(input) }`
  - `undefined` → `{ name: 'Error', message: 'Unknown error' }`
- [ ] Implement `safeSerialize(data, options?)`:
  - Circular ref detection (WeakSet-based)
  - Depth limiting (maxDepth: 2)
  - Length truncation (maxLength: 80)
  - Non-serializable type handling (Map, Set, Symbol, Function)
  - Never throws
- [ ] Implement `NOOP_STEP` and `NOOP_FLOW` singletons:
  - `NOOP_STEP = { success: noop, fail: noop }`
  - `NOOP_FLOW = { step: () => NOOP_STEP, child: () => NOOP_FLOW, tag: noop, ... }`
  - All methods are identity functions (no-op, no alloc)
- [ ] Implement `StepHandle` class
  - Constructor receives: `StepTrace`, `Clock`
  - `success()`: guard check `state`, if completed → no-op; else set `end`, `state='completed'`, `status='success'`
  - `fail(error)`: guard check `state`, normalize error, set `end`, `state='completed'`, `status='error'`
  - Idempotent: second call is silent no-op
- [ ] Implement `FlowHandle` class
  - Constructor receives: `FlowTrace`, `Clock`, `IdGenerator`, `FlowRenderer`, `FlowOptions`
  - Internal `_sequence` counter starting at 0
  - Steps array preallocated: `new Array(8)` (grows dynamically)
  - `step(name, data)`: guard `flow.state`, guard `maxSteps`, assign `sequence: _sequence++`, create StepTrace with `state='running'`, `status='pending'`
  - `child(name)`: guard `flow.state`, create child with context inheritance
  - `tag(name)`: append to `FlowTrace.tags` (deduplicate)
  - `tags()`: return shallow copy
  - `setContext(ctx)`: merge into `FlowTrace.context`
  - `getContext()`: return shallow copy
  - `success()`: guard `flow.state`, set `end`, `state='completed'`, `status='success'`, create snapshot, fire subscribe, trigger **atomic** render
  - `fail(error)`: guard `flow.state`, normalize error, set `end`, `state='completed'`, `status='error'`, create snapshot, fire subscribe, trigger **atomic** render
  - Idempotent: all post-completion calls return NOOP singletons
  - If `enabled: false`: return NOOP_FLOW singleton
- [ ] Implement `subscribe(listener)`:
  - Register listener in global array
  - Returns unsubscribe function
  - Zero overhead when no listeners (empty array check)
- [ ] Implement `createFlow(name, options?)` factory function
  - Creates `FlowTrace` with `state='running'`, `tags: options.tags ?? []`, `context: {}`, `_sequence: 0`
  - Wires dependencies, returns `FlowHandle`
  - If `enabled: false`, returns NOOP_FLOW singleton
- [ ] Write unit tests for all components

### Acceptance Criteria

- [ ] `createFlow('test')` returns functional handle with `state: 'running'`
- [ ] `createFlow('x', { enabled: false })` returns NOOP_FLOW (identity check: same reference)
- [ ] `createFlow('x', { tags: ['auth'] })` initializes with tags
- [ ] `flow.step('x')` returns step handle with `sequence: 0`, next step `sequence: 1`
- [ ] `step.success()` marks step complete with `state: 'completed'` (no console output)
- [ ] `step.fail(err)` marks step failed with normalized error (no console output)
- [ ] `flow.success()` marks flow complete AND renders entire tree
- [ ] `flow.fail(err)` marks flow failed AND renders entire tree
- [ ] Double-success on flow is silent no-op (no second render)
- [ ] Post-completion `flow.step()` returns NOOP_STEP (identity check)
- [ ] Post-completion `step.success()` is silent no-op
- [ ] `flow.setContext({ userId: 'abc' })` stores context
- [ ] `flow.getContext()` returns context copy
- [ ] `flow.tag('auth')` adds tag, deduplicates
- [ ] `flow.tags()` returns tags copy
- [ ] `maxSteps: 2` allows 2 steps, 3rd returns NOOP_STEP, `meta.maxStepsExceeded = true`
- [ ] `safeSerialize()` handles circular refs without error
- [ ] `safeSerialize()` truncates long output
- [ ] `safeSerialize()` handles Map, Set, Symbol, Function gracefully
- [ ] `subscribe(fn)` fires with frozen snapshot on completion
- [ ] `unsubscribe()` stops future calls
- [ ] No global state (two flows are fully independent)
- [ ] Error normalization verified for all input types
- [ ] All unit tests pass

---

## Phase 3: Console Renderer (Deferred)

**Objective**: Human-readable terminal output with ANSI colors, emoji markers, tags, and inline data snapshots. Rendering is deferred — output produced only on flow completion.

### Deliverables

| Artifact | Description |
|----------|-------------|
| `src/renderer/types.ts` | `FlowRenderer` interface (receives `Readonly<FlowTrace>`) |
| `src/renderer/ansi.ts` | Color formatting utilities |
| `src/renderer/console.ts` | `ConsoleRenderer` implementation (deferred, atomic) |
| `src/renderer/snapshot.ts` | `deepFreeze(cloneDeep(flowTrace))` |
| `src/renderer/index.ts` | Re-export renderers + snapshot utility |
| Unit tests | Renderer output tests |

### Tasks

- [ ] Define `FlowRenderer` interface (`render(snapshot: Readonly<FlowTrace>): void`)
- [ ] Implement `snapshot.ts`:
  - `deepFreeze(obj)`: recursively freeze object via `Object.freeze`
  - `cloneDeep(obj)`: structured clone or manual deep copy
  - Combined: `createSnapshot(flowTrace) → Readonly<FlowTrace>`
- [ ] Implement ANSI color utilities:
  - `green(s)`, `red(s)`, `yellow(s)`, `cyan(s)`, `magenta(s)`, `dim(s)`
  - All codes properly reset with `\x1b[0m`
- [ ] Implement `ConsoleRenderer` (deferred/atomic):
  - `render(snapshot)` produces entire output in one pass:
    - Flow header with tags: `🚀 [flow:name] [tag1, tag2] (tid: xxxxxxxx)`
    - Each step: `  → step-name` + inline data (if present) + `  ✓ step-name (45ms)` or `  ✗ step-name (error: message)`
    - Inline data: `    data: { safeSerialize(data) }` (truncated to 80 chars)
    - Flow complete: `🏁 [flow:name] success/fail (532ms)`
    - If `meta.maxStepsExceeded`: add `⚠️ maxSteps exceeded` warning
  - Iterates `snapshot.steps` (sorted by `sequence` for determinism)
  - Single `console.log` call for entire output (atomic write)
  - For failures: uses `console.error` instead
- [ ] Indentation: 2 spaces per nesting level
- [ ] Wire `ConsoleRenderer` as default in `createFlow()`
- [ ] Write unit tests capturing output strings
- [ ] Write test verifying NO output during step lifecycle (only on completion)
- [ ] Write test verifying tags displayed in header
- [ ] Write test verifying inline data displayed when present
- [ ] Write test verifying renderer cannot mutate snapshot (frozen)
- [ ] Write test verifying circular data handled by safeSerialize

### Acceptance Criteria

- [ ] Output matches specification in FEATURES.md F-030
- [ ] Tags displayed in flow header when present
- [ ] No tags bracket when tags array is empty
- [ ] Inline data displayed below step entry when `step.data` present
- [ ] Inline data processed through `safeSerialize()` (no crashes from circular refs)
- [ ] Inline data truncated to 80 chars with `…` suffix
- [ ] `meta.maxStepsExceeded` renders warning indicator
- [ ] ANSI codes present in output (verified via string matching)
- [ ] Indentation correct for single-level flows
- [ ] Duration formatted correctly (`Nms`)
- [ ] Error messages displayed (extracted from normalized error)
- [ ] Snapshot is frozen (renderer cannot mutate)
- [ ] **No console output** produced during `step()`, `step.success()`, `step.fail()`
- [ ] **All output** produced in single atomic write on `flow.success/fail()`
- [ ] All unit tests pass

---

## Phase 4: Trace IDs + Timing

**Objective**: Ensure trace IDs are unique and timing is accurate.

### Deliverables

| Artifact | Description |
|----------|-------------|
| ID collision test | Statistical test for uniqueness |
| Timing accuracy tests | Verify duration calculations |
| Output includes `(tid: ...)` | Verified in renderer |

### Tasks

- [ ] Write trace ID uniqueness test (generate 10,000 IDs, check collisions)
- [ ] Write timing accuracy tests:
  - Step with known delay (`setTimeout(50)`) reports duration within tolerance (±20ms)
  - Flow with multiple steps reports correct total duration
- [ ] Verify `(tid: xxxxxxxx)` appears in flow start output
- [ ] Verify trace ID included in JSON structure (Phase 6 prep)

### Acceptance Criteria

- [ ] Zero collisions in 10,000 generated IDs
- [ ] Duration within ±20ms of actual `setTimeout` delay
- [ ] Trace ID present in all flow output
- [ ] All tests pass

---

## Phase 5: Child Flows

**Objective**: Implement hierarchical execution trees via `flow.child(name)` with context inheritance.

### Deliverables

| Artifact | Description |
|----------|-------------|
| `flow.child()` in FlowHandle | Creates nested flow with context inheritance |
| Visual nesting in ConsoleRenderer | Indentation for child steps |
| Parent-child link in data model | `parentId` stored |
| Unit + integration tests | Hierarchy verification |

### Tasks

- [ ] Add `child(name)` method to `FlowHandle`
  - Creates child `FlowTrace` with `parentId` set to parent's `id`
  - Child receives shallow copy of parent's `context` at creation time
  - Returns new `FlowHandle` for child flow
  - Child flow shares renderer but independent lifecycle
  - Respects parent's `enabled` state (if parent disabled, child disabled)
- [ ] Update `ConsoleRenderer` to support indentation levels:
  - Pass `indentLevel` to renderer
  - Each level adds 2 spaces
  - Child flow steps indented relative to parent
- [ ] Write integration tests:
  - Create parent flow, create child, add steps to both
  - Verify child steps indented correctly
  - Verify parent completion doesn't auto-complete child
  - Verify child completion doesn't affect parent
  - Verify child inherits parent context
  - Verify child context merges override parent values
- [ ] Write nested child test (3 levels deep)

### Acceptance Criteria

- [ ] `flow.child('sub')` returns independent `FlowHandle`
- [ ] Child flow steps rendered with increased indentation
- [ ] Parent flow `parentId` reference present in child
- [ ] Child inherits parent context (shallow merge)
- [ ] 3-level nesting works and renders correctly
- [ ] Parent and child lifecycles fully independent
- [ ] Child respects parent's `enabled` state
- [ ] All tests pass

---

## Phase 6: JSON Renderer + NO_COLOR + Error Serialization

**Objective**: Add portable JSON export with normalized error serialization, and respect `NO_COLOR` convention.

### Deliverables

| Artifact | Description |
|----------|-------------|
| `src/renderer/json.ts` | `JSONRenderer` implementation |
| `toJSON(flow)` utility | Export function for JSON serialization |
| `NO_COLOR` support | Environment variable check |
| Unit tests | JSON output validation |

### Tasks

- [ ] Implement `JSONRenderer`:
  - Converts `FlowTrace` to versioned JSON structure
  - Omits `undefined` values
  - Serializes `NormalizedError` objects as `{ name, message, stack }` (stack optional)
  - Includes `context` in output
  - Error objects in steps and flow use normalized shape
- [ ] Export `toJSON(flowHandle)` utility function
- [ ] Implement `NO_COLOR` check:
  - Read `process.env.NO_COLOR` at initialization (Node only)
  - Disable ANSI colors when set
  - Browser: colors always disabled
- [ ] Write unit tests:
  - JSON output matches schema in FEATURES.md F-032
  - Error objects serialized with `{ name, message }`
  - Context included in JSON output
  - `NO_COLOR` disables colors
  - Browser environment disables colors

### Acceptance Criteria

- [ ] `toJSON(flow)` returns valid JSON
- [ ] Schema version included
- [ ] `undefined` values omitted
- [ ] Normalized errors serialized as `{ name, message, stack? }`
- [ ] Context field included in JSON
- [ ] Tags field included in JSON
- [ ] `state` and `status` fields included in JSON
- [ ] `sequence` field included in each step
- [ ] `meta` included when set
- [ ] `NO_COLOR=true` produces plain text output
- [ ] All tests pass

---

## Phase 7: Browser Compatibility

**Objective**: Verify and ensure library works in browser environments.

### Deliverables

| Artifact | Description |
|----------|-------------|
| Browser bundle | IIFE or ESM bundle via `tsup` |
| Runtime detection | `src/env/detect.ts` |
| Browser tests | Playwright or jsdom validation |
| No Node.js APIs | Verified in browser bundle |

### Tasks

- [ ] Implement runtime detection in `src/env/detect.ts`
- [ ] Configure `tsup` browser bundle output
- [ ] Ensure no Node.js-specific code paths in browser:
  - No `process.env` access (guarded by runtime check)
  - No `fs`, `net`, `crypto` imports
- [ ] Set up Playwright or jsdom test environment
- [ ] Write browser integration tests:
  - Import library
  - Create flow, add steps, complete
  - Verify console output (no errors)
  - Verify JSON output works
- [ ] Verify bundle size <10KB minified+gzipped

### Acceptance Criteria

- [ ] Browser bundle loads without errors
- [ ] `createFlow()` works in browser
- [ ] Console output renders (without ANSI colors)
- [ ] No runtime errors in browser console
- [ ] Bundle size <10KB minified+gzipped (verified in CI)
- [ ] All tests pass

---

## Phase 8: TypeScript Polish + Package Config

**Objective**: Finalize TypeScript support, dual module system, and package metadata.

### Deliverables

| Artifact | Description |
|----------|-------------|
| Dual ESM/CJS output | `dist/esm/` and `dist/cjs/` |
| Type definitions | `dist/index.d.ts` |
| `package.json` exports | Correct `exports` field |
| JSDoc comments | All public API documented |
| Strict mode verification | `strict: true` passes |

### Tasks

- [ ] Configure dual module output in build pipeline:
  - `exports` field in `package.json`:
    ```json
    {
      "exports": {
        ".": {
          "import": "./dist/esm/index.js",
          "require": "./dist/cjs/index.js"
        }
      }
    }
    ```
- [ ] Generate `.d.ts` type definitions
- [ ] Add JSDoc to all public API functions
- [ ] Verify `strict: true` compilation
- [ ] Add `types` field to `package.json` exports
- [ ] Verify ESM import: `import { createFlow } from 'better-logger'`
- [ ] Verify CJS import: `const { createFlow } = require('better-logger')`

### Acceptance Criteria

- [ ] ESM import works in Node.js 18+
- [ ] CJS require works in Node.js 18+
- [ ] Type definitions resolve correctly
- [ ] `strict: true` passes with zero errors
- [ ] All public APIs have JSDoc comments
- [ ] `package.json` exports field correct

---

## Phase 9: Integration Tests + Documentation

**Objective**: End-to-end validation and user-facing documentation.

### Deliverables

| Artifact | Description |
|----------|-------------|
| Integration tests | End-to-end flow scenarios |
| README.md | User-facing documentation |
| API reference | Function signatures and examples |
| Quick start guide | 60-second onboarding |

### Tasks

- [ ] Write integration tests:
  - Simple flow: create → steps → success → verify output with tags and state
  - Flow with failure: create → step → fail → normalized error verified
  - Flow with tags: create with tags → verify displayed in header
  - Flow with inline data: step with data → verify inline display in output
  - Flow with circular data: step with circular ref → safeSerialize handles it
  - Nested flows: parent → child → both complete → context inheritance verified
  - JSON export: create → setContext → tag → complete → toJSON → validate schema + all fields + sequence present
  - NO_COLOR: set env var → verify plain output
  - Silent mode: create with `enabled: false` → verify NOOP_FLOW returned (identity check)
  - Context propagation: setContext multiple times → verify merge, getContext returns copy
  - Error normalization: pass Error, string, number, undefined → verify consistent shape
  - Concurrent flows: two flows interleaved → verify atomic, non-interleaved output
  - Idempotency: double-success on step and flow → verify no crash, no duplicate render
  - Guarded finalization: complete flow, then call step/success/fail/child → all return NOOP singletons
  - Max steps: create with `maxSteps: 3`, add 5 steps → 2 dropped, meta flag set
  - Lifecycle states: verify `state` transitions `running` → `completed` in JSON
  - Step status: verify `status` transitions `pending` → `success`/`error` in JSON
  - Step sequence: verify sequence 0, 1, 2… monotonic in JSON
  - Tags deduplication: call `tag('auth')` twice → one entry in output
  - Subscribe: register listener → complete flow → verify frozen snapshot received
  - Subscribe unsubscribe: register → complete flow → unsubscribe → complete another → no second call
  - Subscribe zero-overhead: no listeners → performance baseline matches no-subscribe case
  - Snapshot immutability: complete flow → verify renderer received frozen object
  - NoOp singleton identity: two disabled flows → `createFlow` returns same NOOP_FLOW reference
  - safeSerialize edge cases: circular, deep, Map, Set, Symbol, Function → all handled
- [ ] Write README.md:
  - One-sentence description
  - Installation command
  - Quick start example (60 seconds)
  - API reference table (include `subscribe`, `tag`, `maxSteps`)
  - Output example (with tags, inline data)
  - FAQ (3-5 questions)
- [ ] Write additional examples:
  - Server action debugging
  - AI pipeline tracing
  - Browser fetch flow
  - Silent mode for production
  - Max steps guard for loops
  - Subscribe for testing/DevTools
- [ ] Verify documentation fits one page (README)

### Acceptance Criteria

- [ ] All integration tests pass
- [ ] README covers install, usage, API, output
- [ ] Examples in README are copy-paste runnable
- [ ] Output example matches spec
- [ ] No documentation references future features

---

## Phase 10: Release V1.0.0

**Objective**: Publish to npm, tag release, announce.

### Deliverables

| Artifact | Description |
|----------|-------------|
| npm package | Published to registry |
| Git tag | `v1.0.0` |
| Release notes | Changelog |
| GitHub release | Published with tag |

### Tasks

- [ ] Final code audit (no `console.log` debug statements, no `any` types)
- [ ] Run full test suite
- [ ] Run build, verify `dist/` contents
- [ ] Verify bundle size <10KB
- [ ] Bump version to `1.0.0`
- [ ] Publish to npm: `npm publish --access public`
- [ ] Create git tag: `git tag v1.0.0 && git push --tags`
- [ ] Create GitHub Release with changelog
- [ ] Announce (optional)

### Acceptance Criteria

- [ ] `npm install @better-logger/core` succeeds
- [ ] Published package has zero dependencies
- [ ] ESM and CJS imports work
- [ ] Type definitions resolve
- [ ] All CI checks pass on release commit
- [ ] Release notes published

---

## V2 Implementation Plan (Post-V1)

### Phase V2a: Renderer Registry

**Objective**: Replace hardcoded renderer with pluggable registry.

| Deliverable | Description |
|-------------|-------------|
| `src/renderer/registry.ts` | `setRenderer()`, `getRenderer()` |
| `src/adapter/index.ts` update | FlowHandle reads from registry |
| Backward compat | ConsoleRenderer remains default |
| Error stack traces | Optional `stack` field inclusion in JSON output (opt-in via config) |

### Phase V2b: Async Helper (`flow.run`)

**Objective**: Convenience wrapper for async steps.

| Deliverable | Description |
|-------------|-------------|
| `flow.run(name, fn)` in FlowHandle | Creates step, awaits fn, calls success/fail |
| Generic return type | `flow.run<T>` returns `Promise<T>` |
| Unit tests | Success, failure, sync function cases |

### Phase V2c: Flow Sampling + Global Enable

**Objective**: Sampling + global toggle for scale.

| Deliverable | Description |
|-------------|-------------|
| `createFlow(name, { sample: 0.1 })` | Random sampling at creation |
| `setEnabled(bool)` global toggle | Affects new flows only |
| Unit tests | Sampling distribution, toggle behavior |

### Phase V2d: Edge Runtime Verification

**Objective**: Verify and document Edge support.

| Deliverable | Description |
|-------------|-------------|
| Edge runtime test | Vercel Edge Functions or equivalent |
| `detectRuntime()` edge case | Returns `'edge'` correctly |
| Documentation update | Edge support matrix |

### Phase V2e: Generic Step Data

**Objective**: Typed step data payloads.

| Deliverable | Description |
|-------------|-------------|
| `createFlow<T>(name)` generic | Step data typed as `T \| undefined` |
| Backward compat | Non-generic usage unchanged |
| Type tests | Generic and non-generic both compile |

---

## V3 Implementation Plan (Post-V2)

### Phase V3a: DevTools Extension Scaffold

**Objective**: Chrome/Firefox extension foundation.

| Deliverable | Description |
|-------------|-------------|
| Extension manifest | `manifest.json` v3 |
| Content script | Injects into pages to capture flows |
| DevTools panel | Basic panel showing "no flows yet" |

### Phase V3b: Timeline UI

**Objective**: Gantt-chart-style execution view.

| Deliverable | Description |
|-------------|-------------|
| Timeline component | Horizontal bars per step, proportional to duration |
| Color coding | Green=success, red=error, yellow=pending |
| Hover details | Step name, duration, data, error on hover |

### Phase V3c: Step Filtering

**Objective**: Filter flows by name, status, duration.

| Deliverable | Description |
|-------------|-------------|
| Filter bar | Text input + status checkboxes |
| Real-time filtering | Instant update as user types |
| Duration threshold | "Show steps > Xms" |

### Phase V3d: Flow Comparison

**Objective**: Side-by-side flow comparison.

| Deliverable | Description |
|-------------|-------------|
| Two-column view | Load two traces, align steps |
| Diff highlighting | New/missing/changed steps |
| Duration delta | Per-step and total time difference |

---

## V4+ Implementation Plan (Post-V3)

### Phase V4a: Schema Registry v1

**Objective**: Publish versioned JSON schema for cross-language compatibility.

| Deliverable | Description |
|-------------|-------------|
| JSON Schema draft | `flowtrace.schema.json` v1.0 |
| Validation | All renderers validate against schema |
| Schema docs | Field descriptions, examples, versioning policy |

### Phase V4b: Python Port

**Objective**: `@better-logger/py` — Python implementation.

| Deliverable | Description |
|-------------|-------------|
| Python package | `better-logger` on PyPI |
| Same API | `create_flow()`, `step()`, `success()`, `fail()` |
| Same output format | Matches JS console output |
| Same JSON schema | Validates against `flowtrace.schema.json` |

### Phase V4c: Go Port

**Objective**: `@better-logger/go` — Go implementation.

| Deliverable | Description |
|-------------|-------------|
| Go module | `go get github.com/better-logger/go` |
| Same API | `CreateFlow()`, `Step()`, `Success()`, `Fail()` |
| Same JSON schema | Validates against `flowtrace.schema.json` |

### Phase V4d: Rust Port

**Objective**: `@better-logger/rs` — Rust implementation.

| Deliverable | Description |
|-------------|-------------|
| Crates.io package | `better-logger` |
| Same API | `create_flow()`, `step()`, `success()`, `fail()` |
| Same JSON schema | Validates against `flowtrace.schema.json` |

### Phase V4e: Flow Viewer CLI

**Objective**: `flowlog view trace.json` — render any language's trace.

| Deliverable | Description |
|-------------|-------------|
| CLI tool | Reads JSON trace file, renders console output |
| Multi-language | Accepts traces from JS, Python, Go, Rust |
| Diff mode | `flowlog diff trace1.json trace2.json` |

---

## V1 ↔ ROADMAP Cross-Reference

| Phase | ROADMAP Milestone | Deliverable | ROADMAP Section |
|-------|-------------------|-------------|-----------------|
| Phase 0 | Core types + adapters | Scaffold, tooling, CI | V1: What Ships |
| Phase 1 | Core types + adapters | Core types (zero deps) | V1: What Ships |
| Phase 2 | Core types + adapters | Adapters, NoOp, serializer, subscribe | V1: What Ships |
| Phase 3 | Console + JSON renderers | Console renderer (deferred) | V1: What Ships |
| Phase 4 | Console + JSON renderers | Trace IDs, timing accuracy | V1: What Ships |
| Phase 5 | Console + JSON renderers | Child flows, nesting | V1: What Ships |
| Phase 6 | Console + JSON renderers | JSON renderer, NO_COLOR | V1: What Ships |
| Phase 7 | Browser + TS polish | Browser bundle, runtime detect | V1: What Ships |
| Phase 8 | Browser + TS polish | Dual ESM/CJS, JSDoc, exports | V1: What Ships |
| Phase 9 | Tests + docs + release | Integration tests, README | V1: Success Criteria |
| Phase 10 | Tests + docs + release | npm publish, v1.0.0 tag | V1: Success Criteria |

## V2+ ↔ ROADMAP Cross-Reference

| Implementation Phase | ROADMAP Feature | ROADMAP Section |
|---------------------|-----------------|-----------------|
| V2a | Renderer registry + custom ID/clock | V2: What Ships |
| V2b | `flow.run()` async helper | V2: What Ships |
| V2c | Sampling + global enable | V2: What Ships |
| V2d | Edge runtime verification | V2: What Ships |
| V2e | Generic step data | V2: What Ships |
| V3a | DevTools extension scaffold | V3: What Ships |
| V3b | Timeline UI + hotspots | V3: What Ships |
| V3c | Step filtering | V3: What Ships |
| V3d | Flow comparison | V3: What Ships |
| V4a | Schema registry v1 | V4+: What Ships |
| V4b | Python port | V4+: What Ships |
| V4c | Go port | V4+: What Ships |
| V4d | Rust port | V4+: What Ships |
| V4e | Flow Viewer CLI | V4+: What Ships |

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Bundle size exceeds 10KB | Medium | High | Audit imports, tree-shake, avoid heavy deps |
| Browser compatibility issues | Medium | Medium | Early browser testing, Playwright suite |
| ANSI colors not rendering in some terminals | Low | Low | Acceptable variance, NO_COLOR fallback |
| Feature creep during implementation | High | High | Strict adherence to this plan, defer to V2 |
| TypeScript strict mode failures | Low | Medium | Continuous strict mode verification |
| Dual module export issues | Medium | Medium | Test ESM and CJS in separate Node versions |
| Context memory leak | Low | Medium | Context is shallow copy, not deep clone; GC handles old refs |
| Silent mode regression | Low | High | Performance benchmark test: <0.05ms/op for disabled flows |
| Deferred render debug confusion | Medium | Low | Clear docs: output appears only on flow completion |
| Max steps guard edge case | Low | Medium | Test boundary conditions thoroughly (0, 1, maxSteps) |
| Tags array mutation | Low | Low | `tags()` returns copy, not reference; defensive copy on set |
| Guard check performance regression | Low | High | Benchmark: guard check is single state comparison (<0.001ms) |
| Circular ref detection overhead | Low | Medium | WeakSet-based detection is O(n) with input size; benchmark with deep objects |
| deepFreeze overhead | Low | Medium | Recursive freeze is O(nodes); acceptable for typical flows (<10 steps) |
| Subscribe listener errors | Medium | High | Wrap listener calls in try/catch; one listener error must not affect others |
| safeSerialize correctness | Medium | High | Comprehensive test matrix for all edge cases (circular, deep, exotic types) |

---

## Phase Dependency Graph

```mermaid
graph TD
  P0[Phase 0] --> P1[Phase 1]
  P1 --> P2[Phase 2]
  P2 --> P3[Phase 3]
  P3 --> P4[Phase 4]
  P4 --> P5[Phase 5]
  P5 --> P6[Phase 6]
  P6 --> P7[Phase 7]
  P7 --> P8[Phase 8]
  P8 --> P9[Phase 9]
  P9 --> P10[Phase 10]
```

```
Phase 0 ──▶ Phase 1 ──▶ Phase 2 ──▶ Phase 3 ──▶ Phase 4
                                            │
                                      Phase 5 (children)
                                            │
                                      Phase 6 (JSON + NO_COLOR)
                                            │
                                      Phase 7 (Browser)
                                            │
                                      Phase 8 (TS + Package)
                                            │
                                      Phase 9 (Tests + Docs)
                                            │
                                      Phase 10 (Release)
```

Phases 3-6 can iterate in parallel once Phase 2 is complete, but sequential execution is recommended for focus.

---

## Definition of Done (Per Phase)

A phase is **done** when:

1. All code written and committed
2. Unit tests written and passing
3. Integration tests written (if applicable)
4. Build succeeds
5. Lint passes
6. No `any` types in public API
7. No new dependencies introduced
8. Documentation updated (if API changed)

---

*Document Version: 1.0 | Last Updated: 2026-04-03 | Status: Draft*
