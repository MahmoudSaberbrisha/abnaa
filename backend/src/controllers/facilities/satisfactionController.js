const { SatisfactionSurvey, SatisfactionResponse, Facility } = require('../../models');
const { Op } = require('sequelize');

class SatisfactionController {
  static async getAllSurveys(request, reply) {
    try {
      const { page = 1, limit = 10, search, type, category, status, facilityId } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
          { surveyNumber: { [Op.like]: `%${search}%` } },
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

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      const { count, rows: surveys } = await SatisfactionSurvey.findAndCountAll({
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
        message: 'Satisfaction surveys retrieved successfully',
        data: {
          surveys,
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
        message: 'Failed to retrieve satisfaction surveys',
        error: error.message,
      });
    }
  }

  static async getSurveyById(request, reply) {
    try {
      const { id } = request.params;
      const survey = await SatisfactionSurvey.findByPk(id, {
        include: [
          {
            model: Facility,
            as: 'facility',
            attributes: ['id', 'name', 'code', 'type', 'location'],
          },
        ],
      });

      if (!survey) {
        return reply.status(404).send({
          success: false,
          message: 'Satisfaction survey not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Satisfaction survey retrieved successfully',
        data: { survey },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve satisfaction survey',
        error: error.message,
      });
    }
  }

  static async createSurvey(request, reply) {
    try {
      const surveyData = {
        ...request.body,
        surveyNumber: `SS-${Date.now()}`,
        createdBy: request.user.id,
      };

      const survey = await SatisfactionSurvey.create(surveyData);

      // Fetch the complete survey with facility details
      const completeSurvey = await SatisfactionSurvey.findByPk(survey.id, {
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
        message: 'Satisfaction survey created successfully',
        data: { survey: completeSurvey },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create satisfaction survey',
        error: error.message,
      });
    }
  }

  static async updateSurvey(request, reply) {
    try {
      const { id } = request.params;
      const survey = await SatisfactionSurvey.findByPk(id);

      if (!survey) {
        return reply.status(404).send({
          success: false,
          message: 'Satisfaction survey not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      await survey.update(updateData);

      // Fetch the updated survey with facility details
      const updatedSurvey = await SatisfactionSurvey.findByPk(id, {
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
        message: 'Satisfaction survey updated successfully',
        data: { survey: updatedSurvey },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update satisfaction survey',
        error: error.message,
      });
    }
  }

  static async deleteSurvey(request, reply) {
    try {
      const { id } = request.params;
      const survey = await SatisfactionSurvey.findByPk(id);

      if (!survey) {
        return reply.status(404).send({
          success: false,
          message: 'Satisfaction survey not found',
        });
      }

      await survey.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Satisfaction survey deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete satisfaction survey',
        error: error.message,
      });
    }
  }

  static async getAllResponses(request, reply) {
    try {
      const { page = 1, limit = 10, search, surveyId, facilityId, sentiment, priority, followUpRequested } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { responseNumber: { [Op.like]: `%${search}%` } },
          { feedback: { [Op.like]: `%${search}%` } },
          { suggestions: { [Op.like]: `%${search}%` } },
        ];
      }

      if (surveyId) {
        whereClause.surveyId = surveyId;
      }

      if (facilityId) {
        whereClause.facilityId = facilityId;
      }

      if (sentiment) {
        whereClause.sentiment = sentiment;
      }

      if (priority) {
        whereClause.priority = priority;
      }

      if (followUpRequested !== undefined) {
        whereClause.followUpRequested = followUpRequested === 'true';
      }

      const { count, rows: responses } = await SatisfactionResponse.findAndCountAll({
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
        message: 'Satisfaction responses retrieved successfully',
        data: {
          responses,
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
        message: 'Failed to retrieve satisfaction responses',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalSurveys = await SatisfactionSurvey.count();
      const activeSurveys = await SatisfactionSurvey.count({ where: { status: 'active' } });
      const completedSurveys = await SatisfactionSurvey.count({ where: { status: 'completed' } });
      const totalResponses = await SatisfactionResponse.count();

      const surveysByType = await SatisfactionSurvey.findAll({
        attributes: [
          'type',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['type'],
      });

      const surveysByStatus = await SatisfactionSurvey.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const responsesBySentiment = await SatisfactionResponse.findAll({
        attributes: [
          'sentiment',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['sentiment'],
      });

      const responsesByPriority = await SatisfactionResponse.findAll({
        attributes: [
          'priority',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['priority'],
      });

      // Calculate average ratings
      const avgOverallRating = await SatisfactionResponse.aggregate('overallRating', 'AVG', {
        where: {
          overallRating: { [Op.not]: null },
        },
      });

      const avgSatisfactionScore = await SatisfactionResponse.aggregate('satisfactionScore', 'AVG', {
        where: {
          satisfactionScore: { [Op.not]: null },
        },
      });

      const avgNetPromoterScore = await SatisfactionResponse.aggregate('netPromoterScore', 'AVG', {
        where: {
          netPromoterScore: { [Op.not]: null },
        },
      });

      // Get follow-up statistics
      const followUpRequested = await SatisfactionResponse.count({ where: { followUpRequested: true } });
      const escalatedResponses = await SatisfactionResponse.count({ where: { escalated: true } });
      const resolvedResponses = await SatisfactionResponse.count({ where: { resolved: true } });

      // Get recent activity (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentSurveys = await SatisfactionSurvey.count({
        where: {
          createdAt: {
            [Op.gte]: thirtyDaysAgo,
          },
        },
      });

      const recentResponses = await SatisfactionResponse.count({
        where: {
          createdAt: {
            [Op.gte]: thirtyDaysAgo,
          },
        },
      });

      return reply.status(200).send({
        success: true,
        message: 'Satisfaction dashboard statistics retrieved successfully',
        data: {
          totalSurveys,
          activeSurveys,
          completedSurveys,
          totalResponses,
          followUpRequested,
          escalatedResponses,
          resolvedResponses,
          recentSurveys,
          recentResponses,
          avgOverallRating: Math.round(avgOverallRating * 100) / 100 || 0,
          avgSatisfactionScore: Math.round(avgSatisfactionScore * 100) / 100 || 0,
          avgNetPromoterScore: Math.round(avgNetPromoterScore) || 0,
          surveysByType,
          surveysByStatus,
          responsesBySentiment,
          responsesByPriority,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve satisfaction dashboard statistics',
        error: error.message,
      });
    }
  }

  static async submitResponse(request, reply) {
    try {
      const responseData = {
        ...request.body,
        responseNumber: `SR-${Date.now()}`,
        createdBy: request.user.id,
      };

      const response = await SatisfactionResponse.create(responseData);

      // Update survey response count
      await SatisfactionSurvey.increment('currentResponses', {
        where: { id: responseData.surveyId },
      });

      // Fetch the complete response with facility details
      const completeResponse = await SatisfactionResponse.findByPk(response.id, {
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
        message: 'Satisfaction response submitted successfully',
        data: { response: completeResponse },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to submit satisfaction response',
        error: error.message,
      });
    }
  }
}

module.exports = SatisfactionController;
