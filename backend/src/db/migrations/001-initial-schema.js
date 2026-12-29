const { DataTypes, Sequelize } = require("sequelize");

const timestamps = {
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.fn("NOW"),
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.fn("NOW"),
  },
};
const id = { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true };

const fk = (table, onDelete, allowNull = false) => ({
  type: DataTypes.INTEGER,
  allowNull,
  references: { model: table, key: "id" },
  onDelete,
  onUpdate: "CASCADE",
});

async function up({ context: sequelize }) {
  const q = sequelize.getQueryInterface();

  await sequelize.transaction(async (transaction) => {
    const opts = { transaction };

    await q.createTable(
      "users",
      {
        id,
        username: {
          type: DataTypes.STRING(50),
          allowNull: false,
          unique: true,
        },
        full_name: { type: DataTypes.STRING(100), allowNull: false },
        email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
        password_hash: { type: DataTypes.STRING(100), allowNull: false },
        role: {
          type: DataTypes.ENUM("admin", "user"),
          allowNull: false,
          defaultValue: "user",
        },
        active_session_id: { type: DataTypes.UUID, allowNull: true },
        active_session_browser: { type: DataTypes.STRING(50), allowNull: true },
        last_login_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps,
      },
      opts,
    );

    await q.createTable(
      "categories",
      {
        id,
        name: { type: DataTypes.STRING(80), allowNull: false },
        parent_id: fk("categories", "RESTRICT", true),
        ...timestamps,
      },
      opts,
    );

    // Sibling names are unique (case-insensitive), including at the root level.
    await sequelize.query(
      "CREATE UNIQUE INDEX categories_sibling_name ON categories (COALESCE(parent_id, 0), LOWER(name))",
      opts,
    );
    await q.addIndex("categories", ["parent_id"], opts);

    await q.createTable(
      "events",
      {
        id,
        title: { type: DataTypes.STRING(150), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        category_id: fk("categories", "RESTRICT"),
        created_by: fk("users", "RESTRICT"),
        publish_at: { type: DataTypes.DATE, allowNull: false }, // TIMESTAMPTZ (UTC)
        publish_timezone: { type: DataTypes.STRING(64), allowNull: false },
        deleted_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps,
      },
      opts,
    );

    await sequelize.query(
      "CREATE INDEX events_live_publish_at ON events (publish_at DESC) WHERE deleted_at IS NULL",
      opts,
    );
    await q.addIndex("events", ["category_id"], opts);
    await q.addIndex("events", ["created_by"], opts);

    await q.createTable(
      "event_images",
      {
        id,
        event_id: fk("events", "CASCADE"),
        file_name: { type: DataTypes.STRING(100), allowNull: false },
        original_name: { type: DataTypes.STRING(255), allowNull: false },
        mime_type: { type: DataTypes.STRING(50), allowNull: false },
        size_bytes: { type: DataTypes.INTEGER, allowNull: false },
        ...timestamps,
      },
      opts,
    );
    await q.addIndex("event_images", ["event_id"], opts);
  });
}

async function down({ context: sequelize }) {
  const q = sequelize.getQueryInterface();
  await q.dropTable("event_images");
  await q.dropTable("events");
  await q.dropTable("categories");
  await q.dropTable("users");
  await sequelize.query("DROP TYPE IF EXISTS enum_users_role");
}

module.exports = { up, down };
