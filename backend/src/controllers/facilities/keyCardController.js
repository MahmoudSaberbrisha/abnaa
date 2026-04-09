const { KeyCard, Facility } = require('../../models');
const { Op } = require('sequelize');

class KeyCardController {
  static async getAllKeyCards(request, reply) {
    try {
      const { page = 1, limit = 10, search, type, category, status, holderType, accessLevel, facilityId } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { cardNumber: { [Op.like]: `%${search}%` } },
          { holderName: { [Op.like]: `%${search}%` } },
          { department: { [Op.like]: `%${search}%` } },
          { contactPhone: { [Op.like]: `%${search}%` } },
          { contactEmail: { [Op.like]: `%${search}%` } },
        ];
      }

      if (type) {
        whereClause.type = type;
      }

      if (category) {
        whereClause.category = category;
      }

      if (status) {
        whereClause.status = status;
      }

      if (holderType) {
        whereClause.holderType = holderType;
      }

      if (accessLevel) {
        whereClause.accessLevel = accessLevel;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      const { count, rows: keyCards } = await KeyCard.findAndCountAll({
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
        order: [['issueDate', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Key cards retrieved successfully',
        data: {
          keyCards,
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
        message: 'Failed to retrieve key cards',
        error: error.message,
      });
    }
  }

  static async getKeyCardById(request, reply) {
    try {
      const { id } = request.params;
      const keyCard = await KeyCard.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!keyCard) {
        return reply.status(404).send({
          success: false,
          message: 'Key card not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Key card retrieved successfully',
        data: { keyCard },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve key card',
        error: error.message,
      });
    }
  }

  static async createKeyCard(request, reply) {
    try {
      const keyCardData = {
        ...request.body,
        cardNumber: `KC-${Date.now()}`,
        issuer: request.user.id,
        createdBy: request.user.id,
      };

      const keyCard = await KeyCard.create(keyCardData);

      // Fetch the complete key card with facility details
      const completeKeyCard = await KeyCard.findByPk(keyCard.id, {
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
        message: 'Key card created successfully',
        data: { keyCard: completeKeyCard },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create key card',
        error: error.message,
      });
    }
  }

  static async updateKeyCard(request, reply) {
    try {
      const { id } = request.params;
      const keyCard = await KeyCard.findByPk(id);

      if (!keyCard) {
        return reply.status(404).send({
          success: false,
          message: 'Key card not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      // Handle return process
      if (request.body.status === 'inactive' && keyCard.status !== 'inactive') {
        updateData.returnDate = new Date();
        updateData.returnedTo = request.user.id;
      }

      // Handle replacement
      if (request.body.replacementCount) {
        updateData.lastReplacementDate = new Date();
      }

      await keyCard.update(updateData);

      // Fetch the updated key card with facility details
      const updatedKeyCard = await KeyCard.findByPk(id, {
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
        message: 'Key card updated successfully',
        data: { keyCard: updatedKeyCard },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update key card',
        error: error.message,
      });
    }
  }

  static async deleteKeyCard(request, reply) {
    try {
      const { id } = request.params;
      const keyCard = await KeyCard.findByPk(id);

      if (!keyCard) {
        return reply.status(404).send({
          success: false,
          message: 'Key card not found',
        });
      }

      await keyCard.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Key card deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete key card',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalKeyCards = await KeyCard.count();
      const activeKeyCards = await KeyCard.count({ where: { status: 'active' } });
      const inactiveKeyCards = await KeyCard.count({ where: { status: 'inactive' } });
      const lostKeyCards = await KeyCard.count({ where: { status: 'lost' } });
      const stolenKeyCards = await KeyCard.count({ where: { status: 'stolen' } });
      const expiredKeyCards = await KeyCard.count({ where: { status: 'expired' } });
      const damagedKeyCards = await KeyCard.count({ where: { status: 'damaged' } });

      const keyCardsByType = await KeyCard.findAll({
        attributes: [
          'type',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['type'],
      });

      const keyCardsByCategory = await KeyCard.findAll({
        attributes: [
          'category',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['category'],
      });

      const keyCardsByStatus = await KeyCard.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const keyCardsByHolderType = await KeyCard.findAll({
        attributes: [
          'holderType',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['holderType'],
      });

      const keyCardsByAccessLevel = await KeyCard.findAll({
        attributes: [
          'accessLevel',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['accessLevel'],
      });

      // Get cards expiring in next 30 days
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const expiringCards = await KeyCard.count({
        where: {
          expiryDate: {
            [Op.lte]: thirtyDaysFromNow,
            [Op.gte]: new Date(),
          },
          status: 'active',
        },
      });

      // Get cards not used in 90 days
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      const unusedCards = await KeyCard.count({
        where: {
          [Op.or]: [
            { lastUsed: { [Op.lt]: ninetyDaysAgo } },
            { lastUsed: null },
          ],
          status: 'active',
        },
      });

      // Get total deposit amount
      const totalDeposits = await KeyCard.sum('depositAmount') || 0;

      // Get refunded deposits
      const refundedDeposits = await KeyCard.sum('depositAmount', {
        where: { depositRefunded: true },
      }) || 0;

      // Get pending refunds
      const pendingRefunds = totalDeposits - refundedDeposits;

      return reply.status(200).send({
        success: true,
        message: 'Key cards dashboard statistics retrieved successfully',
        data: {
          totalKeyCards,
          activeKeyCards,
          inactiveKeyCards,
          lostKeyCards,
          stolenKeyCards,
          expiredKeyCards,
          damagedKeyCards,
          expiringCards,
          unusedCards,
          totalDeposits,
          refundedDeposits,
          pendingRefunds,
          keyCardsByType,
          keyCardsByCategory,
          keyCardsByStatus,
          keyCardsByHolderType,
          keyCardsByAccessLevel,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve key cards dashboard statistics',
        error: error.message,
      });
    }
  }

  static async reportLost(request, reply) {
    try {
      const { id } = request.params;
      const { notes, policeReportNumber } = request.body;

      const keyCard = await KeyCard.findByPk(id);
      if (!keyCard) {
        return reply.status(404).send({
          success: false,
          message: 'Key card not found',
        });
      }

      await keyCard.update({
        status: 'lost',
        notes: notes || keyCard.notes,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Key card reported as lost successfully',
        data: { keyCard },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to report key card as lost',
        error: error.message,
      });
    }
  }

  static async deactivate(request, reply) {
    try {
      const { id } = request.params;
      const { reason } = request.body;

      const keyCard = await KeyCard.findByPk(id);
      if (!keyCard) {
        return reply.status(404).send({
          success: false,
          message: 'Key card not found',
        });
      }

      await keyCard.update({
        status: 'deactivated',
        isActive: false,
        returnDate: new Date(),
        returnedTo: request.user.id,
        returnNotes: reason || keyCard.returnNotes,
        updatedBy: request.user.id,
      });

      return reply.status(200).send({
        success: true,
        message: 'Key card deactivated successfully',
        data: { keyCard },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to deactivate key card',
        error: error.message,
      });
    }
  }
}

module.exports = KeyCardController;
