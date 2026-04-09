const { FacilityReport, Facility } = require('../../models');
const { Op } = require('sequelize');

class ReportController {
  static async getAllReports(request, reply) {
    try {
      const { page = 1, limit = 10, search, reportType, category, status, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { reportNumber: { [Op.like]: `%${search}%` } },
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
        ];
      }

      if (reportType) {
        whereClause.reportType = reportType;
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
        whereClause.generatedDate = {
          [Op.between]: [startDate, endDate],
        };
      } else if (startDate) {
        whereClause.generatedDate = {
          [Op.gte]: startDate,
        };
      } else if (endDate) {
        whereClause.generatedDate = {
          [Op.lte]: endDate,
        };
      }

      const { count, rows: reports } = await FacilityReport.findAndCountAll({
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
        order: [['generatedDate', 'DESC'], ['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility reports retrieved successfully',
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
        message: 'Failed to retrieve facility reports',
        error: error.message,
      });
    }
  }

  static async getReportById(request, reply) {
    try {
      const { id } = request.params;
      const report = await FacilityReport.findByPk(id, {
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
          message: 'Facility report not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Facility report retrieved successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve facility report',
        error: error.message,
      });
    }
  }

  static async createReport(request, reply) {
    try {
      const reportData = {
        ...request.body,
        reportNumber: `FR-${Date.now()}`,
        generatedBy: request.user.id,
        generatedDate: new Date(),
      };

      const report = await FacilityReport.create(reportData);

      // Fetch complete report with facility details
      const completeReport = await FacilityReport.findByPk(report.id, {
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
        message: 'Facility report created successfully',
        data: { report: completeReport },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create facility report',
        error: error.message,
      });
    }
  }

  static async updateReport(request, reply) {
    try {
      const { id } = request.params;
      const report = await FacilityReport.findByPk(id);

      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Facility report not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle review process
      if (request.body.status === 'completed' && report.status !== 'completed') {
        updateData.reviewDate = new Date();
        updateData.reviewedBy = request.user.id;
      }

      // Handle approval process
      if (request.body.status === 'approved' && report.status !== 'approved') {
        updateData.approvalDate = new Date();
        updateData.approvedBy = request.user.id;
      }

      // Handle publishing
      if (request.body.status === 'approved' && request.body.publishedDate) {
        updateData.publishedDate = new Date();
      }

      // Handle archiving
      if (request.body.archived && !report.archived) {
        updateData.archiveDate = new Date();
      }

      // Calculate variance if budget allocated and actual cost are provided
      if (request.body.budgetAllocated !== undefined && request.body.actualCost !== undefined) {
        updateData.variance = request.body.actualCost - request.body.budgetAllocated;
      }

      await report.update(updateData);

      // Fetch updated report with facility details
      const updatedReport = await FacilityReport.findByPk(id, {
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
        message: 'Facility report updated successfully',
        data: { report: updatedReport },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update facility report',
        error: error.message,
      });
    }
  }

  static async deleteReport(request, reply) {
    try {
      const { id } = request.params;
      const report = await FacilityReport.findByPk(id);

      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Facility report not found',
        });
      }

      await report.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Facility report deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete facility report',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalReports = await FacilityReport.count();
      const draftReports = await FacilityReport.count({ where: { status: 'draft' } });
      const inProgressReports = await FacilityReport.count({ where: { status: 'in_progress' } });
      const completedReports = await FacilityReport.count({ where: { status: 'completed' } });
      const approvedReports = await FacilityReport.count({ where: { status: 'approved' } });
      const archivedReports = await FacilityReport.count({ where: { archived: true } });

      const reportsByType = await FacilityReport.findAll({
        attributes: [
          'reportType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['reportType'],
      });

      const reportsByCategory = await FacilityReport.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      const reportsByStatus = await FacilityReport.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const reportsByPriority = await FacilityReport.findAll({
        attributes: [
          'priority',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['priority'],
      });

      // Get reports from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentReports = await FacilityReport.count({
        where: {
          generatedDate: {
            [Op.gte]: thirtyDaysAgo,
          },
        },
      });

      // Get reports from last 12 months
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const yearlyReports = await FacilityReport.count({
        where: {
          generatedDate: {
            [Op.gte]: twelveMonthsAgo,
          },
        },
      });

      // Get reports requiring follow-up
      const followUpReports = await FacilityReport.count({ where: { followUpRequired: true } });

      // Get reports by sensitivity
      const reportsBySensitivity = await FacilityReport.findAll({
        attributes: [
          'sensitivity',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['sensitivity'],
      });

      // Get reports by compliance status
      const reportsByCompliance = await FacilityReport.findAll({
        attributes: [
          'complianceStatus',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['complianceStatus'],
      });

      // Get total cost
      const totalCost = await FacilityReport.sum('cost') || 0;

      // Get total budget allocated
      const totalBudgetAllocated = await FacilityReport.sum('budgetAllocated') || 0;

      // Get total actual cost
      const totalActualCost = await FacilityReport.sum('actualCost') || 0;

      // Get total variance
      const totalVariance = await FacilityReport.sum('variance') || 0;

      return reply.status(200).send({
        success: true,
        message: 'Facility reports dashboard statistics retrieved successfully',
        data: {
          totalReports,
          draftReports,
          inProgressReports,
          completedReports,
          approvedReports,
          archivedReports,
          recentReports,
          yearlyReports,
          followUpReports,
          totalCost,
          totalBudgetAllocated,
          totalActualCost,
          totalVariance,
          reportsByType,
          reportsByCategory,
          reportsByStatus,
          reportsByPriority,
          reportsBySensitivity,
          reportsByCompliance,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve facility reports dashboard statistics',
        error: error.message,
      });
    }
  }

  static async reviewReport(request, reply) {
    try {
      const { id } = request.params;
      const { reviewNotes, complianceStatus, complianceNotes } = request.body;

      const report = await FacilityReport.findByPk(id);
      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Facility report not found',
        });
      }

      await report.update({
        status: 'completed',
        reviewDate: new Date(),
        reviewedBy: request.user.id,
        reviewNotes: reviewNotes || report.notes,
        complianceStatus,
        complianceNotes,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility report reviewed successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to review facility report',
        error: error.message,
      });
    }
  }

  static async approveReport(request, reply) {
    try {
      const { id } = request.params;
      const { approvalNotes, distribution, publishedDate } = request.body;

      const report = await FacilityReport.findByPk(id);
      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Facility report not found',
        });
      }

      await report.update({
        status: 'approved',
        approvalDate: new Date(),
        approvedBy: request.user.id,
        approvalNotes: approvalNotes || report.notes,
        distribution: distribution || report.distribution,
        publishedDate: publishedDate || new Date(),
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility report approved successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to approve facility report',
        error: error.message,
      });
    }
  }

  static async publishReport(request, reply) {
    try {
      const { id } = request.params;
      const report = await FacilityReport.findByPk(id);

      if (!report) {
        return reply.status(404).send({
          success: false,
          message: 'Facility report not found',
        });
      }

      await report.update({
        status: 'approved',
        publishedDate: new Date(),
        approvedBy: request.user.id,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility report published successfully',
        data: { report },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to publish facility report',
        error: error.message,
      });
    }
  }
}

module.exports = ReportController;
