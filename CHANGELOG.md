# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-04-04

> **The Console.log Killer.** This is the first production-ready release of better-logger.
> After extensive development, we now have a complete, zero-dependency logging library
> with 13 framework integrations, production transports, PII redaction, async mode,
> and comprehensive documentation.

### 🚀 Major Release

Version 1.0.0 represents the culmination of V1–V4 development. All planned features
are shipped, tested, and documented.

### ✨ Added

#### Unified `better.*` API
- `better.log(message, data?)` — Drop-in replacement for `console.log()` with auto-flow grouping
- `better.log.info(message, data?)` — Info-level logging with auto-tagging
- `better.log.warn(message, data?)` — Warning logging, auto-tags flow with `[warn]`
- `better.log.error(message, error?)` — Error logging, fails flow, tags with `[error]`
- `better.flow(name, options?)` — Explicit flow creation for structured operations
- `better.setEnabled(enabled)` / `better.isEnabled()` — Global toggle
- `better.subscribe(listener)` — Flow completion event listener
- `better.toJSON(flow)` — Export flow as versioned JSON

#### Production Transports (Zero Dependencies)
- `better.log.toFile(path, options?)` — Write logs to local file (append/overwrite mode)
- `better.log.toStream(stream)` — Write logs to any writable stream
- `better.log.toHttp(url, options?)` — POST logs to HTTP endpoints with custom headers

#### Production Features
- `better.log.redact(fields)` — Auto-strip PII from log output (`[REDACTED]`)
- `better.log.async(enabled)` — Non-blocking buffered logging for high-throughput scenarios
- `better.log.flush()` — Force complete current implicit flow and flush async buffer
- `better.log.activeFlow()` — Get current implicit flow handle or null

#### Framework Integrations (13 Total)

**Backend/Server:**
- **Express** (`packages/express/`) — Middleware for auto-request logging, error handling, request IDs
- **Fastify** (`packages/fastify/`) — Plugin with request/response hooks
- **Koa** (`packages/koa/`) — Middleware with error handler
- **Hono** (`packages/hono/`) — Edge-compatible middleware for Cloudflare/Vercel
- **NestJS** (`packages/nestjs/`) — Module, interceptor, exception filter, `@InjectLogger()` decorator

**Frontend:**
- **React** (`packages/react/`) — `useComponentLogger()`, `useAsyncLogger()`, `BetterErrorBoundary`
- **Angular** (`packages/angular/`) — `BetterLoggerService`, HTTP interceptor, error handler
- **Vue** (`packages/vue/`) — `useLogger()` composable, Vue 2/3 plugin, lifecycle tracking
- **Svelte** (`packages/svelte/`) — `useLogger()`, `track()` async helper

**Full-Stack/Meta:**
- **Next.js** (`packages/nextjs/`) — Plugin for API routes, `withBetterLoggerAPI()` wrapper
- **SvelteKit** (`packages/sveltekit/`) — Server hook, `serverLogger()` for routes
- **Astro** (`packages/astro/`) — Integration for build and dev server logging

**Tools:**
- **CLI** (`packages/cli/`) — `command()`, `step()`, `progress()`, `table()`, `timer()`, `formatDuration()`
- **ESLint Plugin** (`packages/eslint-plugin/`) — Rules to enforce `better.log` usage
- **VS Code Extension** (`packages/vscode/`) — 9 code snippets for JS/TS/React/Angular

#### Documentation
- **8-Page Documentation Site** — Home, Getting Started, API Reference, Frameworks, Transports, Migration guides
- **Migration Guides** — From `console.log`, Pino, and Winston with step-by-step code comparisons
- **Performance Benchmarks** — vs `console.log`, pino, winston
- **High-Throughput Benchmarks** — 10K req/sec simulation, memory stability, concurrent flows
- **SEO Optimization** — Meta tags, Open Graph, Twitter Cards, JSON-LD structured data on all pages
- **Sitemap.xml** — For search engine indexing

#### Developer Experience
- **Dynamic README Badges** — 12 live badges showing CI status, bundle size, version, downloads, issues
- **11 Real-World Examples** — Express, background jobs, auth, e-commerce, CLI, API client, microservices, testing, data pipeline, full app, Angular
- **GitHub Actions (8 workflows)** — CI, bundle size check, GitHub Pages deploy, auto-label PRs, stale issues, VS Code publish, release

### ⚠️ Breaking Changes

#### Unified API Migration
- Old exports (`createFlow`, `subscribe`, `toJSON`, `setEnabled`) are **deprecated but still functional**
- New code should use `better.flow()`, `better.subscribe()`, `better.toJSON()`, `better.setEnabled()`
- Migration is a simple find-and-replace: `createFlow` → `better.flow`, etc.

#### Removed Internal Exports
- `ConsoleRenderer`, `NoOpRenderer`, `createSnapshot` are no longer exported from the public API
- These are internal implementation details. Use `setRenderer()` for custom renderers.

### 🐛 Fixed
- JSON double-escaping issue in `toJSON()` exports
- Flow context access bug in e-commerce example (`flow.context.total` undefined)
- Flow subscribe listener not wiring into adapter's subscriber system
- Unused imports causing lint failures in `src/log.ts`

### 📦 Package Health
- **Bundle Size**: 10.7KB raw, **3.8KB gzipped** (< 10KB target)
- **Dependencies**: 0 (confirmed)
- **Tests**: 280 passing
- **Coverage**: 96%
- **TypeScript**: Full strict mode support, 0 `any` types
- **Runtimes**: Node.js 18+, modern browsers, Edge

### 🔒 Security
- PII redaction for sensitive fields (`password`, `ssn`, `creditCard`, etc.)
- No network activity by default (only if you configure HTTP transport)
- Zero dependencies — reduced attack surface

---

## [0.9.0] — 2026-04-04

### Added
- **Angular Integration** (`packages/angular/`) — `BetterLoggerService`, HTTP interceptor, error handler, `BetterLoggerModule.forRoot()`
- **Vue Integration** (`packages/vue/`) — `useLogger()` composable, Vue 2/3 plugin, global error handler
- **Svelte Integration** (`packages/svelte/`) — `useLogger()`, `track()` async helper
- **SvelteKit Integration** (`packages/sveltekit/`) — Server hook, `serverLogger()` for routes
- **NestJS Integration** (`packages/nestjs/`) — Module, interceptor, exception filter, `@InjectLogger()` decorator
- **Koa Integration** (`packages/koa/`) — Middleware with error handler
- **Hono Integration** (`packages/hono/`) — Edge-compatible middleware
- **Astro Integration** (`packages/astro/`) — Integration for build and dev server logging
- **Angular Example** (`examples/11-angular-app.js`) — Full Angular-style integration demo

### Changed
- README framework table updated with 13 integrations and install commands
- Framework documentation page updated with visual grid and code examples for all frameworks
- Navigation updated on all documentation pages to include all migration guides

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

---

[Unreleased]: https://github.com/0xmilord/better-logger/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/0xmilord/better-logger/compare/v0.9.0...v1.0.0
[0.9.0]: https://github.com/0xmilord/better-logger/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/0xmilord/better-logger/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/0xmilord/better-logger/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/0xmilord/better-logger/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/0xmilord/better-logger/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/0xmilord/better-logger/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/0xmilord/better-logger/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/0xmilord/better-logger/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/0xmilord/better-logger/releases/tag/v0.1.0
