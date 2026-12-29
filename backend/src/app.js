const fs = require("node:fs");
const path = require("node:path");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const env = require("./config/env");
const errorHandler = require("./middleware/errorHandler");
const AppError = require("./utils/AppError");

const app = express();

app.use(
  helmet({
    // The app is served over plain http on localhost; upgrading would break it in Safari.
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", "data:", "blob:"],
        upgradeInsecureRequests: null,
      },
    },
  }),
);
app.use(cors({ origin: env.corsOrigins }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/events", require("./routes/events"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/media", require("./routes/media"));
app.use("/api", () => {
  throw new AppError(404, "Route not found");
});

// Serve the built React app when present (single-server mode).
const clientDir = path.resolve(__dirname, "../../frontend/dist");
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir));
  app.get("/{*splat}", (req, res) =>
    res.sendFile(path.join(clientDir, "index.html")),
  );
}

app.use(errorHandler);

module.exports = app;
