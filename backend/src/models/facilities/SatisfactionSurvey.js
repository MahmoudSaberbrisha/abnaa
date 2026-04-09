const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class SatisfactionSurvey extends Model {}

SatisfactionSurvey.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    surveyNumber: {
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
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [3, 200],
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    type: {
      type: DataTypes.ENUM('general', 'cleaning', 'maintenance', 'safety', 'security', 'accessibility', 'services', 'equipment', 'environment', 'staff'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('resident', 'visitor', 'employee', 'tenant', 'student', 'patient', 'customer'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('draft', 'active', 'paused', 'completed', 'archived'),
      allowNull: false,
      defaultValue: 'draft',
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    endDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    targetAudience: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Target audience criteria',
    },
    maxResponses: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Maximum number of responses',
    },
    currentResponses: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isAnonymous: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    requiresLogin: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    questions: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: 'Array of survey questions with options',
    },
    overallRating: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 5,
      },
    },
    responseRate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'Percentage of target audience that responded',
    },
    averageCompletionTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Average completion time in minutes',
    },
    satisfactionScore: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
    },
    netPromoterScore: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'NPS score (-100 to 100)',
    },
    sentiment: {
      type: DataTypes.ENUM('very_negative', 'negative', 'neutral', 'positive', 'very_positive'),
      allowNull: true,
    },
    keyFindings: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Key findings from the survey',
    },
    recommendations: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Recommendations based on results',
    },
    actionItems: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Action items to address issues',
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
    sharedWith: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of departments/users who received results',
    },
    reportGenerated: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    reportDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reportUrl: {
      type: DataTypes.STRING(500),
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
    modelName: 'SatisfactionSurvey',
    tableName: 'satisfaction_surveys',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['surveyNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['type'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['startDate'],
      },
      {
        fields: ['endDate'],
      },
      {
        fields: ['overallRating'],
      },
      {
        fields: ['satisfactionScore'],
      },
    ],
  }
);

module.exports = SatisfactionSurvey;
