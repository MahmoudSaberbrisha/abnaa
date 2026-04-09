const SatisfactionController = require('../../controllers/facilities/satisfactionController');
const { authenticateToken } = require('../../middleware/auth');

async function satisfactionRoutes(fastify, options) {
  // Get all satisfaction surveys
  fastify.get('/surveys', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all satisfaction surveys',
      tags: ['Satisfaction'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          type: { type: 'string', enum: ['general', 'cleaning', 'maintenance', 'safety', 'security', 'accessibility', 'services', 'equipment', 'environment', 'staff'] },
          category: { type: 'string', enum: ['resident', 'visitor', 'employee', 'tenant', 'student', 'patient', 'customer'] },
          status: { type: 'string', enum: ['draft', 'active', 'paused', 'completed', 'archived'] },
          facilityId: { type: 'number' },
        },
      },
    },
  }, SatisfactionController.getAllSurveys);

  // Get satisfaction survey by ID
  fastify.get('/surveys/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get satisfaction survey by ID',
      tags: ['Satisfaction'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, SatisfactionController.getSurveyById);

  // Create new satisfaction survey
  fastify.post('/surveys', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new satisfaction survey',
      tags: ['Satisfaction'],
      body: {
        type: 'object',
        required: ['facilityId', 'title', 'type', 'category', 'questions'],
        properties: {
          facilityId: { type: 'number' },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          type: { type: 'string', enum: ['general', 'cleaning', 'maintenance', 'safety', 'security', 'accessibility', 'services', 'equipment', 'environment', 'staff'] },
          category: { type: 'string', enum: ['resident', 'visitor', 'employee', 'tenant', 'student', 'patient', 'customer'] },
          status: { type: 'string', enum: ['draft', 'active', 'paused', 'completed', 'archived'] },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          targetAudience: { type: 'object' },
          maxResponses: { type: 'integer' },
          isAnonymous: { type: 'boolean' },
          requiresLogin: { type: 'boolean' },
          questions: { type: 'array' },
        },
      },
    },
  }, SatisfactionController.createSurvey);

  // Update satisfaction survey
  fastify.put('/surveys/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update satisfaction survey',
      tags: ['Satisfaction'],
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
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          type: { type: 'string', enum: ['general', 'cleaning', 'maintenance', 'safety', 'security', 'accessibility', 'services', 'equipment', 'environment', 'staff'] },
          category: { type: 'string', enum: ['resident', 'visitor', 'employee', 'tenant', 'student', 'patient', 'customer'] },
          status: { type: 'string', enum: ['draft', 'active', 'paused', 'completed', 'archived'] },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          targetAudience: { type: 'object' },
          maxResponses: { type: 'integer' },
          currentResponses: { type: 'integer' },
          isAnonymous: { type: 'boolean' },
          requiresLogin: { type: 'boolean' },
          questions: { type: 'array' },
          overallRating: { type: 'number', minimum: 0, maximum: 5 },
          responseRate: { type: 'number' },
          averageCompletionTime: { type: 'integer' },
          satisfactionScore: { type: 'number', minimum: 0, maximum: 100 },
          netPromoterScore: { type: 'integer' },
          sentiment: { type: 'string', enum: ['very_negative', 'negative', 'neutral', 'positive', 'very_positive'] },
          keyFindings: { type: 'array' },
          recommendations: { type: 'array' },
          actionItems: { type: 'array' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          sharedWith: { type: 'array' },
          reportGenerated: { type: 'boolean' },
          reportDate: { type: 'string', format: 'date' },
          reportUrl: { type: 'string' },
        },
      },
    },
  }, SatisfactionController.updateSurvey);

  // Delete satisfaction survey
  fastify.delete('/surveys/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete satisfaction survey',
      tags: ['Satisfaction'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, SatisfactionController.deleteSurvey);

  // Get all satisfaction responses
  fastify.get('/responses', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all satisfaction responses',
      tags: ['Satisfaction'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          surveyId: { type: 'number' },
          facilityId: { type: 'number' },
          sentiment: { type: 'string', enum: ['very_negative', 'negative', 'neutral', 'positive', 'very_positive'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          followUpRequested: { type: 'boolean' },
        },
      },
    },
  }, SatisfactionController.getAllResponses);

  // Submit satisfaction response
  fastify.post('/responses', {
    schema: {
      description: 'Submit satisfaction response',
      tags: ['Satisfaction'],
      body: {
        type: 'object',
        required: ['surveyId', 'facilityId', 'responses'],
        properties: {
          surveyId: { type: 'number' },
          facilityId: { type: 'number' },
          respondentInfo: { type: 'object' },
          responses: { type: 'array' },
          overallRating: { type: 'number', minimum: 0, maximum: 5 },
          satisfactionScore: { type: 'number', minimum: 0, maximum: 100 },
          netPromoterScore: { type: 'integer', minimum: 0, maximum: 10 },
          sentiment: { type: 'string', enum: ['very_negative', 'negative', 'neutral', 'positive', 'very_positive'] },
          completionTime: { type: 'integer' },
          deviceType: { type: 'string', enum: ['desktop', 'mobile', 'tablet', 'other'] },
          browser: { type: 'string' },
          location: { type: 'object' },
          feedback: { type: 'string' },
          suggestions: { type: 'string' },
          followUpRequested: { type: 'boolean' },
          followUpContact: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          tags: { type: 'array' },
        },
      },
    },
  }, SatisfactionController.submitResponse);

  // Get satisfaction dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get satisfaction dashboard statistics',
      tags: ['Satisfaction'],
    },
  }, SatisfactionController.getDashboardStats);
}

module.exports = satisfactionRoutes;
