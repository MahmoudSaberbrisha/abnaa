const AfterHoursController = require('../../controllers/facilities/afterHoursController');
const { authenticateToken } = require('../../middleware/auth');

async function afterHoursRoutes(fastify, options) {
  // Get all after-hours access requests
  fastify.get('/requests', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all after-hours access requests',
      tags: ['AfterHours'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          requestType: { type: 'string', enum: ['individual', 'group', 'contractor', 'emergency', 'maintenance', 'special_event'] },
          status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed', 'no_show'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, AfterHoursController.getAllRequests);

  // Get after-hours access request by ID
  fastify.get('/requests/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get after-hours access request by ID',
      tags: ['AfterHours'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, AfterHoursController.getRequestById);

  // Create new after-hours access request
  fastify.post('/requests', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new after-hours access request',
      tags: ['AfterHours'],
      body: {
        type: 'object',
        required: ['facilityId', 'requestType', 'requesterName', 'requesterType', 'contactPhone', 'accessDate', 'startTime', 'endTime', 'accessAreas', 'purpose', 'purposeDescription'],
        properties: {
          facilityId: { type: 'number' },
          requestType: { type: 'string', enum: ['individual', 'group', 'contractor', 'emergency', 'maintenance', 'special_event'] },
          requesterName: { type: 'string', minLength: 2, maxLength: 200 },
          requesterId: { type: 'number' },
          requesterType: { type: 'string', enum: ['employee', 'contractor', 'visitor', 'student', 'tenant', 'other'] },
          department: { type: 'string' },
          position: { type: 'string' },
          contactPhone: { type: 'string', minLength: 5, maxLength: 20 },
          contactEmail: { type: 'string', format: 'email' },
          accessDate: { type: 'string', format: 'date' },
          startTime: { type: 'string' },
          endTime: { type: 'string' },
          duration: { type: 'integer' },
          accessAreas: { type: 'array' },
          purpose: { type: 'string', enum: ['work', 'maintenance', 'emergency', 'meeting', 'event', 'delivery', 'pickup', 'other'] },
          purposeDescription: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          escortRequired: { type: 'boolean' },
          escortName: { type: 'string' },
          escortContact: { type: 'string' },
          securityClearance: { type: 'string', enum: ['none', 'basic', 'enhanced', 'high', 'top_secret'] },
          backgroundCheck: { type: 'boolean' },
          backgroundCheckDate: { type: 'string', format: 'date' },
          specialInstructions: { type: 'string' },
          equipmentProvided: { type: 'array' },
          insuranceRequired: { type: 'boolean' },
          insurancePolicyNumber: { type: 'string' },
          liabilityWaiver: { type: 'boolean' },
          cost: { type: 'number' },
          costCenter: { type: 'string' },
          notes: { type: 'string' },
          attachments: { type: 'array' },
        },
      },
    },
  }, AfterHoursController.createRequest);

  // Update after-hours access request
  fastify.put('/requests/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update after-hours access request',
      tags: ['AfterHours'],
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
          requestType: { type: 'string', enum: ['individual', 'group', 'contractor', 'emergency', 'maintenance', 'special_event'] },
          requesterName: { type: 'string', minLength: 2, maxLength: 200 },
          requesterId: { type: 'number' },
          requesterType: { type: 'string', enum: ['employee', 'contractor', 'visitor', 'student', 'tenant', 'other'] },
          department: { type: 'string' },
          position: { type: 'string' },
          contactPhone: { type: 'string', minLength: 5, maxLength: 20 },
          contactEmail: { type: 'string', format: 'email' },
          accessDate: { type: 'string', format: 'date' },
          startTime: { type: 'string' },
          endTime: { type: 'string' },
          duration: { type: 'integer' },
          accessAreas: { type: 'array' },
          purpose: { type: 'string', enum: ['work', 'maintenance', 'emergency', 'meeting', 'event', 'delivery', 'pickup', 'other'] },
          purposeDescription: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed', 'no_show'] },
          approvedBy: { type: 'number' },
          approvalDate: { type: 'string', format: 'date' },
          rejectionReason: { type: 'string' },
          actualEntryTime: { type: 'string' },
          actualExitTime: { type: 'string' },
          actualDuration: { type: 'integer' },
          escortRequired: { type: 'boolean' },
          escortName: { type: 'string' },
          escortContact: { type: 'string' },
          securityClearance: { type: 'string', enum: ['none', 'basic', 'enhanced', 'high', 'top_secret'] },
          backgroundCheck: { type: 'boolean' },
          backgroundCheckDate: { type: 'string', format: 'date' },
          specialInstructions: { type: 'string' },
          equipmentProvided: { type: 'array' },
          accessCode: { type: 'string' },
          accessCodeExpiry: { type: 'string', format: 'date' },
          keyCardIssued: { type: 'boolean' },
          keyCardId: { type: 'number' },
          keyCardReturnDate: { type: 'string', format: 'date' },
          insuranceRequired: { type: 'boolean' },
          insurancePolicyNumber: { type: 'string' },
          liabilityWaiver: { type: 'boolean' },
          waiverSignedDate: { type: 'string', format: 'date' },
          cost: { type: 'number' },
          costCenter: { type: 'string' },
          invoiceNumber: { type: 'string' },
          paid: { type: 'boolean' },
          paymentDate: { type: 'string', format: 'date' },
          notes: { type: 'string' },
          attachments: { type: 'array' },
          securityNotes: { type: 'string' },
          incidentReported: { type: 'boolean' },
          incidentDescription: { type: 'string' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, AfterHoursController.updateRequest);

  // Delete after-hours access request
  fastify.delete('/requests/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete after-hours access request',
      tags: ['AfterHours'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, AfterHoursController.deleteRequest);

  // Approve after-hours access request
  fastify.post('/requests/:id/approve', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Approve after-hours access request',
      tags: ['AfterHours'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          approvalNotes: { type: 'string' },
          accessCode: { type: 'string' },
        },
      },
    },
  }, AfterHoursController.approveRequest);

  // Reject after-hours access request
  fastify.post('/requests/:id/reject', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Reject after-hours access request',
      tags: ['AfterHours'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        required: ['rejectionReason'],
        properties: {
          rejectionReason: { type: 'string' },
        },
      },
    },
  }, AfterHoursController.rejectRequest);

  // Get after-hours access dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get after-hours access dashboard statistics',
      tags: ['AfterHours'],
    },
  }, AfterHoursController.getDashboardStats);
}

module.exports = afterHoursRoutes;
