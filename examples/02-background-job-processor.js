/**
 * Example 2: Background Job Processor
 * 
 * Demonstrates:
 * - better.flow() for job lifecycle tracking
 * - better.flow.run() for async steps
 * - better.log() for simple status messages
 * - better.log.warn() for retryable failures
 * - better.log.error() for permanent failures
 * - maxSteps guard for runaway jobs
 * - Context propagation across job steps
 * - Nested flows for sub-tasks
 */

const { better } = require('@better-logger/core');

// Configure for background jobs
better.log.setFlowName('job-processor');
better.log.setDefaultTags(['worker', 'background']);

class JobProcessor {
  constructor(queue) {
    this.queue = queue;
    this.running = false;
  }

  // ============================================================
  // Main Processing Loop
  // ============================================================

  async start() {
    better.log('Job processor starting', {
      queue: this.queue.name,
      concurrency: this.queue.concurrency
    });

    this.running = true;

    while (this.running) {
      try {
        const job = await this.queue.getNext();
        
        if (!job) {
          better.log('Queue empty, waiting...');
          await this.sleep(1000);
          continue;
        }

        // Process each job as an explicit flow
        await this.processJob(job);
      } catch (error) {
        better.log.error('Job processor error', error);
        await this.sleep(5000);
      }
    }

    better.log('Job processor stopped');
  }

  stop() {
    this.running = false;
  }

  // ============================================================
  // Job Processing with Explicit Flow
  // ============================================================

  async processJob(job) {
    const flow = better.flow(`job:${job.type}`, {
      tags: ['job', job.type],
      maxSteps: 50,  // Safety limit
      initialContext: {
        jobId: job.id,
        type: job.type,
        priority: job.priority,
        createdAt: job.createdAt
      }
    });

    better.log(`Processing job: ${job.id}`, { type: job.type });

    try {
      // Step 1: Validate job
      const validateStep = flow.step('validate', {
        payloadSize: JSON.stringify(job.payload).length
      });
      
      if (!this.validateJob(job)) {
        validateStep.fail(new Error('Invalid job structure'));
        flow.fail(new Error('Validation failed'));
        better.log.warn(`Invalid job skipped: ${job.id}`, { type: job.type });
        return;
      }
      validateStep.success();

      // Step 2: Fetch required data (using flow.run())
      const data = await flow.run('fetch-data', async () => {
        return await this.fetchJobData(job);
      });

      // Step 3: Process the job
      const result = await flow.run('process', async () => {
        return await this.executeJob(job, data);
      });

      // Step 4: Save results
      const saveStep = flow.step('save-results', {
        resultSize: JSON.stringify(result).length
      });
      
      await this.saveResults(job, result);
      saveStep.success();

      // Job completed successfully
      flow.success();
      better.log(`Job completed: ${job.id}`, {
        type: job.type,
        duration: '...'
      });

    } catch (error) {
      // Determine if retryable
      const isRetryable = this.isRetryableError(error);
      
      if (isRetryable && job.retries < job.maxRetries) {
        flow.fail(error);
        better.log.warn(`Job will retry: ${job.id}`, {
          attempt: job.retries + 1,
          maxRetries: job.maxRetries,
          error: error.message
        });
        await this.queue.retry(job);
      } else {
        flow.fail(error);
        better.log.error(`Job failed permanently: ${job.id}`, {
          type: job.type,
          retries: job.retries,
          error: error.message,
          stack: error.stack
        });
        await this.queue.moveToDeadLetter(job, error);
      }
    }
  }

  // ============================================================
  // Nested Flow for Complex Sub-tasks
  // ============================================================

  async processBatchJob(job) {
    const flow = better.flow(`batch-job:${job.id}`, { tags: ['batch'] });
    flow.setContext({ totalItems: job.items.length });

    // Create child flow for the batch operation
    const batchFlow = flow.child('batch-processing');
    batchFlow.setContext({ batchSize: 100 });

    let processed = 0;
    let failed = 0;

    for (const item of job.items) {
      const itemStep = batchFlow.step(`process-item:${item.id}`, item);
      
      try {
        await this.processItem(item);
        itemStep.success();
        processed++;
      } catch (error) {
        itemStep.fail(error);
        failed++;
        better.log.warn(`Batch item failed: ${item.id}`, { error: error.message });
      }
    }

    batchFlow.success();
    flow.step('summary', { processed, failed, total: job.items.length }).success();
    flow.success();

    better.log(`Batch job complete: ${job.id}`, {
      processed,
      failed,
      total: job.items.length,
      successRate: `${((processed / job.items.length) * 100).toFixed(1)}%`
    });
  }

  // ============================================================
  // Helper Methods
  // ============================================================

  validateJob(job) {
    return job.id && job.type && job.payload && job.retries !== undefined;
  }

  async fetchJobData(job) {
    // Simulate async data fetch
    return { fetchedAt: new Date().toISOString() };
  }

  async executeJob(job, data) {
    // Simulate job execution
    return { executed: true, data };
  }

  async saveResults(job, result) {
    // Simulate saving results
    return true;
  }

  isRetryableError(error) {
    return error.code === 'ECONNRESET' || 
           error.code === 'ETIMEDOUT' ||
           error.message.includes('rate limit');
  }

  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================
// Usage Example
// ============================================================

async function main() {
  // Mock queue for demonstration
  const mockQueue = {
    name: 'default',
    concurrency: 5,
    jobs: [
      { id: 'job-1', type: 'email', payload: { to: 'user@example.com' }, retries: 0, maxRetries: 3, priority: 1, createdAt: new Date() },
      { id: 'job-2', type: 'report', payload: { reportId: 'rpt-123' }, retries: 0, maxRetries: 2, priority: 2, createdAt: new Date() },
      { id: 'job-3', type: 'cleanup', payload: { olderThan: '30d' }, retries: 0, maxRetries: 1, priority: 3, createdAt: new Date() }
    ],
    async getNext() {
      return this.jobs.shift() || null;
    },
    async retry(job) {
      job.retries++;
      this.jobs.push(job);
      better.log(`Job requeued: ${job.id}`, { attempt: job.retries });
    },
    async moveToDeadLetter(job, error) {
      better.log.error(`Job moved to DLQ: ${job.id}`, { error: error.message });
    }
  };

  const processor = new JobProcessor(mockQueue);
  
  // Process jobs
  better.log('Starting job processor demo...');
  
  for (let i = 0; i < mockQueue.jobs.length; i++) {
    await processor.processJob(mockQueue.jobs[i]);
  }
  
  better.log.flush();
  better.log('Demo complete');
}

main().catch(console.error);

module.exports = { JobProcessor };
