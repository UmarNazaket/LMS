const fs = require('fs');
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');
const basename = path.basename(__filename);
const config = require('../config/database');

const db = {};

// Initialize Sequelize with configuration
const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  {
    ...config,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  }
);

// Import all model files
fs.readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  .forEach(file => {
    const model = require(path.join(__dirname, file))(sequelize, DataTypes);
    db[model.name] = model;
  });

// Set up associations
Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// Add scopes and other model extensions here
// Example:
// db.User.addScope('activeUsers', {
//   where: {
//     isActive: true
//   }
// });

// Add custom instance/class methods if needed
// Example:
// db.User.prototype.getFullName = function() {
//   return `${this.firstName} ${this.lastName}`;
// };

// Add hooks if needed
// Example:
// db.User.beforeCreate((user, options) => {
//   user.email = user.email.toLowerCase();
// });

// Add transaction support
const runInTransaction = async (callback) => {
  const t = await sequelize.transaction();
  try {
    const result = await callback(t);
    await t.commit();
    return result;
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

// Add utility methods
db.sequelize = sequelize;
db.Sequelize = Sequelize;
db.Op = Sequelize.Op;
db.runInTransaction = runInTransaction;

// Export models and sequelize instance
module.exports = db;
