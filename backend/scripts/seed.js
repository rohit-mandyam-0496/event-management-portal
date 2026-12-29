const sequelize = require("../src/config/database");
const seed = require("../src/db/seed");

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed demo accounts in production");
  process.exit(1);
}

seed()
  .then(() =>
    console.log("Seeded demo users (admin, alice, bob) and sample categories"),
  )
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
