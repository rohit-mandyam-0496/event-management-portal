// Order matters: Edge/Opera/Chrome all contain "Safari" in their user agent.
const BROWSERS = [
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const browserName = (userAgent = "") =>
  BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1] ??
  "another device";

module.exports = browserName;
