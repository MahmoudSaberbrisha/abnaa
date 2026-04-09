const { EvacuationDrill, Facility } = require('../../models');
const { Op } = require('sequelize');

class EvacuationController {
  static async getAllDrills(request, reply) {
    try {
      const { page = 1, limit = 10, search, drillType, category, status, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { drillNumber: { [Op.like]: `%${search}%` } },
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
        ];
      }

      if (drillType) {
        whereClause.drillType = drillType;
      }

      if (category) {
        whereClause.category = category;
      }

      if (status) {
        whereClause.status = status;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      if (startDate && endDate) {
        whereClause.scheduledDate = {
          [Op.between]: [startDate, endDate],
        };
      } else if (startDate) {
        whereClause.scheduledDate = {
          [Op.gte]: startDate,
        };
      } else if (endDate) {
        whereClause.scheduledDate = {
          [Op.lte]: endDate,
        };
      }

      const { count, rows: drills } = await EvacuationDrill.findAndCountAll({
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
        order: [['scheduledDate', 'DESC'], ['scheduledTime', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Evacuation drills retrieved successfully',
        data: {
          drills,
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
        message: 'Failed to retrieve evacuation drills',
        error: error.message,
      });
    }
  }

  static async getDrillById(request, reply) {
    try {
      const { id } = request.params;
      const drill = await EvacuationDrill.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!drill) {
        return reply.status(404).send({
          success: false,
          message: 'Evacuation drill not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Evacuation drill retrieved successfully',
        data: { drill },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve evacuation drill',
        error: error.message,
      });
    }
  }

  static async createDrill(request, reply) {
    try {
      const drillData = {
        ...request.body,
        drillNumber: `ED-${Date.now()}`,
        createdBy: request.user.id,
      };

      const drill = await EvacuationDrill.create(drillData);

      // Fetch complete drill with facility details
      const completeDrill = await EvacuationDrill.findByPk(drill.id, {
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
        message: 'Evacuation drill created successfully',
        data: { drill: completeDrill },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create evacuation drill',
        error: error.message,
      });
    }
  }

  static async updateDrill(request, reply) {
    try {
      const { id } = request.params;
      const drill = await EvacuationDrill.findByPk(id);

      if (!drill) {
        return reply.status(404).send({
          success: false,
          message: 'Evacuation drill not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle drill start
      if (request.body.status === 'in_progress' && drill.status !== 'in_progress') {
        updateData.actualStartTime = new Date().toTimeString().slice(0, 5);
      }

      // Handle drill completion
      if ((request.body.status === 'completed' || request.body.status === 'cancelled') && 
          !['completed', 'cancelled'].includes(drill.status)) {
        updateData.actualEndTime = new Date().toTimeString().slice(0, 5);
        
        // Calculate actual duration if both times are available
        if (updateData.actualStartTime && updateData.actualEndTime) {
          const start = new Date(`2000-01-01T${updateData.actualStartTime}`);
          const end = new Date(`2000-01-01T${updateData.actualEndTime}`);
          updateData.actualDuration = Math.round((end - start) / (1000 * 60));
        }

        // Calculate participation rate
        if (request.body.expectedParticipants && request.body.actualParticipants) {
          updateData.participationRate = (request.body.actualParticipants / request.body.expectedParticipants) * 100;
        }

        // Calculate evacuation efficiency
        if (request.body.targetEvacuationTime && request.body.evacuationTime) {
          updateData.evacuationEfficiency = (request.body.targetEvacuationTime / request.body.evacuationTime) * 100;
        }
      }

      await drill.update(updateData);

      // Fetch updated drill with facility details
      const updatedDrill = await EvacuationDrill.findByPk(id, {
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
        message: 'Evacuation drill updated successfully',
        data: { drill: updatedDrill },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update evacuation drill',
        error: error.message,
      });
    }
  }

  static async deleteDrill(request, reply) {
    try {
      const { id } = request.params;
      const drill = await EvacuationDrill.findByPk(id);

      if (!drill) {
        return reply.status(404).send({
          success: false,
          message: 'Evacuation drill not found',
        });
      }

      await drill.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Evacuation drill deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete evacuation drill',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalDrills = await EvacuationDrill.count();
      const plannedDrills = await EvacuationDrill.count({ where: { status: 'planned' } });
      const scheduledDrills = await EvacuationDrill.count({ where: { status: 'scheduled' } });
      const inProgressDrills = await EvacuationDrill.count({ where: { status: 'in_progress' } });
      const completedDrills = await EvacuationDrill.count({ where: { status: 'completed' } });
      const cancelledDrills = await EvacuationDrill.count({ where: { status: 'cancelled' } });

      const drillsByType = await EvacuationDrill.findAll({
        attributes: [
          'drillType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['drillType'],
      });

      const drillsByCategory = await EvacuationDrill.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      const drillsByStatus = await EvacuationDrill.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const drillsByRating = await EvacuationDrill.findAll({
        attributes: [
          'overallRating',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['overallRating'],
      });

      // Get drills from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentDrills = await EvacuationDrill.count({
        where: {
          scheduledDate: {
            [Op.gte]: thirtyDaysAgo,
          },
        },
      });

      // Get drills from last 12 months
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const yearlyDrills = await EvacuationDrill.count({
        where: {
          scheduledDate: {
            [Op.gte]: twelveMonthsAgo,
          },
        },
      });

      // Calculate average performance metrics
      const avgPerformanceScore = await EvacuationDrill.aggregate('performanceScore', 'AVG', {
        where: {
          performanceScore: { [Op.not]: null },
        },
      });

      const avgEvacuationTime = await EvacuationDrill.aggregate('evacuationTime', 'AVG', {
        where: {
          evacuationTime: { [Op.not]: null },
        },
      });

      const avgEvacuationEfficiency = await EvacuationDrill.aggregate('evacuationEfficiency', 'AVG', {
        where: {
          evacuationEfficiency: { [Op.not]: null },
        },
      });

      const avgParticipationRate = await EvacuationDrill.aggregate('participationRate', 'AVG', {
        where: {
          participationRate: { [Op.not]: null },
        },
      });

      // Get drills with incidents
      const drillsWithIncidents = await EvacuationDrill.count({
        where: {
          incidents: { [Op.ne]: null },
        },
      });

      // Get drills with injuries
      const drillsWithInjuries = await EvacuationDrill.count({
        where: {
          injuries: { [Op.ne]: null },
        },
      });

      // Get compliant drills
      const compliantDrills = await EvacuationDrill.count({ where: { regulatoryCompliance: true } });

      // Get total cost
      const totalCost = await EvacuationDrill.sum('cost') || 0;

      return reply.status(200).send({
        success: true,
        message: 'Evacuation drills dashboard statistics retrieved successfully',
        data: {
          totalDrills,
          plannedDrills,
          scheduledDrills,
          inProgressDrills,
          completedDrills,
          cancelledDrills,
          recentDrills,
          yearlyDrills,
          drillsWithIncidents,
          drillsWithInjuries,
          compliantDrills,
          totalCost,
          avgPerformanceScore: Math.round(avgPerformanceScore * 100) / 100 || 0,
          avgEvacuationTime: Math.round(avgEvacuationTime) || 0,
          avgEvacuationEfficiency: Math.round(avgEvacuationEfficiency * 100) / 100 || 0,
          avgParticipationRate: Math.round(avgParticipationRate * 100) / 100 || 0,
          drillsByType,
          drillsByCategory,
          drillsByStatus,
          drillsByRating,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve evacuation drills dashboard statistics',
        error: error.message,
      });
    }
  }

  static async startDrill(request, reply) {
    try {
      const { id } = request.params;
      const { startTime } = request.body;

      const drill = await EvacuationDrill.findByPk(id);
      if (!drill) {
        return reply.status(404).send({
          success: false,
          message: 'Evacuation drill not found',
        });
      }

      await drill.update({
        status: 'in_progress',
        actualStartTime: startTime || new Date().toTimeString().slice(0, 5),
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Evacuation drill started successfully',
        data: { drill },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to start evacuation drill',
        error: error.message,
      });
    }
  }

  static async completeDrill(request, reply) {
    try {
      const { id } = request.params;
      const { 
        endTime, 
        actualParticipants, 
        evacuationTime, 
        successes, 
        challenges, 
        lessonsLearned, 
        performanceScore,
        overallRating 
      } = request.body;

      const drill = await EvacuationDrill.findByPk(id);
      if (!drill) {
        return reply.status(404).send({
          success: false,
          message: 'Evacuation drill not found',
        });
      }

      const updateData = {
        status: 'completed',
        actualEndTime: endTime || new Date().toTimeString().slice(0, 5),
        actualParticipants,
        evacuationTime,
        successes: Array.isArray(successes) ? successes : [],
        challenges: Array.isArray(challenges) ? challenges : [],
        lessonsLearned,
        performanceScore,
        overallRating,
        updatedBy: request.user.id,
      };

      // Calculate actual duration
      if (drill.actualStartTime && updateData.actualEndTime) {
        const start = new Date(`2000-01-01T${drill.actualStartTime}`);
        const end = new Date(`2000-01-01T${updateData.actualEndTime}`);
        updateData.actualDuration = Math.round((end - start) / (1000 * 60));
      }

      // Calculate efficiency metrics
      if (drill.expectedParticipants && updateData.actualParticipants) {
        updateData.participationRate = (updateData.actualParticipants / drill.expectedParticipants) * 100;
      }

      if (drill.targetEvacuationTime && updateData.evacuationTime) {
        updateData.evacuationEfficiency = (drill.targetEvacuationTime / updateData.evacuationTime) * 100;
      }

      await drill.update(updateData);

      return reply.status(200).send({
        success: true,
        message: 'Evacuation drill completed successfully',
        data: { drill },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to complete evacuation drill',
        error: error.message,
      });
    }
  }
}

module.exports = EvacuationController;
