const fs = require("node:fs");
const path = require("node:path");
const sequelize = require("../config/database");

const dir = path.join(__dirname, "migrations");
const list = () =>
  fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".js"))
    .sort();

async function applied() {
  await sequelize.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) PRIMARY KEY)",
  );
  const [rows] = await sequelize.query(
    "SELECT name FROM schema_migrations ORDER BY name",
  );
  return rows.map((row) => row.name);
}

const record = (sql, name) => sequelize.query(sql, { replacements: [name] });

/** Runs every pending migration in file name order. */
async function up(log = () => {}) {
  const done = new Set(await applied());
  for (const name of list().filter((file) => !done.has(file))) {
    await require(path.join(dir, name)).up({ context: sequelize });
    await record("INSERT INTO schema_migrations (name) VALUES (?)", name);
    log(`Migrated ${name}`);
  }
}

/** Reverts the most recent migration. */
async function down(log = () => {}) {
  const name = (await applied()).at(-1);
  if (!name) return;
  await require(path.join(dir, name)).down({ context: sequelize });
  await record("DELETE FROM schema_migrations WHERE name = ?", name);
  log(`Reverted ${name}`);
}

module.exports = { up, down };
