const facilityRoutes = require('./facility');
const maintenanceRoutes = require('./maintenance');
const safetyRoutes = require('./safety');
const cleaningRoutes = require('./cleaning');
const contractorRoutes = require('./contractors');
const resourceRoutes = require('./resources');
const satisfactionRoutes = require('./satisfaction');
const keyCardRoutes = require('./keycards');
const afterHoursRoutes = require('./afterhours');
const securityRoutes = require('./security');
const evacuationRoutes = require('./evacuation');
const mepRoutes = require('./mep');
const leaseRoutes = require('./leases');
const reportRoutes = require('./reports');

async function facilitiesRoutes(fastify, options) {
  // Register all facility-related routes
  fastify.register(facilityRoutes, { prefix: '/' });
  fastify.register(maintenanceRoutes, { prefix: '/maintenance' });
  fastify.register(safetyRoutes, { prefix: '/safety' });
  fastify.register(cleaningRoutes, { prefix: '/cleaning' });
  fastify.register(contractorRoutes, { prefix: '/contractors' });
  fastify.register(resourceRoutes, { prefix: '/resources' });
  fastify.register(satisfactionRoutes, { prefix: '/satisfaction' });
  fastify.register(keyCardRoutes, { prefix: '/keycards' });
  fastify.register(afterHoursRoutes, { prefix: '/afterhours' });
  fastify.register(securityRoutes, { prefix: '/security' });
  fastify.register(evacuationRoutes, { prefix: '/evacuation' });
  fastify.register(mepRoutes, { prefix: '/mep' });
  fastify.register(leaseRoutes, { prefix: '/leases' });
  fastify.register(reportRoutes, { prefix: '/reports' });
}

module.exports = facilitiesRoutes;
