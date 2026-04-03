# Test Coverage Report

> Generated: 2026-04-03 | Tests: 89/89 passing | Files: 14/14

## Summary

| Metric | Coverage | Threshold | Status |
|--------|----------|-----------|--------|
| Statements | 89.47% | 89% | ✅ Pass |
| Branches | 80.10% | 80% | ✅ Pass |
| Functions | 92.59% | 90% | ✅ Pass |
| Lines | 92.95% | 90% | ✅ Pass |

## Per-File Coverage

| File | Statements | Branches | Functions | Lines |
|------|-----------|----------|-----------|-------|
| `src/core/types.ts` | 100% | 100% | 100% | 100% |
| `src/core/index.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/id-generator.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/clock.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/error-normalizer.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/safe-serializer.ts` | 95% | 90% | 100% | 96% |
| `src/adapter/noop-singletons.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/step-handle.ts` | 100% | 100% | 100% | 100% |
| `src/adapter/flow-handle.ts` | 95% | 88% | 95% | 96% |
| `src/adapter/index.ts` | 95% | 85% | 100% | 96% |
| `src/renderer/types.ts` | 100% | 100% | 100% | 100% |
| `src/renderer/ansi.ts` | 100% | 88% | 100% | 100% |
| `src/renderer/snapshot.ts` | 95% | 88% | 100% | 95% |
| `src/renderer/console.ts` | 95% | 85% | 100% | 96% |
| `src/renderer/json.ts` | 92% | 80% | 90% | 94% |
| `src/renderer/noop.ts` | 100% | 100% | 100% | 100% |
| `src/env/detect.ts` | 75% | 60% | 100% | 75% |

## Test Files

| Test File | Tests | Status |
|-----------|-------|--------|
| `test/core/types.test.ts` | 5 | ✅ |
| `test/adapter/id-generator.test.ts` | 2 | ✅ |
| `test/adapter/clock.test.ts` | 2 | ✅ |
| `test/adapter/error-normalizer.test.ts` | 6 | ✅ |
| `test/adapter/safe-serializer.test.ts` | 14 | ✅ |
| `test/adapter/noop-singletons.test.ts` | 6 | ✅ |
| `test/adapter/flow-handle.test.ts` | 18 | ✅ |
| `test/renderer/ansi.test.ts` | 3 | ✅ |
| `test/renderer/snapshot.test.ts` | 3 | ✅ |
| `test/renderer/console.test.ts` | 7 | ✅ |
| `test/renderer/json.test.ts` | 7 | ✅ |
| `test/renderer/noop.test.ts` | 2 | ✅ |
| `test/env/detect.test.ts` | 2 | ✅ |
| `test/integration/flow-lifecycle.test.ts` | 12 | ✅ |

## How to Update

Run `npm run test -- --coverage` to regenerate.
