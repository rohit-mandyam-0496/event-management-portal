const { authenticate } = require("../services/session");
const AppError = require("../utils/AppError");

async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  const { user } = await authenticate(scheme === "Bearer" ? token : null);
  req.user = user;
  next();
}

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin")
    throw new AppError(403, "Admin access required");
  next();
};

module.exports = { requireAuth, requireAdmin };
