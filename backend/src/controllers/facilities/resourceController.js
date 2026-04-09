const { ResourceConsumption, Facility } = require('../../models');
const { Op } = require('sequelize');

class ResourceController {
  static async getAllConsumption(request, reply) {
    try {
      const { page = 1, limit = 10, search, resourceType, consumptionType, facilityId, period, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { recordNumber: { [Op.like]: `%${search}%` } },
          { meterNumber: { [Op.like]: `%${search}%` } },
          { department: { [Op.like]: `%${search}%` } },
          { category: { [Op.like]: `%${search}%` } },
        ];
      }

      if (resourceType) {
        whereClause.resourceType = resourceType;
      }

      if (consumptionType) {
        whereClause.consumptionType = consumptionType;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      if (period) {
        whereClause.period = period;
      }

      if (startDate && endDate) {
        whereClause.readingDate = {
          [Op.between]: [startDate, endDate],
        };
      } else if (startDate) {
        whereClause.readingDate = {
          [Op.gte]: startDate,
        };
      } else if (endDate) {
        whereClause.readingDate = {
          [Op.lte]: endDate,
        };
      }

      const { count, rows: consumption } = await ResourceConsumption.findAndCountAll({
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
        order: [['readingDate', 'DESC'], ['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Resource consumption records retrieved successfully',
        data: {
          consumption,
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
        message: 'Failed to retrieve resource consumption records',
        error: error.message,
      });
    }
  }

  static async getConsumptionById(request, reply) {
    try {
      const { id } = request.params;
      const consumption = await ResourceConsumption.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!consumption) {
        return reply.status(404).send({
          success: false,
          message: 'Resource consumption record not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Resource consumption record retrieved successfully',
        data: { consumption },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve resource consumption record',
        error: error.message,
      });
    }
  }

  static async createConsumption(request, reply) {
    try {
      const consumptionData = {
        ...request.body,
        recordNumber: `RC-${Date.now()}`,
        createdBy: request.user.id,
      };

      // Calculate variance and percentage if baseline is provided
      if (consumptionData.baseline) {
        consumptionData.variance = consumptionData.value - consumptionData.baseline;
        consumptionData.variancePercentage = (consumptionData.variance / consumptionData.baseline) * 100;
      }

      // Calculate target achievement if target is provided
      if (consumptionData.target) {
        consumptionData.targetAchieved = consumptionData.value <= consumptionData.target;
      }

      const consumption = await ResourceConsumption.create(consumptionData);

      // Fetch the complete record with facility details
      const completeConsumption = await ResourceConsumption.findByPk(consumption.id, {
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
        message: 'Resource consumption record created successfully',
        data: { consumption: completeConsumption },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create resource consumption record',
        error: error.message,
      });
    }
  }

  static async updateConsumption(request, reply) {
    try {
      const { id } = request.params;
      const consumption = await ResourceConsumption.findByPk(id);

      if (!consumption) {
        return reply.status(404).send({
          success: false,
          message: 'Resource consumption record not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Recalculate variance and percentage if baseline is provided
      if (updateData.baseline !== undefined && updateData.value !== undefined) {
        updateData.variance = updateData.value - updateData.baseline;
        updateData.variancePercentage = (updateData.variance / updateData.baseline) * 100;
      }

      // Recalculate target achievement if target is provided
      if (updateData.target !== undefined && updateData.value !== undefined) {
        updateData.targetAchieved = updateData.value <= updateData.target;
      }

      await consumption.update(updateData);

      // Fetch the updated record with facility details
      const updatedConsumption = await ResourceConsumption.findByPk(id, {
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
        message: 'Resource consumption record updated successfully',
        data: { consumption: updatedConsumption },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update resource consumption record',
        error: error.message,
      });
    }
  }

  static async deleteConsumption(request, reply) {
    try {
      const { id } = request.params;
      const consumption = await ResourceConsumption.findByPk(id);

      if (!consumption) {
        return reply.status(404).send({
          success: false,
          message: 'Resource consumption record not found',
        });
      }

      await consumption.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Resource consumption record deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete resource consumption record',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalRecords = await ResourceConsumption.count();
      const verifiedRecords = await ResourceConsumption.count({ where: { verified: true } });
      const alertTriggered = await ResourceConsumption.count({ where: { alertTriggered: true } });
      const targetAchieved = await ResourceConsumption.count({ where: { targetAchieved: true } });

      const consumptionByType = await ResourceConsumption.findAll({
        attributes: [
          'resourceType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
          [require('sequelize').fn('SUM', require('sequelize').col('value')), 'totalValue'],
          [require('sequelize').fn('SUM', require('sequelize').col('cost')), 'totalCost'],
        ],
        group: ['resourceType'],
      });

      const consumptionByPeriod = await ResourceConsumption.findAll({
        attributes: [
          'period',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['period'],
      });

      const consumptionByFacility = await ResourceConsumption.findAll({
        attributes: [
          'facilityId',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
          [require('sequelize').fn('SUM', require('sequelize').col('value')), 'totalValue'],
          [require('sequelize').fn('SUM', require('sequelize').col('cost')), 'totalCost'],
        ],
        group: ['facilityId'],
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code'],
          },
        ],
      });

      // Get current month consumption
      const currentMonth = new Date();
      currentMonth.setDate(1);
      const nextMonth = new Date(currentMonth);
      nextMonth.setMonth(nextMonth.getMonth() + 1);

      const currentMonthConsumption = await ResourceConsumption.findAll({
        where: {
          readingDate: {
            [Op.gte]: currentMonth,
            [Op.lt]: nextMonth,
          },
        },
        attributes: [
          'resourceType',
          [require('sequelize').fn('SUM', require('sequelize').col('value')), 'totalValue'],
          [require('sequelize').fn('SUM', require('sequelize').col('cost')), 'totalCost'],
        ],
        group: ['resourceType'],
      });

      // Get previous month consumption for comparison
      const previousMonth = new Date(currentMonth);
      previousMonth.setMonth(previousMonth.getMonth() - 1);

      const previousMonthConsumption = await ResourceConsumption.findAll({
        where: {
          readingDate: {
            [Op.gte]: previousMonth,
            [Op.lt]: currentMonth,
          },
        },
        attributes: [
          'resourceType',
          [require('sequelize').fn('SUM', require('sequelize').col('value')), 'totalValue'],
          [require('sequelize').fn('SUM', require('sequelize').col('cost')), 'totalCost'],
        ],
        group: ['resourceType'],
      });

      // Calculate total carbon footprint
      const totalCarbonFootprint = await ResourceConsumption.sum('carbonFootprint') || 0;

      // Calculate average sustainability score
      const avgSustainabilityScore = await ResourceConsumption.aggregate('sustainabilityScore', 'AVG', {
        where: {
          sustainabilityScore: { [Op.not]: null },
        },
      });

      return reply.status(200).send({
        success: true,
        message: 'Resource conservation dashboard statistics retrieved successfully',
        data: {
          totalRecords,
          verifiedRecords,
          alertTriggered,
          targetAchieved,
          totalCarbonFootprint,
          avgSustainabilityScore: Math.round(avgSustainabilityScore * 100) / 100 || 0,
          consumptionByType,
          consumptionByPeriod,
          consumptionByFacility,
          currentMonthConsumption,
          previousMonthConsumption,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve resource conservation dashboard statistics',
        error: error.message,
      });
    }
  }

  static async getConsumptionTrends(request, reply) {
    try {
      const { resourceType, facilityId, period = 'monthly', months = 12 } = request.query;
      
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - parseInt(months));

      const whereClause = {
        readingDate: {
          [Op.gte]: startDate,
        },
      };

      if (resourceType) {
        whereClause.resourceType = resourceType;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      const trends = await ResourceConsumption.findAll({
        where: whereClause,
        attributes: [
          [require('sequelize').fn('DATE_FORMAT', require('sequelize').col('readingDate'), '%Y-%m'), 'period'],
          [require('sequelize').fn('SUM', require('sequelize').col('value')), 'totalValue'],
          [require('sequelize').fn('SUM', require('sequelize').col('cost')), 'totalCost'],
          [require('sequelize').fn('AVG', require('sequelize').col('efficiency')), 'avgEfficiency'],
        ],
        group: [require('sequelize').fn('DATE_FORMAT', require('sequelize').col('readingDate'), '%Y-%m')],
        order: [[require('sequelize').fn('DATE_FORMAT', require('sequelize').col('readingDate'), '%Y-%m'), 'ASC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Consumption trends retrieved successfully',
        data: { trends },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve consumption trends',
        error: error.message,
      });
    }
  }
}

module.exports = ResourceController;
