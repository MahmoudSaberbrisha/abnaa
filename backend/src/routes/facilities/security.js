const SecurityController = require('../../controllers/facilities/securityController');
const { authenticateToken } = require('../../middleware/auth');

async function securityRoutes(fastify, options) {
  // Get all security reports
  fastify.get('/reports', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all security reports',
      tags: ['Security'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          reportType: { type: 'string', enum: ['incident', 'theft', 'vandalism', 'unauthorized_access', 'safety_violation', 'suspicious_activity', 'emergency', 'other'] },
          category: { type: 'string', enum: ['criminal', 'administrative', 'operational', 'emergency', 'informational'] },
          severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          status: { type: 'string', enum: ['reported', 'under_investigation', 'resolved', 'closed', 'false_alarm'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, SecurityController.getAllReports);

  // Get security report by ID
  fastify.get('/reports/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get security report by ID',
      tags: ['Security'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, SecurityController.getReportById);

  // Create new security report
  fastify.post('/reports', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new security report',
      tags: ['Security'],
      body: {
        type: 'object',
        required: ['facilityId', 'reportType', 'category', 'severity', 'title', 'description', 'incidentDate', 'incidentTime', 'location', 'reportingParty'],
        properties: {
          facilityId: { type: 'number' },
          reportType: { type: 'string', enum: ['incident', 'theft', 'vandalism', 'unauthorized_access', 'safety_violation', 'suspicious_activity', 'emergency', 'other'] },
          category: { type: 'string', enum: ['criminal', 'administrative', 'operational', 'emergency', 'informational'] },
          severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          incidentDate: { type: 'string', format: 'date' },
          incidentTime: { type: 'string' },
          location: { type: 'string' },
          specificArea: { type: 'string' },
          reportingParty: { type: 'string', enum: ['security_staff', 'employee', 'visitor', 'contractor', 'automatic_system', 'anonymous'] },
          reporterName: { type: 'string' },
          reporterContact: { type: 'string' },
          reporterId: { type: 'number' },
          witnesses: { type: 'array' },
          suspects: { type: 'array' },
          victims: { type: 'array' },
          propertyDamage: { type: 'object' },
          stolenItems: { type: 'array' },
          estimatedLoss: { type: 'number' },
          actionsTaken: { type: 'string' },
          securityMeasures: { type: 'array' },
          evidence: { type: 'array' },
          cctvFootage: { type: 'boolean' },
          cctvReferences: { type: 'array' },
          photographs: { type: 'array' },
          documents: { type: 'array' },
          policeReported: { type: 'boolean' },
          policeReportNumber: { type: 'string' },
          policeContactOfficer: { type: 'string' },
          policeStation: { type: 'string' },
          insuranceClaim: { type: 'boolean' },
          claimNumber: { type: 'string' },
          confidentiality: { type: 'string', enum: ['public', 'internal', 'confidential', 'restricted'] },
          tags: { type: 'array' },
        },
      },
    },
  }, SecurityController.createReport);

  // Update security report
  fastify.put('/reports/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update security report',
      tags: ['Security'],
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
          reportType: { type: 'string', enum: ['incident', 'theft', 'vandalism', 'unauthorized_access', 'safety_violation', 'suspicious_activity', 'emergency', 'other'] },
          category: { type: 'string', enum: ['criminal', 'administrative', 'operational', 'emergency', 'informational'] },
          severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          status: { type: 'string', enum: ['reported', 'under_investigation', 'resolved', 'closed', 'false_alarm'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          incidentDate: { type: 'string', format: 'date' },
          incidentTime: { type: 'string' },
          location: { type: 'string' },
          specificArea: { type: 'string' },
          reportingParty: { type: 'string', enum: ['security_staff', 'employee', 'visitor', 'contractor', 'automatic_system', 'anonymous'] },
          reporterName: { type: 'string' },
          reporterContact: { type: 'string' },
          reporterId: { type: 'number' },
          witnesses: { type: 'array' },
          suspects: { type: 'array' },
          victims: { type: 'array' },
          propertyDamage: { type: 'object' },
          stolenItems: { type: 'array' },
          estimatedLoss: { type: 'number' },
          actionsTaken: { type: 'string' },
          securityMeasures: { type: 'array' },
          evidence: { type: 'array' },
          cctvFootage: { type: 'boolean' },
          cctvReferences: { type: 'array' },
          photographs: { type: 'array' },
          documents: { type: 'array' },
          policeReported: { type: 'boolean' },
          policeReportNumber: { type: 'string' },
          policeContactOfficer: { type: 'string' },
          policeStation: { type: 'string' },
          insuranceClaim: { type: 'boolean' },
          claimNumber: { type: 'string' },
          investigatedBy: { type: 'number' },
          investigationStartDate: { type: 'string', format: 'date' },
          investigationEndDate: { type: 'string', format: 'date' },
          investigationFindings: { type: 'string' },
          conclusions: { type: 'string' },
          recommendations: { type: 'array' },
          correctiveActions: { type: 'array' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          followUpActions: { type: 'string' },
          resolvedBy: { type: 'number' },
          resolutionDate: { type: 'string', format: 'date' },
          resolutionNotes: { type: 'string' },
          lessonsLearned: { type: 'string' },
          impactAssessment: { type: 'string' },
          riskLevel: { type: 'string', enum: ['very_low', 'low', 'medium', 'high', 'very_high'] },
          preventable: { type: 'boolean' },
          preventionMeasures: { type: 'array' },
          notifiedDepartments: { type: 'array' },
          externalAgencies: { type: 'array' },
          mediaCoverage: { type: 'boolean' },
          mediaNotes: { type: 'string' },
          legalImplications: { type: 'boolean' },
          legalNotes: { type: 'string' },
          confidentiality: { type: 'string', enum: ['public', 'internal', 'confidential', 'restricted'] },
          attachments: { type: 'array' },
          tags: { type: 'array' },
        },
      },
    },
  }, SecurityController.updateReport);

  // Delete security report
  fastify.delete('/reports/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete security report',
      tags: ['Security'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, SecurityController.deleteReport);

  // Start investigation
  fastify.post('/reports/:id/investigate', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Start security investigation',
      tags: ['Security'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          investigationNotes: { type: 'string' },
        },
      },
    },
  }, SecurityController.startInvestigation);

  // Close report
  fastify.post('/reports/:id/close', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Close security report',
      tags: ['Security'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          conclusions: { type: 'string' },
          recommendations: { type: 'array' },
          resolutionNotes: { type: 'string' },
        },
      },
    },
  }, SecurityController.closeReport);

  // Get security dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get security dashboard statistics',
      tags: ['Security'],
    },
  }, SecurityController.getDashboardStats);
}

module.exports = securityRoutes;
