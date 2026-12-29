const { Router } = require("express");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const validate = require("../middleware/validate");
const viewerTimezone = require("../middleware/timezone");
const schemas = require("../validators/schemas");
const events = require("../services/events");

const router = Router();
router.use(requireAuth, requireAdmin, viewerTimezone);

router.get(
  "/events",
  validate(schemas.adminListEvents, "query"),
  async (req, res) => {
    res.status(200).json(
      await events.list({
        ...req.valid.query,
        zone: req.timezone,
        admin: true,
      }),
    );
  },
);

router.delete(
  "/events/:id",
  validate(schemas.idParam, "params"),
  validate(schemas.deleteEvent, "query"),
  async (req, res) => {
    const { id } = req.valid.params;
    if (req.valid.query.mode === "permanent") await events.permanentDelete(id);
    else await events.softDelete(id, req.user);
    res.status(204).end();
  },
);

router.post(
  "/events/:id/restore",
  validate(schemas.idParam, "params"),
  async (req, res) => {
    await events.restore(req.valid.params.id);
    res.status(204).end();
  },
);

module.exports = router;
