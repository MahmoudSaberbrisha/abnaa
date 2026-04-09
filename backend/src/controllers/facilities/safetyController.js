const { SafetyIncident, Facility } = require('../../models');
const { Op } = require('sequelize');

class SafetyController {
  static async getAllIncidents(request, reply) {
    try {
      const { page = 1, limit = 10, search, type, severity, status, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { incidentNumber: { [Op.like]: `%${search}%` } },
          { location: { [Op.like]: `%${search}%` } },
        ];
      }

      if (type) {
        whereClause.type = type;
      }

      if (severity) {
        whereClause.severity = severity;
      }

      if (status) {
        whereClause.status = status;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      if (startDate && endDate) {
        whereClause.incidentDate = {
          [Op.between]: [startDate, endDate],
        };
      } else if (startDate) {
        whereClause.incidentDate = {
          [Op.gte]: startDate,
        };
      } else if (endDate) {
        whereClause.incidentDate = {
          [Op.lte]: endDate,
        };
      }

      const { count, rows: incidents } = await SafetyIncident.findAndCountAll({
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
        order: [['incidentDate', 'DESC'], ['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Safety incidents retrieved successfully',
        data: {
          incidents,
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
        message: 'Failed to retrieve safety incidents',
        error: error.message,
      });
    }
  }

  static async getIncidentById(request, reply) {
    try {
      const { id } = request.params;
      const incident = await SafetyIncident.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!incident) {
        return reply.status(404).send({
          success: false,
          message: 'Safety incident not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Safety incident retrieved successfully',
        data: { incident },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve safety incident',
        error: error.message,
      });
    }
  }

  static async createIncident(request, reply) {
    try {
      const incidentData = {
        ...request.body,
        incidentNumber: `SI-${Date.now()}`,
        reportedBy: request.user.id,
        createdBy: request.user.id,
      };

      const incident = await SafetyIncident.create(incidentData);

      // Fetch the complete incident with facility details
      const completeIncident = await SafetyIncident.findByPk(incident.id, {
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
        message: 'Safety incident created successfully',
        data: { incident: completeIncident },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create safety incident',
        error: error.message,
      });
    }
  }

  static async updateIncident(request, reply) {
    try {
      const { id } = request.params;
      const incident = await SafetyIncident.findByPk(id);

      if (!incident) {
        return reply.status(404).send({
          success: false,
          message: 'Safety incident not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Auto-set resolution date if status is changed to resolved or closed
      if ((request.body.status === 'resolved' || request.body.status === 'closed') && 
          !['resolved', 'closed'].includes(incident.status)) {
        updateData.resolutionDate = new Date();
      }

      await incident.update(updateData);

      // Fetch the updated incident with facility details
      const updatedIncident = await SafetyIncident.findByPk(id, {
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
        message: 'Safety incident updated successfully',
        data: { incident: updatedIncident },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update safety incident',
        error: error.message,
      });
    }
  }

  static async deleteIncident(request, reply) {
    try {
      const { id } = request.params;
      const incident = await SafetyIncident.findByPk(id);

      if (!incident) {
        return reply.status(404).send({
          success: false,
          message: 'Safety incident not found',
        });
      }

      await incident.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Safety incident deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete safety incident',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalIncidents = await SafetyIncident.count();
      const reportedIncidents = await SafetyIncident.count({ where: { status: 'reported' } });
      const underInvestigationIncidents = await SafetyIncident.count({ where: { status: 'under_investigation' } });
      const resolvedIncidents = await SafetyIncident.count({ where: { status: 'resolved' } });
      const criticalIncidents = await SafetyIncident.count({ where: { severity: 'critical' } });
      const fatalIncidents = await SafetyIncident.count({ where: { severity: 'fatal' } });

      const incidentsByType = await SafetyIncident.findAll({
        attributes: [
          'type',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['type'],
      });

      const incidentsBySeverity = await SafetyIncident.findAll({
        attributes: [
          'severity',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['severity'],
      });

      const incidentsByStatus = await SafetyIncident.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      // Get incidents from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentIncidents = await SafetyIncident.count({
        where: {
          incidentDate: {
            [Op.gte]: thirtyDaysAgo,
          },
        },
      });

      // Calculate total work days lost
      const totalWorkDaysLost = await SafetyIncident.sum('workDaysLost') || 0;
      const totalRestrictedWorkDays = await SafetyIncident.sum('restrictedWorkDays') || 0;

      return reply.status(200).send({
        success: true,
        message: 'Safety dashboard statistics retrieved successfully',
        data: {
          totalIncidents,
          reportedIncidents,
          underInvestigationIncidents,
          resolvedIncidents,
          criticalIncidents,
          fatalIncidents,
          recentIncidents,
          totalWorkDaysLost,
          totalRestrictedWorkDays,
          incidentsByType,
          incidentsBySeverity,
          incidentsByStatus,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve safety dashboard statistics',
        error: error.message,
      });
    }
  }
}

module.exports = SafetyController;
