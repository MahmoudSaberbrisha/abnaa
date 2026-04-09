const KeyCardController = require('../../controllers/facilities/keyCardController');
const { authenticateToken } = require('../../middleware/auth');

async function keyCardRoutes(fastify, options) {
  // Get all key cards
  fastify.get('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all key cards',
      tags: ['KeyCards'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          type: { type: 'string', enum: ['key', 'card', 'fob', 'biometric', 'mobile', 'temporary', 'master'] },
          category: { type: 'string', enum: ['access', 'parking', 'elevator', 'room', 'floor', 'building', 'equipment', 'storage'] },
          status: { type: 'string', enum: ['active', 'inactive', 'lost', 'stolen', 'damaged', 'expired', 'deactivated'] },
          holderType: { type: 'string', enum: ['employee', 'contractor', 'visitor', 'tenant', 'student', 'patient', 'other'] },
          accessLevel: { type: 'string', enum: ['basic', 'standard', 'enhanced', 'premium', 'master', 'emergency'] },
          facilityId: { type: 'number' },
        },
      },
    },
  }, KeyCardController.getAllKeyCards);

  // Get key card by ID
  fastify.get('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get key card by ID',
      tags: ['KeyCards'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, KeyCardController.getKeyCardById);

  // Create new key card
  fastify.post('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new key card',
      tags: ['KeyCards'],
      body: {
        type: 'object',
        required: ['facilityId', 'type', 'category', 'holderName', 'holderType'],
        properties: {
          facilityId: { type: 'number' },
          type: { type: 'string', enum: ['key', 'card', 'fob', 'biometric', 'mobile', 'temporary', 'master'] },
          category: { type: 'string', enum: ['access', 'parking', 'elevator', 'room', 'floor', 'building', 'equipment', 'storage'] },
          status: { type: 'string', enum: ['active', 'inactive', 'lost', 'stolen', 'damaged', 'expired', 'deactivated'] },
          holderName: { type: 'string', minLength: 2, maxLength: 200 },
          holderId: { type: 'number' },
          holderType: { type: 'string', enum: ['employee', 'contractor', 'visitor', 'tenant', 'student', 'patient', 'other'] },
          department: { type: 'string' },
          position: { type: 'string' },
          contactPhone: { type: 'string' },
          contactEmail: { type: 'string', format: 'email' },
          issueDate: { type: 'string', format: 'date' },
          expiryDate: { type: 'string', format: 'date' },
          accessLevel: { type: 'string', enum: ['basic', 'standard', 'enhanced', 'premium', 'master', 'emergency'] },
          accessAreas: { type: 'array' },
          accessSchedule: { type: 'object' },
          permissions: { type: 'array' },
          authorizedBy: { type: 'number' },
          depositAmount: { type: 'number' },
          notes: { type: 'string' },
          photo: { type: 'string' },
          signature: { type: 'string' },
          documents: { type: 'array' },
        },
      },
    },
  }, KeyCardController.createKeyCard);

  // Update key card
  fastify.put('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update key card',
      tags: ['KeyCards'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          facilityId: { type: 'number' },
          type: { type: 'string', enum: ['key', 'card', 'fob', 'biometric', 'mobile', 'temporary', 'master'] },
          category: { type: 'string', enum: ['access', 'parking', 'elevator', 'room', 'floor', 'building', 'equipment', 'storage'] },
          status: { type: 'string', enum: ['active', 'inactive', 'lost', 'stolen', 'damaged', 'expired', 'deactivated'] },
          holderName: { type: 'string', minLength: 2, maxLength: 200 },
          holderId: { type: 'number' },
          holderType: { type: 'string', enum: ['employee', 'contractor', 'visitor', 'tenant', 'student', 'patient', 'other'] },
          department: { type: 'string' },
          position: { type: 'string' },
          contactPhone: { type: 'string' },
          contactEmail: { type: 'string', format: 'email' },
          issueDate: { type: 'string', format: 'date' },
          expiryDate: { type: 'string', format: 'date' },
          accessLevel: { type: 'string', enum: ['basic', 'standard', 'enhanced', 'premium', 'master', 'emergency'] },
          accessAreas: { type: 'array' },
          accessSchedule: { type: 'object' },
          permissions: { type: 'array' },
          authorizedBy: { type: 'number' },
          lastUsed: { type: 'string', format: 'date' },
          usageCount: { type: 'integer' },
          returnDate: { type: 'string', format: 'date' },
          returnedTo: { type: 'number' },
          returnCondition: { type: 'string', enum: ['good', 'damaged', 'lost', 'stolen', 'malfunctioning'] },
          returnNotes: { type: 'string' },
          depositAmount: { type: 'number' },
          depositRefunded: { type: 'boolean' },
          depositRefundDate: { type: 'string', format: 'date' },
          replacementCount: { type: 'integer' },
          lastReplacementDate: { type: 'string', format: 'date' },
          replacementReason: { type: 'string' },
          notes: { type: 'string' },
          photo: { type: 'string' },
          signature: { type: 'string' },
          documents: { type: 'array' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, KeyCardController.updateKeyCard);

  // Delete key card
  fastify.delete('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete key card',
      tags: ['KeyCards'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, KeyCardController.deleteKeyCard);

  // Report key card as lost
  fastify.post('/:id/report-lost', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Report key card as lost',
      tags: ['KeyCards'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          notes: { type: 'string' },
          policeReportNumber: { type: 'string' },
        },
      },
    },
  }, KeyCardController.reportLost);

  // Deactivate key card
  fastify.post('/:id/deactivate', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Deactivate key card',
      tags: ['KeyCards'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          reason: { type: 'string' },
        },
      },
    },
  }, KeyCardController.deactivate);

  // Get key cards dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get key cards dashboard statistics',
      tags: ['KeyCards'],
    },
  }, KeyCardController.getDashboardStats);
}

module.exports = keyCardRoutes;
