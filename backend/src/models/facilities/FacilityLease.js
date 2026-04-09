const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class FacilityLease extends Model {}

FacilityLease.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    leaseNumber: {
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
    leaseType: {
      type: DataTypes.ENUM('commercial', 'residential', 'industrial', 'office', 'retail', 'warehouse', 'parking', 'land', 'equipment', 'other'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('owned', 'rented', 'leased', 'sublet', 'shared', 'temporary'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('draft', 'active', 'expired', 'terminated', 'suspended', 'renewed', 'pending'),
      allowNull: false,
      defaultValue: 'draft',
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
    landlord: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [2, 200],
      },
    },
    landlordContact: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    landlordPhone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        len: [5, 20],
      },
    },
    landlordEmail: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    landlordAddress: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    tenant: {
      type: DataTypes.STRING(200),
      allowNull: true,
      validate: {
        len: [2, 200],
      },
    },
    tenantContact: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    tenantPhone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        len: [5, 20],
      },
    },
    tenantEmail: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    tenantAddress: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    endDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    term: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'e.g., "12 months", "1 year", "5 years"',
    },
    renewalTerms: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    autoRenew: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    renewalNotice: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Days notice required for renewal',
    },
    rentAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      comment: 'Monthly rent amount',
    },
    rentFrequency: {
      type: DataTypes.ENUM('monthly', 'quarterly', 'annually', 'weekly', 'bi_weekly'),
      allowNull: true,
      defaultValue: 'monthly',
    },
    rentCurrency: {
      type: DataTypes.STRING(10),
      allowNull: true,
      defaultValue: 'SAR',
    },
    securityDeposit: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    depositHeld: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    depositRefundDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    depositRefundAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    utilities: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Utilities included and responsibility',
    },
    maintenance: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Maintenance responsibility and terms',
    },
    insurance: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Insurance requirements and coverage',
    },
    taxes: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Tax responsibilities',
    },
    lateFees: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Late payment fees and terms',
    },
    earlyTermination: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Early termination penalties',
    },
    useRestrictions: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Permitted and restricted uses',
    },
    sublettingAllowed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    sublettingTerms: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    assignmentAllowed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    assignmentTerms: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    escalationClauses: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    forceMajeure: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    governingLaw: {
      type: DataTypes.STRING(100),
      allowNull: true,
      defaultValue: 'Saudi Arabian Law',
    },
    jurisdiction: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    disputeResolution: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    legalReview: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    legalReviewDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    legalReviewer: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    signedDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    effectiveDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    terminationDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    terminationReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    terminationNotice: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Days notice given for termination',
    },
    handoverDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    handoverCondition: {
      type: DataTypes.ENUM('excellent', 'good', 'fair', 'poor', 'damaged'),
      allowNull: true,
    },
    handoverNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    finalSettlement: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    documents: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Lease agreement and related documents',
    },
    amendments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Lease amendments and modifications',
    },
    inspections: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Inspection reports and findings',
    },
    violations: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Lease violations and resolutions',
    },
    costCenter: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    budgetAllocated: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    actualCost: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    variance: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Supporting documents and files',
    },
    alerts: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Active alerts and notifications',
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
    modelName: 'FacilityLease',
    tableName: 'facility_leases',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['leaseNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['leaseType'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['landlord'],
      },
      {
        fields: ['tenant'],
      },
      {
        fields: ['startDate'],
      },
      {
        fields: ['endDate'],
      },
      {
        fields: ['autoRenew'],
      },
      {
        fields: ['signedDate'],
      },
      {
        fields: ['terminationDate'],
      },
      {
        fields: ['handoverDate'],
      },
      {
        fields: ['isActive'],
      },
    ],
  }
);

module.exports = FacilityLease;
