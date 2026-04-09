const { MEPSystem, Facility } = require('../../models');
const { Op } = require('sequelize');

class MEPController {
  static async getAllSystems(request, reply) {
    try {
      const { page = 1, limit = 10, search, systemType, category, status, criticality, facilityId } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { systemNumber: { [Op.like]: `%${search}%` } },
          { name: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { manufacturer: { [Op.like]: `%${search}%` } },
          { model: { [Op.like]: `%${search}%` } },
          { serialNumber: { [Op.like]: `%${search}%` } },
        ];
      }

      if (systemType) {
        whereClause.systemType = systemType;
      }

      if (category) {
        whereClause.category = category;
      }

      if (status) {
        whereClause.status = status;
      }

      if (criticality) {
        whereClause.criticality = criticality;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      const { count, rows: systems } = await MEPSystem.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type'],
          },
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['systemType', 'ASC'], ['name', 'ASC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'MEP systems retrieved successfully',
        data: {
          systems,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: count,
            totalPages: Math.ceil(count / limit),
          },
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve MEP systems',
        error: error.message,
      });
    }
  }

  static async getSystemById(request, reply) {
    try {
      const { id } = request.params;
      const system = await MEPSystem.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!system) {
        return reply.status(404).send({
          success: false,
          message: 'MEP system not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'MEP system retrieved successfully',
        data: { system },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve MEP system',
        error: error.message,
      });
    }
  }

  static async createSystem(request, reply) {
    try {
      const systemData = {
        ...request.body,
        systemNumber: `MEP-${Date.now()}`,
        createdBy: request.user.id,
      };

      const system = await MEPSystem.create(systemData);

      // Fetch complete system with facility details
      const completeSystem = await MEPSystem.findByPk(system.id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type'],
          },
        ],
      });

      return reply.status(201).send({
        success: true,
        message: 'MEP system created successfully',
        data: { system: completeSystem },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create MEP system',
        error: error.message,
      });
    }
  }

  static async updateSystem(request, reply) {
    try {
      const { id } = request.params;
      const system = await MEPSystem.findByPk(id);

      if (!system) {
        return reply.status(404).send({
          success: false,
          message: 'MEP system not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle maintenance completion
      if (request.body.status === 'operational' && system.status === 'maintenance') {
        updateData.lastMaintenanceDate = new Date();
        
        // Calculate next maintenance date if interval is set
        if (request.body.maintenanceIntervalDays) {
          const nextDate = new Date();
          nextDate.setDate(nextDate.getDate() + parseInt(request.body.maintenanceIntervalDays));
          updateData.nextMaintenanceDate = nextDate;
        }
      }

      await system.update(updateData);

      // Fetch updated system with facility details
      const updatedSystem = await MEPSystem.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type'],
          },
        ],
      });

      return reply.status(200).send({
        success: true,
        message: 'MEP system updated successfully',
        data: { system: updatedSystem },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update MEP system',
        error: error.message,
      });
    }
  }

  static async deleteSystem(request, reply) {
    try {
      const { id } = request.params;
      const system = await MEPSystem.findByPk(id);

      if (!system) {
        return reply.status(404).send({
          success: false,
          message: 'MEP system not found',
        });
      }

      await system.destroy();

      return reply.status(200).send({
        success: true,
        message: 'MEP system deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete MEP system',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalSystems = await MEPSystem.count();
      const operationalSystems = await MEPSystem.count({ where: { status: 'operational' } });
      const maintenanceSystems = await MEPSystem.count({ where: { status: 'maintenance' } });
      const faultSystems = await MEPSystem.count({ where: { status: 'fault' } });
      const decommissionedSystems = await MEPSystem.count({ where: { status: 'decommissioned' } });

      const systemsByType = await MEPSystem.findAll({
        attributes: [
          'systemType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['systemType'],
      });

      const systemsByCategory = await MEPSystem.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      const systemsByStatus = await MEPSystem.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const systemsByCriticality = await MEPSystem.findAll({
        attributes: [
          'criticality',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['criticality'],
      });

      // Get systems with expiring warranties (next 30 days)
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const expiringWarranties = await MEPSystem.count({
        where: {
          warrantyExpiry: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      });

      // Get systems with expiring contracts (next 30 days)
      const expiringContracts = await MEPSystem.count({
        where: {
          contractExpiry: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      });

      // Get systems requiring maintenance (overdue)
      const overdueMaintenance = await MEPSystem.count({
        where: {
          nextMaintenanceDate: {
            [Op.lt]: new Date(),
          },
          status: 'operational',
        },
      });

      // Get systems with low efficiency
      const lowEfficiencySystems = await MEPSystem.count({
        where: {
          efficiency: {
            [Op.lt]: 70,
          },
          efficiency: { [Op.not]: null },
        },
      });

      // Get systems with high downtime
      const highDowntimeSystems = await MEPSystem.count({
        where: {
          downtime: {
            [Op.gt]: 10,
          },
          downtime: { [Op.not]: null },
        },
      });

      // Get systems at end of life
      const endOfLifeSystems = await MEPSystem.count({
        where: { lifecycleStatus: 'end_of_life' },
      });

      // Calculate average efficiency
      const avgEfficiency = await MEPSystem.aggregate('efficiency', 'AVG', {
        where: {
          efficiency: { [Op.not]: null },
        },
      });

      // Calculate average uptime
      const avgUptime = await MEPSystem.aggregate('uptime', 'AVG', {
        where: {
          uptime: { [Op.not]: null },
        },
      });

      // Get total replacement value
      const totalReplacementValue = await MEPSystem.sum('replacementValue') || 0;

      // Get total current value
      const totalCurrentValue = await MEPSystem.sum('currentValue') || 0;

      // Get total budget allocated
      const totalBudgetAllocated = await MEPSystem.sum('budgetAllocated') || 0;

      // Get total budget spent
      const totalBudgetSpent = await MEPSystem.sum('budgetSpent') || 0;

      return reply.status(200).send({
        success: true,
        message: 'MEP systems dashboard statistics retrieved successfully',
        data: {
          totalSystems,
          operationalSystems,
          maintenanceSystems,
          faultSystems,
          decommissionedSystems,
          expiringWarranties,
          expiringContracts,
          overdueMaintenance,
          lowEfficiencySystems,
          highDowntimeSystems,
          endOfLifeSystems,
          totalReplacementValue,
          totalCurrentValue,
          totalBudgetAllocated,
          totalBudgetSpent,
          avgEfficiency: Math.round(avgEfficiency * 100) / 100 || 0,
          avgUptime: Math.round(avgUptime * 100) / 100 || 0,
          systemsByType,
          systemsByCategory,
          systemsByStatus,
          systemsByCriticality,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve MEP systems dashboard statistics',
        error: error.message,
      });
    }
  }

  static async scheduleMaintenance(request, reply) {
    try {
      const { id } = request.params;
      const { maintenanceDate, maintenanceInterval, notes } = request.body;

      const system = await MEPSystem.findByPk(id);
      if (!system) {
        return reply.status(404).send({
          success: false,
          message: 'MEP system not found',
        });
      }

      const updateData = {
        status: 'maintenance',
        nextMaintenanceDate: maintenanceDate,
        maintenanceInterval,
        notes: notes || system.notes,
        updatedBy: request.user.id,
      };

      // Calculate next maintenance date if interval is set
      if (maintenanceInterval && maintenanceInterval !== 'as_needed') {
        const intervalDays = {
          daily: 1,
          weekly: 7,
          monthly: 30,
          quarterly: 90,
          semi_annually: 180,
          annually: 365,
        }[maintenanceInterval];

        if (intervalDays) {
          const nextDate = new Date(maintenanceDate);
          nextDate.setDate(nextDate.getDate() + intervalDays);
          updateData.nextMaintenanceDate = nextDate;
          updateData.maintenanceIntervalDays = intervalDays;
        }
      }

      await system.update(updateData);

      return reply.status(200).send({
        success: true,
        message: 'MEP system maintenance scheduled successfully',
        data: { system },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to schedule MEP system maintenance',
        error: error.message,
      });
    }
  }

  static async completeMaintenance(request, reply) {
    try {
      const { id } = request.params;
      const { maintenanceNotes, performance, efficiency, nextMaintenanceDate } = request.body;

      const system = await MEPSystem.findByPk(id);
      if (!system) {
        return reply.status(404).send({
          success: false,
          message: 'MEP system not found',
        });
      }

      const updateData = {
        status: 'operational',
        lastMaintenanceDate: new Date(),
        maintenanceNotes: maintenanceNotes || system.notes,
        updatedBy: request.user.id,
      };

      if (performance !== undefined) {
        updateData.performance = performance;
      }

      if (efficiency !== undefined) {
        updateData.efficiency = efficiency;
      }

      if (nextMaintenanceDate) {
        updateData.nextMaintenanceDate = nextMaintenanceDate;
      }

      await system.update(updateData);

      return reply.status(200).send({
        success: true,
        message: 'MEP system maintenance completed successfully',
        data: { system },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to complete MEP system maintenance',
        error: error.message,
      });
    }
  }
}

module.exports = MEPController;
