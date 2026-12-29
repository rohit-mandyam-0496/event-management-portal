const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const User = sequelize.define(
  "User",
  {
    username: { type: DataTypes.STRING, allowNull: false },
    fullName: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    role: {
      type: DataTypes.ENUM("admin", "user"),
      allowNull: false,
      defaultValue: "user",
    },
    activeSessionId: DataTypes.UUID,
    activeSessionBrowser: DataTypes.STRING,
    lastLoginAt: DataTypes.DATE,
  },
  { tableName: "users" },
);

const Category = sequelize.define(
  "Category",
  {
    name: { type: DataTypes.STRING, allowNull: false },
    parentId: DataTypes.INTEGER,
  },
  { tableName: "categories" },
);

const Event = sequelize.define(
  "Event",
  {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
    createdBy: { type: DataTypes.INTEGER, allowNull: false },
    publishAt: { type: DataTypes.DATE, allowNull: false },
    publishTimezone: { type: DataTypes.STRING, allowNull: false },
  },
  { tableName: "events", paranoid: true },
); // paranoid = "temporary delete"

const EventImage = sequelize.define(
  "EventImage",
  {
    eventId: { type: DataTypes.INTEGER, allowNull: false },
    fileName: { type: DataTypes.STRING, allowNull: false },
    originalName: { type: DataTypes.STRING, allowNull: false },
    mimeType: { type: DataTypes.STRING, allowNull: false },
    sizeBytes: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "event_images" },
);

Event.belongsTo(User, { as: "creator", foreignKey: "createdBy" });
Event.belongsTo(Category, { as: "category", foreignKey: "categoryId" });
Event.hasMany(EventImage, { as: "images", foreignKey: "eventId" });
EventImage.belongsTo(Event, { as: "event", foreignKey: "eventId" });

module.exports = { sequelize, User, Category, Event, EventImage };
