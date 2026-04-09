const EvacuationController = require('../../controllers/facilities/evacuationController');
const { authenticateToken } = require('../../middleware/auth');

async function evacuationRoutes(fastify, options) {
  // Get all evacuation drills
  fastify.get('/drills', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all evacuation drills',
      tags: ['Evacuation'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          drillType: { type: 'string', enum: ['fire', 'earthquake', 'bomb_threat', 'chemical_spill', 'active_shooter', 'medical_emergency', 'weather', 'general', 'custom'] },
          category: { type: 'string', enum: ['scheduled', 'unscheduled', 'surprise', 'tabletop', 'full_scale', 'functional'] },
          status: { type: 'string', enum: ['planned', 'scheduled', 'in_progress', 'completed', 'cancelled', 'postponed'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, EvacuationController.getAllDrills);

  // Get evacuation drill by ID
  fastify.get('/drills/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get evacuation drill by ID',
      tags: ['Evacuation'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, EvacuationController.getDrillById);

  // Create new evacuation drill
  fastify.post('/drills', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new evacuation drill',
      tags: ['Evacuation'],
      body: {
        type: 'object',
        required: ['facilityId', 'drillType', 'category', 'title', 'scheduledDate', 'scheduledTime'],
        properties: {
          facilityId: { type: 'number' },
          drillType: { type: 'string', enum: ['fire', 'earthquake', 'bomb_threat', 'chemical_spill', 'active_shooter', 'medical_emergency', 'weather', 'general', 'custom'] },
          category: { type: 'string', enum: ['scheduled', 'unscheduled', 'surprise', 'tabletop', 'full_scale', 'functional'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          objectives: { type: 'array' },
          scenario: { type: 'string' },
          scheduledDate: { type: 'string', format: 'date' },
          scheduledTime: { type: 'string' },
          expectedParticipants: { type: 'integer' },
          evacuationRoutes: { type: 'array' },
          assemblyPoints: { type: 'array' },
          organizers: { type: 'array' },
          evaluators: { type: 'array' },
          emergencyServices: { type: 'array' },
          communicationMethods: { type: 'array' },
          equipmentTested: { type: 'array' },
          targetEvacuationTime: { type: 'integer' },
          cost: { type: 'number' },
          costCenter: { type: 'string' },
          notifications: { type: 'array' },
          frequency: { type: 'string', enum: ['monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'] },
        },
      },
    },
  }, EvacuationController.createDrill);

  // Update evacuation drill
  fastify.put('/drills/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update evacuation drill',
      tags: ['Evacuation'],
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
          drillType: { type: 'string', enum: ['fire', 'earthquake', 'bomb_threat', 'chemical_spill', 'active_shooter', 'medical_emergency', 'weather', 'general', 'custom'] },
          category: { type: 'string', enum: ['scheduled', 'unscheduled', 'surprise', 'tabletop', 'full_scale', 'functional'] },
          status: { type: 'string', enum: ['planned', 'scheduled', 'in_progress', 'completed', 'cancelled', 'postponed'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          objectives: { type: 'array' },
          scenario: { type: 'string' },
          scheduledDate: { type: 'string', format: 'date' },
          scheduledTime: { type: 'string' },
          actualStartTime: { type: 'string' },
          actualEndTime: { type: 'string' },
          duration: { type: 'integer' },
          actualDuration: { type: 'integer' },
          evacuationRoutes: { type: 'array' },
          assemblyPoints: { type: 'array' },
          expectedParticipants: { type: 'integer' },
          actualParticipants: { type: 'integer' },
          participationRate: { type: 'number' },
          organizers: { type: 'array' },
          evaluators: { type: 'array' },
          emergencyServices: { type: 'array' },
          communicationMethods: { type: 'array' },
          equipmentTested: { type: 'array' },
          weatherConditions: { type: 'object' },
          obstacles: { type: 'array' },
          successes: { type: 'array' },
          challenges: { type: 'array' },
          lessonsLearned: { type: 'string' },
          recommendations: { type: 'array' },
          correctiveActions: { type: 'array' },
          actionItems: { type: 'array' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          performanceScore: { type: 'number', minimum: 0, maximum: 100 },
          evacuationTime: { type: 'integer' },
          targetEvacuationTime: { type: 'integer' },
          evacuationEfficiency: { type: 'number' },
          communicationEffectiveness: { type: 'number', minimum: 0, maximum: 100 },
          staffResponse: { type: 'number', minimum: 0, maximum: 100 },
          participantCompliance: { type: 'number', minimum: 0, maximum: 100 },
          overallRating: { type: 'string', enum: ['excellent', 'good', 'satisfactory', 'needs_improvement', 'poor'] },
          cost: { type: 'number' },
          costCenter: { type: 'string' },
          notifications: { type: 'array' },
          reports: { type: 'array' },
          mediaCoverage: { type: 'boolean' },
          mediaNotes: { type: 'string' },
          regulatoryCompliance: { type: 'boolean' },
          complianceNotes: { type: 'string' },
          riskAssessment: { type: 'object' },
          safetyMeasures: { type: 'array' },
          incidents: { type: 'array' },
          injuries: { type: 'array' },
          medicalResponse: { type: 'object' },
          externalParticipants: { type: 'array' },
          feedback: { type: 'array' },
          attachments: { type: 'array' },
          nextDrillDate: { type: 'string', format: 'date' },
          frequency: { type: 'string', enum: ['monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'] },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, EvacuationController.updateDrill);

  // Delete evacuation drill
  fastify.delete('/drills/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete evacuation drill',
      tags: ['Evacuation'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, EvacuationController.deleteDrill);

  // Start evacuation drill
  fastify.post('/drills/:id/start', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Start evacuation drill',
      tags: ['Evacuation'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          startTime: { type: 'string' },
        },
      },
    },
  }, EvacuationController.startDrill);

  // Complete evacuation drill
  fastify.post('/drills/:id/complete', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Complete evacuation drill',
      tags: ['Evacuation'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          endTime: { type: 'string' },
          actualParticipants: { type: 'integer' },
          evacuationTime: { type: 'integer' },
          successes: { type: 'array' },
          challenges: { type: 'array' },
          lessonsLearned: { type: 'string' },
          performanceScore: { type: 'number', minimum: 0, maximum: 100 },
          overallRating: { type: 'string', enum: ['excellent', 'good', 'satisfactory', 'needs_improvement', 'poor'] },
        },
      },
    },
  }, EvacuationController.completeDrill);

  // Get evacuation drills dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get evacuation drills dashboard statistics',
      tags: ['Evacuation'],
    },
  }, EvacuationController.getDashboardStats);
}

module.exports = evacuationRoutes;
