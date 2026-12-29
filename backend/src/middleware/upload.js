const crypto = require("node:crypto");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const multer = require("multer");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const { removeFiles } = require("../utils/media");

fs.mkdirSync(env.uploadDir, { recursive: true });

const TYPES = {
  "image/jpeg": {
    ext: ".jpg",
    matches: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  },
  "image/png": {
    ext: ".png",
    matches: (b) =>
      b
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  "image/gif": {
    ext: ".gif",
    matches: (b) => /^GIF8[79]a/.test(b.toString("latin1", 0, 6)),
  },
  "image/webp": {
    ext: ".webp",
    matches: (b) =>
      b.toString("latin1", 0, 4) === "RIFF" &&
      b.toString("latin1", 8, 12) === "WEBP",
  },
};

const invalid = (message) =>
  new AppError(422, "Validation failed", {
    details: [{ field: "photos", message }],
  });

const photos = multer({
  storage: multer.diskStorage({
    destination: env.uploadDir,
    filename: (req, file, cb) =>
      cb(null, `${crypto.randomUUID()}${TYPES[file.mimetype].ext}`),
  }),
  limits: {
    fileSize: env.maxFileSize,
    files: env.maxFiles,
    fields: 10,
    fieldSize: 50 * 1024,
  },
  defParamCharset: "utf8",
  fileFilter: (req, file, cb) => {
    if (Object.hasOwn(TYPES, file.mimetype)) cb(null, true);
    else cb(invalid("Only JPEG, PNG, WebP and GIF images are allowed"));
  },
}).array("photos", env.maxFiles);

/** The declared MIME type is client controlled, so verify the file signature. */
async function hasValidContent(file) {
  const handle = await fsp.open(file.path, "r");
  try {
    const header = Buffer.alloc(12);
    await handle.read(header, 0, 12, 0);
    return TYPES[file.mimetype].matches(header);
  } finally {
    await handle.close();
  }
}

const discardUploads = (req) =>
  removeFiles((req.files ?? []).map((file) => file.filename));

async function verifyPhotos(req, res, next) {
  if (!req.files?.length) throw invalid("Add at least one photo");
  const results = await Promise.all(req.files.map(hasValidContent));
  if (results.includes(false))
    throw invalid("One or more files are not real images");
  next();
}

module.exports = { uploadPhotos: [photos, verifyPhotos], discardUploads };
