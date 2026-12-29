const AppError = require("../utils/AppError");
const { isValidZone } = require("../utils/time");

/** The viewer's zone comes from ?timezone= or the X-Timezone header (default UTC). */
function viewerTimezone(req, res, next) {
  const zone = req.query.timezone ?? req.get("X-Timezone") ?? "UTC";
  if (!isValidZone(zone)) throw new AppError(400, "Unknown time zone");
  req.timezone = zone;
  next();
}

module.exports = viewerTimezone;
