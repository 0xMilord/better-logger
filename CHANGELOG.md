# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.8.0] — 2026-04-04

### Added
- Unified `better.*` API with ≤ 5 core functions
- File transport: `better.log.toFile()`
- Stream transport: `better.log.toStream()`
- HTTP transport: `better.log.toHttp()`
- PII redaction: `better.log.redact()`
- Async logging: `better.log.async()`
- Browser testing with jsdom
- Express middleware package
- Fastify plugin package
- Next.js plugin package
- React hooks package
- CLI helpers package
- ESLint plugin
- VS Code extension with snippets
- Migration guides from pino and winston
- High-throughput benchmarks documentation

### Changed
- Simplified API: `better.log()`, `better.flow()`, `better.setEnabled()`, `better.subscribe()`, `better.toJSON()`
- Old exports marked as deprecated (still work)
- README rewritten with "console.log is broken" messaging

### Fixed
- JSON double-escaping issue in exports
- Flow context access bug in e-commerce example

---

## [0.7.0] — 2026-04-04

### Added
- `better.log.warn()` severity method
- `better.log.error()` severity method
- Auto-flow management with 100ms idle timeout
- `better.flow()` for explicit flows
- Flow context propagation
- Automatic timing for every operation

### Changed
- Rebranded from `log` to `better`
- Severity tags auto-applied to flows

---

## [0.6.0] — 2026-04-04

### Added
- 10 comprehensive real-world examples
- Performance benchmarks documentation
- Browser/runtime detection tests
- Cross-cutting integration tests

### Changed
- All examples updated to use `better.log()` API
- README updated with comparison tables

---

## [0.5.0] — 2026-04-04

### Added
- `better.log()` API — drop-in console.log replacement
- Auto-flow grouping for rapid calls
- Severity methods: `info()`, `warn()`, `error()`
- Configuration: `setIdleTimeout()`, `setFlowName()`, `setDefaultTags()`

### Changed
- Core API simplified to ≤ 5 functions
- Backward compatibility maintained with deprecation warnings

---

## [0.4.0] — 2026-04-04

### Added
- Dogfooding test report
- Real-world example scenarios

### Fixed
- E-commerce order processing bug (`flow.context.total` undefined)

---

## [0.3.0] — 2026-04-04

### Added
- Rebrand to `better` from `log`
- `better.flow()` for explicit flows
- `better.log.warn()`, `better.log.error()`
- Cross-cutting integration tests

---

## [0.2.0] — 2026-04-04

### Added
- Renderer registry (`setRenderer()`, `getRenderer()`)
- `flow.run()` async helper
- Flow sampling (`{ sample: 0.1 }`)
- Global enable/disable (`setEnabled()`)
- PerfClock with auto-detection
- Custom ID generator override
- Custom clock override
- Generic step data types

---

## [0.1.0] — 2026-04-03

### Added
- Initial release
- `createFlow()` with options
- `flow.step()`, `step.success()`, `step.fail()`
- `flow.child()` with context inheritance
- `flow.setContext()`, `flow.getContext()`
- `flow.tag()`, `flow.tags()`
- `flow.success()`, `flow.fail()`
- Console renderer with ANSI colors
- JSON renderer with versioned schema
- NoOp renderer
- Safe serialization (circular refs, depth, truncation)
- Error normalization
- Deferred atomic rendering
- Immutable render snapshots
- Subscribe event tap
- NoOp singletons (NOOP_FLOW, NOOP_STEP)
- Flow sampling guard (maxSteps)
- Guarded finalization
- Lifecycle states
- Sequence numbers
- Silent mode
- Zero dependencies
- TypeScript strict mode support
- ESM + CJS dual module
- Browser compatibility
- NO_COLOR support
- 136 tests, 100% coverage
