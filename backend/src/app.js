const fastify = require('fastify')({ logger: true });
const path = require('path');

// Register plugins
fastify.register(require('@fastify/cors'), {
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
});

fastify.register(require('@fastify/helmet'));
fastify.register(require('@fastify/rate-limit'), {
  max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
  timeWindow: process.env.RATE_LIMIT_WINDOW || '15m',
});

fastify.register(require('@fastify/swagger'), {
  swagger: {
    info: {
      title: 'Fixet Track API',
      description: 'Modern backend API for Fixet Track application',
      version: '1.0.0',
    },
    host: 'localhost:3000',
    schemes: ['http'],
    consumes: ['application/json'],
    produces: ['application/json'],
    tags: [
      { name: 'Authentication', description: 'Authentication related endpoints' },
      { name: 'Facilities', description: 'Facilities management endpoints' },
      { name: 'Maintenance', description: 'Maintenance request endpoints' },
      { name: 'Safety', description: 'Safety incident endpoints' },
    ],
  },
});

fastify.register(require('@fastify/swagger-ui'), {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'full',
    deepLinking: false,
  },
  uiHooks: {
    onRequest: function (request, reply, next) { next() },
    preHandler: function (request, reply, next) { next() },
  },
  staticCSP: true,
  transformStaticCSP: (header) => header,
  transformSpecification: (swaggerObject, request, reply) => { return swaggerObject },
  transformSpecificationClone: true,
});

// Register routes
fastify.register(require('./routes/facilities'), { prefix: '/api/facilities' });

// Health check endpoint
fastify.get('/health', async (request, reply) => {
  return { 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  };
});

// Root endpoint
fastify.get('/', async (request, reply) => {
  return { 
    message: 'Welcome to Fixet Track API',
    version: '1.0.0',
    documentation: '/docs'
  };
});

// Error handler
fastify.setErrorHandler(function (error, request, reply) {
  this.log.error(error);
  reply.status(500).send({
    success: false,
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
});

// 404 handler
fastify.setNotFoundHandler(function (request, reply) {
  reply.status(404).send({
    success: false,
    message: 'Route not found',
  });
});

const start = async () => {
  try {
    const port = process.env.PORT || 3000;
    await fastify.listen({ port, host: '0.0.0.0' });
    fastify.log.info(`Server listening on http://localhost:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await fastify.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await fastify.close();
  process.exit(0);
});

// Start server if this file is run directly
if (require.main === module) {
  start();
}

module.exports = fastify;
