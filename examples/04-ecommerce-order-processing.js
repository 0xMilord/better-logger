/**
 * Example 4: E-Commerce Order Processing
 * 
 * Demonstrates:
 * - Complex multi-step business processes
 * - better.flow() with context for order tracking
 * - better.flow.child() for sub-processes (payment, inventory, shipping)
 * - better.flow.run() for async external calls
 * - better.log() for status updates
 * - better.log.warn() for business rule violations
 * - better.log.error() for system failures
 * - Subscribe for order completion events
 * - toJSON() for order serialization
 */

const { better, subscribe, toJSON } = require('@better-logger/core');

// Configure for e-commerce
better.log.setDefaultTags(['ecommerce', 'orders']);

// Subscribe to order completions for downstream systems
subscribe((flow) => {
  if (flow.tags.includes('order-completed')) {
    better.log(`Order completed: ${flow.context.orderId}`, {
      total: flow.context.total,
      items: flow.steps.length
    });
  }
});

class OrderService {
  constructor(db, paymentGateway, inventoryService, shippingService) {
    this.db = db;
    this.paymentGateway = paymentGateway;
    this.inventoryService = inventoryService;
    this.shippingService = shippingService;
  }

  // ============================================================
  // Complete Order Placement Flow
  // ============================================================

  async placeOrder(userId, cart, shippingAddress, paymentMethod) {
    const flow = better.flow('place-order', {
      tags: ['order', 'checkout'],
      maxSteps: 100,
      initialContext: {
        userId,
        cartId: cart.id,
        itemCount: cart.items.length,
        total: this.calculateTotal(cart)
      }
    });

    // Step 1: Validate cart
    const validateStep = flow.step('validate-cart', { cartId: cart.id });
    const validatedCart = await this.validateCart(cart);
    
    if (!validatedCart.valid) {
      validateStep.fail(new Error('Invalid cart'));
      flow.fail(new Error('Order validation failed'));
      better.log.warn(`Invalid cart for checkout: ${cart.id}`, { issues: validatedCart.issues });
      return { success: false, error: 'Cart contains invalid items' };
    }
    validateStep.success(validatedCart);

    // Step 2: Reserve inventory (child flow)
    const inventoryFlow = flow.child('inventory-reservation');
    inventoryFlow.setContext({ cartId: cart.id });

    const reserveStep = inventoryFlow.step('reserve-items', { items: cart.items.map(i => ({ id: i.productId, qty: i.quantity })) });
    const inventoryResult = await this.inventoryService.reserveItems(cart.items);
    
    if (!inventoryResult.success) {
      reserveStep.fail(new Error('Insufficient inventory'));
      inventoryFlow.fail(new Error('Inventory reservation failed'));
      flow.fail(new Error('Order failed: out of stock'));
      better.log.warn(`Order failed: insufficient inventory`, {
        cartId: cart.id,
        unavailableItems: inventoryResult.unavailableItems
      });
      return { success: false, error: 'Some items are out of stock', unavailableItems: inventoryResult.unavailableItems };
    }
    reserveStep.success(inventoryResult);
    inventoryFlow.success();

    // Step 3: Process payment (child flow)
    const paymentFlow = flow.child('payment-processing');
    const orderTotal = this.calculateTotal(validatedCart);
    paymentFlow.setContext({ amount: orderTotal, currency: 'USD' });

    try {
      const paymentResult = await paymentFlow.run('charge-payment', async () => {
        return await this.paymentGateway.charge({
          amount: orderTotal,
          currency: 'USD',
          paymentMethodId: paymentMethod.id,
          metadata: { cartId: cart.id, userId }
        });
      });

      if (!paymentResult.success) {
        paymentFlow.fail(new Error('Payment declined'));
        flow.fail(new Error('Order failed: payment declined'));
        better.log.warn(`Payment declined for order`, {
          cartId: cart.id,
          amount: flow.context.total,
          error: paymentResult.error
        });
        return { success: false, error: 'Payment was declined' };
      }
    } catch (error) {
      paymentFlow.fail(error);
      flow.fail(error);
      better.log.error(`Payment processing error`, error);
      return { success: false, error: 'Payment processing failed' };
    }

    // Step 4: Create order in database
    const createStep = flow.step('create-order');
    const order = await this.db.orders.insertOne({
      userId,
      items: validatedCart.items,
      total: orderTotal,
      status: 'confirmed',
      paymentMethod: paymentMethod.id,
      shippingAddress,
      createdAt: new Date()
    });
    createStep.success({ orderId: order.id });

    // Step 5: Initiate shipping
    const shippingFlow = flow.child('shipping-initiation');
    const shipStep = shippingFlow.step('create-shipment', { orderId: order.id });
    
    const shipment = await this.shippingService.createShipment({
      orderId: order.id,
      address: shippingAddress,
      items: validatedCart.items
    });
    shipStep.success({ trackingNumber: shipment.trackingNumber });
    shippingFlow.success();

    // Step 6: Send confirmation
    const notifyStep = flow.step('send-confirmation', { orderId: order.id, email: 'user@example.com' });
    await this.sendOrderConfirmation(order, shipment);
    notifyStep.success();

    // Order complete
    flow.success();
    better.log(`Order placed successfully: ${order.id}`, {
      total: orderTotal,
      itemCount: validatedCart.items.length
    });

    return {
      success: true,
      order: {
        id: order.id,
        total: order.total,
        status: order.status,
        trackingNumber: shipment.trackingNumber
      }
    };
  }

  // ============================================================
  // Order Status Tracking
  // ============================================================

  async trackOrder(orderId) {
    const flow = better.flow(`track-order:${orderId}`, { tags: ['tracking'] });
    flow.setContext({ orderId });

    const fetchStep = flow.step('fetch-order');
    const order = await this.db.orders.findById(orderId);
    
    if (!order) {
      fetchStep.fail(new Error('Order not found'));
      flow.fail(new Error('Order not found'));
      better.log.warn(`Order tracking failed: not found`, { orderId });
      return { error: 'Order not found' };
    }
    fetchStep.success({ status: order.status });

    const shippingStep = flow.step('check-shipping');
    const shipment = await this.shippingService.getShipment(orderId);
    shippingStep.success({ trackingNumber: shipment?.trackingNumber });

    flow.success();
    better.log(`Order tracked: ${orderId}`, { status: order.status });

    return {
      order: {
        id: order.id,
        status: order.status,
        total: order.total,
        trackingNumber: shipment?.trackingNumber
      }
    };
  }

  // ============================================================
  // Order Cancellation
  // ============================================================

  async cancelOrder(orderId, reason) {
    const flow = better.flow(`cancel-order:${orderId}`, { tags: ['cancellation'] });
    flow.setContext({ orderId, reason });

    const fetchStep = flow.step('fetch-order');
    const order = await this.db.orders.findById(orderId);
    
    if (!order) {
      fetchStep.fail(new Error('Order not found'));
      flow.fail(new Error('Order not found'));
      return { success: false, error: 'Order not found' };
    }
    fetchStep.success({ status: order.status });

    if (order.status === 'shipped' || order.status === 'delivered') {
      flow.fail(new Error('Order cannot be cancelled'));
      better.log.warn(`Order cancellation rejected: already shipped`, { orderId, status: order.status });
      return { success: false, error: 'Order already shipped' };
    }

    const refundStep = flow.step('process-refund');
    const refund = await this.paymentGateway.refund(order.paymentId);
    refundStep.success(refund);

    const inventoryStep = flow.step('release-inventory');
    await this.inventoryService.releaseItems(order.items);
    inventoryStep.success();

    const updateStep = flow.step('update-order-status');
    await this.db.orders.updateOne({ id: orderId }, { $set: { status: 'cancelled' } });
    updateStep.success();

    flow.success();
    better.log(`Order cancelled: ${orderId}`, { reason, refundAmount: order.total });

    return { success: true, refund: refund };
  }

  // ============================================================
  // Export Order as JSON
  // ============================================================

  async exportOrder(orderId) {
    const flow = better.flow('export-order', { tags: ['export'] });
    flow.setContext({ orderId });

    const order = await this.db.orders.findById(orderId);
    if (!order) {
      flow.fail(new Error('Order not found'));
      return null;
    }

    flow.success();
    return toJSON(flow);
  }

  // ============================================================
  // Helper Methods
  // ============================================================

  calculateTotal(cart) {
    return cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  async validateCart(cart) {
    // Simulate validation
    return { valid: true, items: cart.items };
  }

  async sendOrderConfirmation(order, shipment) {
    // Simulate sending email
    return true;
  }
}

// ============================================================
// Usage Example
// ============================================================

async function main() {
  // Mock services
  const mockDb = {
    orders: {
      insertOne: async (data) => ({ id: 'order-' + Date.now(), ...data }),
      findById: async (id) => ({ id, status: 'confirmed', total: 199.99, paymentId: 'pay-123', items: [] }),
      updateOne: async () => true
    }
  };

  const mockPayment = {
    charge: async (data) => ({ success: true, transactionId: 'txn-' + Date.now() }),
    refund: async (paymentId) => ({ success: true, refundId: 'ref-' + Date.now() })
  };

  const mockInventory = {
    reserveItems: async (items) => ({ success: true, reserved: items }),
    releaseItems: async (items) => true
  };

  const mockShipping = {
    createShipment: async (data) => ({ trackingNumber: '1Z' + Date.now() }),
    getShipment: async (orderId) => ({ trackingNumber: '1Z123456' })
  };

  const orderService = new OrderService(mockDb, mockPayment, mockInventory, mockShipping);

  // Demo: Place order
  console.log('=== Place Order Demo ===');
  const placeResult = await orderService.placeOrder(
    'user-123',
    { id: 'cart-1', items: [{ productId: 'prod-1', name: 'Widget', price: 49.99, quantity: 2 }] },
    { street: '123 Main St', city: 'Anytown', zip: '12345' },
    { id: 'pm-visa-1234' }
  );
  console.log('Order placed:', placeResult.success ? 'SUCCESS' : 'FAILED');

  // Demo: Track order
  console.log('\n=== Track Order Demo ===');
  const trackResult = await orderService.trackOrder('order-123');
  console.log('Tracking:', trackResult.error || trackResult.order.status);

  // Demo: Cancel order
  console.log('\n=== Cancel Order Demo ===');
  const cancelResult = await orderService.cancelOrder('order-123', 'Changed my mind');
  console.log('Cancellation:', cancelResult.success ? 'SUCCESS' : 'FAILED');

  // Demo: Export order
  console.log('\n=== Export Order Demo ===');
  const exportResult = await orderService.exportOrder('order-123');
  console.log('Export: JSON structure created');

  better.log.flush();
  console.log('\n✅ E-commerce demo complete');
}

main().catch(console.error);

module.exports = { OrderService };
