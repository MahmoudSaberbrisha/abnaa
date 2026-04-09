const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class FacilityReport extends Model {}

FacilityReport.init(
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
      type: DataTypes.ENUM('operational', 'maintenance', 'safety', 'financial', 'compliance', 'performance', 'utilization', 'environmental', 'incident', 'audit', 'custom'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('daily', 'weekly', 'monthly', 'quarterly', 'annually', 'ad_hoc', 'emergency', 'scheduled'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('draft', 'in_progress', 'completed', 'approved', 'rejected', 'archived'),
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
    reportPeriod: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Report period information',
    },
    generatedDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    generatedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    reviewedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    reviewDate: {
      type: DataTypes.DATE,
      allowNull: true,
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
    publishedDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    distribution: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Distribution list and methods',
    },
    data: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Report data and metrics',
    },
    metrics: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Key performance indicators and metrics',
    },
    charts: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Chart configurations and data',
    },
    summary: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Executive summary',
    },
    findings: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Key findings and observations',
    },
    recommendations: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Recommendations and action items',
    },
    actionItems: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Specific action items with responsibilities',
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
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Follow-up actions taken',
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent', 'critical'),
      allowNull: false,
      defaultValue: 'medium',
    },
    sensitivity: {
      type: DataTypes.ENUM('public', 'internal', 'confidential', 'restricted'),
      allowNull: false,
      defaultValue: 'internal',
    },
    complianceStatus: {
      type: DataTypes.ENUM('compliant', 'non_compliant', 'partial', 'not_applicable'),
      allowNull: true,
    },
    complianceNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    stakeholders: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Report stakeholders and their roles',
    },
    dataSource: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Data sources and systems used',
    },
    methodology: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Methodology used for data collection and analysis',
    },
    limitations: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Report limitations and constraints',
    },
    assumptions: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Assumptions made during analysis',
    },
    template: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Report template used',
    },
    format: {
      type: DataTypes.ENUM('pdf', 'excel', 'word', 'powerpoint', 'html', 'json', 'csv'),
      allowNull: true,
    },
    language: {
      type: DataTypes.STRING(10),
      allowNull: true,
      defaultValue: 'ar',
    },
    version: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: 'Report version number',
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Tags for categorization and search',
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Report attachments and supporting documents',
    },
    relatedReports: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Related report references',
    },
    archived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    archiveDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    retentionPeriod: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Retention period in months',
    },
    accessLog: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Access log for audit trail',
    },
    notifications: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Notifications sent about this report',
    },
    cost: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      comment: 'Cost to generate report',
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
    modelName: 'FacilityReport',
    tableName: 'facility_reports',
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
        fields: ['status'],
      },
      {
        fields: ['generatedDate'],
      },
      {
        fields: ['generatedBy'],
      },
      {
        fields: ['reviewedBy'],
      },
      {
        fields: ['approvedBy'],
      },
      {
        fields: ['publishedDate'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['sensitivity'],
      },
      {
        fields: ['complianceStatus'],
      },
      {
        fields: ['archived'],
      },
      {
        fields: ['retentionPeriod'],
      },
      {
        fields: ['isActive'],
      },
    ],
  }
);

module.exports = FacilityReport;
