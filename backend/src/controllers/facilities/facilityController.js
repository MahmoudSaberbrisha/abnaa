const { Facility } = require('../../models');
const { Op } = require('sequelize');

class FacilityController {
  static async getAll(request, reply) {
    try {
      const { page = 1, limit = 10, search, type, status, building } = request.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (search) {
        whereClause[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { code: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
        ];
      }

      if (type) {
        whereClause.type = type;
      }

      if (status) {
        whereClause.status = status;
      }

      if (building) {
        whereClause.building = { [Op.like]: `%${building}%` };
      }

      const { count, rows: facilities } = await Facility.findAndCountAll({
        where: whereClause,
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['createdAt', 'DESC']],
      });

      return reply.status(200).send({
        success: true,
        message: 'Facilities retrieved successfully',
        data: {
          facilities,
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
        message: 'Failed to retrieve facilities',
        error: error.message,
      });
    }
  }

  static async getById(request, reply) {
    try {
      const { id } = request.params;
      const facility = await Facility.findByPk(id);

      if (!facility) {
        return reply.status(404).send({
          success: false,
          message: 'Facility not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Facility retrieved successfully',
        data: { facility },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve facility',
        error: error.message,
      });
    }
  }

  static async create(request, reply) {
    try {
      const facilityData = {
        ...request.body,
        createdBy: request.user.id,
      };

      const facility = await Facility.create(facilityData);

      return reply.status(201).send({
        success: true,
        message: 'Facility created successfully',
        data: { facility },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to create facility',
        error: error.message,
      });
    }
  }

  static async update(request, reply) {
    try {
      const { id } = request.params;
      const facility = await Facility.findByPk(id);

      if (!facility) {
        return reply.status(404).send({
          success: false,
          message: 'Facility not found',
        });
      }

      const updateData = {
        ...request.body,
        updatedBy: request.user.id,
      };

      await facility.update(updateData);

      return reply.status(200).send({
        success: true,
        message: 'Facility updated successfully',
        data: { facility },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: 'Failed to update facility',
        error: error.message,
      });
    }
  }

  static async delete(request, reply) {
    try {
      const { id } = request.params;
      const facility = await Facility.findByPk(id);

      if (!facility) {
        return reply.status(404).send({
          success: false,
          message: 'Facility not found',
        });
      }

      await facility.destroy();

      return reply.status(200).send({
        success: true,
        message: 'Facility deleted successfully',
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to delete facility',
        error: error.message,
      });
    }
  }

  static async getDashboardStats(request, reply) {
    try {
      const totalFacilities = await Facility.count();
      const activeFacilities = await Facility.count({ where: { status: 'active' } });
      const maintenanceFacilities = await Facility.count({ where: { status: 'maintenance' } });
      const inactiveFacilities = await Facility.count({ where: { status: 'inactive' } });

      const facilitiesByType = await Facility.findAll({
        attributes: [
          'type',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['type'],
      });

      const facilitiesByStatus = await Facility.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      return reply.status(200).send({
        success: true,
        message: 'Dashboard statistics retrieved successfully',
        data: {
          totalFacilities,
          activeFacilities,
          maintenanceFacilities,
          inactiveFacilities,
          facilitiesByType,
          facilitiesByStatus,
        },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve dashboard statistics',
        error: error.message,
      });
    }
  }
}

module.exports = FacilityController;
