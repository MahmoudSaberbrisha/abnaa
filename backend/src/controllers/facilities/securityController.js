const { SecurityReport, Facility } = require('../../models');
const { Op } = require('sequelize');

class SecurityController {
  static async getAllReports(request, reply) {
    try {
      const { page = 1, limit = 10, search, reportType, category, severity, status, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { reportNumber: { [Op.like]: `%${search}%` } },
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { location: { [Op.like]: `%${search}%` } },
          { reporterName: { [Op.like]: `%${search}%` } },
        ];
      }

      if (reportType) {
        whereClause.reportType = reportType;
      }

      if (category) {
        whereClause.category = category;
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

      const { count, rows: reports } = await SecurityReport.findAndCountAll({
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
        order: [['incidentDate', 'DESC'], ['incidentTime', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Security reports retrieved successfully',
        data: {
          reports,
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
        message: 'Failed to retrieve security reports',
        error: error.message,
      });
    }
  }

  static async getReportById(request, reply) {
    try {
      const { id } = request.params;
      const report = await SecurityReport.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Security report not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Security report retrieved successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve security report',
        error: error.message,
      });
    }
  }

  static async createReport(request, reply) {
    try {
      const reportData = {
        ...request.body,
        reportNumber: `SR-${Date.now()}`,
        createdBy: request.user.id,
      };

      const report = await SecurityReport.create(reportData);

      // Fetch the complete report with facility details
      const completeReport = await SecurityReport.findByPk(report.id, {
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
        message: 'Security report created successfully',
        data: { report: completeReport },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create security report',
        error: error.message,
      });
    }
  }

  static async updateReport(request, reply) {
    try {
      const { id } = request.params;
      const report = await SecurityReport.findByPk(id);

      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Security report not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle investigation start
      if (request.body.status === 'under_investigation' && report.status !== 'under_investigation') {
        updateData.investigatedBy = request.user.id;
        updateData.investigationStartDate = new Date();
      }

      // Handle resolution
      if ((request.body.status === 'resolved' || request.body.status === 'closed') && 
          !['resolved', 'closed'].includes(report.status)) {
        updateData.resolvedBy = request.user.id;
        updateData.resolutionDate = new Date();
      }

      await report.update(updateData);

      // Fetch the updated report with facility details
      const updatedReport = await SecurityReport.findByPk(id, {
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
        message: 'Security report updated successfully',
        data: { report: updatedReport },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update security report',
        error: error.message,
      });
    }
  }

  static async deleteReport(request, reply) {
    try {
      const { id } = request.params;
      const report = await SecurityReport.findByPk(id);

      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Security report not found',
        });
      }

      await report.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Security report deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete security report',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalReports = await SecurityReport.count();
      const reportedReports = await SecurityReport.count({ where: { status: 'reported' } });
      const underInvestigationReports = await SecurityReport.count({ where: { status: 'under_investigation' } });
      const resolvedReports = await SecurityReport.count({ where: { status: 'resolved' } });
      const closedReports = await SecurityReport.count({ where: { status: 'closed' } });
      const falseAlarms = await SecurityReport.count({ where: { status: 'false_alarm' } });

      const criticalReports = await SecurityReport.count({ where: { severity: 'critical' } });
      const highReports = await SecurityReport.count({ where: { severity: 'high' } });

      const reportsByType = await SecurityReport.findAll({
        attributes: [
          'reportType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['reportType'],
      });

      const reportsByCategory = await SecurityReport.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      const reportsBySeverity = await SecurityReport.findAll({
        attributes: [
          'severity',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['severity'],
      });

      const reportsByStatus = await SecurityReport.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      // Get reports from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentReports = await SecurityReport.count({
        where: {
          incidentDate: {
            [Op.gte]: thirtyDaysAgo,
          },
        },
      });

      // Get reports with police involvement
      const policeReports = await SecurityReport.count({ where: { policeReported: true } });

      // Get reports with CCTV footage
      const cctvReports = await SecurityReport.count({ where: { cctvFootage: true } });

      // Get total estimated loss
      const totalLoss = await SecurityReport.sum('estimatedLoss') || 0;

      // Get reports with legal implications
      const legalReports = await SecurityReport.count({ where: { legalImplications: true } });

      // Get reports requiring follow-up
      const followUpReports = await SecurityReport.count({ where: { followUpRequired: true } });

      return reply.status(200).send({
        success: true,
        message: 'Security dashboard statistics retrieved successfully',
        data: {
          totalReports,
          reportedReports,
          underInvestigationReports,
          resolvedReports,
          closedReports,
          falseAlarms,
          criticalReports,
          highReports,
          recentReports,
          policeReports,
          cctvReports,
          totalLoss,
          legalReports,
          followUpReports,
          reportsByType,
          reportsByCategory,
          reportsBySeverity,
          reportsByStatus,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve security dashboard statistics',
        error: error.message,
      });
    }
  }

  static async startInvestigation(request, reply) {
    try {
      const { id } = request.params;
      const { investigationNotes } = request.body;

      const report = await SecurityReport.findByPk(id);
      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Security report not found',
        });
      }

      await report.update({
        status: 'under_investigation',
        investigatedBy: request.user.id,
        investigationStartDate: new Date(),
        investigationFindings: investigationNotes,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Security investigation started successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to start security investigation',
        error: error.message,
      });
    }
  }

  static async closeReport(request, reply) {
    try {
      const { id } = request.params;
      const { conclusions, recommendations, resolutionNotes } = request.body;

      const report = await SecurityReport.findByPk(id);
      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Security report not found',
        });
      }

      await report.update({
        status: 'closed',
        resolvedBy: request.user.id,
        resolutionDate: new Date(),
        conclusions,
        recommendations: Array.isArray(recommendations) ? recommendations : [],
        resolutionNotes,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Security report closed successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to close security report',
        error: error.message,
      });
    }
  }
}

module.exports = SecurityController;
