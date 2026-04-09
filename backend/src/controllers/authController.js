const AuthService = require('../services/authService');

class AuthController {
  static async register(request, reply) {
    try {
      const { user, token } = await AuthService.register(request.body);
      
      return reply.status(201).send({
        success: true,
        message: 'User registered successfully',
        data: { user, token },
      });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: error.message || 'Registration failed',
      });
    }
  }

  static async login(request, reply) {
    try {
      const { user, token } = await AuthService.login(request.body);
      
      return reply.status(200).send({
        success: true,
        message: 'Login successful',
        data: { user, token },
      });
    } catch (error) {
      return reply.status(401).send({
        success: false,
        message: error.message || 'Login failed',
      });
    }
  }

  static async getProfile(request, reply) {
    try {
      const { User } = require('../models');
      const user = await User.findByPk(request.user.id);
      
      if (!user) {
        return reply.status(404).send({
          success: false,
          message: 'User not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message: 'Profile retrieved successfully',
        data: { user: user.toJSON() },
      });
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: 'Failed to retrieve profile',
      });
    }
  }
}

module.exports = AuthController;
