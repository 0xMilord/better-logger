/**
 * Example 5: CLI Tool with Progress Tracking
 * 
 * Demonstrates:
 * - better.log() for CLI output
 * - better.log.warn() for warnings
 * - better.log.error() for errors
 * - better.flow() for command execution tracking
 * - better.flow.run() for async operations
 * - Context propagation for command state
 * - toJSON() for command result export
 */

const { better, toJSON } = require('@better-logger/core');

// Configure for CLI
better.log.setFlowName('cli-commands');
better.log.setDefaultTags(['cli']);

class FileProcessor {
  constructor(options = {}) {
    this.options = options;
    this.stats = { processed: 0, skipped: 0, errors: 0 };
  }

  // ============================================================
  // Process Files Command
  // ============================================================

  async processFiles(patterns) {
    const flow = better.flow('file-processor', {
      tags: ['file-processing'],
      initialContext: { patterns, dryRun: this.options.dryRun }
    });

    better.log(`Processing files matching: ${patterns.join(', ')}`);
    const files = await this.findFiles(patterns);
    better.log(`Found ${files.length} files to process`);

    for (const file of files) {
      await this.processSingleFile(file, flow);
    }

    flow.success();
    better.log(`Processing complete: ${this.stats.processed} processed, ${this.stats.skipped} skipped, ${this.stats.errors} errors`);
    
    return this.stats;
  }

  async processSingleFile(file, parentFlow) {
    const flow = parentFlow.child(`process-file:${file.name}`);
    flow.setContext({ path: file.path, size: file.size });

    // Step 1: Read file
    const readStep = flow.step('read-file');
    try {
      const content = await this.readFile(file.path);
      readStep.success({ size: content.length });
    } catch (error) {
      readStep.fail(error);
      flow.fail(error);
      this.stats.errors++;
      better.log.error(`Failed to read: ${file.path}`, error);
      return;
    }

    // Step 2: Validate
    const validateStep = flow.step('validate');
    const validation = await this.validateFile(file);
    
    if (!validation.valid) {
      validateStep.fail(new Error(validation.reason));
      flow.fail(new Error('Validation failed'));
      this.stats.skipped++;
      better.log.warn(`Skipped invalid file: ${file.path}`, { reason: validation.reason });
      return;
    }
    validateStep.success();

    // Step 3: Transform
    const transformStep = flow.step('transform');
    try {
      const result = await this.transformFile(file);
      transformStep.success({ outputSize: result.length });
    } catch (error) {
      transformStep.fail(error);
      flow.fail(error);
      this.stats.errors++;
      better.log.error(`Transform failed: ${file.path}`, error);
      return;
    }

    // Step 4: Write output
    const writeStep = flow.step('write-output');
    if (!this.options.dryRun) {
      await this.writeFile(file.outputPath, result);
    }
    writeStep.success({ dryRun: this.options.dryRun });

    flow.success();
    this.stats.processed++;
    better.log(`Processed: ${file.name}`, { size: file.size });
  }

  // ============================================================
  // Clean Command
  // ============================================================

  async clean(directory) {
    const flow = better.flow('clean-directory', { tags: ['cleanup'] });
    flow.setContext({ directory });

    better.log(`Cleaning directory: ${directory}`);
    
    const files = await this.findTempFiles(directory);
    better.log(`Found ${files.length} temporary files to remove`);

    for (const file of files) {
      const deleteStep = flow.step(`delete:${file.name}`);
      try {
        if (!this.options.dryRun) {
          await this.deleteFile(file.path);
        }
        deleteStep.success({ dryRun: this.options.dryRun });
        better.log(`Deleted: ${file.name}`);
      } catch (error) {
        deleteStep.fail(error);
        better.log.warn(`Failed to delete: ${file.name}`, { error: error.message });
      }
    }

    flow.success();
    better.log(`Clean complete: ${files.length} files ${this.options.dryRun ? '(dry run)' : 'removed'}`);
  }

  // ============================================================
  // Status Command
  // ============================================================

  async showStatus() {
    const flow = better.flow('status-check', { tags: ['status'] });
    
    const diskStep = flow.step('check-disk');
    const diskUsage = await this.getDiskUsage();
    diskStep.success(diskUsage);

    const cacheStep = flow.step('check-cache');
    const cacheSize = await this.getCacheSize();
    cacheStep.success({ size: cacheSize });

    flow.success();
    better.log('Status: All systems operational', {
      diskUsed: diskUsage.used,
      cacheSize: cacheSize
    });

    return toJSON(flow);
  }

  // ============================================================
  // Export Results
  // ============================================================

  async exportResults(outputPath) {
    const flow = better.flow('export-results', { tags: ['export'] });
    
    const results = {
      stats: this.stats,
      exportedAt: new Date().toISOString(),
      options: this.options
    };

    flow.step('generate-report', results).success();
    flow.success();

    if (!this.options.dryRun) {
      await this.writeFile(outputPath, JSON.stringify(results, null, 2));
      better.log(`Results exported to: ${outputPath}`);
    } else {
      better.log(`Would export to: ${outputPath}`, results);
    }

    return results;
  }

  // ============================================================
  // Helper Methods (Simulated)
  // ============================================================

  async findFiles(patterns) {
    return [
      { name: 'data.json', path: '/data/data.json', size: 1024, outputPath: '/output/data.json' },
      { name: 'config.yaml', path: '/data/config.yaml', size: 512, outputPath: '/output/config.yaml' },
      { name: 'invalid.txt', path: '/data/invalid.txt', size: 256, outputPath: '/output/invalid.txt' }
    ];
  }

  async findTempFiles(directory) {
    return [
      { name: '.tmp1', path: `${directory}/.tmp1` },
      { name: '.cache', path: `${directory}/.cache` }
    ];
  }

  async readFile(path) { return 'file content'; }
  async writeFile(path, content) { return true; }
  async deleteFile(path) { return true; }
  
  async validateFile(file) {
    return file.name !== 'invalid.txt' 
      ? { valid: true } 
      : { valid: false, reason: 'Invalid file type' };
  }

  async transformFile(file) { return 'transformed content'; }
  async getDiskUsage() { return { total: 500, used: 350, free: 150 }; }
  async getCacheSize() { return 128; }
}

// ============================================================
// CLI Usage Example
// ============================================================

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'process';
  const processor = new FileProcessor({ dryRun: args.includes('--dry-run') });

  better.log(`CLI Tool v1.0 - Command: ${command}`);

  switch (command) {
    case 'process':
      await processor.processFiles(['*.json', '*.yaml']);
      break;
    case 'clean':
      await processor.clean('/tmp');
      break;
    case 'status':
      await processor.showStatus();
      break;
    case 'export':
      await processor.exportResults('./results.json');
      break;
    default:
      better.log.error(`Unknown command: ${command}`);
      process.exit(1);
  }

  better.log.flush();
}

main().catch((error) => {
  better.log.error('CLI Fatal Error', error);
  process.exit(1);
});

module.exports = { FileProcessor };
