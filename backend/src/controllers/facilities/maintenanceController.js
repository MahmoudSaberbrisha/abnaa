const { MaintenanceRequest, Facility } = require('../../models');
const { Op } = require('sequelize');

class MaintenanceController {
  static async getAllRequests(request, reply) {
    try {
      const { page = 1, limit = 10, search, status, priority, category, facilityId } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { requestNumber: { [Op.like]: `%${search}%` } },
        ];
      }

      if (status) {
        whereClause.status = status;
      }

      if (priority) {
        whereClause.priority = priority;
      }

      if (category) {
        whereClause.category = category;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      const { count, rows: requests } = await MaintenanceRequest.findAndCountAll({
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
        order: [['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Maintenance requests retrieved successfully',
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
        message: 'Failed to retrieve maintenance requests',
        error: error.message,
      });
    }
  }

  static async getRequestById(request, reply) {
    try {
      const { id } = request.params;
      const maintenanceRequest = await MaintenanceRequest.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!maintenanceRequest) {
        return reply.status(404).send({
          success: false,
          message: 'Maintenance request not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Maintenance request retrieved successfully',
        data: { request: maintenanceRequest },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve maintenance request',
        error: error.message,
      });
    }
  }

  static async createRequest(request, reply) {
    try {
      const requestData = {
        ...request.body,
        requestNumber: `MR-${Date.now()}`,
        requestedBy: request.user.id,
        createdBy: request.user.id,
      };

      const maintenanceRequest = await MaintenanceRequest.create(requestData);

      // Fetch the complete request with facility details
      const completeRequest = await MaintenanceRequest.findByPk(maintenanceRequest.id, {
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
        message: 'Maintenance request created successfully',
        data: { request: completeRequest },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create maintenance request',
        error: error.message,
      });
    }
  }

  static async updateRequest(request, reply) {
    try {
      const { id } = request.params;
      const maintenanceRequest = await MaintenanceRequest.findByPk(id);

      if (!maintenanceRequest) {
        return reply.status(404).send({
          success: false,
          message: 'Maintenance request not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Auto-set completed date if status is changed to completed
      if (request.body.status === 'completed' && maintenanceRequest.status !== 'completed') {
        updateData.completedDate = new Date();
      }

      await maintenanceRequest.update(updateData);

      // Fetch the updated request with facility details
      const updatedRequest = await MaintenanceRequest.findByPk(id, {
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
        message: 'Maintenance request updated successfully',
        data: { request: updatedRequest },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update maintenance request',
        error: error.message,
      });
    }
  }

  static async deleteRequest(request, reply) {
    try {
      const { id } = request.params;
      const maintenanceRequest = await MaintenanceRequest.findByPk(id);

      if (!maintenanceRequest) {
        return reply.status(404).send({
          success: false,
          message: 'Maintenance request not found',
        });
      }

      await maintenanceRequest.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Maintenance request deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete maintenance request',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalRequests = await MaintenanceRequest.count();
      const pendingRequests = await MaintenanceRequest.count({ where: { status: 'pending' } });
      const inProgressRequests = await MaintenanceRequest.count({ where: { status: 'in_progress' } });
      const completedRequests = await MaintenanceRequest.count({ where: { status: 'completed' } });
      const urgentRequests = await MaintenanceRequest.count({ where: { priority: 'urgent' } });
      const criticalRequests = await MaintenanceRequest.count({ where: { priority: 'critical' } });

      const requestsByStatus = await MaintenanceRequest.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const requestsByPriority = await MaintenanceRequest.findAll({
        attributes: [
          'priority',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['priority'],
      });

      const requestsByCategory = await MaintenanceRequest.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      return reply.status(200).send({
        success: true,
        message: 'Maintenance dashboard statistics retrieved successfully',
        data: {
          totalRequests,
          pendingRequests,
          inProgressRequests,
          completedRequests,
          urgentRequests,
          criticalRequests,
          requestsByStatus,
          requestsByPriority,
          requestsByCategory,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve maintenance dashboard statistics',
        error: error.message,
      });
    }
  }
}

module.exports = MaintenanceController;
