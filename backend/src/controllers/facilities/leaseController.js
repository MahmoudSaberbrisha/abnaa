const { FacilityLease, Facility } = require('../../models');
const { Op } = require('sequelize');

class LeaseController {
  static async getAllLeases(request, reply) {
    try {
      const { page = 1, limit = 10, search, leaseType, category, status, facilityId, startDate, endDate } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { leaseNumber: { [Op.like]: `%${search}%` } },
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { landlord: { [Op.like]: `%${search}%` } },
          { tenant: { [Op.like]: `%${search}%` } },
        ];
      }

      if (leaseType) {
        whereClause.leaseType = leaseType;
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
        whereClause.startDate = {
          [Op.between]: [startDate, endDate],
        };
      } else if (startDate) {
        whereClause.startDate = {
          [Op.gte]: startDate,
        };
      } else if (endDate) {
        whereClause.startDate = {
          [Op.lte]: endDate,
        };
      }

      const { count, rows: leases } = await FacilityLease.findAndCountAll({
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
        order: [['startDate', 'DESC'], ['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility leases retrieved successfully',
        data: {
          leases,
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
        message: 'Failed to retrieve facility leases',
        error: error.message,
      });
    }
  }

  static async getLeaseById(request, reply) {
    try {
      const { id } = request.params;
      const lease = await FacilityLease.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!lease) {
        return reply.status(404).send({
          success: false,
          message: 'Facility lease not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Facility lease retrieved successfully',
        data: { lease },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve facility lease',
        error: error.message,
      });
    }
  }

  static async createLease(request, reply) {
    try {
      const leaseData = {
        ...request.body,
        leaseNumber: `FL-${Date.now()}`,
        createdBy: request.user.id,
      };

      const lease = await FacilityLease.create(leaseData);

      // Fetch complete lease with facility details
      const completeLease = await FacilityLease.findByPk(lease.id, {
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
        message: 'Facility lease created successfully',
        data: { lease: completeLease },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create facility lease',
        error: error.message,
      });
    }
  }

  static async updateLease(request, reply) {
    try {
      const { id } = request.params;
      const lease = await FacilityLease.findByPk(id);

      if (!lease) {
        return reply.status(404).send({
          success: false,
          message: 'Facility lease not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle lease termination
      if (request.body.status === 'terminated' && lease.status !== 'terminated') {
        updateData.terminationDate = new Date();
        updateData.terminationNotice = request.body.terminationNotice || 30;
      }

      // Handle lease renewal
      if (request.body.status === 'renewed' && lease.status !== 'renewed') {
        updateData.effectiveDate = new Date();
      }

      // Calculate variance if budget allocated and actual cost are provided
      if (request.body.budgetAllocated !== undefined && request.body.actualCost !== undefined) {
        updateData.variance = request.body.actualCost - request.body.budgetAllocated;
      }

      await lease.update(updateData);

      // Fetch updated lease with facility details
      const updatedLease = await FacilityLease.findByPk(id, {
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
        message: 'Facility lease updated successfully',
        data: { lease: updatedLease },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update facility lease',
        error: error.message,
      });
    }
  }

  static async deleteLease(request, reply) {
    try {
      const { id } = request.params;
      const lease = await FacilityLease.findByPk(id);

      if (!lease) {
        return reply.status(404).send({
          success: false,
          message: 'Facility lease not found',
        });
      }

      await lease.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Facility lease deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete facility lease',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalLeases = await FacilityLease.count();
      const activeLeases = await FacilityLease.count({ where: { status: 'active' } });
      const expiredLeases = await FacilityLease.count({ where: { status: 'expired' } });
      const terminatedLeases = await FacilityLease.count({ where: { status: 'terminated' } });
      const pendingLeases = await FacilityLease.count({ where: { status: 'pending' } });
      const renewedLeases = await FacilityLease.count({ where: { status: 'renewed' } });

      const leasesByType = await FacilityLease.findAll({
        attributes: [
          'leaseType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['leaseType'],
      });

      const leasesByCategory = await FacilityLease.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      const leasesByStatus = await FacilityLease.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      // Get leases expiring in next 30 days
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const expiringLeases = await FacilityLease.count({
        where: {
          endDate: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
          status: 'active',
        },
      });

      // Get leases with auto-renewal
      const autoRenewLeases = await FacilityLease.count({
        where: { autoRenew: true },
      });

      // Get leases requiring renewal notice
      const renewalNoticeLeases = await FacilityLease.count({
        where: {
          endDate: {
            [Op.lte]: new Date(),
          },
          status: 'active',
          autoRenew: false,
        },
      });

      // Get total monthly rent
      const totalMonthlyRent = await FacilityLease.sum('rentAmount', {
        where: {
          rentFrequency: 'monthly',
          status: 'active',
        },
      }) || 0;

      // Get total security deposits
      const totalSecurityDeposits = await FacilityLease.sum('securityDeposit') || 0;

      // Get total budget allocated
      const totalBudgetAllocated = await FacilityLease.sum('budgetAllocated') || 0;

      // Get total actual cost
      const totalActualCost = await FacilityLease.sum('actualCost') || 0;

      // Get leases with legal review
      const legalReviewLeases = await FacilityLease.count({
        where: { legalReview: true },
      });

      // Get leases with violations
      const violationLeases = await FacilityLease.count({
        where: {
          violations: { [Op.ne]: null },
        },
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility leases dashboard statistics retrieved successfully',
        data: {
          totalLeases,
          activeLeases,
          expiredLeases,
          terminatedLeases,
          pendingLeases,
          renewedLeases,
          expiringLeases,
          autoRenewLeases,
          renewalNoticeLeases,
          totalMonthlyRent,
          totalSecurityDeposits,
          totalBudgetAllocated,
          totalActualCost,
          legalReviewLeases,
          violationLeases,
          leasesByType,
          leasesByCategory,
          leasesByStatus,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve facility leases dashboard statistics',
        error: error.message,
      });
    }
  }

  static async terminateLease(request, reply) {
    try {
      const { id } = request.params;
      const { terminationReason, terminationNotice, handoverDate, handoverCondition, handoverNotes, finalSettlement } = request.body;

      const lease = await FacilityLease.findByPk(id);
      if (!lease) {
        return reply.status(404).send({
          success: false,
          message: 'Facility lease not found',
        });
      }

      await lease.update({
        status: 'terminated',
        terminationDate: new Date(),
        terminationReason,
        terminationNotice: terminationNotice || 30,
        handoverDate,
        handoverCondition,
        handoverNotes,
        finalSettlement,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility lease terminated successfully',
        data: { lease },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to terminate facility lease',
        error: error.message,
      });
    }
  }

  static async renewLease(request, reply) {
    try {
      const { id } = request.params;
      const { renewalTerms, newEndDate, rentAmount, securityDeposit } = request.body;

      const lease = await FacilityLease.findByPk(id);
      if (!lease) {
        return reply.status(404).send({
          success: false,
          message: 'Facility lease not found',
        });
      }

      await lease.update({
        status: 'renewed',
        effectiveDate: new Date(),
        endDate: newEndDate || lease.endDate,
        renewalTerms,
        rentAmount: rentAmount || lease.rentAmount,
        securityDeposit: securityDeposit || lease.securityDeposit,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Facility lease renewed successfully',
        data: { lease },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to renew facility lease',
        error: error.message,
      });
    }
  }
}

module.exports = LeaseController;
