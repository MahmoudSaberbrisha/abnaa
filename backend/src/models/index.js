const sequelize = require('../config/database');
const User = require('./User');
const { Facility, MaintenanceRequest, SafetyIncident } = require('./facilities');

const models = {
  User,
  Facility,
  MaintenanceRequest,
  SafetyIncident,
};

// Setup associations (will be implemented when we have model relationships)
// Object.keys(models).forEach((modelName) => {
//   if (models[modelName].associate) {
//     models[modelName].associate(models);
//   }
// });

module.exports = {
  sequelize,
  User,
  Facility,
  MaintenanceRequest,
  SafetyIncident,
  ...models,
};
