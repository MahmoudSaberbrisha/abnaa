const ContractorController = require('../../controllers/facilities/contractorController');
const { authenticateToken } = require('../../middleware/auth');

async function contractorRoutes(fastify, options) {
  // Get all contractors
  fastify.get('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all contractors',
      tags: ['Contractors'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          type: { type: 'string', enum: ['cleaning', 'maintenance', 'security', 'pest_control', 'waste_management', 'landscaping', 'it_services', 'electrical', 'plumbing', 'hvac', 'general', 'specialized'] },
          status: { type: 'string', enum: ['active', 'inactive', 'suspended', 'blacklisted', 'under_review'] },
          category: { type: 'string', enum: ['individual', 'company', 'partnership', 'corporation'] },
          city: { type: 'string' },
          rating: { type: 'number', minimum: 0, maximum: 5 },
        },
      },
    },
  }, ContractorController.getAllContractors);

  // Get contractor by ID
  fastify.get('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get contractor by ID',
      tags: ['Contractors'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ContractorController.getContractorById);

  // Create new contractor
  fastify.post('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new contractor',
      tags: ['Contractors'],
      body: {
        type: 'object',
        required: ['companyName', 'type', 'contactPerson', 'phone', 'email', 'address', 'city', 'country'],
        properties: {
          companyName: { type: 'string', minLength: 2, maxLength: 200 },
          companyNameAr: { type: 'string', minLength: 2, maxLength: 200 },
          type: { type: 'string', enum: ['cleaning', 'maintenance', 'security', 'pest_control', 'waste_management', 'landscaping', 'it_services', 'electrical', 'plumbing', 'hvac', 'general', 'specialized'] },
          category: { type: 'string', enum: ['individual', 'company', 'partnership', 'corporation'] },
          status: { type: 'string', enum: ['active', 'inactive', 'suspended', 'blacklisted', 'under_review'] },
          registrationNumber: { type: 'string' },
          taxId: { type: 'string' },
          licenseNumber: { type: 'string' },
          licenseExpiryDate: { type: 'string', format: 'date' },
          insurancePolicyNumber: { type: 'string' },
          insuranceExpiryDate: { type: 'string', format: 'date' },
          contactPerson: { type: 'string', minLength: 2, maxLength: 100 },
          contactPersonTitle: { type: 'string' },
          phone: { type: 'string', minLength: 5, maxLength: 20 },
          mobile: { type: 'string', minLength: 5, maxLength: 20 },
          email: { type: 'string', format: 'email' },
          website: { type: 'string', format: 'uri' },
          address: { type: 'string' },
          city: { type: 'string' },
          state: { type: 'string' },
          postalCode: { type: 'string' },
          country: { type: 'string' },
          bankName: { type: 'string' },
          bankAccountNumber: { type: 'string' },
          iban: { type: 'string' },
          paymentTerms: { type: 'string' },
          creditLimit: { type: 'number' },
          services: { type: 'array' },
          specialties: { type: 'array' },
          certifications: { type: 'array' },
          experience: { type: 'integer' },
          employeeCount: { type: 'integer' },
          contractStartDate: { type: 'string', format: 'date' },
          contractEndDate: { type: 'string', format: 'date' },
          contractValue: { type: 'number' },
          notes: { type: 'string' },
          documents: { type: 'array' },
        },
      },
    },
  }, ContractorController.createContractor);

  // Update contractor
  fastify.put('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update contractor',
      tags: ['Contractors'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          companyName: { type: 'string', minLength: 2, maxLength: 200 },
          companyNameAr: { type: 'string', minLength: 2, maxLength: 200 },
          type: { type: 'string', enum: ['cleaning', 'maintenance', 'security', 'pest_control', 'waste_management', 'landscaping', 'it_services', 'electrical', 'plumbing', 'hvac', 'general', 'specialized'] },
          category: { type: 'string', enum: ['individual', 'company', 'partnership', 'corporation'] },
          status: { type: 'string', enum: ['active', 'inactive', 'suspended', 'blacklisted', 'under_review'] },
          registrationNumber: { type: 'string' },
          taxId: { type: 'string' },
          licenseNumber: { type: 'string' },
          licenseExpiryDate: { type: 'string', format: 'date' },
          insurancePolicyNumber: { type: 'string' },
          insuranceExpiryDate: { type: 'string', format: 'date' },
          contactPerson: { type: 'string', minLength: 2, maxLength: 100 },
          contactPersonTitle: { type: 'string' },
          phone: { type: 'string', minLength: 5, maxLength: 20 },
          mobile: { type: 'string', minLength: 5, maxLength: 20 },
          email: { type: 'string', format: 'email' },
          website: { type: 'string', format: 'uri' },
          address: { type: 'string' },
          city: { type: 'string' },
          state: { type: 'string' },
          postalCode: { type: 'string' },
          country: { type: 'string' },
          bankName: { type: 'string' },
          bankAccountNumber: { type: 'string' },
          iban: { type: 'string' },
          paymentTerms: { type: 'string' },
          creditLimit: { type: 'number' },
          services: { type: 'array' },
          specialties: { type: 'array' },
          certifications: { type: 'array' },
          experience: { type: 'integer' },
          employeeCount: { type: 'integer' },
          rating: { type: 'number', minimum: 0, maximum: 5 },
          reviewCount: { type: 'integer' },
          contractStartDate: { type: 'string', format: 'date' },
          contractEndDate: { type: 'string', format: 'date' },
          contractValue: { type: 'number' },
          performanceScore: { type: 'number', minimum: 0, maximum: 100 },
          lastPerformanceReview: { type: 'string', format: 'date' },
          notes: { type: 'string' },
          documents: { type: 'array' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, ContractorController.updateContractor);

  // Delete contractor
  fastify.delete('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete contractor',
      tags: ['Contractors'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, ContractorController.deleteContractor);

  // Update contractor rating
  fastify.post('/:id/rating', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update contractor rating',
      tags: ['Contractors'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        required: ['rating'],
        properties: {
          rating: { type: 'number', minimum: 1, maximum: 5 },
          review: { type: 'string' },
        },
      },
    },
  }, ContractorController.updateRating);

  // Get contractor dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get contractor dashboard statistics',
      tags: ['Contractors'],
    },
  }, ContractorController.getDashboardStats);
}

module.exports = contractorRoutes;
