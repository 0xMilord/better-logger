# Roadmap

## Strategic Vision

**better-logger** evolves from a developer debugging tool into a **cross-language execution tracing standard**.

The roadmap is structured in four versions, each delivering independent value while building toward the long-term vision.

---

## Version Timeline

```mermaid
gantt
  title Release Roadmap — Detailed
  dateFormat  YYYY-MM
  axisFormat  %b %Y

  section V1 — Flow Debugger
  Core types + adapters     :crit, v1a, 2026-04, 1mo
  Console + JSON renderers  :crit, v1b, after v1a, 1mo
  Browser + TS polish       :crit, v1c, after v1b, 1mo
  Tests + docs + release    :crit, v1d, after v1c, 1mo

  section V2 — Portable Model
  Renderer registry         :v2a, 2026-08, 1mo
  Async helper (run)        :v2b, after v2a, 1mo
  Flow sampling + global    :v2c, after v2b, 1mo
  Edge runtime verify       :v2d, after v2c, 1mo
  Generic step data         :v2e, after v2d, 1mo

  section V3 — Visual Timeline
  DevTools extension        :v3a, 2027-02, 2mo
  Timeline UI               :v3b, after v3a, 2mo
  Step filtering            :v3c, after v3b, 1mo
  Flow comparison           :v3d, after v3c, 1mo

  section V4+ — Cross-Language
  Schema registry v1        :v4a, 2027-07, 1mo
  Python port               :v4b, after v4a, 3mo
  Go port                   :v4c, after v4b, 2mo
  Rust port                 :v4d, after v4c, 2mo
  Flow Viewer CLI           :v4e, after v4d, 2mo
```

```
V1 ──────────── V2 ──────────── V3 ──────────── V4+
Developer       Portable       Visual          Cross-Language
Debugging       Data Model     Timeline        Standard
   │               │              │                │
   ▼               ▼              ▼                ▼
Console         JSON Export     DevTools        Python / Go
Flow Traces     Custom          Panel           Rust Ports
                Renderers                       Shared Schema
```

---

## V1: Execution Flow Debugger

**Theme**: "Ship tonight, feel magical"

**Scope**: Core API + Deferred Console Output + Context + Silent Mode + Browser Support

**Target Release**: Immediate

### What Ships

| Feature | Description |
|---------|-------------|
| `createFlow(name, options?)` | Named flow with trace ID, `enabled`, `tags`, `maxSteps` options |
| `flow.step(name, data?)` | Step recording with payload (no immediate output) |
| `step.success()` / `step.fail()` | Lifecycle with error normalization + guarded finalization |
| `flow.success()` / `flow.fail()` | Flow completion with atomic render + lock |
| `flow.child(name)` | Hierarchical child flows with context inheritance |
| `flow.setContext()` / `flow.getContext()` | Shared metadata propagation |
| `flow.tag(name)` / `flow.tags()` | Indexing labels for grouping/filtering |
| Silent mode | `createFlow(name, { enabled: false })` — near-zero overhead |
| Deferred rendering | Output buffered until flow completion, atomic console write |
| Error normalization | All errors normalized to `{ name, message, stack? }` |
| Lifecycle states | `state: 'running' → 'completed'` on flows and steps |
| Guarded finalization | Completed flows/steps lock; post-completion calls are silent no-ops |
| Max steps guard | `createFlow(name, { maxSteps: 1000 })` prevents memory blowups |
| Inline data snapshots | Step `data` rendered inline with safe serialization |
| Stable step ordering | Monotonically increasing `sequence` on every step |
| Safe data serializer | Circular refs, deep nesting, non-serializable types handled |
| Subscribe event tap | `subscribe(fn)` receives frozen snapshots on completion |
| Immutable render snapshot | `deepFreeze(cloneDeep())` guarantees output integrity |
| NoOp singletons | Zero-allication no-ops for disabled/guarded paths |
| Console Renderer | ANSI-colored terminal output with emoji markers + tags |
| JSON Renderer | Portable `FlowTrace` serialization with all fields |
| `NO_COLOR` Support | Respects environment convention |
| TypeScript Support | Full type definitions, strict mode |
| Dual Module | ESM + CommonJS |
| Browser Support | Same API, graceful color degradation |
| Zero Dependencies | `dependencies: {}` |

### Deliverable

```bash
npm install @better-logger/core
```

```ts
import { createFlow } from '@better-logger/core'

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

```
🚀 [flow:user-onboarding] [auth] (tid: a1b2c3d4)
  → create-user
    data: { email: "test@example.com" }
  ✓ create-user (45ms)
  → generate-ai-profile
  ✓ generate-ai-profile (410ms)
🏁 [flow:user-onboarding] success (532ms)
```

### Success Criteria

- [ ] Published to npm
- [ ] Zero dependencies
- [ ] Bundle size <10KB minified+gzipped
- [ ] Works in Node.js 18+, modern browsers
- [ ] Full TypeScript support
- [ ] 100% test coverage on public API
- [ ] README fits on one page
- [ ] Context propagation works end-to-end
- [ ] Silent mode overhead <0.05ms/op
- [ ] No output interleaving in concurrent flows
- [ ] Guarded finalization prevents double-render
- [ ] Max steps guard drops overflow silently
- [ ] Tags displayed in output header
- [ ] Inline data rendered with safe serialization when step has payload
- [ ] Step sequence numbers in JSON output
- [ ] Subscribe fires with frozen snapshot on completion
- [ ] Renderer receives immutable snapshot
- [ ] NoOp singletons return same reference (verified via identity check)

### What's Explicitly NOT in V1

- `flow.run()` async helper (V2)
- Flow sampling (V2)
- Global `setEnabled()` (V2)
- Custom renderer registration (V2)
- High-precision clock (`performance.now()`) (V2)
- Edge runtime verification (V2)
- Generic step data types (V2)
- Framework integrations

### V1 → Implementation Phases Mapping

| ROADMAP Milestone | IMPLEMENTATION Phase | Deliverable |
|-------------------|---------------------|-------------|
| Core types + adapters | Phase 0 + Phase 1 + Phase 2 | Scaffold, core types, adapters, NoOp singletons, safe serializer, subscribe |
| Console + JSON renderers | Phase 3 + Phase 4 + Phase 5 + Phase 6 | Console renderer, trace IDs, timing, child flows, JSON renderer, NO_COLOR |
| Browser + TS polish | Phase 7 + Phase 8 | Browser bundle, runtime detection, dual ESM/CJS, JSDoc, exports config |
| Tests + docs + release | Phase 9 + Phase 10 | Integration tests, README, examples, npm publish, v1.0.0 tag |

---

## V2: Portable Data Model

**Theme**: "Your core becomes a standard"

**Scope**: Pluggable renderers, async helper, sampling, global config, edge runtime support

**Target Release**: 2026-08 — 2027-01 (5 months after V1)

### What Ships

| Feature | Implementation Phase | Description |
|---------|---------------------|-------------|
| Custom Renderer Registration | V2a | `setRenderer(MyRenderer)` for custom output |
| `flow.run(name, fn)` | V2b | Async helper that auto-completes steps |
| Flow Sampling | V2c | `createFlow(name, { sample: 0.1 })` for high-frequency flows |
| Global Enable/Disable | V2c | `setEnabled(false)` for runtime toggling |
| Custom ID Generator | V2a | Override trace ID generation strategy |
| Custom Clock | V2a | `setClock({ now: () => performance.now() })` for high precision |
| Edge Runtime Support | V2d | Verified on Vercel Edge, Cloudflare Workers, Deno |
| Generic Step Data | V2e | `createFlow<UserData>('flow')` for typed payloads |
| Error Stack Traces | V2a | Optional stack inclusion in JSON output |

### V2 → Implementation Phases Mapping

| ROADMAP Feature | IMPLEMENTATION Phase | Status |
|-----------------|---------------------|--------|
| Renderer registry | V2a | Planned |
| Async helper (run) | V2b | Planned |
| Sampling + global | V2c | Planned |
| Edge verify | V2d | Planned |
| Generic data | V2e | Planned |

### Architecture Shift

```
V1:  createFlow → ConsoleRenderer (hardcoded)
V2:  createFlow → RendererRegistry → [Console, JSON, Custom]
```

### Success Criteria

- [ ] 3+ community renderers published
- [ ] Edge runtime test suite passes
- [ ] Generic types fully adopted in TS ecosystem
- [ ] `flow.run()` has zero overhead vs manual step pattern
- [ ] No breaking changes from V1

### Design Principle

V2 is about **extensibility without complexity**. The core stays simple. Extensions are opt-in, documented, and discoverable.

---

## V3: Visual Timeline

**Theme**: "See your execution, don't just read it"

**Scope**: Browser DevTools panel, execution graph visualization

**Target Release**: 2027-02 — 2027-07 (6 months after V2)

### What Ships

| Feature | Implementation Phase | Description |
|---------|---------------------|-------------|
| Browser DevTools Extension | V3a | Chrome/Firefox extension capturing flow traces |
| Visual Timeline UI | V3b | Gantt-chart-style execution view |
| Step Filtering | V3c | Show/hide steps by name, status, duration |
| Performance Hotspots | V3b | Auto-highlight slowest steps |
| Flow Comparison | V3d | Compare two trace executions side-by-side |
| Export to File | V3a | Download flow traces as JSON |

### V3 → Implementation Phases Mapping

| ROADMAP Feature | IMPLEMENTATION Phase | Status |
|-----------------|---------------------|--------|
| DevTools extension | V3a | Planned |
| Timeline UI | V3b | Planned |
| Step filtering | V3c | Planned |
| Flow comparison | V3d | Planned |

### Architecture Shift

```
V2:  Library → Console/JSON output
V3:  Library → DevTools Protocol → Browser Extension → Visual UI
```

### Mock DevTools Panel

```
┌──────────────────────────────────────────────────────────┐
│  Flow Traces                              [Clear] [Export]│
├──────────────────────────────────────────────────────────┤
│ 🚀 user-onboarding (tid: a1b2c3d4)          532ms  ✓     │
│   ├─ create-user ──────────────── 45ms      ✓           │
│   ├─ generate-ai-profile ──────── 410ms     ✓           │
│   └─ save-db ──────────────────── 77ms      ✓           │
│                                                          │
│ 🚀 ai-generation (tid: x9y8z7w6)            2.1s   ✗     │
│   ├─ prompt-build ─────────────── 12ms      ✓           │
│   ├─ openai-call ──────────────── 2050ms    ✗ timeout   │
│   └─ fallback-response ────────── 38ms      ✓           │
└──────────────────────────────────────────────────────────┘
```

### Success Criteria

- [ ] Chrome extension published
- [ ] DevTools panel captures flows from page
- [ ] Timeline renders without jank (<16ms per frame)
- [ ] 50+ concurrent flows handled
- [ ] Flow export/import works

### Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Browser extension maintenance burden | Keep extension thin; library does heavy lifting |
| Performance overhead | Sampling mode for production, full capture for dev |
| Cross-origin flow capture | Same-origin only; explicit opt-in for cross-origin |

---

## V4+: Cross-Language Standard

**Theme**: "One tracing format, every language"

**Scope**: Ports to Python, Go, Rust. Shared JSON schema. Ecosystem tooling.

**Target Release**: 2027-07 — 2028-01 (12+ months after V3)

### What Ships

| Package | Implementation Phase | Language | Status |
|---------|---------------------|----------|--------|
| `@better-logger/core` | Phase 0-10 | JavaScript/TypeScript | ✅ Maintainer |
| Schema Registry v1 | V4a | JSON Schema | Planned |
| `@better-logger/py` | V4b | Python | Planned |
| `@better-logger/go` | V4c | Go | Planned |
| `@better-logger/rs` | V4d | Rust | Planned |
| Flow Viewer CLI | V4e | Node.js | Planned |

### V4+ → Implementation Phases Mapping

| Component | IMPLEMENTATION Phase | Status |
|-----------|---------------------|--------|
| Schema registry | V4a | Planned |
| Python port | V4b | Planned |
| Go port | V4c | Planned |
| Rust port | V4d | Planned |
| Flow Viewer CLI | V4e | Planned |

### Shared Schema

All implementations emit the **same JSON structure**:

```json
{
  "version": 1,
  "flow": {
    "id": "a1b2c3d4",
    "name": "user-onboarding",
    "start": 1712102400000,
    "end": 1712102400532,
    "status": "success",
    "steps": [...]
  }
}
```

### Ecosystem Play

| Component | Purpose |
|-----------|---------|
| Schema Registry | Versioned JSON schema for all implementations |
| Flow Viewer CLI | `flowlog view trace.json` — render any language's trace |
| CI Integration | Capture flow traces in test runs, diff against baseline |
| Framework Adapters | First-party adapters for FastAPI (Python), Gin (Go), Actix (Rust) |

### Architecture Vision

```mermaid
graph LR
  JS[JS App] --> Trace[Flow Trace JSON]
  Py[Python App] --> Trace
  Go[Go App] --> Trace
  Rs[Rust App] --> Trace
  Trace --> Viewer[Flow Viewer CLI]
  Trace --> DevTools[DevTools UI]
  Trace --> CI[CI Plugin]
```

```
┌─────────────────────────────────────────────────────┐
│                  FlowLog Ecosystem                   │
│                                                      │
│  JS App ───┐                                        │
│  Python ───┤─── Flow Trace (JSON) ──▶ Flow Viewer   │
│  Go App ───┤                                        │
│  Rust ─────┘                                        │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  │
│  │ DevTools UI  │  │ CLI Viewer   │  │ CI Plugin  │  │
│  └──────────────┘  └──────────────┘  └───────────┘  │
└─────────────────────────────────────────────────────┘
```

### Success Criteria

- [ ] 3+ language implementations
- [ ] Shared schema v1.0 published
- [ ] Flow Viewer CLI works with any language's output
- [ ] 100+ GitHub stars across all repos
- [ ] Adoption by at least one framework as default tracing

---

## Anti-Roadmap (What We Will Never Build)

These items are **permanently excluded** from the product roadmap:

| Feature | Reason |
|---------|--------|
| Log aggregation / ingestion | Belongs to observability platforms |
| Transport layers (HTTP, file, syslog) | Defeats zero-config philosophy |
| Log levels (debug, info, warn, error) | Execution tracing ≠ log routing |
| Auto-instrumentation / APM | Devs should control what they trace |
| SaaS dashboard | We emit data, we don't host it |
| Team collaboration features | This is a dev tool, not a platform |
| User analytics / telemetry | Wrong problem, wrong audience |

---

## Decision Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-04-03 | JS/TS first, other languages later | Ship fast, validate demand, then port |
| 2026-04-03 | Zero dependencies permanent | Any dependency is a breaking change |
| 2026-04-03 | Console output > file output | V1 is for development, not production logs |
| 2026-04-03 | No log levels, ever | Execution flows don't need severity routing |
| 2026-04-03 | Manual step lifecycle (no async wrapping) | Devs control async, library doesn't guess |
| 2026-04-03 | Bundle size hard limit at 10KB | Forces discipline, prevents feature creep |
| 2026-04-03 | Shared JSON schema for cross-language | Enables ecosystem without centralization |
| 2026-04-03 | Deferred rendering is default | Console I/O is bottleneck; prevents async interleaving |
| 2026-04-03 | Context propagation for flows | Turns pretty logger into trace correlation system |
| 2026-04-03 | Silent mode per-flow | Production use requires zero-overhead opt-out |
| 2026-04-03 | Error normalization mandatory | Consistent output regardless of error type passed |
| 2026-04-03 | `flow.run()` deferred to V2 | Nice-to-have, not critical path; keeps V1 minimal |
| 2026-04-03 | Flow sampling deferred to V2 | V1 needs correctness; V2 needs scale |
| 2026-04-03 | Flow tags as pure metadata | Zero-cost indexing primitive; enables DevTools filtering later |
| 2026-04-03 | Explicit lifecycle states | One-way `running` → `completed` enables cheap guards, future DevTools |
| 2026-04-03 | Guarded finalization mandatory | Prevents inconsistent traces from race conditions or bugs |
| 2026-04-03 | Max steps guard in V1 | Production realism — prevents accidental memory blowups |
| 2026-04-03 | Inline data snapshots in renderer | Closes "what were the values?" gap; replaces scattered console.log |
| 2026-04-03 | Preallocated steps array | Cheap micro-optimization; reduces GC pressure for typical flows |
| 2026-04-03 | Sequence numbers on steps | Monotonic ordering enables deterministic rendering and debug |
| 2026-04-03 | Safe serializer mandatory | `safeSerialize()` prevents crashes from arbitrary user data |
| 2026-04-03 | Subscribe event tap in V1 | Zero-overhead observability hook; unlocks DevTools, testing, CLI |
| 2026-04-03 | Immutable render snapshot | `deepFreeze(cloneDeep())` guarantees renderer can't corrupt state |
| 2026-04-03 | NoOp singletons over per-call alloc | `NOOP_STEP`/`NOOP_FLOW` reused; silent mode is truly ~zero cost |

---

## Milestone Summary

| Version | Codename | Implementation Phases | Focus | Deliverable |
|---------|----------|----------------------|-------|-------------|
| V1 | `flow-debugger` | Phase 0–10 | Core API + Console | `createFlow` → `step` → `success/fail` with terminal output |
| V2 | `portable-model` | Phase V2a–V2e | Extensibility | Renderer registry, `flow.run()`, sampling, edge, generics |
| V3 | `visual-timeline` | Phase V3a–V3d | Visualization | DevTools panel, timeline UI, filtering, comparison |
| V4+ | `cross-language` | Phase V4a–V4e | Ecosystem | Python/Go/Rust ports, schema registry, CLI viewer |

---

*Document Version: 1.0 | Last Updated: 2026-04-03 | Status: Draft*
