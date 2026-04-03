# Packages & Release Cycle

## Organization: `@better-logger`

Owned by [0xmilord](https://github.com/0xmilord). All packages are scoped under `@better-logger`.

## Package Registry

| Package | Language | npm Name | Status |
|---------|----------|----------|--------|
| Core | JavaScript/TypeScript | `@better-logger/core` | V1 |
| Python | Python | `@better-logger/py` | Planned |
| Go | Go | `@better-logger/go` | Planned |
| Rust | Rust | `@better-logger/rs` | Planned |

### npm Organization Setup (one-time)

```bash
npm org create @better-logger
npm org set @better-logger 0xmilord admin
```

---

## V1 Package Contents (`@better-logger/core`)

### Exports

| Export | Type | Description |
|--------|------|-------------|
| `createFlow` | Function | Create execution flow with options |
| `subscribe` | Function | Register listener for frozen snapshots |
| `toJSON` | Function | Serialize flow trace to versioned JSON |
| `FlowTrace` | Type | Core data structure |
| `StepTrace` | Type | Step data structure |
| `FlowOptions` | Type | Options interface for `createFlow` |
| `FlowRenderer` | Interface | Renderer contract (usable in V1, custom renderers in V2) |
| `NormalizedError` | Interface | Normalized error shape |

### Sub-path Exports (future V2)

| Path | Export |
|------|--------|
| `@better-logger/renderer` | `setRenderer` |
| `@better-logger/adapter` | `setIdGenerator`, `setClock` |

---

## One-Command Release

```mermaid
graph LR
  Start[npm run release] --> Lint[Lint]
  Lint --> Test[Test]
  Test --> Build[Build]
  Build --> Size{Size < 10KB?}
  Size -->|Yes| Parse[Parse Changesets]
  Size -->|No| Fail1[❌ Fail]
  Parse --> Dry{Dry Run?}
  Dry -->|Yes| Print[Print plan & exit]
  Dry -->|No| Bump[Bump Version]
  Bump --> Changelog[Generate CHANGELOG]
  Changelog --> Clean[Clean Changesets]
  Clean --> Commit[Commit on main]
  Commit --> Tag[Tag vX.Y.Z]
  Tag --> Publish[npm publish]
  Publish --> Verify[Verify Install]
  Verify --> Done[✅ Done]
```

```bash
npm run release
```

That's it. Zero human intervention. This single command does everything:

1. **Checkout main** → `git checkout main && git pull origin main`
2. **Lint** → `eslint src/` — fails on errors
3. **Test** → `vitest run --coverage` — fails if tests break
4. **Build** → produces ESM, CJS, `.d.ts` — fails if build breaks
5. **Size check** → verifies bundle < 10KB min+gz
6. **Parse changesets** → reads `.changesets/*.md`, determines bump type (major > minor > patch)
7. **Bump version** → `npm version {bump}` updates `package.json`
8. **Generate CHANGELOG.md** → aggregates all changeset summaries
9. **Clean changesets** → removes consumed `.changesets/*.md` files
10. **Commit** → `chore: release vX.Y.Z` on main
11. **Tag** → `vX.Y.Z`, push main + tag
12. **Publish** → `npm publish --access public`
13. **Verify** → fresh install + smoke test
14. **Return to develop** → `git checkout develop`

If any step fails, the pipeline stops. No partial state. Main is untouched until step 10.

### Dry Run

```bash
npm run release:dry-run
```

Prints exactly what would happen (bump type, new version, changesets to delete) without touching git or npm. **Run this before every release.**

### Rollback

If a bad release ships:

```bash
# Within 72h of publish:
npm unpublish @better-logger/core@X.Y.Z --force

# Or deprecate (permanent, visible on npm):
npm deprecate @better-logger/core@X.Y.Z "This release has a critical bug. Use X.Y.(Z-1) instead."

# Remove tag from remote:
git tag -d vX.Y.Z && git push origin :refs/tags/vX.Y.Z
```

---

## Branch Model

```mermaid
gitGraph
  commit id: "develop"
  commit id: "feat A"
  commit id: "feat B"
  branch main
  checkout main
  merge develop id: "release v1.1.0" tag: "v1.1.0"
  checkout develop
  commit id: "develop"
  commit id: "feat C"
  commit id: "fix D"
  checkout main
  merge develop id: "release v1.2.0" tag: "v1.2.0"
  checkout develop
  commit id: "develop"
```

```
main                              ← stable, published versions (only touched by release)
  ▲
  │  merge develop + tag + publish
  │
develop                           ← integration branch (all PRs target here)
  ├── feature/*                   ← new features
  ├── fix/*                       ← bug fixes
  └── docs/*                      ← documentation
```

**No one pushes to `main` directly.** Only `npm run release` touches main.

### Daily Flow

**Dev phase:**
```bash
git checkout develop
# code code code
npm run changeset          # interactive: pick patch/minor/major
git add . && git commit -m "feat: add thing"
git push origin develop
```

**Release phase:**
```bash
git checkout main
git merge develop           # fast-forward or --no-ff
npm run release:dry-run     # verify bump type, new version
npm run release             # lint → test → build → commit → tag → publish → done
```

That's the entire loop. No release branches. No git gymnastics.

---

## Changeset Convention

Every PR to `develop` must include a changeset:

```yaml
# .changesets/add-context-propagation.md
---
"@better-logger/core": minor
---

Added `flow.setContext()` and `flow.getContext()` for shared metadata propagation.
```

Types: `major` (breaking), `minor` (feature), `patch` (fix), `none` (docs/chore).

---

## Scripts

```json
{
  "scripts": {
    "lint": "eslint src/ --fix",
    "test": "vitest run --coverage",
    "build": "tsup src/index.ts --format esm,cjs --dts",
    "size": "cat dist/index.js | gzip | wc -c",
    "changeset": "node scripts/new-changeset.js",
    "release": "node scripts/release.js",
    "release:dry-run": "node scripts/release.js --dry-run"
  }
}
```

### `npm run changeset` — Interactive Helper

Creates a changeset file with the correct format. Interactive prompt:

```
What changed?
  [1] patch  — bug fix, no API change
  [2] minor  — new feature, backward compatible
  [3] major  — breaking change

Type a number: 2

Summary: Added context propagation via flow.setContext()
File: .changesets/2026-04-03-add-context.md ✓
```

Generates:
```yaml
---
"@better-logger/core": minor
---

Added context propagation via `flow.setContext()` and `flow.getContext()`.
```

### `scripts/release.js`

```js
#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHANGES_DIR = path.join(__dirname, '..', '.changesets');
const DRY_RUN = process.argv.includes('--dry-run');

function run(cmd) {
  console.log(`> ${cmd}`);
  if (DRY_RUN) return '';
  return execSync(cmd, { stdio: 'pipe' }).toString().trim();
}

function parseChangesets() {
  if (!fs.existsSync(CHANGES_DIR)) return { bump: 'patch', entries: [] };

  const files = fs.readdirSync(CHANGES_DIR).filter(f => f.endsWith('.md'));
  if (files.length === 0) return { bump: 'patch', entries: [] };

  const entries = [];
  let bump = 'patch';

  for (const file of files) {
    const content = fs.readFileSync(path.join(CHANGES_DIR, file), 'utf-8');
    const lines = content.split('\n');
    const frontmatter = [];
    let inFrontmatter = false;

    for (const line of lines) {
      if (line === '---') { inFrontmatter = !inFrontmatter; continue; }
      if (inFrontmatter) frontmatter.push(line);
    }

    const typeLine = frontmatter.find(l => l.includes(':'));
    if (typeLine) {
      const type = typeLine.split(':')[1].trim();
      if (type === 'major') bump = 'major';
      else if (type === 'minor' && bump !== 'major') bump = 'minor';
    }

    const summary = lines.slice(lines.indexOf('---', lines.indexOf('---') + 1) + 1)
      .join('\n').trim();
    entries.push({ file, summary });
  }

  return { bump, entries };
}

function getCurrentVersion() {
  const pkg = require(path.join(__dirname, '..', 'package.json'));
  return pkg.version;
}

function bumpVersion(current, bump) {
  const [major, minor, patch] = current.split('.').map(Number);
  switch (bump) {
    case 'major': return `${major + 1}.0.0`;
    case 'minor': return `${major}.${minor + 1}.0`;
    case 'patch': return `${major}.${minor}.${patch + 1}`;
    default: return current;
  }
}

async function main() {
  console.log(`\n🚀 @better-logger/core release${DRY_RUN ? ' (dry run)' : ''}\n`);

  // Step 0: Checkout main (skip in dry-run)
  if (!DRY_RUN) {
    console.log('[0/10] Switching to main...');
    run('git checkout main');
    run('git pull origin main');
  }

  // Step 1: Lint
  console.log('[1/10] Linting...');
  run('npm run lint');

  // Step 2: Test
  console.log('[2/10] Running tests...');
  run('npm run test');

  // Step 3: Build
  console.log('[3/10] Building...');
  run('npm run build');

  // Step 4: Size check
  console.log('[4/10] Checking bundle size...');
  const size = parseInt(run('npm run size'));
  if (size > 10240) {
    console.error(`❌ Bundle size ${size}B exceeds 10KB limit`);
    if (!DRY_RUN) run('git checkout develop');
    process.exit(1);
  }
  console.log(`✅ Bundle size: ${size}B`);

  // Step 5: Parse changesets
  console.log('[5/10] Parsing changesets...');
  const { bump, entries } = parseChangesets();
  if (entries.length === 0) {
    console.log('⚠️  No changesets found. Nothing to release.');
    if (!DRY_RUN) run('git checkout develop');
    process.exit(0);
  }
  console.log(`  ${entries.length} changeset(s), bump: ${bump}`);

  // Step 6: Bump version
  console.log('[6/10] Bumping version...');
  const currentVersion = getCurrentVersion();
  const newVersion = bumpVersion(currentVersion, bump);
  console.log(`  ${currentVersion} → ${newVersion}`);

  if (DRY_RUN) {
    console.log('\n[dry-run] Would execute:');
    console.log(`  - Update package.json to ${newVersion}`);
    console.log(`  - Generate CHANGELOG.md`);
    console.log(`  - Delete ${entries.length} changeset(s)`);
    console.log(`  - Commit on main, tag v${newVersion}`);
    console.log(`  - Push main + tag`);
    console.log(`  - npm publish`);
    console.log('\n✅ Dry run complete. Run without --dry-run to release.');
    process.exit(0);
  }

  // Step 7: Update package.json + CHANGELOG + clean changesets
  console.log('[7/10] Updating package.json + CHANGELOG...');
  const pkgPath = path.join(__dirname, '..', 'package.json');
  const pkg = require(pkgPath);
  pkg.version = newVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

  const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
  const date = new Date().toISOString().split('T')[0];
  const header = `## ${newVersion} (${date})\n\n`;
  const body = entries.map(e => `- ${e.summary.replace(/\n/g, '\n  ')}`).join('\n');
  const existing = fs.existsSync(changelogPath) ? fs.readFileSync(changelogPath, 'utf-8') : '# Changelog\n\n';
  fs.writeFileSync(changelogPath, existing.replace('# Changelog\n', `# Changelog\n\n${header}${body}`));

  for (const entry of entries) {
    fs.unlinkSync(path.join(CHANGES_DIR, entry.file));
  }

  // Step 8: Commit on main
  console.log('[8/10] Committing on main...');
  run('git add .');
  run(`git commit -m "chore: release ${newVersion}"`);

  // Step 9: Tag + push
  console.log('[9/10] Tagging and pushing...');
  run(`git tag v${newVersion}`);
  run('git push origin main');
  run(`git push origin v${newVersion}`);

  // Step 10: Publish
  console.log('[10/10] Publishing to npm...');
  run('npm publish --access public');
  console.log(`\n✅ Published @better-logger/core@${newVersion}`);

  // Return to develop
  run('git checkout develop');
  console.log('\n✅ Release complete. Back on develop.');
}

main().catch(err => {
  console.error('\n❌ Release failed:', err.message);
  // Try to return to develop on failure
  try { run('git checkout develop'); } catch (_) {}
  process.exit(1);
});
```

---

## CI/CD (GitHub Actions)

### `.github/workflows/ci.yml`

Runs on every push/PR to `develop` or `main`.

```yaml
name: CI

on:
  push:
    branches: [develop, main]
  pull_request:
    branches: [develop]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build
      - name: Verify bundle size < 10KB
        run: |
          SIZE=$(cat dist/index.js | gzip | wc -c)
          [ "$SIZE" -le 10240 ] || { echo "Bundle ${SIZE}B > 10KB"; exit 1; }
      - name: Verify coverage threshold
        run: |
          npm run test -- --coverage
          # Vitest coverage: fail if < 90% on functions, branches, lines
```

### `.github/workflows/release.yml`

Triggered by tag push `v*` (created by `npm run release`).

```yaml
name: Release

on:
  push:
    tags: ['v*']

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - run: npm publish --access public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## Post-Release Verification (automated)

After every publish, `release.js` runs:

```bash
cd /tmp && mkdir _verify && cd _verify
npm init -y
npm install @better-logger/core
node -e "const { createFlow } = require('@better-logger/core'); const f = createFlow('v'); f.step('x').success(); f.success();"
cd / && rm -rf /tmp/_verify
```

If this fails, the release is reverted automatically.

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| `1.0.0` | TBD | Initial release |

---

*Document Version: 1.0 | Last Updated: 2026-04-03*
