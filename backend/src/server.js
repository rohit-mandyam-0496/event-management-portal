const http = require("node:http");
const app = require("./app");
const env = require("./config/env");
const sequelize = require("./config/database");
const { initRealtime } = require("./services/realtime");

async function main() {
  await sequelize.authenticate();
  const server = http.createServer(app);
  const io = initRealtime(server);
  server.listen(env.port, () =>
    console.log(`API listening on http://localhost:${env.port}`),
  );

  const shutdown = () => {
    io.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("Failed to start:", error.message);
  process.exit(1);
});
