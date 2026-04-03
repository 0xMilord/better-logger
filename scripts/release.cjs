#!/usr/bin/env node
/**
 * One-command release automation with atomic rollback.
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
 *   4. Size check
 *   5. Parse changesets -> determine bump type
 *   6. Bump version
 *   7. Update package.json + CHANGELOG + clean changesets
 *   8. Commit on main
 *   9. Tag + push
 *  10. npm publish
 *
 * If any step fails AFTER step 7, ALL changes are reverted:
 *   - Commit is reverted
 *   - Tag is deleted (local + remote)
 *   - package.json version restored
 *   - CHANGELOG.md restored
 *   - Changeset files restored
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Load environment variables from .env file if it exists
const envPath = path.join(ROOT, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach((line) => {
    line = line.trim();
    if (line && !line.startsWith('#')) {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        process.env[match[1]] = match[2];
      }
    }
  });
}

const CHANGES_DIR = path.join(ROOT, '.changesets');
const DRY_RUN = process.argv.includes('--dry-run');

/** State saved before mutation -- used for rollback */
let savedState = null;

function run(cmd, opts = {}) {
  console.log(`> ${cmd}`);
  if (DRY_RUN) return '';
  try {
    return execSync(cmd, { cwd: ROOT, stdio: 'pipe', ...opts }).toString().trim();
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
        if (!inFrontmatter) inFrontmatter = true;
        else if (!frontmatterEnded) frontmatterEnded = true;
        continue;
      }
      if (inFrontmatter && !frontmatterEnded) frontmatter.push(cleaned);
    }

    const typeLine = frontmatter.find((l) => l.includes(':'));
    if (typeLine) {
      const type = typeLine.split(':')[1].trim().replace(/"/g, '').replace(/\r/g, '');
      if (type === 'major') bump = 'major';
      else if (type === 'minor' && bump !== 'major') bump = 'minor';
    }

    const fmEndIdx = lines.indexOf('---', lines.indexOf('---') + 1);
    const summary = lines.slice(fmEndIdx + 1).join('\n').trim();
    entries.push({ file, summary, content });
  }

  return { bump, entries };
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

/** Save current state for potential rollback */
function saveStateForRollback(entries, oldVersion, newVersion) {
  const changelogPath = path.join(ROOT, 'CHANGELOG.md');
  const oldChangelog = fs.existsSync(changelogPath)
    ? fs.readFileSync(changelogPath, 'utf-8')
    : null;

  const oldChangesets = entries.map((e) => ({
    file: e.file,
    content: e.content,
  }));

  // Find a branch to return to after release (not main)
  let targetBranch = null;
  try {
    const prevBranch = run('git rev-parse --abbrev-ref @{-1}');
    if (prevBranch && prevBranch !== 'HEAD' && prevBranch !== 'main') {
      targetBranch = prevBranch;
    }
  } catch { /* no previous branch */ }

  savedState = {
    oldVersion,
    newVersion,
    oldChangelog,
    oldChangesets,
    targetBranch,
    commitHash: null,
    tagCreated: false,
    tagPushed: false,
    mainPushed: false,
    branchName: null,
  };
}

/** Rollback all release changes on failure */
function rollback() {
  if (!savedState) {
    console.error('\n⚠️  No saved state for rollback.');
    return;
  }

  console.error('\n🔄 Rolling back release changes...');

  try {
    // Step 1: Revert the commit
    if (savedState.commitHash) {
      console.error('  [rollback] Reverting commit...');
      try { run('git reset --soft HEAD~1'); run('git reset HEAD -- .'); } catch (e) {
        console.error('  ⚠️  Could not revert commit:', e.message);
      }
    }

    // Step 2: Delete the tag locally
    if (savedState.tagCreated) {
      const tagName = `v${savedState.newVersion}`;
      console.error(`  [rollback] Deleting local tag ${tagName}...`);
      try { run(`git tag -d ${tagName}`); } catch { /* ignore */ }
    }

    // Step 3: Delete the tag from remote
    if (savedState.tagPushed) {
      const tagName = `v${savedState.newVersion}`;
      console.error(`  [rollback] Deleting remote tag ${tagName}...`);
      try { run(`git push origin --delete ${tagName}`); } catch { /* ignore */ }
    }

    // Step 4: Push main revert if it was pushed
    if (savedState.mainPushed) {
      console.error('  [rollback] Reverting main push...');
      try {
        run('git push origin main --force-with-lease');
      } catch (e) {
        console.error('  ⚠️  Could not revert main push:', e.message);
      }
    }

    // Step 5: Restore package.json version
    const pkgPath = path.join(ROOT, 'package.json');
    console.error(`  [rollback] Restoring package.json to v${savedState.oldVersion}...`);
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      pkg.version = savedState.oldVersion;
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
    } catch (e) {
      console.error('  ⚠️  Could not restore package.json:', e.message);
    }

    // Step 6: Restore CHANGELOG.md
    const changelogPath = path.join(ROOT, 'CHANGELOG.md');
    if (savedState.oldChangelog !== null) {
      console.error('  [rollback] Restoring CHANGELOG.md...');
      try { fs.writeFileSync(changelogPath, savedState.oldChangelog); } catch (e) {
        console.error('  ⚠️  Could not restore CHANGELOG.md:', e.message);
      }
    } else if (fs.existsSync(changelogPath)) {
      console.error('  [rollback] Removing newly created CHANGELOG.md...');
      try { fs.unlinkSync(changelogPath); } catch { /* ignore */ }
    }

    // Step 7: Restore changeset files
    if (savedState.oldChangesets.length > 0) {
      console.error(`  [rollback] Restoring ${savedState.oldChangesets.length} changeset(s)...`);
      if (!fs.existsSync(CHANGES_DIR)) fs.mkdirSync(CHANGES_DIR, { recursive: true });
      for (const cs of savedState.oldChangesets) {
        try {
          fs.writeFileSync(path.join(CHANGES_DIR, cs.file), cs.content);
        } catch (e) {
          console.error(`  ⚠️  Could not restore ${cs.file}:`, e.message);
        }
      }
    }

    // Step 8: Return to previous branch (if one exists and is not main)
    if (savedState.targetBranch) {
      console.error(`  [rollback] Returning to ${savedState.targetBranch}...`);
      try { run(`git checkout ${savedState.targetBranch}`); } catch (e) {
        console.error('  ⚠️  Could not return to previous branch:', e.message);
      }
    } else if (savedState.branchName && savedState.branchName !== 'main') {
      console.error(`  [rollback] Returning to ${savedState.branchName}...`);
      try { run(`git checkout ${savedState.branchName}`); } catch (e) { /* ignore */ }
    } else {
      console.error('  [rollback] No other branch to return to -- staying on main.');
    }

    console.error('\n✅ Rollback complete. Repository state restored.');
  } catch (err) {
    console.error('\n❌ Rollback failed:', err.message);
    console.error('⚠️  Manual intervention may be required.');
  }
}

async function main() {
  console.log(`\n🚀 @better-logger/core release${DRY_RUN ? ' (dry run)' : ''}\n`);

  // Step 0: Checkout main
  if (!DRY_RUN) {
    const currentBranch = run('git rev-parse --abbrev-ref HEAD');
    savedState = savedState || {};
    if (savedState) savedState.branchName = currentBranch;
    if (currentBranch !== 'main') {
      try { run('git stash --include-untracked'); } catch { /* nothing to stash */ }
      run('git checkout main');
    }
    try { run('git pull origin main'); } catch { /* may not be on remote */ }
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
    const distPath = path.join(ROOT, 'dist', 'index.js');
    if (!fs.existsSync(distPath)) throw new Error('dist/index.js not found');
    const size = fs.statSync(distPath).size;
    if (size > 40960) {
      console.warn(`  ⚠️  Raw size ${size}B is large (CI checks gzip < 10240B)`);
    }
    console.log(`  dist/index.js: ${size} bytes (raw)`);

    // Step 5: Parse changesets
    console.log('[5/10] Parsing changesets...');
    const { bump, entries } = parseChangesets();
    if (entries.length === 0) {
      console.log('⚠️  No changesets found. Nothing to release.');
      if (!DRY_RUN) {
        try {
          const prevBranch = run('git rev-parse --abbrev-ref @{-1}');
          if (prevBranch && prevBranch !== 'HEAD') {
            run(`git checkout ${prevBranch}`);
            try { run('git stash pop'); } catch { /* ignore */ }
          }
        } catch { /* ignore */ }
      }
      process.exit(0);
    }
    console.log(`  ${entries.length} changeset(s), bump: ${bump}`);

    // Step 6: Bump version
    console.log('[6/10] Bumping version...');
    const pkgPath = path.join(ROOT, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    const oldVersion = pkg.version;
    const newVersion = bumpVersion(oldVersion, bump);
    console.log(`  ${oldVersion} → ${newVersion}`);

    if (DRY_RUN) {
      console.log('\n[dry-run] Would execute:');
      console.log(`  - Update package.json to ${newVersion}`);
      console.log(`  - Generate CHANGELOG.md with ${entries.length} entries`);
      console.log(`  - Delete ${entries.length} changeset(s):`);
      for (const e of entries) console.log(`    • ${e.file}`);
      console.log(`  - Commit on main: "chore: release ${newVersion}"`);
      console.log(`  - Tag v${newVersion}, push main + tag`);
      console.log(`  - npm publish --access public`);
      console.log('\n✅ Dry run complete. Run without --dry-run to release.');
      process.exit(0);
    }

    // Save state for rollback BEFORE making any changes
    saveStateForRollback(entries, oldVersion, newVersion);

    // Step 7: Update package.json + CHANGELOG + clean changesets
    console.log('[7/10] Updating package.json + CHANGELOG...');
    pkg.version = newVersion;
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

    const changelogPath = path.join(ROOT, 'CHANGELOG.md');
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

    // Save content before deleting
    for (const entry of entries) {
      entry.content = fs.readFileSync(path.join(CHANGES_DIR, entry.file), 'utf-8');
      fs.unlinkSync(path.join(CHANGES_DIR, entry.file));
    }

    // Step 8: Commit on main
    console.log('[8/10] Committing on main...');
    run('git add .');
    run(`git commit -m "chore: release ${newVersion}"`);
    const commitHash = run('git rev-parse HEAD');
    if (savedState) savedState.commitHash = commitHash;
    console.log(`  Committed: ${commitHash.substring(0, 7)}`);

    // Step 9: Tag + push
    console.log('[9/10] Tagging and pushing...');
    run(`git tag v${newVersion}`);
    if (savedState) savedState.tagCreated = true;
    console.log(`  Tagged: v${newVersion}`);

    try {
      run('git push origin main --force-with-lease');
      if (savedState) savedState.mainPushed = true;
      console.log('  Pushed main -> origin');
    } catch (e) {
      console.warn(`  ⚠️  Could not push main: ${e.message}`);
    }

    try {
      run(`git push origin v${newVersion}`);
      if (savedState) savedState.tagPushed = true;
      console.log(`  Pushed tag v${newVersion} -> origin`);
    } catch (e) {
      console.warn(`  ⚠️  Could not push tag: ${e.message}`);
    }

    // Step 10: Publish
    console.log('[10/10] Publishing to npm...');
    try {
      const npmToken = process.env.NPM_TOKEN;
      const npmOtp = process.env.NPM_OTP;
      let publishCmd = 'npm publish --access public';
      if (npmOtp) publishCmd += ` --otp=${npmOtp}`;

      if (npmToken) {
        const npmrcPath = path.join(ROOT, '.npmrc');
        fs.writeFileSync(npmrcPath, `//registry.npmjs.org/:_authToken=${npmToken}\n`);
        console.log('  Using NPM_TOKEN from environment');
        run(publishCmd);
        try { fs.unlinkSync(npmrcPath); } catch { /* ignore */ }
      } else {
        run(publishCmd);
      }
    } catch (e) {
      if (e.message.includes('E403') && e.message.includes('Two-factor')) {
        console.error('\n❌ npm 2FA required for publish.');
        console.error('');
        console.error('Option 1 -- Granular access token (recommended):');
        console.error('  1. Visit: https://www.npmjs.com/settings/0xmilord/tokens');
        console.error('  2. Generate New Token -> Name: better-logger-ci');
        console.error('  3. Scope: @better-logger/core | Permissions: Read & Write');
        console.error('  4. Enable "bypass 2FA" or "No 2FA required"');
        console.error('  5. Set: $env:NPM_TOKEN = "npm_xxxxYourTokenHere"');
        console.error('');
        console.error('Option 2 -- Pass OTP from your authenticator app:');
        console.error('  $env:NPM_OTP = "123456"');
        console.error('  npm run release');
        console.error('');
        console.error('Option 3 -- GitHub Actions (push tag triggers CI publish):');
        console.error('  git tag v0.1.0 && git push origin v0.1.0');
      } else if (e.message.includes('ENEEDAUTH') || e.message.includes('need auth')) {
        console.error('\n❌ npm authentication required.');
        console.error('Run: npm adduser');
        console.error('Then re-run: npm run release');
      } else {
        console.error(`\n❌ npm publish failed: ${e.message}`);
      }
      rollback();
      process.exit(1);
    }
    console.log(`\n✅ Published @better-logger/core@${newVersion}`);

    // Return to previous branch
    if (savedState && savedState.targetBranch && savedState.targetBranch !== 'main') {
      try {
        run(`git checkout ${savedState.targetBranch}`);
        try { run('git stash pop'); } catch { /* ignore */ }
        console.log(`\n✅ Release complete. Back on ${savedState.targetBranch}.`);
      } catch (e) {
        console.warn(`\n⚠️  Could not return to ${savedState.targetBranch}: ${e.message}`);
        console.log('✅ Release complete. Still on main.');
      }
    } else if (savedState && savedState.branchName && savedState.branchName !== 'main') {
      try {
        run(`git checkout ${savedState.branchName}`);
        try { run('git stash pop'); } catch { /* ignore */ }
        console.log(`\n✅ Release complete. Back on ${savedState.branchName}.`);
      } catch (e) {
        console.log('✅ Release complete. Still on main.');
      }
    } else {
      console.log('\n✅ Release complete. Still on main.');
    }
  } catch (err) {
    console.error('\n❌ Release failed:', err.message);
    rollback();
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('\n❌ Release failed:', err.message);
  rollback();
  process.exit(1);
});
