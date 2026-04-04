/**
 * Example 8: Testing Utilities
 * 
 * Demonstrates:
 * - better.flow() for test case tracking
 * - better.log() for test output
 * - toJSON() for test result serialization
 * - Subscribe for test reporting
 * - better.flow.run() for async test steps
 * - Context propagation for test metadata
 */

const { better, subscribe, toJSON } = require('@better-logger/core');

better.log.setFlowName('test-runner');
better.log.setDefaultTags(['testing']);

// Collect test results via subscribe
const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  tests: []
};

subscribe((flow) => {
  testResults.total++;
  if (flow.status === 'success') {
    testResults.passed++;
  } else {
    testResults.failed++;
  }
  testResults.tests.push({
    name: flow.name,
    status: flow.status,
    duration: flow.end ? flow.end - flow.start : null,
    tags: flow.tags
  });
});

class TestRunner {
  constructor(options = {}) {
    this.options = { verbose: options.verbose ?? true };
    this.beforeEachFns = [];
    this.afterEachFns = [];
  }

  beforeEach(fn) {
    this.beforeEachFns.push(fn);
  }

  afterEach(fn) {
    this.afterEachFns.push(fn);
  }

  // ============================================================
  // Run Single Test
  // ============================================================

  async test(name, fn) {
    const flow = better.flow(`test:${name}`, {
      tags: ['test'],
      initialContext: { testName: name, timestamp: Date.now() }
    });

    if (this.options.verbose) {
      better.log(`Running: ${name}`);
    }

    try {
      // Run beforeEach hooks
      for (const hook of this.beforeEachFns) {
        const hookStep = flow.step('beforeEach', { hook: hook.name });
        await hook();
        hookStep.success();
      }

      // Run test function
      const testStep = flow.step('execute');
      await fn();
      testStep.success();

      // Run afterEach hooks
      for (const hook of this.afterEachFns) {
        const hookStep = flow.step('afterEach', { hook: hook.name });
        await hook();
        hookStep.success();
      }

      flow.success();
      if (this.options.verbose) {
        better.log(`✓ Passed: ${name}`);
      }
    } catch (error) {
      flow.fail(error);
      if (this.options.verbose) {
        better.log.error(`✗ Failed: ${name}`, { error: error.message });
      }
    }
  }

  // ============================================================
  // Run Test Suite
  // ============================================================

  async describe(suiteName, tests) {
    const flow = better.flow(`suite:${suiteName}`, { tags: ['test-suite'] });

    better.log(`\nSuite: ${suiteName}`);
    better.log('=' .repeat(50));

    for (const { name, fn } of tests) {
      await this.test(name, fn);
    }

    flow.success();
    better.log(`\nSuite complete: ${suiteName}`);
  }

  // ============================================================
  // Assert Helpers
  // ============================================================

  assertEqual(actual, expected, message = 'Values should be equal') {
    if (actual !== expected) {
      throw new Error(`${message}: expected ${expected}, got ${actual}`);
    }
  }

  assertTruthy(value, message = 'Value should be truthy') {
    if (!value) {
      throw new Error(`${message}: got ${value}`);
    }
  }

  async assertThrows(fn, errorMessage = null) {
    try {
      await fn();
      throw new Error('Expected function to throw, but it did not');
    } catch (error) {
      if (errorMessage && !error.message.includes(errorMessage)) {
        throw new Error(`Expected error message to include "${errorMessage}", got: "${error.message}"`);
      }
    }
  }

  // ============================================================
  // Export Test Results
  // ============================================================

  async exportResults(format = 'json') {
    const flow = better.flow('export-results', { tags: ['reporting'] });
    flow.setContext({ format, timestamp: new Date().toISOString() });

    const step = flow.step('generate-report', testResults);
    step.success();
    flow.success();

    if (format === 'json') {
      return JSON.parse(toJSON(flow));
    }
    return testResults;
  }

  // ============================================================
  // Performance Test
  // ============================================================

  async performanceTest(name, fn, iterations = 1000) {
    const flow = better.flow(`perf:${name}`, { tags: ['performance'] });
    flow.setContext({ iterations });

    const times = [];
    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      await fn();
      times.push(Date.now() - start);
    }

    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const min = Math.min(...times);
    const max = Math.max(...times);

    flow.step('benchmark', { avg, min, max, iterations }).success();
    flow.success();

    better.log(`Performance: ${name}`, {
      avg: `${avg.toFixed(2)}ms`,
      min: `${min}ms`,
      max: `${max}ms`,
      iterations
    });

    return { avg, min, max, iterations };
  }
}

// ============================================================
// Usage Example
// ============================================================

async function main() {
  const runner = new TestRunner({ verbose: true });

  // Demo: Basic tests
  await runner.describe('Math Operations', [
    {
      name: 'should add numbers correctly',
      fn: async () => {
        runner.assertEqual(2 + 2, 4);
        runner.assertEqual(-1 + 1, 0);
      }
    },
    {
      name: 'should multiply numbers correctly',
      fn: async () => {
        runner.assertEqual(3 * 4, 12);
        runner.assertEqual(0 * 100, 0);
      }
    },
    {
      name: 'should throw on division by zero',
      fn: async () => {
        await runner.assertThrows(async () => {
          throw new Error('Division by zero');
        }, 'Division by zero');
      }
    }
  ]);

  // Demo: Async tests
  await runner.describe('Async Operations', [
    {
      name: 'should handle async resolve',
      fn: async () => {
        const result = await Promise.resolve('success');
        runner.assertEqual(result, 'success');
      }
    },
    {
      name: 'should handle async reject',
      fn: async () => {
        await runner.assertThrows(async () => {
          await Promise.reject(new Error('Async error'));
        }, 'Async error');
      }
    }
  ]);

  // Demo: Performance test
  console.log('\n=== Performance Test Demo ===');
  await runner.performanceTest('Array push', () => {
    const arr = [];
    for (let i = 0; i < 100; i++) arr.push(i);
  }, 100);

  // Demo: Export results
  console.log('\n=== Export Results Demo ===');
  const results = await runner.exportResults();
  console.log('Test results exported');
  console.log(`Total: ${testResults.total}, Passed: ${testResults.passed}, Failed: ${testResults.failed}`);

  better.log.flush();
}

main().catch(console.error);

module.exports = { TestRunner };
