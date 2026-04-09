const AuthController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { userValidationSchema, validateRequest } = require('../utils/validation');

async function authRoutes(fastify, options) {
  // Register route
  fastify.post('/register', {
    preHandler: validateRequest(userValidationSchema.register),
    schema: {
      description: 'Register a new user',
      tags: ['Authentication'],
      body: {
        type: 'object',
        required: ['username', 'email', 'password', 'firstName', 'lastName'],
        properties: {
          username: { type: 'string', minLength: 3, maxLength: 50 },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
          firstName: { type: 'string', minLength: 2, maxLength: 50 },
          lastName: { type: 'string', minLength: 2, maxLength: 50 },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                user: { type: 'object' },
                token: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, AuthController.register);

  // Login route
  fastify.post('/login', {
    preHandler: validateRequest(userValidationSchema.login),
    schema: {
      description: 'Login user',
      tags: ['Authentication'],
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                user: { type: 'object' },
                token: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, AuthController.login);

  // Get profile route
  fastify.get('/profile', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get user profile',
      tags: ['Authentication'],
      headers: {
        type: 'object',
        properties: {
          Authorization: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                user: { type: 'object' },
              },
            },
          },
        },
      },
    },
  }, AuthController.getProfile);
}

module.exports = authRoutes;
