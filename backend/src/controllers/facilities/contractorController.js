const { Contractor } = require('../../models');
const { Op } = require('sequelize');

class ContractorController {
  static async getAllContractors(request, reply) {
    try {
      const { page = 1, limit = 10, search, type, status, category, city, rating } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { companyName: { [Op.like]: `%${search}%` } },
          { companyNameAr: { [Op.like]: `%${search}%` } },
          { contractorCode: { [Op.like]: `%${search}%` } },
          { contactPerson: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
        ];
      }

      if (type) {
        whereClause.type = type;
      }

      if (status) {
        whereClause.status = status;
      }

      if (category) {
        whereClause.category = category;
      }

      if (city) {
        whereClause.city = { [Op.like]: `%${city}%` };
      }

      if (rating) {
        whereClause.rating = { [Op.gte]: parseFloat(rating) };
      }

      const { count, rows: contractors } = await Contractor.findAndCountAll({
        where: whereClause,
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['companyName', 'ASC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Contractors retrieved successfully',
        data: {
          contractors,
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
        message: 'Failed to retrieve contractors',
        error: error.message,
      });
    }
  }

  static async getContractorById(request, reply) {
    try {
      const { id } = request.params;
      const contractor = await Contractor.findByPk(id);

      if (!contractor) {
        return reply.status(404).send({
          success: false,
          message: 'Contractor not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Contractor retrieved successfully',
        data: { contractor },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve contractor',
        error: error.message,
      });
    }
  }

  static async createContractor(request, reply) {
    try {
      const contractorData = {
        ...request.body,
        contractorCode: `CTR-${Date.now()}`,
        createdBy: request.user.id,
      };

      const contractor = await Contractor.create(contractorData);

      return reply.status(201).send({
        success: true,
        message: 'Contractor created successfully',
        data: { contractor },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create contractor',
        error: error.message,
      });
    }
  }

  static async updateContractor(request, reply) {
    try {
      const { id } = request.params;
      const contractor = await Contractor.findByPk(id);

      if (!contractor) {
        return reply.status(404).send({
          success: false,
          message: 'Contractor not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      await contractor.update(updateData);

      return reply.status(200).send({
        success: true,
        message: 'Contractor updated successfully',
        data: { contractor },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update contractor',
        error: error.message,
      });
    }
  }

  static async deleteContractor(request, reply) {
    try {
      const { id } = request.params;
      const contractor = await Contractor.findByPk(id);

      if (!contractor) {
        return reply.status(404).send({
          success: false,
          message: 'Contractor not found',
        });
      }

      await contractor.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Contractor deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete contractor',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalContractors = await Contractor.count();
      const activeContractors = await Contractor.count({ where: { status: 'active' } });
      const inactiveContractors = await Contractor.count({ where: { status: 'inactive' } });
      const suspendedContractors = await Contractor.count({ where: { status: 'suspended' } });
      const blacklistedContractors = await Contractor.count({ where: { status: 'blacklisted' } });

      const contractorsByType = await Contractor.findAll({
        attributes: [
          'type',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['type'],
      });

      const contractorsByStatus = await Contractor.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const contractorsByCategory = await Contractor.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      // Get contractors with expiring contracts (next 30 days)
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const expiringContracts = await Contractor.count({
        where: {
          contractEndDate: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      });

      // Get contractors with expiring licenses (next 30 days)
      const expiringLicenses = await Contractor.count({
        where: {
          licenseExpiryDate: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      });

      // Get contractors with expiring insurance (next 30 days)
      const expiringInsurance = await Contractor.count({
        where: {
          insuranceExpiryDate: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
        },
      });

      // Get average rating
      const avgRating = await Contractor.aggregate('rating', 'AVG', {
        where: {
          rating: { [Op.not]: null },
        },
      });

      // Get average performance score
      const avgPerformanceScore = await Contractor.aggregate('performanceScore', 'AVG', {
        where: {
          performanceScore: { [Op.not]: null },
        },
      });

      return reply.status(200).send({
        success: true,
        message: 'Contractor dashboard statistics retrieved successfully',
        data: {
          totalContractors,
          activeContractors,
          inactiveContractors,
          suspendedContractors,
          blacklistedContractors,
          expiringContracts,
          expiringLicenses,
          expiringInsurance,
          avgRating: Math.round(avgRating * 100) / 100 || 0,
          avgPerformanceScore: Math.round(avgPerformanceScore * 100) / 100 || 0,
          contractorsByType,
          contractorsByStatus,
          contractorsByCategory,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve contractor dashboard statistics',
        error: error.message,
      });
    }
  }

  static async updateRating(request, reply) {
    try {
      const { id } = request.params;
      const { rating, review } = request.body;

      const contractor = await Contractor.findByPk(id);
      if (!contractor) {
        return reply.status(404).send({
          success: false,
          message: 'Contractor not found',
        });
      }

      // Update rating and review count
      const currentReviewCount = contractor.reviewCount || 0;
      const currentRating = contractor.rating || 0;
      
      const newReviewCount = currentReviewCount + 1;
      const newRating = ((currentRating * currentReviewCount) + rating) / newReviewCount;

      await contractor.update({
        rating: Math.round(newRating * 100) / 100,
        reviewCount: newReviewCount,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Contractor rating updated successfully',
        data: { contractor },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update contractor rating',
        error: error.message,
      });
    }
  }
}

module.exports = ContractorController;
