---
"@better-logger/core": major
---

# V1.0.0 — The Console.log Killer

This is the first production-ready release of better-logger. After extensive development across V1-V4, we now have a complete, zero-dependency logging library with 13 framework integrations, production transports, PII redaction, async mode, and comprehensive documentation.

## 🚀 What's New

### Unified API (`better.*`)
- `better.log()` — Drop-in replacement for `console.log()` with auto-flow grouping
- `better.log.warn()` / `better.log.error()` — Severity-tagged logging
- `better.flow()` — Explicit flow creation for structured operations
- `better.setEnabled()` / `better.isEnabled()` — Global toggle
- `better.subscribe()` — Flow completion event listener
- `better.toJSON()` — Export flow as versioned JSON

### Production Features
- **File Transport** — `better.log.toFile('app.log')` — Zero dependencies
- **Stream Transport** — `better.log.toStream(stream)` — Any writable stream
- **HTTP Transport** — `better.log.toHttp(url)` — POST logs to endpoints
- **PII Redaction** — `better.log.redact(['password', 'ssn'])` — Auto-strip sensitive fields
- **Async Mode** — `better.log.async(true)` — Non-blocking buffered logging

### 13 Framework Integrations
- **Backend**: Express, Fastify, Koa, Hono (Edge), NestJS
- **Frontend**: React, Angular, Vue (2/3), Svelte
- **Full-Stack**: Next.js, SvelteKit, Astro
- **Tools**: CLI helpers, ESLint plugin, VS Code extension

### Developer Experience
- **Zero Dependencies** — Nothing to install, nothing to break
- **Bundle Size** — 3.8KB gzipped (< 10KB target)
- **TypeScript** — Full strict mode support
- **ESM + CJS** — Dual module system
- **Browser Support** — Works in all modern browsers

### Documentation
- **8-Page Site** — Home, Getting Started, API Reference, Frameworks, Transports, Migration guides
- **Migration Guides** — From console.log, Pino, and Winston
- **11 Examples** — Real-world usage patterns
- **SEO Optimized** — Meta tags, Open Graph, JSON-LD, sitemap.xml

### Quality
- **280 Tests** — 96% coverage
- **8 GitHub Actions** — CI, bundle size, pages, labels, stale, VS Code publish
- **Dynamic README** — 12 live badges showing real-time status

## 💡 Why better.log?

Unlike pino/winston which output flat JSON logs, better.log groups related calls into structured, timed, hierarchical flows automatically. The same `better.log('msg')` calls that replace `console.log` produce output showing exactly what ran, how long it took, and where it failed.

## 📦 Migrating

```bash
npm install @better-logger/core
```

Replace `console.log` → `better.log`. That's it.

See migration guides:
- From console.log: https://0xmilord.github.io/better-logger/migrate-console.html
- From Pino: https://0xmilord.github.io/better-logger/migrate-pino.html
- From Winston: https://0xmilord.github.io/better-logger/migrate-winston.html
