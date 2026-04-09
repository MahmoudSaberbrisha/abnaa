const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class AfterHoursAccess extends Model {}

AfterHoursAccess.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    accessNumber: {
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
    requestType: {
      type: DataTypes.ENUM('individual', 'group', 'contractor', 'emergency', 'maintenance', 'special_event'),
      allowNull: false,
    },
    requesterName: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [2, 200],
      },
    },
    requesterId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: 'Reference to user or external person',
    },
    requesterType: {
      type: DataTypes.ENUM('employee', 'contractor', 'visitor', 'student', 'tenant', 'other'),
      allowNull: false,
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    position: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    contactPhone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        len: [5, 20],
      },
    },
    contactEmail: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    accessDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    startTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    endTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Duration in minutes',
    },
    accessAreas: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: 'Array of areas/facilities to access',
    },
    purpose: {
      type: DataTypes.ENUM('work', 'maintenance', 'emergency', 'meeting', 'event', 'delivery', 'pickup', 'other'),
      allowNull: false,
    },
    purposeDescription: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected', 'cancelled', 'completed', 'no_show'),
      allowNull: false,
      defaultValue: 'pending',
    },
    requestedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    approvedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    approvalDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    actualEntryTime: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    actualExitTime: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    actualDuration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Actual duration in minutes',
    },
    escortRequired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    escortName: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    escortContact: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    securityClearance: {
      type: DataTypes.ENUM('none', 'basic', 'enhanced', 'high', 'top_secret'),
      allowNull: false,
      defaultValue: 'none',
    },
    backgroundCheck: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    backgroundCheckDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    specialInstructions: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    equipmentProvided: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of equipment provided',
    },
    accessCode: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Temporary access code',
    },
    accessCodeExpiry: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    keyCardIssued: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    keyCardId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'key_cards',
        key: 'id',
      },
    },
    keyCardReturnDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    insuranceRequired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    insurancePolicyNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    liabilityWaiver: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    waiverSignedDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cost: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    costCenter: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    invoiceNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    paid: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    paymentDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Supporting documents',
    },
    securityNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Security team notes',
    },
    incidentReported: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    incidentDescription: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    modelName: 'AfterHoursAccess',
    tableName: 'after_hours_access',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['accessNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['requestType'],
      },
      {
        fields: ['requesterType'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['accessDate'],
      },
      {
        fields: ['requestedBy'],
      },
      {
        fields: ['approvedBy'],
      },
      {
        fields: ['keyCardId'],
      },
      {
        fields: ['backgroundCheck'],
      },
      {
        fields: ['incidentReported'],
      },
    ],
  }
);

module.exports = AfterHoursAccess;
