const sequelize = require("../src/config/database");
const migrator = require("../src/db/migrator");

async function main() {
  const run = process.argv[2] === "down" ? migrator.down : migrator.up;
  await run(console.log);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
