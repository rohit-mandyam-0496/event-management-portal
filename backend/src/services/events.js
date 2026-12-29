const { Op } = require("sequelize");
const { sequelize, Event, EventImage, User } = require("../models");
const AppError = require("../utils/AppError");
const { mediaUrl, removeFiles } = require("../utils/media");
const { localToUtc, formatInZone } = require("../utils/time");
const categories = require("./categories");

const IMAGES = {
  model: EventImage,
  as: "images",
  separate: true,
  order: [["id", "ASC"]],
};
const CREATOR = { model: User, as: "creator" };

function serialize(event, { zone, paths, now, admin }) {
  const { creator } = event;
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: { id: event.categoryId, path: paths.get(event.categoryId) },
    status: event.publishAt <= now ? "published" : "unpublished",
    publishAt: event.publishAt.toISOString(),
    publishAtLocal: formatInZone(event.publishAt, zone),
    publishTimezone: event.publishTimezone,
    publishAtCreator: formatInZone(event.publishAt, event.publishTimezone),
    deletedAt: event.deletedAt?.toISOString() ?? null,
    createdBy: {
      id: creator.id,
      fullName: creator.fullName,
      ...(admin && {
        username: creator.username,
        email: creator.email,
        role: creator.role,
      }),
    },
    images: event.images.map((image) => ({
      id: image.id,
      url: mediaUrl(image.id),
      originalName: image.originalName,
      mimeType: image.mimeType,
      sizeBytes: image.sizeBytes,
    })),
  };
}

/**
 * Shared paginated listing.
 * status: published | unpublished | deleted | all (all = not deleted)
 */
async function list({
  status,
  page,
  limit,
  categoryId,
  createdBy,
  zone,
  admin = false,
}) {
  const now = new Date();
  const rows = await categories.findAll();
  const where = {};
  if (createdBy) where.createdBy = createdBy;
  if (categoryId) where.categoryId = categories.subtreeIds(rows, categoryId);
  if (status === "published") where.publishAt = { [Op.lte]: now };
  if (status === "unpublished") where.publishAt = { [Op.gt]: now };
  if (status === "deleted") where.deletedAt = { [Op.ne]: null };

  const result = await Event.findAndCountAll({
    where,
    paranoid: status !== "deleted",
    include: [CREATOR, IMAGES],
    distinct: true,
    order: [
      ["publishAt", "DESC"],
      ["id", "DESC"],
    ],
    limit,
    offset: (page - 1) * limit,
  });

  const context = { zone, paths: categories.buildPaths(rows), now, admin };
  return {
    data: result.rows.map((event) => serialize(event, context)),
    meta: {
      page,
      limit,
      total: result.count,
      totalPages: Math.max(1, Math.ceil(result.count / limit)),
      timezone: zone,
    },
  };
}

async function create({ input, files, userId, zone }) {
  const rows = await categories.findAll();
  if (!rows.some((row) => row.id === input.categoryId)) {
    throw new AppError(422, "Validation failed", {
      details: [{ field: "categoryId", message: "Category does not exist" }],
    });
  }
  const { publishDate, publishTime, timezone, ...fields } = input;
  const publishAt = localToUtc(publishDate, publishTime, timezone);

  const id = await sequelize.transaction(async (transaction) => {
    const event = await Event.create(
      { ...fields, publishAt, publishTimezone: timezone, createdBy: userId },
      { transaction },
    );
    await EventImage.bulkCreate(
      files.map((file) => ({
        eventId: event.id,
        fileName: file.filename,
        originalName: file.originalname.slice(-255),
        mimeType: file.mimetype,
        sizeBytes: file.size,
      })),
      { transaction },
    );
    return event.id;
  });

  const saved = await Event.findByPk(id, { include: [CREATOR, IMAGES] });
  return serialize(saved, {
    zone,
    paths: categories.buildPaths(rows),
    now: new Date(),
  });
}

/** Temporary delete: hidden everywhere, restorable by an admin. */
async function softDelete(id, user) {
  const event = await Event.findByPk(id);
  // A 404 for other users' events avoids revealing unpublished ids.
  if (!event || (user.role !== "admin" && event.createdBy !== user.id)) {
    throw new AppError(404, "Event not found");
  }
  await event.destroy();
}

/** Permanent delete: removes rows (images cascade) and the files on disk. */
async function permanentDelete(id) {
  const event = await Event.findByPk(id, {
    paranoid: false,
    include: [IMAGES],
  });
  if (!event) throw new AppError(404, "Event not found");
  await event.destroy({ force: true });
  await removeFiles(event.images.map((image) => image.fileName));
}

async function restore(id) {
  const event = await Event.findByPk(id, { paranoid: false });
  if (!event?.deletedAt) throw new AppError(404, "Deleted event not found");
  await event.restore();
}

module.exports = { list, create, softDelete, permanentDelete, restore };
