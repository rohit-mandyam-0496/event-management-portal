const { Router } = require("express");
const { requireAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const viewerTimezone = require("../middleware/timezone");
const { uploadPhotos } = require("../middleware/upload");
const schemas = require("../validators/schemas");
const events = require("../services/events");

const router = Router();
router.use(requireAuth, viewerTimezone);

// Public list: only events whose publish time has passed.
router.get("/", validate(schemas.listEvents, "query"), async (req, res) => {
  res.status(200).json(
    await events.list({
      ...req.valid.query,
      status: "published",
      zone: req.timezone,
    }),
  );
});

// The logged-in user's own events, including scheduled ones.
router.get("/mine", validate(schemas.listEvents, "query"), async (req, res) => {
  res.status(200).json(
    await events.list({
      ...req.valid.query,
      status: "all",
      createdBy: req.user.id,
      zone: req.timezone,
    }),
  );
});

router.post(
  "/",
  uploadPhotos,
  validate(schemas.createEvent),
  async (req, res) => {
    const event = await events.create({
      input: req.valid.body,
      files: req.files,
      userId: req.user.id,
      zone: req.timezone,
    });
    res.status(201).json({ data: event });
  },
);

router.delete("/:id", validate(schemas.idParam, "params"), async (req, res) => {
  await events.softDelete(req.valid.params.id, req.user);
  res.status(204).end();
});

module.exports = router;
