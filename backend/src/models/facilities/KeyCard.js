const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class KeyCard extends Model {}

KeyCard.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    cardNumber: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 100],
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
    type: {
      type: DataTypes.ENUM('key', 'card', 'fob', 'biometric', 'mobile', 'temporary', 'master'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('access', 'parking', 'elevator', 'room', 'floor', 'building', 'equipment', 'storage'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'lost', 'stolen', 'damaged', 'expired', 'deactivated'),
      allowNull: false,
      defaultValue: 'active',
    },
    holderName: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [2, 200],
      },
    },
    holderId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: 'Reference to user or external person',
    },
    holderType: {
      type: DataTypes.ENUM('employee', 'contractor', 'visitor', 'tenant', 'student', 'patient', 'other'),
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
      allowNull: true,
    },
    contactEmail: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    issueDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    expiryDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    accessLevel: {
      type: DataTypes.ENUM('basic', 'standard', 'enhanced', 'premium', 'master', 'emergency'),
      allowNull: false,
      defaultValue: 'basic',
    },
    accessAreas: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of accessible areas/rooms',
    },
    accessSchedule: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Access schedule restrictions',
    },
    permissions: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Specific permissions and restrictions',
    },
    issuer: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    authorizedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    lastUsed: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    usageCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    returnDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    returnedTo: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    returnCondition: {
      type: DataTypes.ENUM('good', 'damaged', 'lost', 'stolen', 'malfunctioning'),
      allowNull: true,
    },
    returnNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    depositAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    depositRefunded: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    depositRefundDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    replacementCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lastReplacementDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    replacementReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    photo: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Holder photo URL',
    },
    signature: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Digital signature URL',
    },
    documents: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Related documents',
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
    modelName: 'KeyCard',
    tableName: 'key_cards',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['cardNumber'],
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
        fields: ['holderName'],
      },
      {
        fields: ['holderId'],
      },
      {
        fields: ['holderType'],
      },
      {
        fields: ['accessLevel'],
      },
      {
        fields: ['issueDate'],
      },
      {
        fields: ['expiryDate'],
      },
      {
        fields: ['issuer'],
      },
      {
        fields: ['isActive'],
      },
    ],
  }
);

module.exports = KeyCard;
