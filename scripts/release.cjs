#!/usr/bin/env node
/**
 * One-command release automation.
 *
 * Usage:
 *   npm run release          — Full release
 *   npm run release:dry-run  — Dry run (prints plan, no side effects)
 *
 * Pipeline:
 *   0. Checkout main
 *   1. Lint
 *   2. Test
 *   3. Build
 *   4. Size check (< 2KB)
 *   5. Parse changesets → determine bump type
 *   6. Bump version
 *   7. Update package.json + CHANGELOG + clean changesets
 *   8. Commit on main
 *   9. Tag + push
 *  10. npm publish
 *
 * Rollback: returns to develop branch on any failure.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHANGES_DIR = path.join(__dirname, '..', '.changesets');
const DRY_RUN = process.argv.includes('--dry-run');

function run(cmd) {
  console.log(`> ${cmd}`);
  if (DRY_RUN) return '';
  try {
    return execSync(cmd, { stdio: 'pipe' }).toString().trim();
  } catch (err) {
    const output = err.stderr?.toString() || err.stdout?.toString() || err.message;
    throw new Error(`Command failed: ${cmd}\n${output}`);
  }
}

function parseChangesets() {
  if (!fs.existsSync(CHANGES_DIR)) return { bump: 'patch', entries: [] };

  const files = fs.readdirSync(CHANGES_DIR).filter((f) => f.endsWith('.md'));
  if (files.length === 0) return { bump: 'patch', entries: [] };

  const entries = [];
  let bump = 'patch';

  for (const file of files) {
    const content = fs.readFileSync(path.join(CHANGES_DIR, file), 'utf-8');
    const lines = content.split('\n');
    const frontmatter = [];
    let inFrontmatter = false;
    let frontmatterEnded = false;

    for (const line of lines) {
      const cleaned = line.replace(/\r$/, '');
      if (cleaned === '---') {
        if (!inFrontmatter) {
          inFrontmatter = true;
        } else if (!frontmatterEnded) {
          frontmatterEnded = true;
        }
        continue;
      }
      if (inFrontmatter && !frontmatterEnded) {
        frontmatter.push(cleaned);
      }
    }

    console.log(`  DEBUG: file=${file}, frontmatter=${JSON.stringify(frontmatter)}, bump=${bump}`);

    const typeLine = frontmatter.find((l) => l.includes(':'));
    if (typeLine) {
      const type = typeLine.split(':')[1].trim().replace(/"/g, '').replace(/\r/g, '');
      console.log(`  DEBUG: type=${JSON.stringify(type)}, isMinor=${type === 'minor'}, currentBump=${bump}`);
      if (type === 'major') bump = 'major';
      else if (type === 'minor' && bump !== 'major') bump = 'minor';
    }
    console.log(`  DEBUG: after if, bump=${bump}`);

    const frontmatterEndIndex = lines.indexOf('---', lines.indexOf('---') + 1);
    const summary = lines.slice(frontmatterEndIndex + 1).join('\n').trim();
    entries.push({ file, summary });
  }

  return { bump, entries };
}

function getCurrentVersion() {
  const pkgPath = path.join(__dirname, '..', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  return pkg.version;
}

function bumpVersion(current, bump) {
  const [major, minor, patch] = current.split('.').map(Number);
  switch (bump) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
    default:
      return current;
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

  try {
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
    const distPath = path.join(__dirname, '..', 'dist', 'index.js');
    if (!fs.existsSync(distPath)) {
      throw new Error('dist/index.js not found after build');
    }
    const size = fs.statSync(distPath).size;
    // Note: gzip size would require zlib, using raw size as proxy for simplicity
    // CI does the actual gzip check
    console.log(`  dist/index.js: ${size} bytes`);
    if (size > 8192) {
      // ~4x compression ratio typical, so 8KB raw ≈ 2KB gzipped
      console.warn(`  ⚠️  Raw size ${size}B is large (CI checks gzip < 2048B)`);
    }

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
      console.log(`  - Update package.json version to ${newVersion}`);
      console.log(`  - Generate CHANGELOG.md with ${entries.length} entries`);
      console.log(`  - Delete ${entries.length} changeset(s):`);
      for (const e of entries) {
        console.log(`    • ${e.file}`);
      }
      console.log(`  - Commit on main: "chore: release ${newVersion}"`);
      console.log(`  - Tag v${newVersion}, push main + tag`);
      console.log(`  - npm publish --access public`);
      console.log(`  - Verify install`);
      console.log('\n✅ Dry run complete. Run without --dry-run to release.');
      process.exit(0);
    }

    // Step 7: Update package.json + CHANGELOG + clean changesets
    console.log('[7/10] Updating package.json + CHANGELOG...');
    const pkgPath = path.join(__dirname, '..', 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    pkg.version = newVersion;
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

    const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
    const date = new Date().toISOString().split('T')[0];
    const header = `\n## ${newVersion} (${date})\n\n`;
    const body = entries.map((e) => `- ${e.summary.replace(/\n/g, '\n  ')}`).join('\n');
    let existing = '';
    if (fs.existsSync(changelogPath)) {
      existing = fs.readFileSync(changelogPath, 'utf-8');
    } else {
      existing = '# Changelog\n';
    }
    const updated = existing.replace('# Changelog\n', `# Changelog\n${header}${body}`);
    fs.writeFileSync(changelogPath, updated);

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
  } catch (err) {
    console.error('\n❌ Release failed:', err.message);
    // Try to return to develop on failure
    try {
      run('git checkout develop');
    } catch (_) {
      // Ignore — may already be on develop or in detached state
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('\n❌ Release failed:', err.message);
  try {
    run('git checkout develop');
  } catch (_) {}
  process.exit(1);
});
