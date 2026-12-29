const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const env = require("../config/env");

const HOUR = 3600;

const sign = (imageId, expires) =>
  crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`media:${imageId}:${expires}`)
    .digest("base64url");

/**
 * Short-lived signed URL, so <img> tags work without headers while photos of
 * unpublished events cannot be fetched by guessing. Expiry is rounded to the
 * hour so the browser can cache the same URL.
 */
function mediaUrl(imageId) {
  const expires = (Math.floor(Date.now() / 1000 / HOUR) + 2) * HOUR;
  return `/api/media/${imageId}?expires=${expires}&signature=${sign(imageId, expires)}`;
}

function isValidSignature(imageId, expires, signature) {
  if (!(Number(expires) > Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(imageId, expires));
  const received = Buffer.from(String(signature));
  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
}

const filePath = (fileName) =>
  path.join(env.uploadDir, path.basename(fileName));

/** Best-effort removal; a missing file must not fail the request. */
const removeFiles = (fileNames) =>
  Promise.allSettled(fileNames.map((name) => fs.unlink(filePath(name))));

module.exports = { mediaUrl, isValidSignature, filePath, removeFiles };
