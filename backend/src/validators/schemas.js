const { z } = require("zod");
const { isValidZone } = require("../utils/time");

const id = z.coerce
  .number({ error: "Must be a number" })
  .int()
  .positive()
  .max(2147483647);
const text = (label, min, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`)
    .refine((v) => !v.includes("\0"), `${label} contains invalid characters`);

const login = z.object({
  username: text("Username", 3, 50),
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters")
    .max(72),
});

const createEvent = z.object({
  title: text("Title", 3, 150),
  description: text("Description", 10, 5000),
  categoryId: id,
  publishDate: z
    .string({ error: "Publish date is required" })
    .regex(/^20\d{2}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD"),
  publishTime: z
    .string({ error: "Publish time is required" })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use the 24-hour format HH:mm"),
  timezone: z
    .string({ error: "Time zone is required" })
    .refine(isValidZone, "Unknown time zone"),
});

const page = {
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  categoryId: id.optional(),
};

const listEvents = z.object(page);
const adminListEvents = z.object({
  ...page,
  status: z.enum(["all", "published", "unpublished", "deleted"]).default("all"),
});

const deleteEvent = z.object({
  mode: z.enum(["soft", "permanent"], {
    error: 'mode must be "soft" or "permanent"',
  }),
});

const createCategory = z.object({
  name: text("Name", 2, 80),
  parentId: id.nullish().transform((v) => v ?? null),
});

const idParam = z.object({ id });

module.exports = {
  login,
  createEvent,
  listEvents,
  adminListEvents,
  deleteEvent,
  createCategory,
  idParam,
};
