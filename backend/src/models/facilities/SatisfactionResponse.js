const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class SatisfactionResponse extends Model {}

SatisfactionResponse.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    responseNumber: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 50],
      },
    },
    surveyId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'satisfaction_surveys',
        key: 'id',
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
    respondentInfo: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Respondent information (if not anonymous)',
    },
    responses: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: 'Array of question responses',
    },
    overallRating: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 5,
      },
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
      comment: 'NPS rating (0-10)',
    },
    sentiment: {
      type: DataTypes.ENUM('very_negative', 'negative', 'neutral', 'positive', 'very_positive'),
      allowNull: true,
    },
    completionTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time taken to complete survey in minutes',
    },
    deviceType: {
      type: DataTypes.ENUM('desktop', 'mobile', 'tablet', 'other'),
      allowNull: true,
    },
    browser: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    location: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Geographic location data',
    },
    feedback: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Additional feedback or comments',
    },
    suggestions: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Suggestions for improvement',
    },
    followUpRequested: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    followUpContact: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    followUpStatus: {
      type: DataTypes.ENUM('pending', 'contacted', 'resolved', 'no_response'),
      allowNull: true,
    },
    followUpNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: true,
      defaultValue: 'medium',
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Tags for categorization',
    },
    internalNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Internal notes for staff',
    },
    escalated: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    escalatedTo: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    escalationDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resolved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    resolvedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    resolutionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resolutionNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    verified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    verifiedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    verificationDate: {
      type: DataTypes.DATE,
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
    modelName: 'SatisfactionResponse',
    tableName: 'satisfaction_responses',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['responseNumber'],
      },
      {
        fields: ['surveyId'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['overallRating'],
      },
      {
        fields: ['satisfactionScore'],
      },
      {
        fields: ['netPromoterScore'],
      },
      {
        fields: ['sentiment'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['followUpRequested'],
      },
      {
        fields: ['escalated'],
      },
      {
        fields: ['resolved'],
      },
      {
        fields: ['createdAt'],
      },
    ],
  }
);

module.exports = SatisfactionResponse;
