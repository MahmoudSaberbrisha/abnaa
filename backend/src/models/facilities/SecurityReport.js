const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class SecurityReport extends Model {}

SecurityReport.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    reportNumber: {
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
    reportType: {
      type: DataTypes.ENUM('incident', 'theft', 'vandalism', 'unauthorized_access', 'safety_violation', 'suspicious_activity', 'emergency', 'other'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('criminal', 'administrative', 'operational', 'emergency', 'informational'),
      allowNull: false,
    },
    severity: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('reported', 'under_investigation', 'resolved', 'closed', 'false_alarm'),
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
    incidentDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    incidentTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    specificArea: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    reportingParty: {
      type: DataTypes.ENUM('security_staff', 'employee', 'visitor', 'contractor', 'automatic_system', 'anonymous'),
      allowNull: false,
    },
    reporterName: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    reporterContact: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    reporterId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    witnesses: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of witness information',
    },
    suspects: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of suspect information',
    },
    victims: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of victim information',
    },
    propertyDamage: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Details of property damage',
    },
    stolenItems: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of stolen items with values',
    },
    estimatedLoss: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    actionsTaken: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Immediate actions taken',
    },
    securityMeasures: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Security measures in place',
    },
    evidence: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of evidence collected',
    },
    cctvFootage: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    cctvReferences: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'CCTV camera references and timeframes',
    },
    photographs: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'List of photographs taken',
    },
    documents: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Supporting documents',
    },
    policeReported: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    policeReportNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    policeContactOfficer: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    policeStation: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    insuranceClaim: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    claimNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    investigatedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    investigationStartDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    investigationEndDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    investigationFindings: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    conclusions: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    recommendations: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Recommendations for prevention',
    },
    correctiveActions: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Corrective actions implemented',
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
    followUpActions: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    lessonsLearned: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    impactAssessment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    riskLevel: {
      type: DataTypes.ENUM('very_low', 'low', 'medium', 'high', 'very_high'),
      allowNull: true,
    },
    preventable: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },
    preventionMeasures: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Measures to prevent recurrence',
    },
    notifiedDepartments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Departments notified about the incident',
    },
    externalAgencies: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'External agencies involved',
    },
    mediaCoverage: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    mediaNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    legalImplications: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    legalNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    confidentiality: {
      type: DataTypes.ENUM('public', 'internal', 'confidential', 'restricted'),
      allowNull: false,
      defaultValue: 'internal',
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'All attachments and evidence',
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Tags for categorization and search',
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
    modelName: 'SecurityReport',
    tableName: 'security_reports',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['reportNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['reportType'],
      },
      {
        fields: ['category'],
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
        fields: ['reportingParty'],
      },
      {
        fields: ['reporterId'],
      },
      {
        fields: ['policeReported'],
      },
      {
        fields: ['investigatedBy'],
      },
      {
        fields: ['resolvedBy'],
      },
      {
        fields: ['confidentiality'],
      },
    ],
  }
);

module.exports = SecurityReport;
