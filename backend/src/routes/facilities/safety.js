const SafetyController = require('../../controllers/facilities/safetyController');
const { authenticateToken } = require('../../middleware/auth');

async function safetyRoutes(fastify, options) {
  // Get all safety incidents
  fastify.get('/incidents', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all safety incidents',
      tags: ['Safety'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          type: { type: 'string', enum: ['injury', 'illness', 'near_miss', 'property_damage', 'fire', 'chemical_spill', 'theft', 'violence', 'other'] },
          severity: { type: 'string', enum: ['minor', 'moderate', 'major', 'critical', 'fatal'] },
          status: { type: 'string', enum: ['reported', 'under_investigation', 'resolved', 'closed'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, SafetyController.getAllIncidents);

  // Get safety incident by ID
  fastify.get('/incidents/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get safety incident by ID',
      tags: ['Safety'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, SafetyController.getIncidentById);

  // Create new safety incident
  fastify.post('/incidents', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new safety incident',
      tags: ['Safety'],
      body: {
        type: 'object',
        required: ['facilityId', 'incidentDate', 'incidentTime', 'type', 'severity', 'title', 'description', 'location'],
        properties: {
          facilityId: { type: 'number' },
          incidentDate: { type: 'string', format: 'date' },
          incidentTime: { type: 'string' },
          type: { type: 'string', enum: ['injury', 'illness', 'near_miss', 'property_damage', 'fire', 'chemical_spill', 'theft', 'violence', 'other'] },
          severity: { type: 'string', enum: ['minor', 'moderate', 'major', 'critical', 'fatal'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          location: { type: 'string' },
          immediateCause: { type: 'string' },
          rootCause: { type: 'string' },
          correctiveActions: { type: 'string' },
          preventiveActions: { type: 'string' },
          injuredPersons: { type: 'array' },
          witnesses: { type: 'array' },
          propertyDamage: { type: 'object' },
          medicalTreatment: { type: 'string' },
          workDaysLost: { type: 'integer' },
          restrictedWorkDays: { type: 'integer' },
          investigatedBy: { type: 'number' },
          investigationDate: { type: 'string', format: 'date' },
          attachments: { type: 'array' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          notifiedDepartments: { type: 'array' },
          externalAgenciesInvolved: { type: 'array' },
          costImpact: { type: 'number' },
          lessonsLearned: { type: 'string' },
        },
      },
    },
  }, SafetyController.createIncident);

  // Update safety incident
  fastify.put('/incidents/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update safety incident',
      tags: ['Safety'],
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
          incidentDate: { type: 'string', format: 'date' },
          incidentTime: { type: 'string' },
          type: { type: 'string', enum: ['injury', 'illness', 'near_miss', 'property_damage', 'fire', 'chemical_spill', 'theft', 'violence', 'other'] },
          severity: { type: 'string', enum: ['minor', 'moderate', 'major', 'critical', 'fatal'] },
          status: { type: 'string', enum: ['reported', 'under_investigation', 'resolved', 'closed'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          location: { type: 'string' },
          immediateCause: { type: 'string' },
          rootCause: { type: 'string' },
          correctiveActions: { type: 'string' },
          preventiveActions: { type: 'string' },
          injuredPersons: { type: 'array' },
          witnesses: { type: 'array' },
          propertyDamage: { type: 'object' },
          medicalTreatment: { type: 'string' },
          workDaysLost: { type: 'integer' },
          restrictedWorkDays: { type: 'integer' },
          investigatedBy: { type: 'number' },
          investigationDate: { type: 'string', format: 'date' },
          resolutionDate: { type: 'string', format: 'date' },
          attachments: { type: 'array' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          notifiedDepartments: { type: 'array' },
          externalAgenciesInvolved: { type: 'array' },
          costImpact: { type: 'number' },
          lessonsLearned: { type: 'string' },
        },
      },
    },
  }, SafetyController.updateIncident);

  // Delete safety incident
  fastify.delete('/incidents/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete safety incident',
      tags: ['Safety'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, SafetyController.deleteIncident);

  // Get safety dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get safety dashboard statistics',
      tags: ['Safety'],
    },
  }, SafetyController.getDashboardStats);
}

module.exports = safetyRoutes;
