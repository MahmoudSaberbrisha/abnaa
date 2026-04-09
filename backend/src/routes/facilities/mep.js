const MEPController = require('../../controllers/facilities/mepController');
const { authenticateToken } = require('../../middleware/auth');

async function mepRoutes(fastify, options) {
  // Get all MEP systems
  fastify.get('/systems', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get all MEP systems',
      tags: ['MEP'],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          search: { type: 'string' },
          systemType: { type: 'string', enum: ['electrical', 'plumbing', 'hvac', 'fire_suppression', 'elevator', 'lighting', 'security', 'data_network', 'building_automation', 'renewable_energy', 'other'] },
          category: { type: 'string', enum: ['power_distribution', 'lighting', 'emergency_power', 'fire_alarm', 'sprinkler', 'hvac_heating', 'hvac_cooling', 'ventilation', 'plumbing_supply', 'drainage', 'elevator_passenger', 'elevator_freight', 'access_control', 'cctv', 'intrusion_detection', 'data_cabling', 'wifi', 'other'] },
          status: { type: 'string', enum: ['operational', 'maintenance', 'fault', 'decommissioned', 'offline', 'testing'] },
          criticality: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          facilityId: { type: 'number' },
        },
      },
    },
  }, MEPController.getAllSystems);

  // Get MEP system by ID
  fastify.get('/systems/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get MEP system by ID',
      tags: ['MEP'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, MEPController.getSystemById);

  // Create new MEP system
  fastify.post('/systems', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Create new MEP system',
      tags: ['MEP'],
      body: {
        type: 'object',
        required: ['facilityId', 'systemType', 'category', 'name'],
        properties: {
          facilityId: { type: 'number' },
          systemType: { type: 'string', enum: ['electrical', 'plumbing', 'hvac', 'fire_suppression', 'elevator', 'lighting', 'security', 'data_network', 'building_automation', 'renewable_energy', 'other'] },
          category: { type: 'string', enum: ['power_distribution', 'lighting', 'emergency_power', 'fire_alarm', 'sprinkler', 'hvac_heating', 'hvac_cooling', 'ventilation', 'plumbing_supply', 'drainage', 'elevator_passenger', 'elevator_freight', 'access_control', 'cctv', 'intrusion_detection', 'data_cabling', 'wifi', 'other'] },
          status: { type: 'string', enum: ['operational', 'maintenance', 'fault', 'decommissioned', 'offline', 'testing'] },
          name: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          manufacturer: { type: 'string' },
          model: { type: 'string' },
          serialNumber: { type: 'string' },
          installationDate: { type: 'string', format: 'date' },
          warrantyExpiry: { type: 'string', format: 'date' },
          lastMaintenanceDate: { type: 'string', format: 'date' },
          nextMaintenanceDate: { type: 'string', format: 'date' },
          maintenanceInterval: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'] },
          maintenanceIntervalDays: { type: 'integer' },
          capacity: { type: 'number' },
          currentLoad: { type: 'number' },
          efficiency: { type: 'number', minimum: 0, maximum: 100 },
          performance: { type: 'number', minimum: 0, maximum: 100 },
          location: { type: 'string' },
          specifications: { type: 'object' },
          operatingParameters: { type: 'object' },
          alarmSettings: { type: 'object' },
          controlSettings: { type: 'object' },
          energyConsumption: { type: 'number' },
          operatingHours: { type: 'number' },
          uptime: { type: 'number', minimum: 0, maximum: 100 },
          downtime: { type: 'number', minimum: 0, maximum: 100 },
          criticality: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          responsibleDepartment: { type: 'string' },
          responsiblePerson: { type: 'string' },
          maintenanceProvider: { type: 'string', enum: ['internal', 'external', 'manufacturer', 'third_party'] },
          maintenanceContract: { type: 'string' },
          contractExpiry: { type: 'string', format: 'date' },
          serviceLevel: { type: 'string' },
          complianceStandards: { type: 'array' },
          lastInspectionDate: { type: 'string', format: 'date' },
          nextInspectionDate: { type: 'string', format: 'date' },
          inspectionResults: { type: 'object' },
          certifications: { type: 'array' },
          risks: { type: 'object' },
          replacementValue: { type: 'number' },
          depreciation: { type: 'number' },
          currentValue: { type: 'number' },
          lifecycleStatus: { type: 'string', enum: ['new', 'operational', 'mature', 'aging', 'end_of_life', 'obsolete'] },
          upgradePlan: { type: 'object' },
          budgetAllocated: { type: 'number' },
          budgetSpent: { type: 'number' },
          costCenter: { type: 'string' },
          notes: { type: 'string' },
          documents: { type: 'array' },
          images: { type: 'array' },
          monitoringEnabled: { type: 'boolean' },
          monitoringSystem: { type: 'string' },
          monitoringData: { type: 'object' },
          alerts: { type: 'object' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, MEPController.createSystem);

  // Update MEP system
  fastify.put('/systems/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Update MEP system',
      tags: ['MEP'],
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
          systemType: { type: 'string', enum: ['electrical', 'plumbing', 'hvac', 'fire_suppression', 'elevator', 'lighting', 'security', 'data_network', 'building_automation', 'renewable_energy', 'other'] },
          category: { type: 'string', enum: ['power_distribution', 'lighting', 'emergency_power', 'fire_alarm', 'sprinkler', 'hvac_heating', 'hvac_cooling', 'ventilation', 'plumbing_supply', 'drainage', 'elevator_passenger', 'elevator_freight', 'access_control', 'cctv', 'intrusion_detection', 'data_cabling', 'wifi', 'other'] },
          status: { type: 'string', enum: ['operational', 'maintenance', 'fault', 'decommissioned', 'offline', 'testing'] },
          name: { type: 'string', minLength: 3, maxLength: 200 },
          description: { type: 'string' },
          manufacturer: { type: 'string' },
          model: { type: 'string' },
          serialNumber: { type: 'string' },
          installationDate: { type: 'string', format: 'date' },
          warrantyExpiry: { type: 'string', format: 'date' },
          lastMaintenanceDate: { type: 'string', format: 'date' },
          nextMaintenanceDate: { type: 'string', format: 'date' },
          maintenanceInterval: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'] },
          maintenanceIntervalDays: { type: 'integer' },
          capacity: { type: 'number' },
          currentLoad: { type: 'number' },
          efficiency: { type: 'number', minimum: 0, maximum: 100 },
          performance: { type: 'number', minimum: 0, maximum: 100 },
          location: { type: 'string' },
          specifications: { type: 'object' },
          operatingParameters: { type: 'object' },
          alarmSettings: { type: 'object' },
          controlSettings: { type: 'object' },
          energyConsumption: { type: 'number' },
          operatingHours: { type: 'number' },
          uptime: { type: 'number', minimum: 0, maximum: 100 },
          downtime: { type: 'number', minimum: 0, maximum: 100 },
          criticality: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          responsibleDepartment: { type: 'string' },
          responsiblePerson: { type: 'string' },
          maintenanceProvider: { type: 'string', enum: ['internal', 'external', 'manufacturer', 'third_party'] },
          maintenanceContract: { type: 'string' },
          contractExpiry: { type: 'string', format: 'date' },
          serviceLevel: { type: 'string' },
          complianceStandards: { type: 'array' },
          lastInspectionDate: { type: 'string', format: 'date' },
          nextInspectionDate: { type: 'string', format: 'date' },
          inspectionResults: { type: 'object' },
          certifications: { type: 'array' },
          risks: { type: 'object' },
          replacementValue: { type: 'number' },
          depreciation: { type: 'number' },
          currentValue: { type: 'number' },
          lifecycleStatus: { type: 'string', enum: ['new', 'operational', 'mature', 'aging', 'end_of_life', 'obsolete'] },
          upgradePlan: { type: 'object' },
          budgetAllocated: { type: 'number' },
          budgetSpent: { type: 'number' },
          costCenter: { type: 'string' },
          notes: { type: 'string' },
          documents: { type: 'array' },
          images: { type: 'array' },
          monitoringEnabled: { type: 'boolean' },
          monitoringSystem: { type: 'string' },
          monitoringData: { type: 'object' },
          alerts: { type: 'object' },
          isActive: { type: 'boolean' },
        },
      },
    },
  }, MEPController.updateSystem);

  // Delete MEP system
  fastify.delete('/systems/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Delete MEP system',
      tags: ['MEP'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
    },
  }, MEPController.deleteSystem);

  // Schedule maintenance
  fastify.post('/systems/:id/schedule-maintenance', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Schedule MEP system maintenance',
      tags: ['MEP'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          maintenanceDate: { type: 'string', format: 'date' },
          maintenanceInterval: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'] },
          notes: { type: 'string' },
        },
      },
    },
  }, MEPController.scheduleMaintenance);

  // Complete maintenance
  fastify.post('/systems/:id/complete-maintenance', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Complete MEP system maintenance',
      tags: ['MEP'],
      params: {
        type: 'object',
        properties: {
          id: { type: 'number' },
        },
      },
      body: {
        type: 'object',
        properties: {
          maintenanceNotes: { type: 'string' },
          performance: { type: 'number', minimum: 0, maximum: 100 },
          efficiency: { type: 'number', minimum: 0, maximum: 100 },
          nextMaintenanceDate: { type: 'string', format: 'date' },
        },
      },
    },
  }, MEPController.completeMaintenance);

  // Get MEP systems dashboard statistics
  fastify.get('/dashboard/stats', {
    preHandler: [authenticateToken],
    schema: {
      description: 'Get MEP systems dashboard statistics',
      tags: ['MEP'],
    },
  }, MEPController.getDashboardStats);
}

module.exports = mepRoutes;
