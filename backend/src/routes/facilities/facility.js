const FacilityController = require('../../controllers/facilities/facilityController');
const { authenticateToken } = require('../../middleware/auth');

async function facilityRoutes(fastify, options) {
  // Get all facilities with pagination and filtering
  fastify.get('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all facilities',
      tags: ['Facilities'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          type: { type: 'string', enum: ['building', 'floor', 'room', 'outdoor', 'parking', 'warehouse', 'office', 'lab', 'workshop', 'other'] },
          status: { type: 'string', enum: ['active', 'inactive', 'maintenance', 'under_construction', 'closed'] },
          building: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                facilities: { type: 'array' },
                pagination: {
                  type: 'object',
                  properties: {
                    page: { type: 'number' },
                    limit: { type: 'number' },
                    total: { type: 'number' },
                    totalPages: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      },
    },
  }, FacilityController.getAll);

  // Get facility by ID
  fastify.get('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get facility by ID',
      tags: ['Facilities'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                facility: { type: 'object' },
              },
            },
          },
        },
      },
    },
  }, FacilityController.getById);

  // Create new facility
  fastify.post('/', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new facility',
      tags: ['Facilities'],
      body: {
        type: 'object',
        required: ['name', 'code', 'type'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 200 },
          code: { type: 'string', minLength: 2, maxLength: 50 },
          type: { type: 'string', enum: ['building', 'floor', 'room', 'outdoor', 'parking', 'warehouse', 'office', 'lab', 'workshop', 'other'] },
          status: { type: 'string', enum: ['active', 'inactive', 'maintenance', 'under_construction', 'closed'] },
          area: { type: 'number' },
          capacity: { type: 'integer' },
          floor: { type: 'integer' },
          building: { type: 'string' },
          location: { type: 'string' },
          description: { type: 'string' },
          responsiblePerson: { type: 'string' },
          contactPhone: { type: 'string' },
          contactEmail: { type: 'string', format: 'email' },
          operatingHours: { type: 'object' },
          accessibility: { type: 'boolean' },
          emergencyExits: { type: 'integer' },
          fireExtinguishers: { type: 'integer' },
          lastInspectionDate: { type: 'string', format: 'date' },
          nextInspectionDate: { type: 'string', format: 'date' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                facility: { type: 'object' },
              },
            },
          },
        },
      },
    },
  }, FacilityController.create);

  // Update facility
  fastify.put('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update facility',
      tags: ['Facilities'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 200 },
          code: { type: 'string', minLength: 2, maxLength: 50 },
          type: { type: 'string', enum: ['building', 'floor', 'room', 'outdoor', 'parking', 'warehouse', 'office', 'lab', 'workshop', 'other'] },
          status: { type: 'string', enum: ['active', 'inactive', 'maintenance', 'under_construction', 'closed'] },
          area: { type: 'number' },
          capacity: { type: 'integer' },
          floor: { type: 'integer' },
          building: { type: 'string' },
          location: { type: 'string' },
          description: { type: 'string' },
          responsiblePerson: { type: 'string' },
          contactPhone: { type: 'string' },
          contactEmail: { type: 'string', format: 'email' },
          operatingHours: { type: 'object' },
          accessibility: { type: 'boolean' },
          emergencyExits: { type: 'integer' },
          fireExtinguishers: { type: 'integer' },
          lastInspectionDate: { type: 'string', format: 'date' },
          nextInspectionDate: { type: 'string', format: 'date' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                facility: { type: 'object' },
              },
            },
          },
        },
      },
    },
  }, FacilityController.update);

  // Delete facility
  fastify.delete('/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete facility',
      tags: ['Facilities'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, FacilityController.delete);

  // Get dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get facilities dashboard statistics',
      tags: ['Facilities'],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                totalFacilities: { type: 'number' },
                activeFacilities: { type: 'number' },
                maintenanceFacilities: { type: 'number' },
                inactiveFacilities: { type: 'number' },
                facilitiesByType: { type: 'array' },
                facilitiesByStatus: { type: 'array' },
              },
            },
          },
        },
      },
    },
  }, FacilityController.getDashboardStats);
}

module.exports = facilityRoutes;
