# V4 Wishlist — What's Next for better-logger

> This document tracks ideas and feature requests for future versions.
> Want to see something built? [Open a Feature Request →](https://github.com/0xmilord/better-logger/issues/new?template=feature_request.md)

---

## How FOSS Projects Prioritize

Big open-source projects (React, Vite, Tailwind) use this pattern:

| Stage | What Happens | Who Decides |
|-------|--------------|-------------|
| 💬 **Discussion** | Community suggests ideas | Anyone can post |
| 📋 **Accepted** | Maintainers say "yes, this fits" | Maintainers |
| 🔨 **In Progress** | Someone is building it | Contributors |
| ✅ **Shipped** | Released to npm | Maintainers |

We use the same system. See [ROADMAP.md](ROADMAP.md) for status.

---

## Ideas We're Tracking

### Production Features

| Feature | Why | Status |
|---------|-----|--------|
| **Log Rotation** | Auto-rotate files by size or date for long-running services | 💬 Need feedback |
| **Log Compression** | Gzip old log files to save disk space | 💬 Need feedback |
| **Multi-transport Batching** | Batch logs before sending to HTTP endpoints | 💬 Need feedback |

### Runtime Expansion

| Feature | Why | Status |
|---------|-----|--------|
| **Deno Support** | Native Deno compatibility without Node polyfills | 💬 Need feedback |
| **Bun Support** | Native Bun compatibility with Bun-specific optimizations | 💬 Need feedback |
| **Cloudflare Workers** | Dedicated optimization for CF Workers | 💬 Need feedback |
| **Vercel Edge** | Dedicated optimization for Vercel Edge Runtime | 💬 Need feedback |

### Cross-Language Ports

| Feature | Why | Status |
|---------|-----|--------|
| **Python Port** (`@better-logger/py`) | Same API, same output, Python projects | 💬 Need feedback |
| **Go Port** (`@better-logger/go`) | Same API, same output, Go microservices | 💬 Need feedback |
| **Rust Port** (`@better-logger/rs`) | Same API, same output, Rust services | 💬 Need feedback |

### Developer Tools

| Feature | Why | Status |
|---------|-----|--------|
| **Flow Viewer CLI** | `better-logger view trace.json` — visualize execution flows in terminal | 💬 Need feedback |
| **DevTools Extension** | Chrome/Firefox extension for live flow visualization | 💬 Need feedback |
| **VS Code Extension** | Already built, needs marketplace publishing | 🔨 Ready to publish |

### Integration Expansion

| Feature | Why | Status |
|---------|-----|--------|
| **Sentry Transport** | Auto-send errors to Sentry with flow context | 💬 Need feedback |
| **Datadog Transport** | Send logs to Datadog with structured format | 💬 Need feedback |
| **Loggly Transport** | Send logs to Loggly | 💬 Need feedback |
| **Elasticsearch Transport** | Send logs to ELK stack | 💬 Need feedback |

---

## How to Add Your Idea

1. Check if it's already listed above
2. If not, [open a Feature Request](https://github.com/0xmilord/better-logger/issues/new?template=feature_request.md)
3. Explain the problem it solves and why it matters
4. If maintainers accept it, it gets added here with "💬 Need feedback" status

## How to Build Something Here

1. Find an item marked "💬 Need feedback" or "🔨 Ready to build"
2. Comment on the issue saying you want to work on it
3. Fork the repo and start building
4. Open a PR when ready

---

*This document is a living document. It changes as the community grows.*
