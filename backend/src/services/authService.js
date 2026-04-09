const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, sequelize } = require('../models');
const { Op } = require('sequelize');

class AuthService {
  static async register(userData) {
    try {
      const existingUser = await User.findOne({
        where: {
          [Op.or]: [
            { email: userData.email },
            { username: userData.username },
          ],
        },
      });

      if (existingUser) {
        throw new Error('User with this email or username already exists');
      }

      const hashedPassword = await bcrypt.hash(userData.password, 12);

      const user = await User.create({
        ...userData,
        password: hashedPassword,
        role: 'user', // Default role
      });

      const token = this.generateToken({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      });

      return {
        user: user.toJSON(),
        token,
      };
    } catch (error) {
      throw error;
    }
  }

  static async login(loginData) {
    try {
      const user = await User.findOne({
        where: { email: loginData.email },
      });

      if (!user) {
        throw new Error('Invalid credentials');
      }

      const isValidPassword = await bcrypt.compare(loginData.password, user.password);

      if (!isValidPassword) {
        throw new Error('Invalid credentials');
      }

      if (!user.isActive) {
        throw new Error('Account is deactivated');
      }

      // Update last login
      await user.update({ lastLogin: new Date() });

      const token = this.generateToken({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      });

      return {
        user: user.toJSON(),
        token,
      };
    } catch (error) {
      throw error;
    }
  }

  static generateToken(payload) {
    const jwtSecret = process.env.JWT_SECRET;
    const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';

    if (!jwtSecret) {
      throw new Error('JWT_SECRET is not defined');
    }

    return jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });
  }

  static verifyToken(token) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET is not defined');
    }

    return jwt.verify(token, jwtSecret);
  }
}

module.exports = AuthService;
