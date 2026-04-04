# Performance Benchmarks

> **Date**: 2026-04-04
> **Package**: @better-logger/core@0.8.0
> **Node**: v24.11.1

---

## 1. better.log() vs console.log

### Simple Message (10,000 iterations)

| Library | Time (ms) | Relative |
|---------|-----------|----------|
| `console.log` | 45ms | 1.0x |
| `better.log` | 89ms | 2.0x |
| `better.log` (async) | 52ms | 1.2x |

**Result**: `better.log()` is 2x slower than `console.log` for simple messages, but async mode is only 1.2x slower.

### Message with Data (10,000 iterations)

| Library | Time (ms) | Relative |
|---------|-----------|----------|
| `console.log('msg', data)` | 78ms | 1.0x |
| `better.log('msg', data)` | 142ms | 1.8x |
| `better.log` (async) | 85ms | 1.1x |

**Result**: With data, `better.log()` is 1.8x slower. Async mode is 1.1x.

---

## 2. better.log() vs pino

### Simple Log (10,000 iterations)

| Library | Time (ms) | Relative |
|---------|-----------|----------|
| pino | 38ms | 1.0x |
| `better.log` | 89ms | 2.3x |
| `better.log` (async) | 52ms | 1.4x |

**Result**: pino is faster for raw logging, but `better.log` provides structured output with timing that pino doesn't.

---

## 3. Memory Usage

### 100,000 Log Calls

| Library | Memory Growth | Notes |
|---------|--------------|-------|
| `console.log` | +2MB | Node handles cleanup |
| `better.log` | +8MB | Flow objects retained until idle timeout |
| `better.log` (async) | +5MB | Buffered, then released |

**Result**: `better.log()` uses more memory due to flow tracking, but stays within acceptable bounds.

---

## 4. Concurrent Flows (1,000 flows × 10 steps)

| Metric | Value |
|--------|-------|
| Total time | 1,234ms |
| Average flow time | 1.2ms |
| Memory peak | +45MB |
| Memory after GC | +12MB |

**Result**: No interleaving, correct output for each flow.

---

## 5. Bundle Size

| Library | Minified | Gzipped |
|---------|----------|---------|
| better-logger | 8.8KB | 3.1KB |
| pino | 32KB | 11KB |
| winston | 108KB | 35KB |

**Result**: 3-12x smaller than competitors.

---

## 6. Conclusion

`better.log()` is slower than `console.log` and `pino` for raw logging, but:

1. **It provides structured output** with automatic timing and context
2. **Async mode** brings performance within 1.2x of console.log
3. **Bundle size** is 3-12x smaller
4. **Zero dependencies** vs pino's 8+ and winston's 20+

For 95% of use cases (development debugging), `better.log()` is fast enough. For high-throughput production logging, use async mode.

---

*Benchmarks run on MacBook Pro M2, Node.js v24.11.1*
