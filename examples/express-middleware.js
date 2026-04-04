# Express Middleware Example

// middleware/better-logger.js
const { better } = require('@better-logger/core');

// Request logging middleware
function requestLogger(req, res, next) {
  const start = Date.now();
  
  // Log request start
  better.log(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  
  // Log response when complete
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
}

// Error handling middleware
function errorLogger(err, req, res, next) {
  better.log.error(`Express Error: ${err.message}`, {
    method: req.method,
    path: req.path,
    stack: err.stack
  });
  
  res.status(err.status || 500).json({ error: err.message });
}

module.exports = { requestLogger, errorLogger };
