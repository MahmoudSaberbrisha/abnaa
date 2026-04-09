const { DataTypes, Model } = require('sequelize');
const sequelize = require('../../config/database');

class EvacuationDrill extends Model {}

EvacuationDrill.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    drillNumber: {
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
    drillType: {
      type: DataTypes.ENUM('fire', 'earthquake', 'bomb_threat', 'chemical_spill', 'active_shooter', 'medical_emergency', 'weather', 'general', 'custom'),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('scheduled', 'unscheduled', 'surprise', 'tabletop', 'full_scale', 'functional'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('planned', 'scheduled', 'in_progress', 'completed', 'cancelled', 'postponed'),
      allowNull: false,
      defaultValue: 'planned',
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
    objectives: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of drill objectives',
    },
    scenario: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Detailed scenario description',
    },
    scheduledDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    scheduledTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    actualStartTime: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    actualEndTime: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Duration in minutes',
    },
    actualDuration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Actual duration in minutes',
    },
    evacuationRoutes: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of evacuation routes used',
    },
    assemblyPoints: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of assembly points',
    },
    expectedParticipants: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    actualParticipants: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    participationRate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'Participation rate percentage',
    },
    organizers: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of drill organizers',
    },
    evaluators: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of drill evaluators',
    },
    emergencyServices: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Emergency services involvement',
    },
    communicationMethods: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Communication methods used',
    },
    equipmentTested: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Equipment tested during drill',
    },
    weatherConditions: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Weather conditions during drill',
    },
    obstacles: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Obstacles encountered',
    },
    successes: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Successes and positive outcomes',
    },
    challenges: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Challenges and issues faced',
    },
    lessonsLearned: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    recommendations: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Recommendations for improvement',
    },
    correctiveActions: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Corrective actions to be taken',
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
    performanceScore: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
    },
    evacuationTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time to complete evacuation in seconds',
    },
    targetEvacuationTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Target evacuation time in seconds',
    },
    evacuationEfficiency: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'Evacuation efficiency percentage',
    },
    communicationEffectiveness: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
    },
    staffResponse: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
    },
    participantCompliance: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100,
      },
    },
    overallRating: {
      type: DataTypes.ENUM('excellent', 'good', 'satisfactory', 'needs_improvement', 'poor'),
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
    notifications: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Notifications sent before drill',
    },
    reports: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Generated reports',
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
    regulatoryCompliance: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },
    complianceNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    riskAssessment: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Risk assessment before drill',
    },
    safetyMeasures: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Safety measures implemented',
    },
    incidents: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Any incidents during drill',
    },
    injuries: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Injury details if any',
    },
    medicalResponse: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Medical response details',
    },
    externalParticipants: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'External participants (fire department, etc.)',
    },
    feedback: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Participant feedback',
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Photos, videos, documents',
    },
    nextDrillDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    frequency: {
      type: DataTypes.ENUM('monthly', 'quarterly', 'semi_annually', 'annually', 'as_needed'),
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
    modelName: 'EvacuationDrill',
    tableName: 'evacuation_drills',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['drillNumber'],
      },
      {
        fields: ['facilityId'],
      },
      {
        fields: ['drillType'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['scheduledDate'],
      },
      {
        fields: ['overallRating'],
      },
      {
        fields: ['regulatoryCompliance'],
      },
      {
        fields: ['followUpRequired'],
      },
    ],
  }
);

module.exports = EvacuationDrill;
