# Testing Strategy

> **Target: 100% coverage across all metrics — statements, branches, functions, lines.**
> No exceptions. No exclusions. No `istanbul ignore`.

---

## 1. Principles

| Principle | Enforcement |
|-----------|-------------|
| **100% coverage** | Every line, branch, function, statement executed |
| **No mock-only tests** | Real objects, real behavior, no spies unless asserting side effects |
| **Every branch both ways** | `if` tested true AND false, ternary both paths |
| **Edge cases first** | null, undefined, empty, max, min, circular, nested, concurrent |
| **Monkey testing** | Random inputs, unexpected types, abuse patterns |
| **Reliability testing** | 10,000 iterations, no crashes, no memory leaks |
| **Three test layers** | Unit → Integration → End-to-End |
| **Tests alongside code** | Every source file has a co-located test file |
| **No `any` in tests** | Type-safe tests only |
| **Deterministic** | No flaky tests, no timing dependencies (except explicit timing tests) |

---

## 2. Test Layers

### Layer 1: Unit Tests

**Scope**: Individual modules in isolation.

**Location**: `test/{layer}/{module}.test.ts`

**Rule**: Every source file in `src/` has a corresponding test file.

| Source File | Test File | Type |
|-------------|-----------|------|
| `src/core/types.ts` | `test/core/types.test.ts` | Unit |
| `src/core/index.ts` | `test/core/index.test.ts` | Unit |
| `src/adapter/id-generator.ts` | `test/adapter/id-generator.test.ts` | Unit |
| `src/adapter/clock.ts` | `test/adapter/clock.test.ts` | Unit |
| `src/adapter/error-normalizer.ts` | `test/adapter/error-normalizer.test.ts` | Unit |
| `src/adapter/safe-serializer.ts` | `test/adapter/safe-serializer.test.ts` | Unit |
| `src/adapter/noop-singletons.ts` | `test/adapter/noop-singletons.test.ts` | Unit |
| `src/adapter/step-handle.ts` | `test/adapter/step-handle.test.ts` | Unit |
| `src/adapter/flow-handle.ts` | `test/adapter/flow-handle.test.ts` | Unit |
| `src/adapter/index.ts` | `test/adapter/index.test.ts` | Unit |
| `src/renderer/types.ts` | `test/renderer/types.test.ts` | Unit |
| `src/renderer/ansi.ts` | `test/renderer/ansi.test.ts` | Unit |
| `src/renderer/snapshot.ts` | `test/renderer/snapshot.test.ts` | Unit |
| `src/renderer/console.ts` | `test/renderer/console.test.ts` | Unit |
| `src/renderer/json.ts` | `test/renderer/json.test.ts` | Unit |
| `src/renderer/noop.ts` | `test/renderer/noop.test.ts` | Unit |
| `src/env/detect.ts` | `test/env/detect.test.ts` | Unit |
| `src/index.ts` | `test/index.test.ts` | Unit |

### Layer 2: Integration Tests

**Scope**: Cross-module interactions, full flow lifecycle.

**Location**: `test/integration/`

| Test File | What It Tests |
|-----------|--------------|
| `test/integration/flow-lifecycle.test.ts` | Full flow: create → steps → complete |
| `test/integration/child-flows.test.ts` | Parent-child hierarchy, context inheritance |
| `test/integration/concurrent-flows.test.ts` | Multiple flows, no interleaving |
| `test/integration/subscribe.test.ts` | Event tap, unsubscribe, multiple listeners |
| `test/integration/silent-mode.test.ts` | NoOp path, zero overhead |
| `test/integration/error-normalization.test.ts` | All error types through full pipeline |
| `test/integration/max-steps.test.ts` | Overflow guard, meta flag |
| `test/integration/tags-context.test.ts` | Tags dedup, context merge, child inheritance |
| `test/integration/render-snapshot.test.ts` | Immutable snapshot, renderer isolation |
| `test/integration/json-renderer.test.ts` | Full toJSON, versioned schema |

### Layer 3: End-to-End Tests

**Scope**: Real-world scenarios, API surface, public imports.

**Location**: `test/e2e/`

| Test File | What It Tests |
|-----------|--------------|
| `test/e2e/public-api.test.ts` | All exports from `src/index.ts` |
| `test/e2e/esm-cjs.test.ts` | Dual module loading |
| `test/e2e/real-world-scenarios.test.ts` | User onboarding, payment, AI pipeline |
| `test/e2e/reliability.test.ts` | 10,000 iterations, no crashes |
| `test/e2e/monkey.test.ts` | Random inputs, abuse patterns |
| `test/e2e/edge-cases.test.ts` | Boundary values, extreme inputs |

---

## 3. Per-Phase Testing Requirements

### Phase 0 (Current) — Scaffold + Full Implementation

| Category | Requirement | Status |
|----------|------------|--------|
| Unit tests | Every source file tested | 🔲 |
| Integration tests | Cross-module flows | 🔲 |
| E2E tests | Public API, reliability | 🔲 |
| Coverage | 100% all metrics | 🔲 |
| Edge cases | Every branch both ways | 🔲 |
| Monkey tests | Random inputs, abuse | 🔲 |
| Reliability tests | 10K iterations | 🔲 |

### Phase 1 — Core Model (types)

| Category | Requirement |
|----------|------------|
| Unit tests | Type instantiation, serialization, all field optionality |
| Edge cases | Empty FlowTrace, minimal StepTrace, all optional fields present/absent |
| Integration | Types consumed correctly by adapter layer |

### Phase 2 — Runtime Adapter

| Sub-Phase | Tests Required |
|-----------|---------------|
| 2.1 IdGenerator + Clock | 10K uniqueness, timing accuracy, interface compliance |
| 2.2 Error normalizer | All input types (Error, string, number, null, undefined, object, symbol, function) |
| 2.3 NoOp singletons | Identity checks, all methods no-op, zero allocation |
| 2.4 StepHandle | Lifecycle transitions, idempotency, error normalization, guards |
| 2.5 FlowHandle | Full API: step/child/tag/context/success/fail, guarded finalization, maxSteps, sequence |
| 2.6 Subscribe | Register/unregister, frozen snapshot, multiple listeners, zero overhead, listener errors |

### Phase 3 — Console Renderer

| Sub-Phase | Tests Required |
|-----------|---------------|
| 3.1 Snapshot | Deep clone, deep freeze, circular safety, immutability verification |
| 3.2 ANSI | All 6 colors, NO_COLOR env, browser disable, escape code correctness |
| 3.3 ConsoleRenderer | Success/fail output, tags, inline data, duration, maxSteps warning, child indentation, atomic write, no interleaving |

### Phase 4 — Trace IDs + Timing

| Tests Required |
|---------------|
| 10K ID collision test |
| Duration accuracy (±20ms) |
| Sub-millisecond flows |
| Long duration formatting (seconds) |

### Phase 5 — Child Flows

| Tests Required |
|---------------|
| 1/2/3/10 level nesting |
| Context inheritance (parent → child, child overrides) |
| Independent lifecycles |
| Visual indentation in output |
| Disabled parent → disabled child |

### Phase 6 — JSON Renderer + NO_COLOR

| Tests Required |
|---------------|
| Schema validation (all fields) |
| Undefined omission |
| Error serialization with stack |
| Child step serialization |
| NO_COLOR disables ANSI |
| Browser always no-color |

### Phase 7+ — Browser, Polish, Release

| Tests Required |
|---------------|
| Browser bundle load |
| ESM + CJS import |
| Release dry-run |
| Post-release verification |

---

## 4. Edge Case Matrix

Every function is tested with these input categories:

| Category | Inputs |
|----------|--------|
| **Null/Undefined** | `null`, `undefined`, `void 0` |
| **Empty** | `""`, `[]`, `{}`, `0` |
| **Boundary** | `0`, `-1`, `Number.MAX_SAFE_INTEGER`, `Infinity`, `NaN` |
| **Type mismatches** | string where number expected, object where primitive expected |
| **Circular refs** | Self-reference, mutual reference, deep circular |
| **Deep nesting** | 10+ levels, exceeds maxDepth |
| **Large inputs** | 10KB string, 1000-step flow, 100-tag flow |
| **Concurrent** | 10 simultaneous flows, interleaved operations |
| **Post-completion** | All methods called after `success()`/`fail()` |
| **Double calls** | `success()` then `success()`, `fail()` then `fail()`, `success()` then `fail()` |
| **Error types** | `Error`, `TypeError`, string, number, null, undefined, object, Symbol, Function, Promise, Date, RegExp |

---

## 5. Monkey Testing Strategy

| Test | Iterations | What |
|------|-----------|------|
| `createFlow` abuse | 10,000 | Random names, random options, no crashes |
| `flow.step` abuse | 10,000 | Random names, random data payloads, no crashes |
| `safeSerialize` abuse | 10,000 | Random objects, circular, deep, mixed types, no crashes |
| `normalizeError` abuse | 10,000 | Random inputs of all types, always returns NormalizedError shape |
| Concurrent flows | 100 flows × 100 steps | No interleaving, no crashes, correct output |
| Rapid subscribe/unsubscribe | 10,000 | Register/unregister in tight loop, no leaks |
| Post-completion abuse | 1,000 flows | Call every method after completion, all silent no-ops |

---

## 6. Reliability Testing

| Metric | Test | Pass Criteria |
|--------|------|--------------|
| Memory | Create 10,000 flows, complete all, no growth | GC cleans all traces |
| No leaks | Subscribe 1,000 listeners, unsubscribe all, complete flow | `_listeners.size === 0` |
| Stability | 10,000 createFlow → step → success cycles | Zero errors, zero crashes |
| Consistency | Same flow created 100 times produces same structure | IDs differ, everything else identical |
| Thread safety | 10 concurrent flows with shared context | No race conditions, no corrupted state |

---

## 7. Coverage Enforcement

### CI Thresholds (`.github/workflows/ci.yml`)

```yaml
--coverage.threshold.functions=100
--coverage.threshold.branches=100
--coverage.threshold.lines=100
--coverage.threshold.statements=100
```

### Local Development

```bash
npm run test          # runs with 100% threshold
npm run test:watch    # watch mode, no threshold enforcement
```

### No Exclusions

- No `/* istanbul ignore */` comments
- No `coverage.exclude` in vitest config
- No `// @ts-ignore` in test files
- No `any` casts to bypass type safety

---

## 8. Test Quality Rules

| Rule | Enforcement |
|------|-------------|
| No empty test blocks | ESLint rule |
| Every test has assertions | Manual review |
| Tests are deterministic | No `setTimeout` in assertions (except timing tests) |
| Tests are isolated | No shared state between tests |
| Tests are fast | No test > 100ms (except reliability tests) |
| Test names are descriptive | `describe('should handle X when Y')` |
| One assertion per test (preferred) | Group only for related checks |

---

*Document Version: 1.0 | Last Updated: 2026-04-03 | Status: Active*
