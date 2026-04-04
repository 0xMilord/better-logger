# Fastify Plugin Example

// plugins/better-logger.js
const { better } = require('@better-logger/core');

async function betterLoggerPlugin(fastify, options) {
  // Set default tags for all logs from this app
  better.log.setDefaultTags(['fastify', 'api']);
  better.log.setFlowName('http-requests');

  // Request hook
  fastify.addHook('onRequest', async (request, reply) => {
    request.startTime = Date.now();
    better.log(`${request.method} ${request.url}`, {
      requestId: request.id,
      ip: request.ip
    });
  });

  // Response hook
  fastify.addHook('onResponse', async (request, reply) => {
    const duration = Date.now() - request.startTime;
    const statusCode = reply.statusCode;
    
    if (statusCode >= 500) {
      better.log.error(`${request.method} ${request.url} ${statusCode}`, { duration });
    } else if (statusCode >= 400) {
      better.log.warn(`${request.method} ${request.url} ${statusCode}`, { duration });
    } else {
      better.log(`${request.method} ${request.url} ${statusCode}`, { duration });
    }
  });

  // Error hook
  fastify.setErrorHandler((error, request, reply) => {
    better.log.error(`Fastify Error: ${error.message}`, {
      method: request.method,
      url: request.url,
      stack: error.stack
    });
    
    reply.status(error.statusCode || 500).send({ error: error.message });
  });
}

module.exports = betterLoggerPlugin;
