/**
 * Example 7: Microservice with Distributed Tracing
 * 
 * Demonstrates:
 * - better.flow() for service operations
 * - Context propagation for trace correlation
 * - better.log() for inter-service communication
 * - better.log.warn() for degraded performance
 * - better.log.error() for service failures
 * - toJSON() for trace export to tracing systems
 * - better.flow.child() for downstream service calls
 * - Subscribe for metrics collection
 */

const { better, subscribe, toJSON } = require('@better-logger/core');

better.log.setDefaultTags(['microservice', 'orders']);

// Collect metrics via subscribe
const metrics = { operationsCompleted: 0, operationsFailed: 0, avgDuration: 0 };
const durations = [];

subscribe((flow) => {
  metrics.operationsCompleted++;
  if (flow.status === 'error') metrics.operationsFailed++;
  if (flow.end && flow.start) {
    durations.push(flow.end - flow.start);
    metrics.avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
  }
});

class OrderService {
  constructor(config) {
    this.config = config;
    this.serviceName = 'order-service';
    this.version = '1.2.0';
  }

  // ============================================================
  // Handle Incoming Request with Trace Context
  // ============================================================

  async handleCreateOrder(request) {
    // Extract trace context from incoming request
    const traceId = request.headers['x-trace-id'] || this.generateTraceId();
    const parentSpanId = request.headers['x-parent-span-id'];

    const flow = better.flow(`create-order:${traceId}`, {
      tags: ['order', 'mutation', 'http-post'],
      initialContext: {
        traceId,
        parentSpanId,
        userId: request.userId,
        service: this.serviceName,
        version: this.serviceName
      }
    });

    better.log(`Processing create order request`, {
      traceId,
      userId: request.userId
    });

    // Step 1: Validate request
    const validateStep = flow.step('validate-request', {
      bodySize: JSON.stringify(request.body).length
    });
    
    const validation = this.validateOrderRequest(request.body);
    if (!validation.valid) {
      validateStep.fail(new Error('Invalid request'));
      flow.fail(new Error('Validation failed'));
      better.log.warn(`Invalid order request: ${validation.reason}`, { traceId });
      return {
        success: false,
        error: validation.reason,
        traceId,
        statusCode: 400
      };
    }
    validateStep.success();

    // Step 2: Call inventory service (child flow with trace context)
    const inventoryFlow = flow.child('inventory-check');
    inventoryFlow.setContext({ 
      traceId,
      downstreamService: 'inventory-service'
    });

    try {
      const inventoryResult = await inventoryFlow.run('check-availability', async () => {
        return await this.callDownstreamService('inventory-service', {
          method: 'POST',
          path: '/api/v1/inventory/check',
          body: { items: request.body.items },
          headers: { 'x-trace-id': traceId }
        });
      });

      if (!inventoryResult.available) {
        inventoryFlow.fail(new Error('Items not available'));
        flow.fail(new Error('Order failed: inventory check failed'));
        better.log.warn(`Inventory check failed: ${inventoryResult.unavailableItems?.join(', ')}`, { traceId });
        return {
          success: false,
          error: 'Some items are out of stock',
          traceId,
          statusCode: 409
        };
      }
    } catch (error) {
      inventoryFlow.fail(error);
      flow.fail(error);
      better.log.error(`Inventory service call failed`, { traceId, error: error.message });
      return {
        success: false,
        error: 'Inventory service unavailable',
        traceId,
        statusCode: 503
      };
    }

    // Step 3: Call payment service
    const paymentFlow = flow.child('payment-processing');
    paymentFlow.setContext({ 
      traceId,
      downstreamService: 'payment-service',
      amount: request.body.total
    });

    try {
      const paymentResult = await paymentFlow.run('charge', async () => {
        return await this.callDownstreamService('payment-service', {
          method: 'POST',
          path: '/api/v1/payments/charge',
          body: {
            amount: request.body.total,
            currency: 'USD',
            paymentMethodId: request.body.paymentMethodId
          },
          headers: { 'x-trace-id': traceId }
        });
      });

      if (!paymentResult.success) {
        paymentFlow.fail(new Error('Payment declined'));
        flow.fail(new Error('Order failed: payment declined'));
        better.log.warn(`Payment declined for order`, { traceId, amount: request.body.total });
        return {
          success: false,
          error: 'Payment was declined',
          traceId,
          statusCode: 402
        };
      }
    } catch (error) {
      paymentFlow.fail(error);
      flow.fail(error);
      better.log.error(`Payment service call failed`, { traceId, error: error.message });
      return {
        success: false,
        error: 'Payment service unavailable',
        traceId,
        statusCode: 503
      };
    }

    // Step 4: Save order to database
    const dbStep = flow.step('save-order');
    const order = await this.saveOrderToDatabase({
      ...request.body,
      traceId,
      userId: request.userId,
      status: 'confirmed',
      createdAt: new Date()
    });
    dbStep.success({ orderId: order.id });

    // Step 5: Publish order created event
    const eventStep = flow.step('publish-event');
    await this.publishEvent('order.created', {
      orderId: order.id,
      userId: request.userId,
      total: request.body.total,
      traceId
    });
    eventStep.success();

    // Order complete
    flow.success();
    better.log(`Order created successfully`, {
      traceId,
      orderId: order.id,
      total: request.body.total
    });

    return {
      success: true,
      order: { id: order.id, status: order.status },
      traceId,
      statusCode: 201
    };
  }

  // ============================================================
  // Handle Order Status Query
  // ============================================================

  async handleGetOrderStatus(request) {
    const traceId = request.headers['x-trace-id'] || this.generateTraceId();
    const { orderId } = request.params;

    const flow = better.flow(`get-order:${traceId}`, {
      tags: ['order', 'query', 'http-get'],
      initialContext: { traceId, orderId }
    });

    const fetchStep = flow.step('fetch-order');
    const order = await this.getOrderFromDatabase(orderId);

    if (!order) {
      fetchStep.fail(new Error('Order not found'));
      flow.fail(new Error('Order not found'));
      better.log.warn(`Order not found: ${orderId}`, { traceId });
      return { success: false, error: 'Order not found', traceId, statusCode: 404 };
    }
    fetchStep.success({ status: order.status });

    flow.success();
    better.log(`Order status retrieved: ${order.status}`, { traceId, orderId });

    return {
      success: true,
      order: { id: order.id, status: order.status, total: order.total },
      traceId,
      statusCode: 200
    };
  }

  // ============================================================
  // Service Health Check
  // ============================================================

  async handleHealthCheck() {
    const traceId = this.generateTraceId();
    const flow = better.flow(`health:${traceId}`, { tags: ['health'], enabled: false });

    try {
      await this.checkDatabaseConnection();
      await this.checkDownstreamServices();
      flow.success();
      return {
        status: 'healthy',
        service: this.serviceName,
        version: this.version,
        metrics,
        traceId
      };
    } catch (error) {
      flow.fail(error);
      return {
        status: 'unhealthy',
        service: this.serviceName,
        error: error.message,
        traceId
      };
    }
  }

  // ============================================================
  // Export Trace for External Tracing Systems
  // ============================================================

  async exportTraceForOrder(orderId) {
    const flow = better.flow(`export-trace:${orderId}`, { tags: ['trace-export'] });
    flow.setContext({ orderId, exportFormat: 'json' });

    const order = await this.getOrderFromDatabase(orderId);
    if (!order) {
      flow.fail(new Error('Order not found'));
      return null;
    }

    flow.success();
    const traceJson = toJSON(flow);
    better.log(`Trace exported for order: ${orderId}`);
    return JSON.parse(traceJson);
  }

  // ============================================================
  // Helper Methods
  // ============================================================

  generateTraceId() {
    return 'trace-' + Math.random().toString(36).substr(2, 9);
  }

  validateOrderRequest(body) {
    if (!body.items || body.items.length === 0) return { valid: false, reason: 'No items' };
    if (!body.total || body.total <= 0) return { valid: false, reason: 'Invalid total' };
    return { valid: true };
  }

  async callDownstreamService(serviceName, request) {
    // Simulate downstream call
    await new Promise(r => setTimeout(r, 100));
    return { success: true, available: true };
  }

  async saveOrderToDatabase(data) {
    return { id: 'order-' + Date.now(), ...data };
  }

  async getOrderFromDatabase(orderId) {
    return { id: orderId, status: 'confirmed', total: 199.99 };
  }

  async publishEvent(event, data) {
    // Simulate event publishing
    return true;
  }

  async checkDatabaseConnection() { return true; }
  async checkDownstreamServices() { return true; }
}

// ============================================================
// Usage Example
// ============================================================

async function main() {
  const service = new OrderService({ name: 'order-service' });

  // Demo: Create order
  console.log('=== Create Order Demo ===');
  const createResult = await service.handleCreateOrder({
    headers: { 'x-trace-id': 'trace-demo-1' },
    userId: 'user-123',
    body: {
      items: [{ productId: 'prod-1', quantity: 2 }],
      total: 199.99,
      paymentMethodId: 'pm-visa-1234'
    }
  });
  console.log('Order creation:', createResult.success ? 'SUCCESS' : 'FAILED');

  // Demo: Get order status
  console.log('\n=== Get Order Status Demo ===');
  const statusResult = await service.handleGetOrderStatus({
    headers: { 'x-trace-id': 'trace-demo-2' },
    params: { orderId: 'order-123' }
  });
  console.log('Order status:', statusResult.success ? statusResult.order.status : 'NOT FOUND');

  // Demo: Health check
  console.log('\n=== Health Check Demo ===');
  const health = await service.handleHealthCheck();
  console.log('Service health:', health.status);

  // Demo: Export trace
  console.log('\n=== Trace Export Demo ===');
  const trace = await service.exportTraceForOrder('order-123');
  console.log('Trace exported:', trace ? 'YES' : 'NO');

  better.log.flush();
  console.log('\n✅ Microservice demo complete');
  console.log('Metrics:', metrics);
}

main().catch(console.error);

module.exports = { OrderService };
