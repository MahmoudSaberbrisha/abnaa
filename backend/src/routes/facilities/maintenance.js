const MaintenanceController = require('../../controllers/facilities/maintenanceController');
const { authenticateToken } = require('../../middleware/auth');

async function maintenanceRoutes(fastify, options) {
  // Get all maintenance requests
  fastify.get('/requests', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all maintenance requests',
      tags: ['Maintenance'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'assigned', 'in_progress', 'completed', 'cancelled', 'on_hold'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent', 'critical'] },
          category: { type: 'string', enum: ['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'security', 'equipment', 'structural', 'other'] },
          facilityId: { type: 'number' },
        },
      },
    },
  }, MaintenanceController.getAllRequests);

  // Get maintenance request by ID
  fastify.get('/requests/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get maintenance request by ID',
      tags: ['Maintenance'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, MaintenanceController.getRequestById);

  // Create new maintenance request
  fastify.post('/requests', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new maintenance request',
      tags: ['Maintenance'],
      body: {
        type: 'object',
        required: ['facilityId', 'title', 'description', 'category'],
        properties: {
          facilityId: { type: 'number' },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent', 'critical'] },
          category: { type: 'string', enum: ['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'security', 'equipment', 'structural', 'other'] },
          estimatedCost: { type: 'number' },
          estimatedDuration: { type: 'integer' },
          scheduledDate: { type: 'string', format: 'date' },
          attachments: { type: 'array' },
          notes: { type: 'string' },
        },
      },
    },
  }, MaintenanceController.createRequest);

  // Update maintenance request
  fastify.put('/requests/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update maintenance request',
      tags: ['Maintenance'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent', 'critical'] },
          category: { type: 'string', enum: ['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'security', 'equipment', 'structural', 'other'] },
          status: { type: 'string', enum: ['pending', 'assigned', 'in_progress', 'completed', 'cancelled', 'on_hold'] },
          assignedTo: { type: 'number' },
          estimatedCost: { type: 'number' },
          actualCost: { type: 'number' },
          estimatedDuration: { type: 'integer' },
          actualDuration: { type: 'integer' },
          scheduledDate: { type: 'string', format: 'date' },
          completedDate: { type: 'string', format: 'date' },
          attachments: { type: 'array' },
          notes: { type: 'string' },
          completionNotes: { type: 'string' },
          rating: { type: 'integer', minimum: 1, maximum: 5 },
          feedback: { type: 'string' },
        },
      },
    },
  }, MaintenanceController.updateRequest);

  // Delete maintenance request
  fastify.delete('/requests/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete maintenance request',
      tags: ['Maintenance'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, MaintenanceController.deleteRequest);

  // Get maintenance dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get maintenance dashboard statistics',
      tags: ['Maintenance'],
    },
  }, MaintenanceController.getDashboardStats);
}

module.exports = maintenanceRoutes;
