const { Client } = require("pg");
const env = require("../src/config/env");

async function main() {
  const client = new Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: "postgres",
  });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [env.db.name],
    );
    if (rowCount) {
      console.log(`Database "${env.db.name}" already exists`);
    } else {
      await client.query(
        `CREATE DATABASE ${client.escapeIdentifier(env.db.name)}`,
      );
      console.log(`Database "${env.db.name}" created`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("Could not create the database:", error.message);
  process.exit(1);
});
