const Joi = require('joi');

const userValidationSchema = {
  register: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(255).required(),
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
  }),
  
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  update: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).optional(),
    email: Joi.string().email().optional(),
    firstName: Joi.string().min(2).max(50).optional(),
    lastName: Joi.string().min(2).max(50).optional(),
  }),
};

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const validateRequest = (schema) => {
  return async (request, reply) => {
    try {
      const { error, value } = schema.validate(request.body);
      if (error) {
        return reply.status(400).send({
          success: false,
          message: 'Validation error',
          error: error.details[0].message,
        });
      }
      request.body = value;
    } catch (err) {
      return reply.status(500).send({
        success: false,
        message: 'Validation error',
        error: 'Internal server error during validation',
      });
    }
  };
};

module.exports = {
  userValidationSchema,
  paginationSchema,
  validateRequest,
};
