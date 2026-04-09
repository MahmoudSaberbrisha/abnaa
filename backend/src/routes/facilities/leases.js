const LeaseController = require('../../controllers/facilities/leaseController');
const { authenticateToken } = require('../../middleware/auth');

async function leaseRoutes(fastify, options) {
  // Get all facility leases
  fastify.get('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all facility leases',
      tags: ['Leases'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          leaseType: { type: 'string', enum: ['commercial', 'residential', 'industrial', 'office', 'retail', 'warehouse', 'parking', 'land', 'equipment', 'other'] },
          category: { type: 'string', enum: ['owned', 'rented', 'leased', 'sublet', 'shared', 'temporary'] },
          status: { type: 'string', enum: ['draft', 'active', 'expired', 'terminated', 'suspended', 'renewed', 'pending'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, LeaseController.getAllLeases);

  // Get facility lease by ID
  fastify.get('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get facility lease by ID',
      tags: ['Leases'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, LeaseController.getLeaseById);

  // Create new facility lease
  fastify.post('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new facility lease',
      tags: ['Leases'],
      body: {
        type: 'object',
        required: ['facilityId', 'leaseType', 'category', 'title', 'landlord', 'startDate'],
        properties: {
          facilityId: { type: 'number' },
          leaseType: { type: 'string', enum: ['commercial', 'residential', 'industrial', 'office', 'retail', 'warehouse', 'parking', 'land', 'equipment', 'other'] },
          category: { type: 'string', enum: ['owned', 'rented', 'leased', 'sublet', 'shared', 'temporary'] },
          status: { type: 'string', enum: ['draft', 'active', 'expired', 'terminated', 'suspended', 'renewed', 'pending'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          landlord: { type: 'string', minLength: 2, maxLength: 200 },
          landlordContact: { type: 'string' },
          landlordPhone: { type: 'string', minLength: 5, maxLength: 20 },
          landlordEmail: { type: 'string', format: 'email' },
          landlordAddress: { type: 'string' },
          tenant: { type: 'string', minLength: 2, maxLength: 200 },
          tenantContact: { type: 'string' },
          tenantPhone: { type: 'string', minLength: 5, maxLength: 20 },
          tenantEmail: { type: 'string', format: 'email' },
          tenantAddress: { type: 'string' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          term: { type: 'string' },
          renewalTerms: { type: 'string' },
          autoRenew: { type: 'boolean' },
          renewalNotice: { type: 'integer' },
          rentAmount: { type: 'number' },
          rentFrequency: { type: 'string', enum: ['monthly', 'quarterly', 'annually', 'weekly', 'bi_weekly'] },
          rentCurrency: { type: 'string' },
          securityDeposit: { type: 'number' },
          depositHeld: { type: 'boolean' },
          depositRefundDate: { type: 'string', format: 'date' },
          depositRefundAmount: { type: 'number' },
          utilities: { type: 'object' },
          maintenance: { type: 'object' },
          insurance: { type: 'object' },
          taxes: { type: 'object' },
          lateFees: { type: 'object' },
          earlyTermination: { type: 'object' },
          useRestrictions: { type: 'object' },
          sublettingAllowed: { type: 'boolean' },
          sublettingTerms: { type: 'string' },
          assignmentAllowed: { type: 'boolean' },
          assignmentTerms: { type: 'string' },
          escalationClauses: { type: 'string' },
          forceMajeure: { type: 'string' },
          governingLaw: { type: 'string' },
          jurisdiction: { type: 'string' },
          disputeResolution: { type: 'string' },
          legalReview: { type: 'boolean' },
          legalReviewDate: { type: 'string', format: 'date' },
          legalReviewer: { type: 'string' },
          signedDate: { type: 'string', format: 'date' },
          effectiveDate: { type: 'string', format: 'date' },
          terminationDate: { type: 'string', format: 'date' },
          terminationReason: { type: 'string' },
          terminationNotice: { type: 'integer' },
          handoverDate: { type: 'string', format: 'date' },
          handoverCondition: { type: 'string', enum: ['excellent', 'good', 'fair', 'poor', 'damaged'] },
          handoverNotes: { type: 'string' },
          finalSettlement: { type: 'number' },
          documents: { type: 'array' },
          amendments: { type: 'object' },
          inspections: { type: 'object' },
          violations: { type: 'object' },
          costCenter: { type: 'string' },
          budgetAllocated: { type: 'number' },
          actualCost: { type: 'number' },
          variance: { type: 'number' },
          notes: { type: 'string' },
          attachments: { type: 'array' },
          alerts: { type: 'object' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, LeaseController.createLease);

  // Update facility lease
  fastify.put('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update facility lease',
      tags: ['Leases'],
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
          leaseType: { type: 'string', enum: ['commercial', 'residential', 'industrial', 'office', 'retail', 'warehouse', 'parking', 'land', 'equipment', 'other'] },
          category: { type: 'string', enum: ['owned', 'rented', 'leased', 'sublet', 'shared', 'temporary'] },
          status: { type: 'string', enum: ['draft', 'active', 'expired', 'terminated', 'suspended', 'renewed', 'pending'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          landlord: { type: 'string', minLength: 2, maxLength: 200 },
          landlordContact: { type: 'string' },
          landlordPhone: { type: 'string', minLength: 5, maxLength: 20 },
          landlordEmail: { type: 'string', format: 'email' },
          landlordAddress: { type: 'string' },
          tenant: { type: 'string', minLength: 2, maxLength: 200 },
          tenantContact: { type: 'string' },
          tenantPhone: { type: 'string', minLength: 5, maxLength: 20 },
          tenantEmail: { type: 'string', format: 'email' },
          tenantAddress: { type: 'string' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          term: { type: 'string' },
          renewalTerms: { type: 'string' },
          autoRenew: { type: 'boolean' },
          renewalNotice: { type: 'integer' },
          rentAmount: { type: 'number' },
          rentFrequency: { type: 'string', enum: ['monthly', 'quarterly', 'annually', 'weekly', 'bi_weekly'] },
          rentCurrency: { type: 'string' },
          securityDeposit: { type: 'number' },
          depositHeld: { type: 'boolean' },
          depositRefundDate: { type: 'string', format: 'date' },
          depositRefundAmount: { type: 'number' },
          utilities: { type: 'object' },
          maintenance: { type: 'object' },
          insurance: { type: 'object' },
          taxes: { type: 'object' },
          lateFees: { type: 'object' },
          earlyTermination: { type: 'object' },
          useRestrictions: { type: 'object' },
          sublettingAllowed: { type: 'boolean' },
          sublettingTerms: { type: 'string' },
          assignmentAllowed: { type: 'boolean' },
          assignmentTerms: { type: 'string' },
          escalationClauses: { type: 'string' },
          forceMajeure: { type: 'string' },
          governingLaw: { type: 'string' },
          jurisdiction: { type: 'string' },
          disputeResolution: { type: 'string' },
          legalReview: { type: 'boolean' },
          legalReviewDate: { type: 'string', format: 'date' },
          legalReviewer: { type: 'string' },
          signedDate: { type: 'string', format: 'date' },
          effectiveDate: { type: 'string', format: 'date' },
          terminationDate: { type: 'string', format: 'date' },
          terminationReason: { type: 'string' },
          terminationNotice: { type: 'integer' },
          handoverDate: { type: 'string', format: 'date' },
          handoverCondition: { type: 'string', enum: ['excellent', 'good', 'fair', 'poor', 'damaged'] },
          handoverNotes: { type: 'string' },
          finalSettlement: { type: 'number' },
          documents: { type: 'array' },
          amendments: { type: 'object' },
          inspections: { type: 'object' },
          violations: { type: 'object' },
          costCenter: { type: 'string' },
          budgetAllocated: { type: 'number' },
          actualCost: { type: 'number' },
          variance: { type: 'number' },
          notes: { type: 'string' },
          attachments: { type: 'array' },
          alerts: { type: 'object' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, LeaseController.updateLease);

  // Delete facility lease
  fastify.delete('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete facility lease',
      tags: ['Leases'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, LeaseController.deleteLease);

  // Terminate facility lease
  fastify.post('/:id/terminate', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Terminate facility lease',
      tags: ['Leases'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          terminationReason: { type: 'string' },
          terminationNotice: { type: 'integer' },
          handoverDate: { type: 'string', format: 'date' },
          handoverCondition: { type: 'string', enum: ['excellent', 'good', 'fair', 'poor', 'damaged'] },
          handoverNotes: { type: 'string' },
          finalSettlement: { type: 'number' },
        },
      },
    },
  }, LeaseController.terminateLease);

  // Renew facility lease
  fastify.post('/:id/renew', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Renew facility lease',
      tags: ['Leases'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          renewalTerms: { type: 'string' },
          newEndDate: { type: 'string', format: 'date' },
          rentAmount: { type: 'number' },
          securityDeposit: { type: 'number' },
        },
      },
    },
  }, LeaseController.renewLease);

  // Get facility leases dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get facility leases dashboard statistics',
      tags: ['Leases'],
    },
  }, LeaseController.getDashboardStats);
}

module.exports = leaseRoutes;
