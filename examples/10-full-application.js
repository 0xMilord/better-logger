/**
 * Example 10: Complete Real-World Application
 * 
 * A full Node.js application demonstrating better-logger throughout:
 * - Express API server
 * - Authentication
 * - Database operations
 * - Background jobs
 * - Error handling
 * - Health checks
 * 
 * This example shows how better-logger replaces console.log entirely.
 */

const express = require('express');
const { better, subscribe, toJSON } = require('@better-logger/core');

// ============================================================
// Application Configuration
// ============================================================

better.log.setFlowName('app');
better.log.setDefaultTags(['myapp', 'production']);

// Subscribe for metrics and alerting
const metrics = {
  requestsTotal: 0,
  errorsTotal: 0,
  activeUsers: 0
};

subscribe((flow) => {
  if (flow.tags.includes('http')) {
    metrics.requestsTotal++;
  }
  if (flow.status === 'error') {
    metrics.errorsTotal++;
    if (metrics.errorsTotal > 100) {
      better.log.warn('HIGH ERROR RATE DETECTED', { errorCount: metrics.errorsTotal });
    }
  }
});

// ============================================================
// Application Setup
// ============================================================

const app = express();
app.use(express.json());

// ============================================================
// Request Logging Middleware
// ============================================================

app.use((req, res, next) => {
  const start = Date.now();
  
  better.log(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')?.slice(0, 50)
  });
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    if (res.statusCode >= 500) {
      metrics.errorsTotal++;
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
// Auth Middleware
// ============================================================

function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    better.log.warn('Unauthorized access attempt', { path: req.path, ip: req.ip });
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  // Verify token (simulated)
  const user = { id: 'user-123', email: 'user@example.com', role: 'admin' };
  req.user = user;
  metrics.activeUsers++;
  next();
}

// ============================================================
// Routes
// ============================================================

// Health check
app.get('/health', async (req, res) => {
  const flow = better.flow('health-check', { tags: ['health'], enabled: false });
  
  try {
    await Promise.all([
      checkDatabase(),
      checkCache(),
      checkExternalServices()
    ]);
    flow.success();
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch (error) {
    flow.fail(error);
    res.status(503).json({ status: 'unhealthy', error: error.message });
  }
});

// User registration
app.post('/api/users/register', async (req, res) => {
  const flow = better.flow('user-registration', {
    tags: ['auth', 'mutation'],
    initialContext: { email: req.body.email }
  });

  // Validate
  const validateStep = flow.step('validate', { body: req.body });
  if (!req.body.email || !req.body.password) {
    validateStep.fail(new Error('Missing fields'));
    flow.fail(new Error('Validation failed'));
    better.log.warn('Registration failed: missing fields', { body: req.body });
    return res.status(400).json({ error: 'Email and password required' });
  }
  validateStep.success();

  // Check existing
  const checkStep = flow.step('check-existing');
  const existing = await db.users.findOne({ email: req.body.email });
  if (existing) {
    checkStep.fail(new Error('User exists'));
    flow.fail(new Error('Duplicate user'));
    better.log.warn('Registration failed: duplicate', { email: req.body.email });
    return res.status(409).json({ error: 'User already exists' });
  }
  checkStep.success();

  // Create user
  const createStep = flow.step('create-user');
  const user = await db.users.insertOne({
    email: req.body.email,
    passwordHash: await hashPassword(req.body.password),
    createdAt: new Date()
  });
  createStep.success({ userId: user.id });

  flow.success();
  better.log(`User registered: ${req.body.email}`, { userId: user.id });
  res.status(201).json({ id: user.id, email: user.email });
});

// Get user profile
app.get('/api/users/:id', requireAuth, async (req, res) => {
  const flow = better.flow('get-user-profile', {
    tags: ['users', 'query'],
    initialContext: { userId: req.params.id, requestedBy: req.user.id }
  });

  const user = await db.users.findById(req.params.id);
  if (!user) {
    flow.fail(new Error('User not found'));
    return res.status(404).json({ error: 'User not found' });
  }

  flow.step('fetch', { found: true }).success();
  flow.success();
  res.json({ id: user.id, email: user.email, createdAt: user.createdAt });
});

// Background job processing
async function processDailyReports() {
  const flow = better.flow('daily-reports-job', { tags: ['cron', 'reports'] });
  
  better.log('Starting daily reports job');
  
  const users = await db.users.find({});
  flow.step('fetch-users', { count: users.length }).success();
  
  for (const user of users) {
    const userFlow = flow.child(`generate-report:${user.email}`);
    try {
      await userFlow.run('generate', async () => {
        return await generateReportForUser(user);
      });
      userFlow.success();
      better.log(`Report generated: ${user.email}`);
    } catch (error) {
      userFlow.fail(error);
      better.log.error(`Report failed for: ${user.email}`, error);
    }
  }
  
  flow.success();
  better.log('Daily reports job complete');
}

// Error handler
app.use((err, req, res, next) => {
  better.log.error(`Unhandled Error: ${err.message}`, {
    method: req.method,
    path: req.path,
    stack: err.stack,
    userId: req.user?.id
  });
  res.status(500).json({ error: 'Internal server error' });
});

// ============================================================
// Start Server
// ============================================================

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  better.log(`Server started on port ${PORT}`, {
    env: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
    pid: process.pid
  });
});

// Start background job
setInterval(processDailyReports, 24 * 60 * 60 * 1000); // Daily

// Graceful shutdown
process.on('SIGTERM', async () => {
  better.log('Received SIGTERM, shutting down gracefully');
  server.close(() => {
    better.log('Server closed');
    process.exit(0);
  });
});

// ============================================================
// Mock Dependencies
// ============================================================

const db = {
  users: {
    findOne: async (query) => null,
    findById: async (id) => ({ id, email: 'test@example.com', createdAt: new Date() }),
    insertOne: async (data) => ({ id: 'user-' + Date.now(), ...data }),
    find: async () => [{ id: 'user-1', email: 'user1@example.com' }]
  }
};

async function hashPassword(password) { return 'hashed-' + password; }
async function checkDatabase() { return true; }
async function checkCache() { return true; }
async function checkExternalServices() { return true; }
async function generateReportForUser(user) { return { userId: user.id, generatedAt: new Date() }; }

module.exports = { app, server };
