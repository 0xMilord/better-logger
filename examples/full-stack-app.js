# Full-Stack Example - Replace ALL console.log in a Real App

// app.js - BEFORE (console.log everywhere)
/*
console.log('Server starting...');
const app = express();
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.post('/api/users', async (req, res) => {
  console.log('Creating user:', req.body);
  try {
    const user = await createUser(req.body);
    console.log('User created:', user.id);
    res.json(user);
  } catch (error) {
    console.error('Failed to create user:', error);
    res.status(500).json({ error: error.message });
  }
});

console.log('Server listening on port 3000');
*/

// ============================================================

// app.js - AFTER (better.log everywhere)
const express = require('express');
const { better } = require('@better-logger/core');

better.log.setFlowName('api');
better.log.setDefaultTags(['express', 'api']);

better.log('Server starting...');

const app = express();

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  better.log(`${req.method} ${req.path}`, {
    ip: req.ip,
    query: req.query
  });
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    better.log(`${req.method} ${req.path} ${res.statusCode}`, { duration });
  });
  
  next();
});

// User creation endpoint
app.post('/api/users', async (req, res) => {
  // Use explicit flow for important operations
  const flow = better.flow('create-user', { 
    tags: ['user-management'],
    initialContext: { email: req.body.email }
  });
  
  const step = flow.step('validate-and-create', req.body);
  
  try {
    const user = await createUser(req.body);
    step.success(user);
    flow.success();
    
    better.log(`User created: ${user.id}`, { email: user.email });
    res.json(user);
  } catch (error) {
    step.fail(error);
    flow.fail(error);
    
    better.log.error(`Failed to create user: ${error.message}`, {
      email: req.body.email,
      stack: error.stack
    });
    
    res.status(500).json({ error: error.message });
  }
});

// Background job processor
async function processEmailQueue() {
  const job = better.flow('email-queue-processor', { tags: ['background-job'] });
  
  await job.run('fetch-pending-emails', async () => {
    return getPendingEmails();
  });
  
  const emails = await getPendingEmails();
  
  for (const email of emails) {
    const sendFlow = better.flow(`send-email:${email.id}`, { tags: ['email'] });
    sendFlow.setContext({ to: email.to, subject: email.subject });
    
    try {
      await sendEmail(email);
      sendFlow.success();
      better.log(`Email sent: ${email.to}`);
    } catch (error) {
      sendFlow.fail(error);
      better.log.error(`Email failed: ${email.to}`, error);
    }
  }
  
  job.success();
}

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  better.log(`Server listening on port ${PORT}`);
  
  // Start background job
  setInterval(processEmailQueue, 60000);
});

better.log('App initialized');

// Helper functions (simulated)
async function createUser(data) {
  return { id: 'user-123', email: data.email };
}
async function getPendingEmails() {
  return [{ id: 'email-1', to: 'user@example.com', subject: 'Welcome!' }];
}
async function sendEmail(email) {
  return { sent: true };
}
