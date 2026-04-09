const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class CleaningSchedule extends Model {}

CleaningSchedule.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    scheduleNumber: {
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
    taskType: {
      type: DataTypes.ENUM('daily', 'weekly', 'monthly', 'quarterly', 'annually', 'emergency', 'special'),
      allowNull: false,
    },
    cleaningType: {
      type: DataTypes.ENUM('general', 'deep', 'disinfection', 'sanitization', 'pest_control', 'waste_disposal', 'window_cleaning', 'floor_care', 'restroom', 'kitchen'),
      allowNull: false,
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
    frequency: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: 'e.g., "Daily at 8 AM", "Every Monday", "First day of month"',
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
    },
    status: {
      type: DataTypes.ENUM('scheduled', 'in_progress', 'completed', 'overdue', 'cancelled'),
      allowNull: false,
      defaultValue: 'scheduled',
    },
    scheduledDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    scheduledTime: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    estimatedDuration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Estimated duration in minutes',
    },
    actualDuration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Actual duration in minutes',
    },
    assignedTo: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    contractorId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'contractors',
        key: 'id',
      },
    },
    materials: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of cleaning materials and chemicals used',
    },
    equipment: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of equipment required/used',
    },
    completedDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    qualityScore: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
        max: 10,
      },
    },
    inspectorNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    inspectedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    inspectionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Before/after photos, checklists, etc.',
    },
    nextScheduledDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    recurring: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    recurringPattern: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Recurring pattern configuration',
    },
    cost: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    specialInstructions: {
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
    modelName: 'CleaningSchedule',
    tableName: 'cleaning_schedules',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['scheduleNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['taskType'],
      },
      {
        fields: ['cleaningType'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['scheduledDate'],
      },
      {
        fields: ['assignedTo'],
      },
      {
        fields: ['contractorId'],
      },
    ],
  }
);

module.exports = CleaningSchedule;
