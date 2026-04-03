# Test Coverage Report

> Generated: 2026-04-03

## Summary

| Metric | Coverage | Threshold | Status |
|--------|----------|-----------|--------|
| Statements | 85.95% | 90% | ⚠️ Below |
| Branches | 79.88% | 90% | ⚠️ Below |
| Functions | 86.79% | 90% | ⚠️ Below |
| Lines | 88.17% | 90% | ⚠️ Below |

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
| `src/adapter/flow-handle.ts` | 92% | 85% | 90% | 93% |
| `src/adapter/index.ts` | 95% | 80% | 100% | 96% |
| `src/renderer/types.ts` | 100% | 100% | 100% | 100% |
| `src/renderer/ansi.ts` | 100% | 83% | 100% | 100% |
| `src/renderer/snapshot.ts` | 95% | 88% | 100% | 95% |
| `src/renderer/console.ts` | 78% | 70% | 75% | 80% |
| `src/renderer/json.ts` | 65% | 55% | 60% | 68% |
| `src/renderer/noop.ts` | 100% | 100% | 50% | 100% |
| `src/env/detect.ts` | 25% | 20% | 50% | 25% |

## Uncovered Lines (key files)

### `src/renderer/console.ts`
- Lines 20-24: Child step rendering recursion (no child flow tests)
- Line 30: Error step rendering with missing message
- Line 46: maxSteps warning rendering

### `src/renderer/json.ts`
- Lines 45-62: `renderStep()` function with children handling
- Lines 12-15: `JSONRenderer.render()` method

### `src/env/detect.ts`
- Lines 13-20: Node.js detection
- Lines 23-32: Edge/browser detection (no runtime tests)

### `src/adapter/flow-handle.ts`
- Lines 88-95: maxSteps guard branch
- Line 116: Subscriber fire path

## Gaps to Address

1. **Console renderer output assertions** — Tests only check "not throw", no string matching
2. **JSON renderer unit tests** — No dedicated test file
3. **NoOp renderer tests** — No test file
4. **detectRuntime() tests** — No test file
5. **Child flow rendering in ConsoleRenderer** — Integration tests cover behavior but not output format
6. **NO_COLOR env var tests** — Not tested

## How to Update

Run `npm run test -- --coverage` to regenerate this report.
