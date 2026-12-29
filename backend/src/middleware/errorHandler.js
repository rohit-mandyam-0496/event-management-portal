const multer = require("multer");
const {
  UniqueConstraintError,
  ForeignKeyConstraintError,
} = require("sequelize");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const { discardUploads } = require("./upload");

const UPLOAD_MESSAGES = {
  LIMIT_FILE_SIZE: `Each photo must be ${env.maxFileSize / 1024 / 1024} MB or smaller`,
  LIMIT_FILE_COUNT: `You can upload at most ${env.maxFiles} photos`,
  LIMIT_UNEXPECTED_FILE: `Send at most ${env.maxFiles} files in the "photos" field`,
};

function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error instanceof multer.MulterError) {
    return new AppError(422, "Validation failed", {
      details: [
        {
          field: "photos",
          message: UPLOAD_MESSAGES[error.code] ?? error.message,
        },
      ],
    });
  }
  if (error instanceof UniqueConstraintError)
    return new AppError(409, "That record already exists");
  if (error instanceof ForeignKeyConstraintError)
    return new AppError(409, "The record is linked to other data");
  if (error.type === "entity.parse.failed")
    return new AppError(400, "Malformed JSON body");
  if (error.type === "entity.too.large")
    return new AppError(413, "Request body is too large");
  return null;
}

// Express recognises error handlers by their four parameters.
async function errorHandler(error, req, res, next) {
  await discardUploads(req);
  const known = toAppError(error);
  if (!known) console.error(error);
  res.status(known?.status ?? 500).json({
    message: known?.message ?? "Something went wrong",
    code: known?.code,
    details: known?.details,
  });
}

module.exports = errorHandler;
