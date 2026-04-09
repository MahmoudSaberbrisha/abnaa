const { AfterHoursAccess, Facility } = require('../../models');
const { Op } = require('sequelize');

class AfterHoursController {
  static async getAllRequests(request, reply) {
    try {
      const { page = 1, limit = 10, search, requestType, status, priority, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { accessNumber: { [Op.like]: `%${search}%` } },
          { requesterName: { [Op.like]: `%${search}%` } },
          { department: { [Op.like]: `%${search}%` } },
          { contactPhone: { [Op.like]: `%${search}%` } },
          { contactEmail: { [Op.like]: `%${search}%` } },
        ];
      }

      if (requestType) {
        whereClause.requestType = requestType;
      }

      if (status) {
        whereClause.status = status;
      }

      if (priority) {
        whereClause.priority = priority;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      if (startDate && endDate) {
        whereClause.accessDate = {
          [Op.between]: [startDate, endDate],
        };
      } else if (startDate) {
        whereClause.accessDate = {
          [Op.gte]: startDate,
        };
      } else if (endDate) {
        whereClause.accessDate = {
          [Op.lte]: endDate,
        };
      }

      const { count, rows: requests } = await AfterHoursAccess.findAndCountAll({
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
        order: [['accessDate', 'DESC'], ['startTime', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'After-hours access requests retrieved successfully',
        data: {
          requests,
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
        message: 'Failed to retrieve after-hours access requests',
        error: error.message,
      });
    }
  }

  static async getRequestById(request, reply) {
    try {
      const { id } = request.params;
      const accessRequest = await AfterHoursAccess.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!accessRequest) {
        return reply.status(404).send({
          success: false,
          message: 'After-hours access request not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'After-hours access request retrieved successfully',
        data: { request: accessRequest },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve after-hours access request',
        error: error.message,
      });
    }
  }

  static async createRequest(request, reply) {
    try {
      const requestData = {
        ...request.body,
        accessNumber: `AHA-${Date.now()}`,
        requestedBy: request.user.id,
        createdBy: request.user.id,
      };

      // Calculate duration if start and end times are provided
      if (requestData.startTime && requestData.endTime) {
        const start = new Date(`2000-01-01T${requestData.startTime}`);
        const end = new Date(`2000-01-01T${requestData.endTime}`);
        requestData.duration = Math.round((end - start) / (1000 * 60));
      }

      const accessRequest = await AfterHoursAccess.create(requestData);

      // Fetch the complete request with facility details
      const completeRequest = await AfterHoursAccess.findByPk(accessRequest.id, {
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
        message: 'After-hours access request created successfully',
        data: { request: completeRequest },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create after-hours access request',
        error: error.message,
      });
    }
  }

  static async updateRequest(request, reply) {
    try {
      const { id } = request.params;
      const accessRequest = await AfterHoursAccess.findByPk(id);

      if (!accessRequest) {
        return reply.status(404).send({
          success: false,
          message: 'After-hours access request not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle approval
      if (request.body.status === 'approved' && accessRequest.status !== 'approved') {
        updateData.approvedBy = request.user.id;
        updateData.approvalDate = new Date();
      }

      // Handle approval with rejection
      if (request.body.status === 'rejected' && accessRequest.status !== 'rejected') {
        updateData.approvedBy = request.user.id;
        updateData.approvalDate = new Date();
      }

      // Calculate actual duration if actual times are provided
      if (request.body.actualEntryTime && request.body.actualExitTime) {
        const start = new Date(`2000-01-01T${request.body.actualEntryTime}`);
        const end = new Date(`2000-01-01T${request.body.actualExitTime}`);
        updateData.actualDuration = Math.round((end - start) / (1000 * 60));
      }

      await accessRequest.update(updateData);

      // Fetch the updated request with facility details
      const updatedRequest = await AfterHoursAccess.findByPk(id, {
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
        message: 'After-hours access request updated successfully',
        data: { request: updatedRequest },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update after-hours access request',
        error: error.message,
      });
    }
  }

  static async deleteRequest(request, reply) {
    try {
      const { id } = request.params;
      const accessRequest = await AfterHoursAccess.findByPk(id);

      if (!accessRequest) {
        return reply.status(404).send({
          success: false,
          message: 'After-hours access request not found',
        });
      }

      await accessRequest.destroy();

      return reply.status(200).send({
        success: true,
        message: 'After-hours access request deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete after-hours access request',
        error: error.message,
      });
    }
  }

  static async approveRequest(request, reply) {
    try {
      const { id } = request.params;
      const { approvalNotes, accessCode } = request.body;

      const accessRequest = await AfterHoursAccess.findByPk(id);
      if (!accessRequest) {
        return reply.status(404).send({
          success: false,
          message: 'After-hours access request not found',
        });
      }

      await accessRequest.update({
        status: 'approved',
        approvedBy: request.user.id,
        approvalDate: new Date(),
        accessCode: accessCode || `AC-${Date.now()}`,
        accessCodeExpiry: new Date(accessRequest.accessDate),
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'After-hours access request approved successfully',
        data: { request: accessRequest },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to approve after-hours access request',
        error: error.message,
      });
    }
  }

  static async rejectRequest(request, reply) {
    try {
      const { id } = request.params;
      const { rejectionReason } = request.body;

      const accessRequest = await AfterHoursAccess.findByPk(id);
      if (!accessRequest) {
        return reply.status(404).send({
          success: false,
          message: 'After-hours access request not found',
        });
      }

      await accessRequest.update({
        status: 'rejected',
        approvedBy: request.user.id,
        approvalDate: new Date(),
        rejectionReason,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'After-hours access request rejected successfully',
        data: { request: accessRequest },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to reject after-hours access request',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalRequests = await AfterHoursAccess.count();
      const pendingRequests = await AfterHoursAccess.count({ where: { status: 'pending' } });
      const approvedRequests = await AfterHoursAccess.count({ where: { status: 'approved' } });
      const rejectedRequests = await AfterHoursAccess.count({ where: { status: 'rejected' } });
      const completedRequests = await AfterHoursAccess.count({ where: { status: 'completed' } });
      const noShowRequests = await AfterHoursAccess.count({ where: { status: 'no_show' } });

      const requestsByType = await AfterHoursAccess.findAll({
        attributes: [
          'requestType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['requestType'],
      });

      const requestsByStatus = await AfterHoursAccess.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const requestsByPriority = await AfterHoursAccess.findAll({
        attributes: [
          'priority',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['priority'],
      });

      // Get requests for today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayRequests = await AfterHoursAccess.count({
        where: {
          accessDate: {
            [Op.gte]: today,
            [Op.lt]: tomorrow,
          },
        },
      });

      // Get requests for this week
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const thisWeekRequests = await AfterHoursAccess.count({
        where: {
          accessDate: {
            [Op.gte]: weekStart,
          },
        },
      });

      // Get requests with incidents
      const incidentReports = await AfterHoursAccess.count({ where: { incidentReported: true } });

      // Get total cost
      const totalCost = await AfterHoursAccess.sum('cost') || 0;

      // Get unpaid requests
      const unpaidRequests = await AfterHoursAccess.count({ where: { paid: false } });

      return reply.status(200).send({
        success: true,
        message: 'After-hours access dashboard statistics retrieved successfully',
        data: {
          totalRequests,
          pendingRequests,
          approvedRequests,
          rejectedRequests,
          completedRequests,
          noShowRequests,
          todayRequests,
          thisWeekRequests,
          incidentReports,
          totalCost,
          unpaidRequests,
          requestsByType,
          requestsByStatus,
          requestsByPriority,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve after-hours access dashboard statistics',
        error: error.message,
      });
    }
  }
}

module.exports = AfterHoursController;
