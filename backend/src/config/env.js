const path = require("node:path");

require("dotenv").config({
  path: path.join(__dirname, "../../.env"),
  quiet: true,
});

const int = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: int(process.env.PORT, 4000),
  corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim()),
  db: {
    host: process.env.DB_HOST || "localhost",
    port: int(process.env.DB_PORT, 5432),
    name: process.env.DB_NAME || "event_portal",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
  },
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  loginRateMax: int(process.env.LOGIN_RATE_MAX, 5),
  loginRateWindowMinutes: int(process.env.LOGIN_RATE_WINDOW_MINUTES, 15),
  maxFileSize: int(process.env.MAX_FILE_SIZE_MB, 5) * 1024 * 1024,
  maxFiles: int(process.env.MAX_FILES_PER_EVENT, 10),
  uploadDir: path.resolve(
    __dirname,
    "../..",
    process.env.UPLOAD_DIR || "uploads",
  ),
};

if (
  !env.jwtSecret ||
  env.jwtSecret === "change-me" ||
  env.jwtSecret.length < 32
) {
  throw new Error(
    'JWT_SECRET must be set to at least 32 characters. Run "npm run setup".',
  );
}

module.exports = env;
