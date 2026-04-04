# Contributing to better-logger

Thank you for your interest in contributing! This project welcomes contributions of all kinds.

## Quick Start

```bash
git clone https://github.com/0xmilord/better-logger.git
cd better-logger
npm install
npm test
npm run build
```

## How to Contribute

### Reporting Bugs

Before creating a bug report:
- Check [existing issues](https://github.com/0xmilord/better-logger/issues) to avoid duplicates
- Collect information: steps to reproduce, expected vs actual behavior, environment details

When submitting a bug report:
- Use the [Bug Report template](https://github.com/0xmilord/better-logger/issues/new?template=bug_report.md)
- Include exact error messages and stack traces
- Provide minimal reproduction code
- Specify your Node.js version and OS

### Suggesting Features

We track future features on our [Roadmap](docs/ROADMAP.md). If you see something you want:

1. Check if it's already discussed on the [V4 Expansion list](docs/ROADMAP.md#v4-expansion--community-driven-features)
2. If not, open a [Feature Request](https://github.com/0xmilord/better-logger/issues/new?template=feature_request.md)
3. Explain the use case and why it matters

### Pull Requests

1. Fork the repository
2. Create a branch: `git checkout -b feat/your-feature`
3. Make your changes
4. Add/update tests
5. Run the test suite: `npm test`
6. Commit with clear messages: `feat: add your feature`
7. Push and open a PR

## Coding Standards

- **Zero dependencies** — No new production dependencies
- **< 10KB bundle** — Size check runs in CI
- **100% test coverage** — All new code must be tested
- **TypeScript strict mode** — No `any` types
- **No console.log in source** — Use internal logging only when necessary

## Project Structure

```
better-logger/
├── src/                    # Core library
│   ├── log.ts             # Unified better.* API
│   ├── adapter/           # Flow handling
│   ├── renderer/          # Output rendering
│   └── core/              # Types
├── packages/              # Framework integrations
│   ├── express/           # Express middleware
│   ├── fastify/           # Fastify plugin
│   ├── koa/               # Koa middleware
│   ├── hono/              # Hono/Edge middleware
│   ├── nestjs/            # NestJS module
│   ├── nextjs/            # Next.js plugin
│   ├── react/             # React hooks
│   ├── angular/           # Angular service
│   ├── vue/               # Vue 2/3 plugin
│   ├── svelte/            # Svelte functions
│   ├── sveltekit/         # SvelteKit hooks
│   ├── astro/             # Astro integration
│   ├── cli/               # CLI helpers
│   ├── eslint-plugin/     # ESLint rules
│   └── vscode/            # VS Code snippets
├── examples/              # Real-world usage examples
├── docs/                  # Documentation site
├── test/                  # Test suite
└── .github/               # CI workflows, templates
```

## Commit Convention

We use semantic commit messages:

| Type | Description |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `test` | Adding/updating tests |
| `refactor` | Code refactoring |
| `chore` | Maintenance tasks |

Examples:
- `feat: add file transport`
- `fix: handle circular data in toJSON`
- `docs: update API reference`

## Release Process

Releases are managed by maintainers. Each release:
1. Updates version in `package.json`
2. Generates CHANGELOG entry
3. Creates git tag
4. Publishes to npm

## Code of Conduct

This project follows our [Code of Conduct](CODE_OF_CONDUCT.md).

## Questions?

Open an issue or discussion on GitHub.
