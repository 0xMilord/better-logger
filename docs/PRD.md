# Product Requirements Document (PRD)

## 🧠 Product Vision

**better-logger** is an **execution flow debugger** for modern applications.

> "Track what your app *did*, not what it *said*."

Current logging forces developers to narrate their code through scattered `console.log` statements that produce noise, not insight. This product transforms unstructured log noise into a **hierarchical execution narrative** with automatic timing, trace correlation, and scannable output.

---

## 1. Problem Statement

### 1.1 Current State

Developers debugging application flows face:

- **Scattered context**: `console.log` statements produce flat, timestamped noise with no structural relationship between events.
- **Manual instrumentation**: Developers manually add timestamps, calculate durations, and correlate related operations.
- **No hierarchy**: Nested or parallel operations produce logs that are impossible to mentally reconstruct into execution trees.
- **Framework lock-in**: Existing observability tools require heavy configuration, vendor SDKs, or platform-specific integrations.

### 1.2 Impact

- Increased MTTR (Mean Time To Resolution) for production issues.
- Developer time wasted reconstructing "what happened" from log fragments.
- Performance bottlenecks hidden behind unstructured log output.

---

## 2. Product Goals

| Goal | Metric | Target |
|------|--------|--------|
| Reduce debugging time | MTTR | 40% reduction vs. console.log |
| Zero configuration | Setup steps | 0 (import → use → done) |
| Developer adoption | Time to first flow | <30 seconds |
| Output clarity | Information density | At-a-glance flow comprehension |
| Runtime footprint | Bundle size | <10KB minified+gzipped |
| Cross-runtime support | Environments | Node.js 18+, Browser, Edge |

---

## 3. Core Requirements

### 3.1 Functional Requirements

| ID | Requirement | Priority | Acceptance Criteria |
|----|-------------|----------|---------------------|
| FR-001 | Create named flow | P0 | `createFlow(name)` returns flow instance with unique trace ID |
| FR-002 | Record step execution | P0 | `flow.step(name)` returns step handle with `success()` and `fail()` methods |
| FR-003 | Automatic duration tracking | P0 | Every step and flow tracks start/end time, reports duration on completion |
| FR-004 | Flow terminal states | P0 | `flow.success()` and `flow.fail(error)` mark flow complete, render output |
| FR-005 | Hierarchical child flows | P0 | `flow.child(name)` creates nested flow with visual indentation |
| FR-006 | Console output rendering | P0 | Structured, colored, emoji-enhanced output in Node.js terminal |
| FR-007 | Trace ID correlation | P1 | Every flow has unique `tid` for cross-reference |
| FR-008 | Browser compatibility | P1 | Same API works in browser (colors gracefully degrade) |
| FR-009 | JSON serialization | P1 | `toJSON(flow)` returns portable data structure |
| FR-010 | TypeScript support | P0 | Full type definitions, strict mode compatible |
| FR-011 | Context propagation | P1 | `flow.setContext()` / `flow.getContext()` for shared metadata across steps |
| FR-012 | Silent mode | P1 | `createFlow(name, { enabled: false })` disables rendering with near-zero overhead |
| FR-013 | Deferred rendering | P0 | Output buffered until `flow.success/fail()`, rendered atomically |
| FR-014 | Error normalization | P1 | All errors normalized to `{ name, message, stack? }` internally |
| FR-015 | Async boundary helper | P2 | `flow.run(name, fn)` reduces boilerplate for async steps |
| FR-016 | Flow sampling | P2 | `createFlow(name, { sample: 0.1 })` logs subset of high-frequency flows |
| FR-017 | Flow tags | P1 | `flow.tag("auth")` and `createFlow(name, { tags: ["ai"] })` for indexing/filtering |
| FR-018 | Lifecycle states | P0 | Flow and step track explicit `state: "running" | "completed"` |
| FR-019 | Guarded finalization | P0 | Completed flows/steps lock; post-completion calls are silent no-ops |
| FR-020 | Max steps guard | P2 | `createFlow(name, { maxSteps: 1000 })` prevents memory blowups |
| FR-021 | Inline data snapshots | P1 | Step `data` rendered in output when present for debug visibility |
| FR-022 | Stable step ordering | P0 | Every step gets monotonically increasing `sequence` number |
| FR-023 | Safe data serializer | P1 | `safeSerialize()` prevents crashes from circular/deep data |
| FR-024 | Subscribe event tap | P1 | `subscribe(fn)` receives frozen snapshots on flow completion |
| FR-025 | Immutable render snapshot | P0 | Renderer receives `deepFreeze(cloneDeep(flowTrace))` |
| FR-026 | NoOp singletons | P0 | `NOOP_STEP` and `NOOP_FLOW` reused for zero-allocation no-ops |

### 3.2 Non-Functional Requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-001 | Zero dependencies | `dependencies: {}` in package.json |
| NFR-002 | Bundle size | <10KB minified+gzipped |
| NFR-003 | No global state (except config) | Each flow instance owns its FlowTrace; global config via `setEnabled()` only |
| NFR-004 | No async wrappers | Devs control async flow explicitly |
| NFR-005 | ES Module + CommonJS | Dual module support |
| NFR-006 | Runtime detection | Automatic environment adaptation (Node vs Browser) |
| NFR-007 | Performance overhead | <1ms per step creation/completion; <0.05ms when `enabled: false` |
| NFR-008 | Deferred rendering | All output buffered until flow completion; atomic render prevents interleaving |
| NFR-009 | Error normalization | Any input to `step.fail()` / `flow.fail()` normalized to `{ name, message }` structure |
| NFR-010 | Lifecycle state integrity | Every flow and step has explicit `state` field (`running` → `completed`), transitions are one-way |
| NFR-011 | Guarded finalization | Post-completion calls to `success()`/`fail()` on flows or steps are silent no-ops with zero side effects |
| NFR-012 | Step overflow safety | When `maxSteps` configured, excess steps dropped silently; overflow recorded in trace metadata |
| NFR-013 | Sequence ordering | Steps ordered by monotonically increasing `sequence` field; deterministic rendering guaranteed |
| NFR-014 | Safe data serialization | `safeSerialize()` never throws; handles circular refs, deep nesting, non-serializable types |
| NFR-015 | Immutable render snapshot | Renderer receives deep-cloned, frozen `FlowTrace`; output integrity guaranteed |
| NFR-016 | Subscribe zero-overhead | No listeners = no branch taken at render time; O(1) guard check |
| NFR-017 | NoOp singleton reuse | `NOOP_STEP` and `NOOP_FLOW` singletons reused for all disabled/guarded paths; zero allocation |

---

## 4. Out of Scope (Explicit Exclusions)

The following are **explicitly excluded** from this product:

- ❌ Log levels (debug, info, warn, error)
- ❌ Transport layers (file, HTTP, Elasticsearch, Datadog, etc.)
- ❌ Log aggregation or ingestion
- ❌ Framework-specific integrations (React hooks, Next.js middleware, etc.)
- ❌ Custom theming or emoji configuration
- ❌ Auto-instrumentation / APM
- ❌ Structured query language for flows
- ❌ SaaS dashboard or hosted service

---

## 5. User Personas

### 5.1 Primary: Backend Developer (Node.js)

- Debugging server actions, API handlers, AI pipelines
- Needs: Fast flow creation, clear failure identification, timing insight
- Runtime: Node.js 18+

### 5.2 Secondary: Full-Stack Developer

- Debugging client-side operations, form submissions, fetch flows
- Needs: Same API in browser, readable output
- Runtime: Modern browsers (Chrome, Firefox, Safari, Edge)

### 5.3 Tertiary: Platform/DevOps Engineer

- Evaluating for team adoption, CI/CD integration
- Needs: Small footprint, zero config, JSON export capability
- Runtime: Any ESM-compatible environment

---

## 6. Success Metrics (Post-Launch)

| Metric | Definition | Target (30 days) |
|--------|-----------|------------------|
| npm downloads | Weekly download count | 1,000+ |
| GitHub stars | Repository stars | 200+ |
| Issue resolution | % of issues resolved within 48h | 90%+ |
| Bundle size anxiety | Complaints about size in issues | 0 |
| "Just works" feedback | Positive zero-config mentions | 10+ |

---

## 7. Competitive Landscape

```mermaid
quadrantChart
  title Debugging Tool Landscape
  x-axis "Heavy / Complex" --> "Light / Simple"
  y-axis "Ops / Monitoring" --> "Dev / debugging"
  "OpenTelemetry": [0.15, 0.20]
  "Sentry / Datadog": [0.20, 0.30]
  "pino / winston": [0.35, 0.40]
  "debug": [0.60, 0.55]
  "console.log": [0.85, 0.70]
  "better-logger": [0.90, 0.90]
```

| Tool | Differentiation | Our Advantage |
|------|----------------|---------------|
| `console.log` | Unstructured, flat, manual timing | Hierarchical, timed, correlated |
| `pino`/`winston` | Log aggregators, transport-focused | Execution tracing, not log shipping |
| OpenTelemetry | Enterprise, complex, vendor-driven | Dev-first, zero config, <10KB |
| `debug` | Namespace filtering, no structure | Execution trees, timing, narrative |
| Sentry/Datadog | SaaS, post-mortem, heavy SDK | Local-first, real-time, zero setup |

**Positioning**: We occupy the gap between `console.log` and enterprise observability. We are the **developer's first debugging tool**, not the ops team's monitoring solution.

Published under **@better-logger** org (owned by 0xmilord) as `@better-logger/core`.

---

## 8. Version Roadmap Alignment

```mermaid
graph LR
  V1[V1: Core API\nDeferred Render\nContext] --> V2[V2: Custom Renderers\nAsync Helper\nSampling]
  V2 --> V3[V3: Zero-Friction log()\nAuto-Flow Management]
  V3 --> V4[V4+: Cross-Language\nPython / Go / Rust]

  style V1 fill:#e1f5fe
  style V2 fill:#fff3e0
  style V3 fill:#f3e5f5
  style V4 fill:#e8f5e9
```

| Version | Focus | Deliverable |
|---------|-------|-------------|
| V1 (Shipped) | Core API + Deferred Render + Context | `createFlow` → `step` → `success/fail` with buffered atomic output, context propagation, silent mode |
| V2 (Shipped) | Custom Renderers + Async Helper | Pluggable output, `flow.run()` async wrapper, flow sampling, PerfClock, global enable/disable |
| V3 (This PRD) | Zero-Friction log() API | `log('message', data)` drop-in replacement, auto-flow management, implicit context, smart defaults |
| V4+ | Cross-Language Ports | Python, Go, Rust implementations with shared data model |

---

## 9. V3: Zero-Friction Logging — Product Vision

### 9.1 The Problem

V1/V2 require developers to **think in flows**. This is powerful but creates adoption friction:

```typescript
// V2 requires: flow creation → step → success → flow completion
const flow = createFlow('user-onboarding', { tags: ['auth'] })
const s1 = flow.step('create-user', { email })
await createUser(email)
s1.success()
flow.success()
```

**Reality**: Developers want to log a single message without setting up a flow.

```typescript
// What devs actually want:
log('User created', { email })
```

### 9.2 V3 Solution: Dual-API Strategy

| API | Use Case | Learning Curve |
|-----|----------|----------------|
| `log(message, data?)` | Quick messages, drop-in console.log replacement | **Zero** |
| `createFlow(name, options?)` | Complex multi-step flows, explicit control | ~5 minutes |

**Key Principle**: `log()` is the **default** API. `createFlow()` is the **power user** API.

### 9.3 V3 Usage Examples

```typescript
import { log, createFlow } from '@better-logger/core'

// === ZERO FRICTION: log() ===
log('Server started on port 3000')
log('User created', { email: 'test@example.com', id: 'abc123' })
log.warn('Slow query detected', { duration: 250, query: 'SELECT * FROM users' })
log.error('Database connection failed', new Error('timeout'))

// === POWER USER: createFlow() ===
const flow = createFlow('user-onboarding', { tags: ['auth'] })
const s1 = flow.step('create-user', { email })
await createUser(email)
s1.success()
flow.success()
```

### 9.4 How `log()` Works Behind the Scenes

```mermaid
graph TD
  A[log message, data] --> B{Active Flow?}
  B -->|No| C[Create Implicit Flow]
  B -->|Yes| D[Add Step to Active Flow]
  C --> E[Auto-Complete After 100ms Idle]
  D --> F[Reset Idle Timer]
  E --> G[Render Flow Output]
```

**Smart Behavior**:
- First `log()` call creates an implicit flow
- Subsequent `log()` calls within 100ms join the same flow as steps
- 100ms idle timeout → flow auto-completes and renders
- Each `log()` can override: `{ tags: ['x'] }`, `{ flow: 'custom-name' }`
- `log.warn()`, `log.error()` auto-tag steps with severity metadata
- Still zero dependencies, still <10KB

### 9.5 V3 Success Criteria

- [ ] `log('message')` works as drop-in console.log replacement
- [ ] Zero configuration required — import and use immediately
- [ ] Auto-flow management transparent to user
- [ ] Idle timeout configurable (default: 100ms)
- [ ] `log.warn()`, `log.error()` add severity tags automatically
- [ ] Backward compatible with V2 `createFlow()` API
- [ ] Bundle size increase < 1KB gzip
- [ ] Adoption friction: **ZERO** — same learning curve as console.log

### 9.6 Migration Path from console.log

```typescript
// BEFORE: console.log
console.log('User created:', user)
console.log('Processing payment:', { amount, currency })
console.error('Payment failed:', error)

// AFTER: better-logger (drop-in)
log('User created', user)
log('Processing payment', { amount, currency })
log.error('Payment failed', error)

// LATER: Adopt flows where valuable
const flow = createFlow('payment-flow', { tags: ['billing'] })
const step = flow.step('charge-card', { amount })
await chargeCard(amount)
step.success()
flow.success()
```

**Migration effort**: 10 minutes to replace all console.log. Hours to days to adopt flows strategically.

### 9.A Approval

| Role | Name | Status |
|------|------|--------|
| Product Owner | — | Pending |
| Engineering Lead | — | Pending |
| Architecture Review | — | Pending |

---

*Document Version: 1.1 | Last Updated: 2026-04-04 | Status: Draft*
