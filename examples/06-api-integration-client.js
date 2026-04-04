/**
 * Example 6: API Integration Client
 * 
 * Demonstrates:
 * - better.flow() for API call lifecycle
 * - better.flow.run() for async HTTP requests
 * - better.log() for request/response logging
 * - better.log.warn() for rate limits, retries
 * - better.log.error() for API failures
 * - Retry logic with flow tracking
 * - Rate limit handling
 * - Batch operations with child flows
 */

const { better } = require('@better-logger/core');

better.log.setDefaultTags(['api-client', 'integration']);

class ApiClient {
  constructor(baseUrl, options = {}) {
    this.baseUrl = baseUrl;
    this.options = {
      retries: options.retries ?? 3,
      timeout: options.timeout ?? 30000,
      rateLimitDelay: options.rateLimitDelay ?? 1000,
      ...options
    };
    this.rateLimit = { remaining: 100, resetAt: Date.now() + 60000 };
  }

  // ============================================================
  // Single API Call with Retry Logic
  // ============================================================

  async request(method, path, data = null) {
    const flow = better.flow(`api:${method}:${path}`, {
      tags: ['http', method.toLowerCase()],
      initialContext: { baseUrl: this.baseUrl, path }
    });

    let lastError;
    const maxAttempts = this.options.retries + 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const attemptStep = flow.step(`attempt-${attempt}`, { attempt, maxAttempts });

      // Check rate limit
      if (this.rateLimit.remaining <= 0 && Date.now() < this.rateLimit.resetAt) {
        attemptStep.fail(new Error('Rate limit exceeded'));
        better.log.warn(`Rate limit hit, waiting...`, {
          resetIn: Math.ceil((this.rateLimit.resetAt - Date.now()) / 1000) + 's'
        });
        await this.sleep(this.rateLimit.resetAt - Date.now());
        this.rateLimit.remaining = 100;
      }

      try {
        // Use flow.run() for the actual HTTP request
        const response = await flow.run(`execute-${method}`, async () => {
          return await this.executeHttpRequest(method, path, data);
        });

        attemptStep.success({ status: response.status, duration: response.duration });

        // Update rate limit info from headers
        if (response.headers?.['x-ratelimit-remaining']) {
          this.rateLimit.remaining = parseInt(response.headers['x-ratelimit-remaining']);
        }

        flow.success();
        better.log(`${method} ${path} → ${response.status}`, {
          duration: response.duration,
          attempt
        });

        return response;
      } catch (error) {
        lastError = error;
        attemptStep.fail(error);

        const isRetryable = this.isRetryableError(error);
        if (!isRetryable || attempt === maxAttempts) {
          flow.fail(error);
          better.log.error(`API call failed: ${method} ${path}`, {
            error: error.message,
            attempt,
            retryable: isRetryable
          });
          throw error;
        }

        better.log.warn(`Retrying API call: ${method} ${path}`, {
          attempt,
          maxAttempts,
          error: error.message
        });
        await this.sleep(Math.pow(2, attempt) * 1000); // Exponential backoff
      }
    }
  }

  // ============================================================
  // Batch Operations
  // ============================================================

  async batchRequest(requests) {
    const flow = better.flow('batch-request', {
      tags: ['batch', 'http'],
      initialContext: { totalRequests: requests.length }
    });

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (const req of requests) {
      const reqFlow = flow.child(`batch-item:${req.method}:${req.path}`);
      reqFlow.setContext({ index: results.length });

      try {
        const response = await reqFlow.run('execute', async () => {
          return await this.request(req.method, req.path, req.data);
        });
        results.push({ success: true, response });
        successCount++;
      } catch (error) {
        reqFlow.fail(error);
        results.push({ success: false, error: error.message });
        errorCount++;
        better.log.warn(`Batch item failed: ${req.method} ${req.path}`, { error: error.message });
      }
    }

    flow.step('summary', { success: successCount, errors: errorCount, total: requests.length }).success();
    flow.success();
    better.log(`Batch complete: ${successCount} success, ${errorCount} errors`);

    return results;
  }

  // ============================================================
  // Paginated Resource Fetcher
  // ============================================================

  async fetchAllPages(path, pageSize = 100) {
    const flow = better.flow(`fetch-all:${path}`, { tags: ['pagination'] });
    flow.setContext({ pageSize });

    let allItems = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const pageStep = flow.step(`fetch-page-${page}`, { page, pageSize });
      
      try {
        const response = await this.request('GET', `${path}?page=${page}&limit=${pageSize}`);
        const items = response.data?.items || [];
        allItems = allItems.concat(items);
        
        pageStep.success({ itemsFetched: items.length, total: allItems.length });
        hasMore = items.length === pageSize;
        page++;

        if (items.length > 0) {
          better.log(`Fetched page ${page - 1}: ${items.length} items`, { total: allItems.length });
        }
      } catch (error) {
        pageStep.fail(error);
        flow.fail(error);
        better.log.error(`Failed to fetch page ${page}: ${path}`, error);
        throw error;
      }
    }

    flow.step('complete', { totalItems: allItems.length, pages: page - 1 }).success();
    flow.success();
    better.log(`Pagination complete: ${path}`, { totalItems: allItems.length, pages: page - 1 });

    return allItems;
  }

  // ============================================================
  // Webhook Handler
  // ============================================================

  async handleWebhook(payload, signature) {
    const flow = better.flow('webhook-handler', { tags: ['webhook'] });
    flow.setContext({ eventType: payload.type });

    const verifyStep = flow.step('verify-signature');
    const isValid = await this.verifySignature(payload, signature);
    
    if (!isValid) {
      verifyStep.fail(new Error('Invalid signature'));
      flow.fail(new Error('Webhook verification failed'));
      better.log.warn(`Invalid webhook signature`, { type: payload.type });
      return { success: false, error: 'Invalid signature' };
    }
    verifyStep.success();

    const processStep = flow.step('process-event', payload);
    try {
      await this.processWebhookEvent(payload);
      processStep.success();
      flow.success();
      better.log(`Webhook processed: ${payload.type}`, { id: payload.id });
      return { success: true };
    } catch (error) {
      processStep.fail(error);
      flow.fail(error);
      better.log.error(`Webhook processing failed: ${payload.type}`, error);
      return { success: false, error: error.message };
    }
  }

  // ============================================================
  // Health Check
  // ============================================================

  async healthCheck() {
    const flow = better.flow('api-health', { tags: ['health'] });
    
    const start = Date.now();
    try {
      const response = await this.request('GET', '/health');
      const duration = Date.now() - start;
      flow.step('ping', { status: response.status }).success();
      flow.success();
      better.log(`API health check: OK`, { duration });
      return { healthy: true, duration };
    } catch (error) {
      flow.fail(error);
      better.log.error('API health check: FAILED', error);
      return { healthy: false, error: error.message };
    }
  }

  // ============================================================
  // Helper Methods
  // ============================================================

  async executeHttpRequest(method, path, data) {
    // Simulate HTTP request
    await this.sleep(50);
    return {
      status: 200,
      data: { id: 'res-123', method, path },
      headers: { 'x-ratelimit-remaining': '99' },
      duration: 50
    };
  }

  isRetryableError(error) {
    return error.status >= 500 || 
           error.status === 429 ||
           error.code === 'ECONNRESET' ||
           error.code === 'ETIMEDOUT';
  }

  async verifySignature(payload, signature) {
    return true;
  }

  async processWebhookEvent(payload) {
    return true;
  }

  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, Math.min(ms, 1000)));
  }
}

// ============================================================
// Usage Example
// ============================================================

async function main() {
  const client = new ApiClient('https://api.example.com/v1', { retries: 2 });

  // Demo: Single request
  console.log('=== Single Request Demo ===');
  const response = await client.request('GET', '/users/123');
  console.log('Response status:', response.status);

  // Demo: Batch request
  console.log('\n=== Batch Request Demo ===');
  const batchResults = await client.batchRequest([
    { method: 'GET', path: '/users/1' },
    { method: 'GET', path: '/users/2' },
    { method: 'POST', path: '/users', data: { name: 'New User' } }
  ]);
  console.log('Batch results:', batchResults.filter(r => r.success).length, 'succeeded');

  // Demo: Health check
  console.log('\n=== Health Check Demo ===');
  const health = await client.healthCheck();
  console.log('Health:', health.healthy ? 'OK' : 'FAILED');

  better.log.flush();
  console.log('\n✅ API client demo complete');
}

main().catch(console.error);

module.exports = { ApiClient };
