const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class Facility extends Model {}

Facility.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [2, 200],
      },
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        len: [2, 50],
        isAlphanumeric: true,
      },
    },
    type: {
      type: DataTypes.ENUM('building', 'floor', 'room', 'outdoor', 'parking', 'warehouse', 'office', 'lab', 'workshop', 'other'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'maintenance', 'under_construction', 'closed'),
      allowNull: false,
      defaultValue: 'active',
    },
    area: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: 'Area in square meters',
    },
    capacity: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Maximum capacity',
    },
    floor: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    building: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    location: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    responsiblePerson: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    contactPhone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    contactEmail: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    operatingHours: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Operating hours for each day',
    },
    accessibility: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Is facility accessible for disabled people',
    },
    emergencyExits: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Number of emergency exits',
    },
    fireExtinguishers: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Number of fire extinguishers',
    },
    lastInspectionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    nextInspectionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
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
    modelName: 'Facility',
    tableName: 'facilities',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['code'],
      },
      {
        fields: ['type'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['building'],
      },
      {
        fields: ['floor'],
      },
    ],
  }
);

module.exports = Facility;
