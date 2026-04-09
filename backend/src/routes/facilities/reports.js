const ReportController = require('../../controllers/facilities/reportController');
const { authenticateToken } = require('../../middleware/auth');

async function reportRoutes(fastify, options) {
  // Get all facility reports
  fastify.get('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all facility reports',
      tags: ['Reports'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          reportType: { type: 'string', enum: ['operational', 'maintenance', 'safety', 'financial', 'compliance', 'performance', 'utilization', 'environmental', 'incident', 'audit', 'custom'] },
          category: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'ad_hoc', 'emergency', 'scheduled'] },
          status: { type: 'string', enum: ['draft', 'in_progress', 'completed', 'approved', 'rejected', 'archived'] },
          facilityId: { type: 'number' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, ReportController.getAllReports);

  // Get facility report by ID
  fastify.get('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get facility report by ID',
      tags: ['Reports'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ReportController.getReportById);

  // Create new facility report
  fastify.post('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new facility report',
      tags: ['Reports'],
      body: {
        type: 'object',
        required: ['facilityId', 'reportType', 'category', 'title'],
        properties: {
          facilityId: { type: 'number' },
          reportType: { type: 'string', enum: ['operational', 'maintenance', 'safety', 'financial', 'compliance', 'performance', 'utilization', 'environmental', 'incident', 'audit', 'custom'] },
          category: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'ad_hoc', 'emergency', 'scheduled'] },
          status: { type: 'string', enum: ['draft', 'in_progress', 'completed', 'approved', 'rejected', 'archived'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          reportPeriod: { type: 'object' },
          generatedDate: { type: 'string', format: 'date' },
          reviewedBy: { type: 'number' },
          reviewDate: { type: 'string', format: 'date' },
          approvedBy: { type: 'number' },
          approvalDate: { type: 'string', format: 'date' },
          publishedDate: { type: 'string', format: 'date' },
          distribution: { type: 'object' },
          data: { type: 'object' },
          metrics: { type: 'object' },
          charts: { type: 'object' },
          summary: { type: 'string' },
          findings: { type: 'object' },
          recommendations: { type: 'object' },
          actionItems: { type: 'object' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          followUpActions: { type: 'object' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent', 'critical'] },
          sensitivity: { type: 'string', enum: ['public', 'internal', 'confidential', 'restricted'] },
          complianceStatus: { type: 'string', enum: ['compliant', 'non_compliant', 'partial', 'not_applicable'] },
          complianceNotes: { type: 'string' },
          stakeholders: { type: 'object' },
          dataSource: { type: 'object' },
          methodology: { type: 'string' },
          limitations: { type: 'string' },
          assumptions: { type: 'string' },
          template: { type: 'string' },
          format: { type: 'string', enum: ['pdf', 'excel', 'word', 'powerpoint', 'html', 'json', 'csv'] },
          language: { type: 'string' },
          version: { type: 'string' },
          tags: { type: 'array' },
          attachments: { type: 'array' },
          relatedReports: { type: 'object' },
          archived: { type: 'boolean' },
          archiveDate: { type: 'string', format: 'date' },
          retentionPeriod: { type: 'integer' },
          accessLog: { type: 'object' },
          notifications: { type: 'object' },
          cost: { type: 'number' },
          costCenter: { type: 'string' },
          budgetAllocated: { type: 'number' },
          actualCost: { type: 'number' },
          variance: { type: 'number' },
          notes: { type: 'string' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, ReportController.createReport);

  // Update facility report
  fastify.put('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update facility report',
      tags: ['Reports'],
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
          reportType: { type: 'string', enum: ['operational', 'maintenance', 'safety', 'financial', 'compliance', 'performance', 'utilization', 'environmental', 'incident', 'audit', 'custom'] },
          category: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'ad_hoc', 'emergency', 'scheduled'] },
          status: { type: 'string', enum: ['draft', 'in_progress', 'completed', 'approved', 'rejected', 'archived'] },
          title: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          reportPeriod: { type: 'object' },
          generatedDate: { type: 'string', format: 'date' },
          reviewedBy: { type: 'number' },
          reviewDate: { type: 'string', format: 'date' },
          approvedBy: { type: 'number' },
          approvalDate: { type: 'string', format: 'date' },
          publishedDate: { type: 'string', format: 'date' },
          distribution: { type: 'object' },
          data: { type: 'object' },
          metrics: { type: 'object' },
          charts: { type: 'object' },
          summary: { type: 'string' },
          findings: { type: 'object' },
          recommendations: { type: 'object' },
          actionItems: { type: 'object' },
          followUpRequired: { type: 'boolean' },
          followUpDate: { type: 'string', format: 'date' },
          followUpActions: { type: 'object' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent', 'critical'] },
          sensitivity: { type: 'string', enum: ['public', 'internal', 'confidential', 'restricted'] },
          complianceStatus: { type: 'string', enum: ['compliant', 'non_compliant', 'partial', 'not_applicable'] },
          complianceNotes: { type: 'string' },
          stakeholders: { type: 'object' },
          dataSource: { type: 'object' },
          methodology: { type: 'string' },
          limitations: { type: 'string' },
          assumptions: { type: 'string' },
          template: { type: 'string' },
          format: { type: 'string', enum: ['pdf', 'excel', 'word', 'powerpoint', 'html', 'json', 'csv'] },
          language: { type: 'string' },
          version: { type: 'string' },
          tags: { type: 'array' },
          attachments: { type: 'array' },
          relatedReports: { type: 'object' },
          archived: { type: 'boolean' },
          archiveDate: { type: 'string', format: 'date' },
          retentionPeriod: { type: 'integer' },
          accessLog: { type: 'object' },
          notifications: { type: 'object' },
          cost: { type: 'number' },
          costCenter: { type: 'string' },
          budgetAllocated: { type: 'number' },
          actualCost: { type: 'number' },
          variance: { type: 'number' },
          notes: { type: 'string' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, ReportController.updateReport);

  // Delete facility report
  fastify.delete('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete facility report',
      tags: ['Reports'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ReportController.deleteReport);

  // Review facility report
  fastify.post('/:id/review', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Review facility report',
      tags: ['Reports'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          reviewNotes: { type: 'string' },
          complianceStatus: { type: 'string', enum: ['compliant', 'non_compliant', 'partial', 'not_applicable'] },
          complianceNotes: { type: 'string' },
        },
      },
    },
  }, ReportController.reviewReport);

  // Approve facility report
  fastify.post('/:id/approve', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Approve facility report',
      tags: ['Reports'],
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
          distribution: { type: 'object' },
          publishedDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, ReportController.approveReport);

  // Publish facility report
  fastify.post('/:id/publish', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Publish facility report',
      tags: ['Reports'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ReportController.publishReport);

  // Get facility reports dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get facility reports dashboard statistics',
      tags: ['Reports'],
    },
  }, ReportController.getDashboardStats);
}

module.exports = reportRoutes;
