const Facility = require('./Facility');
const MaintenanceRequest = require('./MaintenanceRequest');
const SafetyIncident = require('./SafetyIncident');
const CleaningSchedule = require('./CleaningSchedule');
const Contractor = require('./Contractor');
const ResourceConsumption = require('./ResourceConsumption');
const SatisfactionSurvey = require('./SatisfactionSurvey');
const SatisfactionResponse = require('./SatisfactionResponse');
const KeyCard = require('./KeyCard');
const AfterHoursAccess = require('./AfterHoursAccess');
const SecurityReport = require('./SecurityReport');
const EvacuationDrill = require('./EvacuationDrill');
const MEPSystem = require('./MEPSystem');
const FacilityLease = require('./FacilityLease');
const FacilityReport = require('./FacilityReport');

// Define associations
const setupAssociations = () => {
  // Facility associations
  Facility.hasMany(MaintenanceRequest, {
    foreignKey: 'facilityId',
    as: 'maintenanceRequests',
  });

  Facility.hasMany(SafetyIncident, {
    foreignKey: 'facilityId',
    as: 'safetyIncidents',
  });

  Facility.hasMany(CleaningSchedule, {
    foreignKey: 'facilityId',
    as: 'cleaningSchedules',
  });

  Facility.hasMany(ResourceConsumption, {
    foreignKey: 'facilityId',
    as: 'resourceConsumption',
  });

  Facility.hasMany(SatisfactionSurvey, {
    foreignKey: 'facilityId',
    as: 'satisfactionSurveys',
  });

  Facility.hasMany(SatisfactionResponse, {
    foreignKey: 'facilityId',
    as: 'satisfactionResponses',
  });

  Facility.hasMany(KeyCard, {
    foreignKey: 'facilityId',
    as: 'keyCards',
  });

  Facility.hasMany(AfterHoursAccess, {
    foreignKey: 'facilityId',
    as: 'afterHoursAccess',
  });

  Facility.hasMany(SecurityReport, {
    foreignKey: 'facilityId',
    as: 'securityReports',
  });

  Facility.hasMany(EvacuationDrill, {
    foreignKey: 'facilityId',
    as: 'evacuationDrills',
  });

  Facility.hasMany(MEPSystem, {
    foreignKey: 'facilityId',
    as: 'mepSystems',
  });

  Facility.hasMany(FacilityLease, {
    foreignKey: 'facilityId',
    as: 'facilityLeases',
  });

  Facility.hasMany(FacilityReport, {
    foreignKey: 'facilityId',
    as: 'facilityReports',
  });

  // MaintenanceRequest associations
  MaintenanceRequest.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // SafetyIncident associations
  SafetyIncident.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // CleaningSchedule associations
  CleaningSchedule.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // ResourceConsumption associations
  ResourceConsumption.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // SatisfactionSurvey associations
  SatisfactionSurvey.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // SatisfactionResponse associations
  SatisfactionResponse.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // KeyCard associations
  KeyCard.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // AfterHoursAccess associations
  AfterHoursAccess.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // SecurityReport associations
  SecurityReport.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // EvacuationDrill associations
  EvacuationDrill.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // MEPSystem associations
  MEPSystem.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // FacilityLease associations
  FacilityLease.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });

  // FacilityReport associations
  FacilityReport.belongsTo(Facility, {
    foreignKey: 'facilityId',
    as: 'facility',
  });
};

// Setup associations
setupAssociations();

module.exports = {
  Facility,
  MaintenanceRequest,
  SafetyIncident,
};
