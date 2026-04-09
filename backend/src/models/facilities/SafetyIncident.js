const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class SafetyIncident extends Model {}

SafetyIncident.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    incidentNumber: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 50],
      },
    },
    facilityId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'facilities',
        key: 'id',
      },
    },
    incidentDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    incidentTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM('injury', 'illness', 'near_miss', 'property_damage', 'fire', 'chemical_spill', 'theft', 'violence', 'other'),
      allowNull: false,
    },
    severity: {
      type: DataTypes.ENUM('minor', 'moderate', 'major', 'critical', 'fatal'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('reported', 'under_investigation', 'resolved', 'closed'),
      allowNull: false,
      defaultValue: 'reported',
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [3, 200],
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    immediateCause: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    rootCause: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    correctiveActions: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    preventiveActions: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    injuredPersons: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of injured persons with details',
    },
    witnesses: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of witnesses with contact information',
    },
    propertyDamage: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Details of property damage',
    },
    medicalTreatment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    workDaysLost: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    restrictedWorkDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    reportedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    investigatedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    investigationDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resolutionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of attachment URLs',
    },
    followUpRequired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    followUpDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    notifiedDepartments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of departments notified',
    },
    externalAgenciesInvolved: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Details of external agencies involved',
    },
    costImpact: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    lessonsLearned: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    updatedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
  },
  {
    sequelize,
    modelName: 'SafetyIncident',
    tableName: 'safety_incidents',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['incidentNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['type'],
      },
      {
        fields: ['severity'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['incidentDate'],
      },
      {
        fields: ['reportedBy'],
      },
    ],
  }
);

module.exports = SafetyIncident;
