const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class ResourceConsumption extends Model {}

ResourceConsumption.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    recordNumber: {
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
    resourceType: {
      type: DataTypes.ENUM('electricity', 'water', 'gas', 'waste', 'recycling', 'paper', 'fuel', 'other'),
      allowNull: false,
    },
    consumptionType: {
      type: DataTypes.ENUM('consumption', 'cost', 'savings', 'efficiency'),
      allowNull: false,
    },
    unit: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: 'e.g., kWh, m³, liters, kg, tons, SAR',
    },
    value: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: false,
      comment: 'The measured value',
    },
    cost: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      comment: 'Cost in local currency',
    },
    baseline: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'Baseline or target value for comparison',
    },
    variance: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'Difference from baseline',
    },
    variancePercentage: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'Percentage difference from baseline',
    },
    readingDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    period: {
      type: DataTypes.ENUM('hourly', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'),
      allowNull: false,
      defaultValue: 'monthly',
    },
    meterNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    meterLocation: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    previousReading: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
    },
    currentReading: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
    },
    efficiency: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'Efficiency percentage',
    },
    target: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'Target consumption value',
    },
    targetAchieved: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      comment: 'Whether target was achieved',
    },
    source: {
      type: DataTypes.ENUM('manual', 'automated', 'estimated', 'calculated'),
      allowNull: false,
      defaultValue: 'manual',
    },
    dataSource: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'System or device providing the data',
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Sub-category of the resource',
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Department responsible for consumption',
    },
    occupancy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Number of occupants during period',
    },
    operatingHours: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
      comment: 'Operating hours during period',
    },
    weatherConditions: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Weather data affecting consumption',
    },
    factors: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Factors affecting consumption',
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Bills, invoices, meter photos, etc.',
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
    alertThreshold: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'Threshold for alerts',
    },
    alertTriggered: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    alertMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    carbonFootprint: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'CO2 equivalent in kg',
    },
    sustainabilityScore: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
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
    modelName: 'ResourceConsumption',
    tableName: 'resource_consumption',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['recordNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['resourceType'],
      },
      {
        fields: ['consumptionType'],
      },
      {
        fields: ['readingDate'],
      },
      {
        fields: ['period'],
      },
      {
        fields: ['meterNumber'],
      },
      {
        fields: ['department'],
      },
      {
        fields: ['verified'],
      },
      {
        fields: ['alertTriggered'],
      },
    ],
  }
);

module.exports = ResourceConsumption;
