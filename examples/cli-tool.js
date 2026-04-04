# CLI Tool Example

// cli.js
#!/usr/bin/env node
const { better } = require('@better-logger/core');

// Set up better logging for CLI
better.log.setFlowName('cli');
better.log.setDefaultTags(['cli', 'my-app']);

// Simulate a CLI command that processes files
async function processFiles(files) {
  better.log(`Processing ${files.length} files...`);
  
  for (const file of files) {
    const fileFlow = better.flow(`file:${file}`, { tags: ['file-processing'] });
    
    try {
      // Step 1: Read file
      const readStep = fileFlow.step('read-file', { file });
      // Simulate reading
      await new Promise(r => setTimeout(r, 10));
      readStep.success();
      
      // Step 2: Validate
      const validateStep = fileFlow.step('validate');
      // Simulate validation
      if (file.endsWith('.invalid')) {
        validateStep.fail(new Error('Invalid file format'));
        fileFlow.fail(new Error('Validation failed'));
        better.log.warn(`Skipped: ${file}`);
        continue;
      }
      validateStep.success();
      
      // Step 3: Process
      const processStep = fileFlow.step('process');
      await new Promise(r => setTimeout(r, 20));
      processStep.success();
      
      fileFlow.success();
      better.log(`✅ ${file}`);
    } catch (error) {
      better.log.error(`Failed: ${file}`, error);
    }
  }
  
  better.log.flush();
  better.log('Processing complete!');
}

// Simulate running the CLI
console.log('=== CLI Example ===\n');

// Run with some example files
processFiles([
  'data.json',
  'config.yaml',
  'invalid.invalid',  // This will fail
  'users.csv',
  'report.pdf'
]).then(() => {
  console.log('\n✅ CLI example complete');
});
