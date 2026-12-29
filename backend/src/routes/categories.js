const { Router } = require("express");
const { Op, col, fn, where } = require("sequelize");
const { Category, Event } = require("../models");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
const categories = require("../services/categories");
const AppError = require("../utils/AppError");

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  res.json({ data: categories.buildTree(await categories.findAll()) });
});

router.post(
  "/",
  requireAdmin,
  validate(schemas.createCategory),
  async (req, res) => {
    const { name, parentId } = req.valid.body;
    if (parentId && !(await Category.count({ where: { id: parentId } }))) {
      throw new AppError(422, "Validation failed", {
        details: [
          { field: "parentId", message: "Parent category does not exist" },
        ],
      });
    }
    const duplicate = await Category.count({
      where: {
        parentId,
        [Op.and]: where(fn("lower", col("name")), name.toLowerCase()),
      },
    });
    if (duplicate)
      throw new AppError(409, `"${name}" already exists at this level`);

    const category = await Category.create({ name, parentId });
    res.status(201).json({ data: { id: category.id, name, parentId } });
  },
);

router.delete(
  "/:id",
  requireAdmin,
  validate(schemas.idParam, "params"),
  async (req, res) => {
    const { id } = req.valid.params;
    const category = await Category.findByPk(id);
    if (!category) throw new AppError(404, "Category not found");

    const [children, events] = await Promise.all([
      Category.count({ where: { parentId: id } }),
      Event.count({ where: { categoryId: id }, paranoid: false }),
    ]);
    if (children) throw new AppError(409, "Delete its sub-categories first");
    if (events)
      throw new AppError(
        409,
        "Events (including temporarily deleted ones) use this category",
      );

    await category.destroy();
    res.status(204).end();
  },
);

module.exports = router;
