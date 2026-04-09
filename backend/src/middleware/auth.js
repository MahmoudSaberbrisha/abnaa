const jwt = require('jsonwebtoken');

const authenticateToken = async (request, reply) => {
  try {
    const authHeader = request.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return reply.status(401).send({
        success: false,
        message: 'Access token required',
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET is not defined');
    }

    const decoded = jwt.verify(token, jwtSecret);
    request.user = decoded;
  } catch (error) {
    return reply.status(403).send({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

const requireAdmin = async (request, reply) => {
  if (!request.user || request.user.role !== 'admin') {
    return reply.status(403).send({
      success: false,
      message: 'Admin access required',
    });
  }
};

module.exports = {
  authenticateToken,
  requireAdmin,
};
