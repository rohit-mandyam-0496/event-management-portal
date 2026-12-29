const { Router } = require("express");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
const { EventImage } = require("../models");
const AppError = require("../utils/AppError");
const { filePath, isValidSignature } = require("../utils/media");

const router = Router();

router.get(
  "/:id",
  validate(schemas.idParam, "params"),
  async (req, res, next) => {
    const { id } = req.valid.params;
    if (!isValidSignature(id, req.query.expires, req.query.signature)) {
      throw new AppError(403, "This media link is invalid or has expired");
    }
    const image = await EventImage.findByPk(id);
    if (!image) throw new AppError(404, "Media not found");

    res.type(image.mimeType).set("Cache-Control", "private, max-age=3600");
    res.sendFile(filePath(image.fileName), (error) => {
      if (error && !res.headersSent) next(new AppError(404, "Media not found"));
    });
  },
);

module.exports = router;
