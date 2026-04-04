# Contributing to better-logger

Thank you for your interest in contributing! This project welcomes contributions of all kinds.

## How to Contribute

### Reporting Bugs

Before creating a bug report:
- Check existing issues to avoid duplicates
- Collect information: steps to reproduce, expected vs actual behavior, environment details

When submitting a bug report:
- Use a clear, descriptive title
- Include exact error messages and stack traces
- Provide minimal reproduction code
- Specify your Node.js version and OS

### Suggesting Features

- Explain the use case clearly
- Describe how it would work
- Consider if it aligns with our "zero-config" philosophy

### Pull Requests

1. Fork the repository
2. Create a branch: `git checkout -b feat/your-feature`
3. Make your changes
4. Add/update tests
5. Run the test suite: `npm test`
6. Commit with clear messages: `feat: add your feature`
7. Push and open a PR

## Development Setup

```bash
git clone https://github.com/0xmilord/better-logger.git
cd better-logger
npm install
npm test
npm run build
```

## Coding Standards

- **Zero dependencies** — No new production dependencies
- **< 10KB bundle** — Size check runs in CI
- **100% test coverage** — All new code must be tested
- **TypeScript strict mode** — No `any` types
- **No console.log in source** — Use internal logging only when necessary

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
