const CleaningController = require('../../controllers/facilities/cleaningController');
const { authenticateToken } = require('../../middleware/auth');

async function cleaningRoutes(fastify, options) {
  // Get all cleaning schedules
  fastify.get('/schedules', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all cleaning schedules',
      tags: ['Cleaning'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          status: { type: 'string', enum: ['scheduled', 'in_progress', 'completed', 'overdue', 'cancelled'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          taskType: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'emergency', 'special'] },
          cleaningType: { type: 'string', enum: ['general', 'deep', 'disinfection', 'sanitization', 'pest_control', 'waste_disposal', 'window_cleaning', 'floor_care', 'restroom', 'kitchen'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, CleaningController.getAllSchedules);

  // Get cleaning schedule by ID
  fastify.get('/schedules/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get cleaning schedule by ID',
      tags: ['Cleaning'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, CleaningController.getScheduleById);

  // Create new cleaning schedule
  fastify.post('/schedules', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new cleaning schedule',
      tags: ['Cleaning'],
      body: {
        type: 'object',
        required: ['facilityId', 'taskType', 'cleaningType', 'title', 'frequency', 'scheduledDate'],
        properties: {
          facilityId: { type: 'number' },
          taskType: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'emergency', 'special'] },
          cleaningType: { type: 'string', enum: ['general', 'deep', 'disinfection', 'sanitization', 'pest_control', 'waste_disposal', 'window_cleaning', 'floor_care', 'restroom', 'kitchen'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          frequency: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          scheduledDate: { type: 'string', format: 'date' },
          scheduledTime: { type: 'string' },
          estimatedDuration: { type: 'integer' },
          assignedTo: { type: 'number' },
          contractorId: { type: 'number' },
          materials: { type: 'array' },
          equipment: { type: 'array' },
          recurring: { type: 'boolean' },
          recurringPattern: { type: 'object' },
          cost: { type: 'number' },
          specialInstructions: { type: 'string' },
        },
      },
    },
  }, CleaningController.createSchedule);

  // Update cleaning schedule
  fastify.put('/schedules/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update cleaning schedule',
      tags: ['Cleaning'],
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
          taskType: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'emergency', 'special'] },
          cleaningType: { type: 'string', enum: ['general', 'deep', 'disinfection', 'sanitization', 'pest_control', 'waste_disposal', 'window_cleaning', 'floor_care', 'restroom', 'kitchen'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          frequency: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          status: { type: 'string', enum: ['scheduled', 'in_progress', 'completed', 'overdue', 'cancelled'] },
          scheduledDate: { type: 'string', format: 'date' },
          scheduledTime: { type: 'string' },
          estimatedDuration: { type: 'integer' },
          actualDuration: { type: 'integer' },
          assignedTo: { type: 'number' },
          contractorId: { type: 'number' },
          materials: { type: 'array' },
          equipment: { type: 'array' },
          completedDate: { type: 'string', format: 'date' },
          qualityScore: { type: 'integer', minimum: 1, maximum: 10 },
          inspectorNotes: { type: 'string' },
          inspectedBy: { type: 'number' },
          inspectionDate: { type: 'string', format: 'date' },
          attachments: { type: 'array' },
          nextScheduledDate: { type: 'string', format: 'date' },
          recurring: { type: 'boolean' },
          recurringPattern: { type: 'object' },
          cost: { type: 'number' },
          specialInstructions: { type: 'string' },
        },
      },
    },
  }, CleaningController.updateSchedule);

  // Delete cleaning schedule
  fastify.delete('/schedules/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete cleaning schedule',
      tags: ['Cleaning'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, CleaningController.deleteSchedule);

  // Get cleaning dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get cleaning dashboard statistics',
      tags: ['Cleaning'],
    },
  }, CleaningController.getDashboardStats);
}

module.exports = cleaningRoutes;
