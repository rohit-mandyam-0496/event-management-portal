const { DateTime, IANAZone } = require("luxon");
const AppError = require("./AppError");

const isValidZone = (zone) =>
  typeof zone === "string" && zone.length <= 64 && IANAZone.isValidZone(zone);

/**
 * Converts a wall-clock date and time in an IANA zone to a UTC Date.
 * Times skipped by a daylight-saving jump do not exist and are rejected.
 */
function localToUtc(date, time, zone) {
  const local = DateTime.fromISO(`${date}T${time}`, { zone });
  if (!local.isValid) {
    throw new AppError(422, "Validation failed", {
      details: [
        { field: "publishDate", message: "Invalid publish date or time" },
      ],
    });
  }
  if (local.toFormat("yyyy-MM-dd'T'HH:mm") !== `${date}T${time}`) {
    throw new AppError(422, "Validation failed", {
      details: [
        {
          field: "publishTime",
          message: `${time} does not exist on ${date} in ${zone} (daylight saving change)`,
        },
      ],
    });
  }
  return local.toUTC().toJSDate();
}

/** Human readable representation of an instant in the viewer's zone. */
function formatInZone(date, zone) {
  const local = DateTime.fromJSDate(date, { zone }).setLocale("en-IN");
  return `${local.toFormat("ccc, dd LLL yyyy, hh:mm a")} (UTC${local.toFormat("ZZ")})`;
}

module.exports = { isValidZone, localToUtc, formatInZone };
