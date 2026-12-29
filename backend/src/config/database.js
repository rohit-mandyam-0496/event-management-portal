const { Sequelize } = require("sequelize");
const env = require("./env");

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: "postgres",
  logging: false,
  timezone: "+00:00", // timestamps are always stored and read as UTC
  define: { underscored: true },
  pool: { max: 10, min: 0, idle: 10000 },
});

module.exports = sequelize;
