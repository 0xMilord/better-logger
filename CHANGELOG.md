# Changelog

## 0.1.0 (2026-04-03)

### 🚀 Initial Release — Execution Flow Debugger

Complete V1 implementation of `@better-logger/core` — an execution flow debugger for modern apps. Zero dependencies. Works everywhere. <10KB gzip.

#### Core API
- `createFlow(name, options?)` — create named execution flows with `enabled`, `tags`, `maxSteps` options
- `flow.step(name, data?)` — record steps with optional data payloads
- `step.success()` / `step.fail(error?)` — lifecycle with error normalization and guarded finalization
- `flow.success()` / `flow.fail(error?)` — flow completion with atomic deferred rendering
- `flow.child(name)` — hierarchical child flows with context inheritance
- `flow.setContext()` / `flow.getContext()` — shared metadata propagation across steps
- `flow.tag(name)` / `flow.tags()` — indexing labels for grouping/filtering
- `subscribe(fn)` — event tap receiving frozen snapshots on flow completion
- `toJSON(flow)` — portable versioned JSON serialization of flow traces

#### Architecture
- Three-layer separation: Core Model (pure types) → Runtime Adapter (behavior) → Output Renderer (display)
- Zero circular dependencies, strict unidirectional import graph
- Deferred atomic rendering — all output buffered until `flow.success()/fail()`, single console write
- Immutable render snapshots via `deepFreeze(cloneDeep())` — renderer cannot mutate state
- NoOp singletons (`NOOP_FLOW`, `NOOP_STEP`) — zero per-call allocations for disabled/guarded paths

#### Console Renderer
- ANSI color codes with `NO_COLOR` environment variable support
- Unicode emoji markers (🚀 ✓ ✗ 🏁)
- Hierarchical indentation (2 spaces per nesting level)
- Duration formatting (`Nms` / `N.Ns`)
- Inline data rendering via `safeSerialize()` with 80-char truncation
- maxSteps exceeded warning indicator
- Error extraction from normalized error shape

#### JSON Renderer
- Versioned output schema (`{ version: 1, flow: { ... } }`)
- Omits `undefined` values for clean output
- Includes: id, name, parentId, state, status, tags, start, end, error, context, steps, meta
- Nested step serialization with children support
- Error objects serialized as `{ name, message, stack? }`

#### Safety Features
- Guarded finalization — completed flows/steps lock; post-completion calls are silent no-ops
- Max steps guard — optional `maxSteps` limit prevents memory blowups from runaway loops
- `safeSerialize()` — handles circular references (→ `"[Circular]"`), depth limiting (maxDepth: 2), length truncation (maxLength: 80), non-serializable types (Map, Set, Symbol, Function)
- Error normalization — all error inputs converge to `{ name, message, stack? }` shape
- Explicit lifecycle states — `state: 'running' → 'completed'` one-way transitions, never reverts
- Monotonic sequence numbers on every step for deterministic ordering

#### TypeScript
- Full strict mode support (`strict: true`)
- Generated `.d.ts` type definitions for ESM and CJS
- JSDoc comments on all public types and functions
- Dual module system — ESM (`import`) and CommonJS (`require`)
- Package exports field with proper `types` + `import`/`require` paths

#### Testing
- 136 unit and integration tests, all passing
- 100% code coverage on all measured files (statements, branches, functions, lines)
- Edge cases tested: circular refs, depth limiting, null/undefined, double completion, post-completion abuse, concurrent flows
- No mocks or spies — all real objects, real behavior
- Zero `any` casts in test code

#### Build & CI
- GitHub Actions CI on push/PR — lint, test (90% coverage threshold), build, size check
- Bundle size: 2,434 bytes minified+gzipped (target: <10KB)
- Zero production dependencies
- Release automation with atomic rollback — if publish fails, all changes revert automatically

#### Package
- Name: `@better-logger/core`
- License: MIT
- Engines: Node.js >=18
- Registry: npmjs.com (@better-logger org, owned by 0xmilord)
