const ResourceController = require('../../controllers/facilities/resourceController');
const { authenticateToken } = require('../../middleware/auth');

async function resourceRoutes(fastify, options) {
  // Get all resource consumption records
  fastify.get('/consumption', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all resource consumption records',
      tags: ['Resources'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          resourceType: { type: 'string', enum: ['electricity', 'water', 'gas', 'waste', 'recycling', 'paper', 'fuel', 'other'] },
          consumptionType: { type: 'string', enum: ['consumption', 'cost', 'savings', 'efficiency'] },
          facilityId: { type: 'number' },
          period: { type: 'string', enum: ['hourly', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'] },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, ResourceController.getAllConsumption);

  // Get resource consumption record by ID
  fastify.get('/consumption/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get resource consumption record by ID',
      tags: ['Resources'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ResourceController.getConsumptionById);

  // Create new resource consumption record
  fastify.post('/consumption', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new resource consumption record',
      tags: ['Resources'],
      body: {
        type: 'object',
        required: ['facilityId', 'resourceType', 'consumptionType', 'unit', 'value', 'readingDate'],
        properties: {
          facilityId: { type: 'number' },
          resourceType: { type: 'string', enum: ['electricity', 'water', 'gas', 'waste', 'recycling', 'paper', 'fuel', 'other'] },
          consumptionType: { type: 'string', enum: ['consumption', 'cost', 'savings', 'efficiency'] },
          unit: { type: 'string' },
          value: { type: 'number' },
          cost: { type: 'number' },
          baseline: { type: 'number' },
          target: { type: 'number' },
          readingDate: { type: 'string', format: 'date' },
          period: { type: 'string', enum: ['hourly', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'] },
          meterNumber: { type: 'string' },
          meterLocation: { type: 'string' },
          previousReading: { type: 'number' },
          currentReading: { type: 'number' },
          efficiency: { type: 'number' },
          source: { type: 'string', enum: ['manual', 'automated', 'estimated', 'calculated'] },
          dataSource: { type: 'string' },
          category: { type: 'string' },
          department: { type: 'string' },
          occupancy: { type: 'integer' },
          operatingHours: { type: 'number' },
          weatherConditions: { type: 'object' },
          factors: { type: 'array' },
          notes: { type: 'string' },
          attachments: { type: 'array' },
          alertThreshold: { type: 'number' },
          carbonFootprint: { type: 'number' },
          sustainabilityScore: { type: 'number', minimum: 0, maximum: 100 },
        },
      },
    },
  }, ResourceController.createConsumption);

  // Update resource consumption record
  fastify.put('/consumption/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update resource consumption record',
      tags: ['Resources'],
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
          resourceType: { type: 'string', enum: ['electricity', 'water', 'gas', 'waste', 'recycling', 'paper', 'fuel', 'other'] },
          consumptionType: { type: 'string', enum: ['consumption', 'cost', 'savings', 'efficiency'] },
          unit: { type: 'string' },
          value: { type: 'number' },
          cost: { type: 'number' },
          baseline: { type: 'number' },
          variance: { type: 'number' },
          variancePercentage: { type: 'number' },
          target: { type: 'number' },
          targetAchieved: { type: 'boolean' },
          readingDate: { type: 'string', format: 'date' },
          period: { type: 'string', enum: ['hourly', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'] },
          meterNumber: { type: 'string' },
          meterLocation: { type: 'string' },
          previousReading: { type: 'number' },
          currentReading: { type: 'number' },
          efficiency: { type: 'number' },
          source: { type: 'string', enum: ['manual', 'automated', 'estimated', 'calculated'] },
          dataSource: { type: 'string' },
          category: { type: 'string' },
          department: { type: 'string' },
          occupancy: { type: 'integer' },
          operatingHours: { type: 'number' },
          weatherConditions: { type: 'object' },
          factors: { type: 'array' },
          notes: { type: 'string' },
          attachments: { type: 'array' },
          verified: { type: 'boolean' },
          verifiedBy: { type: 'number' },
          verificationDate: { type: 'string', format: 'date' },
          alertThreshold: { type: 'number' },
          alertTriggered: { type: 'boolean' },
          alertMessage: { type: 'string' },
          carbonFootprint: { type: 'number' },
          sustainabilityScore: { type: 'number', minimum: 0, maximum: 100 },
        },
      },
    },
  }, ResourceController.updateConsumption);

  // Delete resource consumption record
  fastify.delete('/consumption/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete resource consumption record',
      tags: ['Resources'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ResourceController.deleteConsumption);

  // Get resource conservation dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get resource conservation dashboard statistics',
      tags: ['Resources'],
    },
  }, ResourceController.getDashboardStats);

  // Get consumption trends
  fastify.get('/consumption/trends', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get consumption trends',
      tags: ['Resources'],
      querystring: {
        type: 'object',
        properties: {
          resourceType: { type: 'string', enum: ['electricity', 'water', 'gas', 'waste', 'recycling', 'paper', 'fuel', 'other'] },
          facilityId: { type: 'number' },
          period: { type: 'string', enum: ['hourly', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'], default: 'monthly' },
          months: { type: 'number', minimum: 1, maximum: 60, default: 12 },
        },
      },
    },
  }, ResourceController.getConsumptionTrends);
}

module.exports = resourceRoutes;
