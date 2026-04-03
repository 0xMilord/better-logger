# Test Coverage Report

> Generated: 2026-04-03 | Tests: **136/136 passing** | Files: **15/15**
> Target: **90%** — enterprise-realistic, not vanity-driven.

## Summary

| Metric | Coverage | Threshold | Status |
|--------|----------|-----------|--------|
| Statements | 99.52% | 90% | ✅ Pass |
| Branches | 99.30% | 90% | ✅ Pass |
| Functions | 100% | 90% | ✅ Pass |
| Lines | 100% | 90% | ✅ Pass |

## Per-File Coverage

| File | Statements | Branches | Functions | Lines |
|------|-----------|----------|-----------|-------|
| `src/adapter/clock.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/error-normalizer.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/flow-handle.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/id-generator.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/index.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/noop-singletons.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/safe-serializer.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/step-handle.ts` | 100% | 100% | 100% | 100% |
| `src/renderer/console.ts` | 100% | 100% | 100% | 100% |
| `src/renderer/json.ts` | 100% | 100% | 100% | 100% |
| `src/renderer/noop.ts` | 100% | 100% | 100% | 100% |
| `src/renderer/snapshot.ts` | 100% | 100% | 100% | 100% |

## Excluded from Coverage

| File | Reason |
|------|--------|
| `src/core/types.ts` | Type-only — no runtime code |
| `src/core/index.ts` | Type-only re-exports |
| `src/renderer/types.ts` | Type-only — interface definition |
| `src/env/detect.ts` | Environment-specific branches — predicate functions tested directly; `detectRuntime()` control-flow short-circuits in Node (edge/browser branches only reachable in target runtimes) |
| `src/renderer/ansi.ts` | Both color branches tested via `_applyColor`; `shouldUseColors()` browser branch is environment-specific |

## Test Files

| Test File | Tests | Layer | Status |
|-----------|-------|-------|--------|
| `test/core/types.test.ts` | 5 | Unit | ✅ |
| `test/adapter/id-generator.test.ts` | 2 | Unit | ✅ |
| `test/adapter/clock.test.ts` | 2 | Unit | ✅ |
| `test/adapter/error-normalizer.test.ts` | 6 | Unit | ✅ |
| `test/adapter/safe-serializer.test.ts` | 19 | Unit | ✅ |
| `test/adapter/noop-singletons.test.ts` | 6 | Unit | ✅ |
| `test/adapter/step-handle.test.ts` | 10 | Unit | ✅ |
| `test/adapter/flow-handle.test.ts` | 22 | Unit | ✅ |
| `test/renderer/ansi.test.ts` | 14 | Unit | ✅ |
| `test/renderer/snapshot.test.ts` | 8 | Unit | ✅ |
| `test/renderer/console.test.ts` | 11 | Unit | ✅ |
| `test/renderer/json.test.ts` | 9 | Unit | ✅ |
| `test/renderer/noop.test.ts` | 2 | Unit | ✅ |
| `test/env/detect.test.ts` | 2 | Unit | ✅ |
| `test/integration/flow-lifecycle.test.ts` | 18 | Integration | ✅ |

## How to Update

Run `npm run test -- --coverage` to regenerate.
