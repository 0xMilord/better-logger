#!/usr/bin/env node
/**
 * Interactive changeset creator.
 * Usage: npm run changeset
 *
 * Prompts for bump type and summary, generates a correctly formatted
 * changeset file in .changesets/.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const CHANGES_DIR = path.join(__dirname, '..', '.changesets');
const PKG = '@better-logger/core';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function main() {
  if (!fs.existsSync(CHANGES_DIR)) fs.mkdirSync(CHANGES_DIR, { recursive: true });

  console.log('\n📝 New changeset for ' + PKG + '\n');

  console.log('What changed?');
  console.log('  [1] patch  — bug fix, no API change');
  console.log('  [2] minor  — new feature, backward compatible');
  console.log('  [3] major  — breaking change\n');

  const choice = await ask('Type a number [1/2/3]: ');
  const map = { '1': 'patch', '2': 'minor', '3': 'major' };
  const bump = map[choice.trim()];
  if (!bump) {
    console.error('❌ Invalid choice. Use 1, 2, or 3.');
    rl.close();
    process.exit(1);
  }

  const summary = await ask('Summary (one line): ');
  if (!summary.trim()) {
    console.error('❌ Summary cannot be empty.');
    rl.close();
    process.exit(1);
  }

  const date = new Date().toISOString().split('T')[0];
  const slug = summary
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const filename = `${date}-${slug}.md`;
  const filepath = path.join(CHANGES_DIR, filename);

  const content = `---\n"${PKG}": ${bump}\n---\n\n${summary.trim()}\n`;
  fs.writeFileSync(filepath, content);

  console.log(`\n✅ Created: .changesets/${filename}`);
  console.log(`   Bump: ${bump}`);
  console.log(`   Summary: ${summary.trim()}`);
  console.log('\nNext: git add . && git commit -m "chore: add changeset"');

  rl.close();
}

main().catch((err) => {
  console.error('❌', err.message);
  rl.close();
  process.exit(1);
});
