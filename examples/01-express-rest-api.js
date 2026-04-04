/**
 * Example 1: Express.js REST API
 * 
 * Demonstrates:
 * - better.log() as drop-in for console.log
 * - better.log.warn() / better.log.error() severity tagging
 * - better.flow() for explicit multi-step operations
 * - Auto-flow grouping for request logging
 * - Context propagation for request tracking
 * - Error handling with structured output
 */

const express = require('express');
const { better } = require('@better-logger/core');

// Configure better-logger for this app
better.log.setFlowName('api-requests');
better.log.setDefaultTags(['express', 'rest-api']);

const app = express();
app.use(express.json());

// ============================================================
// Request Logging Middleware
// ============================================================

app.use((req, res, next) => {
  const start = Date.now();
  
  // Log request start - groups with response in same auto-flow
  better.log(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')?.slice(0, 50)
  });
  
  // Log response when complete - joins same auto-flow
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    if (res.statusCode >= 500) {
      better.log.error(`${req.method} ${req.path} ${res.statusCode}`, { duration });
    } else if (res.statusCode >= 400) {
      better.log.warn(`${req.method} ${req.path} ${res.statusCode}`, { duration });
    } else {
      better.log(`${req.method} ${req.path} ${res.statusCode}`, { duration });
    }
  });
  
  next();
});

// ============================================================
// CRUD Endpoint with Explicit Flow
// ============================================================

app.post('/api/users', async (req, res) => {
  // Create explicit flow for important operations
  const flow = better.flow('create-user', { 
    tags: ['users', 'mutation'],
    initialContext: { email: req.body.email }
  });
  
  // Step 1: Validate input
  const validateStep = flow.step('validate-input', req.body);
  if (!req.body.email || !req.body.name) {
    validateStep.fail(new Error('Missing required fields'));
    flow.fail(new Error('Validation failed'));
    better.log.warn('User creation failed: validation', { body: req.body });
    return res.status(400).json({ error: 'Missing email or name' });
  }
  validateStep.success();
  
  // Step 2: Check if user exists
  const checkStep = flow.step('check-existing', { email: req.body.email });
  const existing = await db.users.findOne({ email: req.body.email });
  if (existing) {
    checkStep.fail(new Error('User already exists'));
    flow.fail(new Error('Duplicate user'));
    better.log.warn('User creation failed: duplicate', { email: req.body.email });
    return res.status(409).json({ error: 'User already exists' });
  }
  checkStep.success();
  
  // Step 3: Create user
  const createStep = flow.step('insert-user', { email: req.body.email, name: req.body.name });
  try {
    const user = await db.users.insertOne({
      email: req.body.email,
      name: req.body.name,
      createdAt: new Date()
    });
    createStep.success(user);
    flow.success();
    
    better.log(`User created: ${user.id}`, { email: user.email });
    res.status(201).json(user);
  } catch (error) {
    createStep.fail(error);
    flow.fail(error);
    better.log.error(`User creation failed: ${req.body.email}`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================================
// Async Operation with better.flow().run()
// ============================================================

app.post('/api/users/:id/export', async (req, res) => {
  const flow = better.flow(`export-user:${req.params.id}`, { tags: ['export'] });
  
  try {
    // better.flow().run() creates step, executes async fn, auto-completes
    const userData = await flow.run('fetch-user', async () => {
      return await db.users.findById(req.params.id);
    });
    
    if (!userData) {
      flow.fail(new Error('User not found'));
      return res.status(404).json({ error: 'User not found' });
    }
    
    const exportData = await flow.run('generate-export', async () => {
      return {
        user: userData,
        orders: await db.orders.find({ userId: userData.id }),
        exportedAt: new Date().toISOString()
      };
    });
    
    flow.success();
    better.log(`User exported: ${userData.email}`, { size: JSON.stringify(exportData).length });
    res.json(exportData);
  } catch (error) {
    flow.fail(error);
    better.log.error(`Export failed for user: ${req.params.id}`, error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// Error Handler
// ============================================================

app.use((err, req, res, next) => {
  better.log.error(`Unhandled Error: ${err.message}`, {
    method: req.method,
    path: req.path,
    stack: err.stack
  });
  res.status(500).json({ error: 'Internal server error' });
});

// ============================================================
// Start Server
// ============================================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  better.log(`Express server started on port ${PORT}`, {
    env: process.env.NODE_ENV,
    nodeVersion: process.version
  });
});

// Mock database for example
const db = {
  users: {
    findOne: async (query) => null,
    insertOne: async (data) => ({ id: 'user-123', ...data }),
    findById: async (id) => ({ id, email: 'test@example.com', name: 'Test User' })
  },
  orders: {
    find: async (query) => [{ id: 'order-1', total: 99.99 }]
  }
};

module.exports = app;
