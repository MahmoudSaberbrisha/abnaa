const { CleaningSchedule, Facility } = require('../../models');
const { Op } = require('sequelize');

class CleaningController {
  static async getAllSchedules(request, reply) {
    try {
      const { page = 1, limit = 10, search, status, priority, taskType, cleaningType, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { scheduleNumber: { [Op.like]: `%${search}%` } },
        ];
      }

      if (status) {
        whereClause.status = status;
      }

      if (priority) {
        whereClause.priority = priority;
      }

      if (taskType) {
        whereClause.taskType = taskType;
      }

      if (cleaningType) {
        whereClause.cleaningType = cleaningType;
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

      const { count, rows: schedules } = await CleaningSchedule.findAndCountAll({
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
        order: [['scheduledDate', 'ASC'], ['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Cleaning schedules retrieved successfully',
        data: {
          schedules,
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
        message: 'Failed to retrieve cleaning schedules',
        error: error.message,
      });
    }
  }

  static async getScheduleById(request, reply) {
    try {
      const { id } = request.params;
      const schedule = await CleaningSchedule.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!schedule) {
        return reply.status(404).send({
          success: false,
          message: 'Cleaning schedule not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Cleaning schedule retrieved successfully',
        data: { schedule },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve cleaning schedule',
        error: error.message,
      });
    }
  }

  static async createSchedule(request, reply) {
    try {
      const scheduleData = {
        ...request.body,
        scheduleNumber: `CS-${Date.now()}`,
        createdBy: request.user.id,
      };

      const schedule = await CleaningSchedule.create(scheduleData);

      // Fetch the complete schedule with facility details
      const completeSchedule = await CleaningSchedule.findByPk(schedule.id, {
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
        message: 'Cleaning schedule created successfully',
        data: { schedule: completeSchedule },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create cleaning schedule',
        error: error.message,
      });
    }
  }

  static async updateSchedule(request, reply) {
    try {
      const { id } = request.params;
      const schedule = await CleaningSchedule.findByPk(id);

      if (!schedule) {
        return reply.status(404).send({
          success: false,
          message: 'Cleaning schedule not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Auto-set completed date if status is changed to completed
      if (request.body.status === 'completed' && schedule.status !== 'completed') {
        updateData.completedDate = new Date();
      }

      await schedule.update(updateData);

      // Fetch the updated schedule with facility details
      const updatedSchedule = await CleaningSchedule.findByPk(id, {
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
        message: 'Cleaning schedule updated successfully',
        data: { schedule: updatedSchedule },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update cleaning schedule',
        error: error.message,
      });
    }
  }

  static async deleteSchedule(request, reply) {
    try {
      const { id } = request.params;
      const schedule = await CleaningSchedule.findByPk(id);

      if (!schedule) {
        return reply.status(404).send({
          success: false,
          message: 'Cleaning schedule not found',
        });
      }

      await schedule.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Cleaning schedule deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete cleaning schedule',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalSchedules = await CleaningSchedule.count();
      const scheduledTasks = await CleaningSchedule.count({ where: { status: 'scheduled' } });
      const inProgressTasks = await CleaningSchedule.count({ where: { status: 'in_progress' } });
      const completedTasks = await CleaningSchedule.count({ where: { status: 'completed' } });
      const overdueTasks = await CleaningSchedule.count({ 
        where: { 
          status: 'scheduled',
          scheduledDate: { [Op.lt]: new Date() }
        } 
      });
      const urgentTasks = await CleaningSchedule.count({ where: { priority: 'urgent' } });

      const schedulesByType = await CleaningSchedule.findAll({
        attributes: [
          'cleaningType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['cleaningType'],
      });

      const schedulesByStatus = await CleaningSchedule.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const schedulesByPriority = await CleaningSchedule.findAll({
        attributes: [
          'priority',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['priority'],
      });

      // Get tasks for today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayTasks = await CleaningSchedule.count({
        where: {
          scheduledDate: {
            [Op.gte]: today,
            [Op.lt]: tomorrow,
          },
        },
      });

      // Get average quality score
      const avgQualityScore = await CleaningSchedule.aggregate('qualityScore', 'AVG', {
        where: {
          qualityScore: { [Op.not]: null },
        },
      });

      return reply.status(200).send({
        success: true,
        message: 'Cleaning dashboard statistics retrieved successfully',
        data: {
          totalSchedules,
          scheduledTasks,
          inProgressTasks,
          completedTasks,
          overdueTasks,
          urgentTasks,
          todayTasks,
          avgQualityScore: Math.round(avgQualityScore * 100) / 100 || 0,
          schedulesByType,
          schedulesByStatus,
          schedulesByPriority,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve cleaning dashboard statistics',
        error: error.message,
      });
    }
  }
}

module.exports = CleaningController;
