const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class MEPSystem extends Model {}

MEPSystem.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    systemNumber: {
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
    systemType: {
      type: DataTypes.ENUM('electrical', 'plumbing', 'hvac', 'fire_suppression', 'elevator', 'lighting', 'security', 'data_network', 'building_automation', 'renewable_energy', 'other'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('power_distribution', 'lighting', 'emergency_power', 'fire_alarm', 'sprinkler', 'hvac_heating', 'hvac_cooling', 'ventilation', 'plumbing_supply', 'drainage', 'elevator_passenger', 'elevator_freight', 'access_control', 'cctv', 'intrusion_detection', 'data_cabling', 'wifi', 'other'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('operational', 'maintenance', 'fault', 'decommissioned', 'offline', 'testing'),
      allowNull: false,
      defaultValue: 'operational',
    },
    name: {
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
    manufacturer: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    model: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    serialNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    installationDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    warrantyExpiry: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastMaintenanceDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    nextMaintenanceDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    maintenanceInterval: {
      type: DataTypes.ENUM('daily', 'weekly', 'monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'),
      allowNull: true,
    },
    maintenanceIntervalDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Maintenance interval in days',
    },
    capacity: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'System capacity (varies by system type)',
    },
    currentLoad: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'Current load percentage',
    },
    efficiency: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
      comment: 'System efficiency percentage',
    },
    performance: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
      comment: 'System performance percentage',
    },
    location: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Physical location within facility',
    },
    specifications: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Technical specifications',
    },
    operatingParameters: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Current operating parameters',
    },
    alarmSettings: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Alarm and alert settings',
    },
    controlSettings: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Control and automation settings',
    },
    energyConsumption: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: true,
      comment: 'Energy consumption (varies by system type)',
    },
    operatingHours: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
      comment: 'Operating hours per day',
    },
    uptime: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
      comment: 'System uptime percentage',
    },
    downtime: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
      comment: 'System downtime percentage',
    },
    criticality: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
      allowNull: false,
      defaultValue: 'medium',
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
    },
    responsibleDepartment: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    responsiblePerson: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    maintenanceProvider: {
      type: DataTypes.ENUM('internal', 'external', 'manufacturer', 'third_party'),
      allowNull: true,
    },
    maintenanceContract: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    contractExpiry: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    serviceLevel: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Service level agreement',
    },
    complianceStandards: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Applicable compliance standards',
    },
    lastInspectionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    nextInspectionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    inspectionResults: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Last inspection results',
    },
    certifications: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'System certifications',
    },
    risks: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Identified risks and mitigations',
    },
    replacementValue: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    depreciation: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'Annual depreciation percentage',
    },
    currentValue: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    lifecycleStatus: {
      type: DataTypes.ENUM('new', 'operational', 'mature', 'aging', 'end_of_life', 'obsolete'),
      allowNull: true,
    },
    upgradePlan: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'System upgrade plan',
    },
    budgetAllocated: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    budgetSpent: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    costCenter: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    documents: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Manuals, drawings, certificates, etc.',
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'System photos and diagrams',
    },
    monitoringEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    monitoringSystem: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    monitoringData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Real-time monitoring data',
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
    modelName: 'MEPSystem',
    tableName: 'mep_systems',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['systemNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['systemType'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['criticality'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['manufacturer'],
      },
      {
        fields: ['model'],
      },
      {
        fields: ['serialNumber'],
      },
      {
        fields: ['installationDate'],
      },
      {
        fields: ['warrantyExpiry'],
      },
      {
        fields: ['nextMaintenanceDate'],
      },
      {
        fields: ['responsibleDepartment'],
      },
      {
        fields: ['maintenanceProvider'],
      },
      {
        fields: ['contractExpiry'],
      },
      {
        fields: ['nextInspectionDate'],
      },
      {
        fields: ['lifecycleStatus'],
      },
      {
        fields: ['isActive'],
      },
    ],
  }
);

module.exports = MEPSystem;
