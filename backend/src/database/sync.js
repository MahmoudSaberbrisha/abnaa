const { sequelize } = require('../models');

const syncDatabase = async (force = false) => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    
    await sequelize.sync({ force });
    console.log(`Database synchronized successfully (force: ${force})`);
    
    process.exit(0);
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
};

// Get command line arguments
const args = process.argv.slice(2);
const force = args.includes('--force');

syncDatabase(force);
