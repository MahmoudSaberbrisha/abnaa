const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class Contractor extends Model {}

Contractor.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    contractorCode: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 50],
      },
    },
    companyName: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [2, 200],
      },
    },
    companyNameAr: {
      type: DataTypes.STRING(200),
      allowNull: true,
      validate: {
        len: [2, 200],
      },
    },
    type: {
      type: DataTypes.ENUM('cleaning', 'maintenance', 'security', 'pest_control', 'waste_management', 'landscaping', 'it_services', 'electrical', 'plumbing', 'hvac', 'general', 'specialized'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('individual', 'company', 'partnership', 'corporation'),
      allowNull: false,
      defaultValue: 'company',
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'suspended', 'blacklisted', 'under_review'),
      allowNull: false,
      defaultValue: 'active',
    },
    registrationNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    taxId: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    licenseNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    licenseExpiryDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    insurancePolicyNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    insuranceExpiryDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    contactPerson: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        len: [2, 100],
      },
    },
    contactPersonTitle: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        len: [5, 20],
      },
    },
    mobile: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        len: [5, 20],
      },
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
    website: {
      type: DataTypes.STRING(200),
      allowNull: true,
      validate: {
        isUrl: true,
      },
    },
    address: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    state: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    postalCode: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'Saudi Arabia',
    },
    bankName: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    bankAccountNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    iban: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    paymentTerms: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'e.g., "Net 30", "Net 60", "Immediate"',
    },
    creditLimit: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    services: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of services provided',
    },
    specialties: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of specializations',
    },
    certifications: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of certifications with expiry dates',
    },
    experience: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Years of experience',
    },
    employeeCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    rating: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 5,
      },
    },
    reviewCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    contractStartDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    contractEndDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    contractValue: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    performanceScore: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
    },
    lastPerformanceReview: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    documents: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of uploaded documents',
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
    modelName: 'Contractor',
    tableName: 'contractors',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['contractorCode'],
      },
      {
        unique: true,
        fields: ['registrationNumber'],
      },
      {
        fields: ['type'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['city'],
      },
      {
        fields: ['rating'],
      },
      {
        fields: ['contractEndDate'],
      },
    ],
  }
);

module.exports = Contractor;
