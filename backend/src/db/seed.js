const bcrypt = require("bcryptjs");
const { User, Category } = require("../models");

const USERS = [
  {
    username: "admin",
    fullName: "Portal Admin",
    email: "admin@example.com",
    role: "admin",
    password: "Admin@123",
  },
  {
    username: "alice",
    fullName: "Alice Sharma",
    email: "alice@example.com",
    role: "user",
    password: "User@123",
  },
  {
    username: "bob",
    fullName: "Bob Verma",
    email: "bob@example.com",
    role: "user",
    password: "User@123",
  },
];

const CATEGORIES = {
  Technology: {
    "Web Development": { React: {}, "Node.js": {} },
    "Artificial Intelligence": {},
  },
  Business: { Startups: {} },
  Culture: { Music: {}, Festivals: {} },
};

async function seedCategories(tree, parentId = null) {
  for (const [name, children] of Object.entries(tree)) {
    const [category] = await Category.findOrCreate({
      where: { name, parentId },
    });
    await seedCategories(children, category.id);
  }
}

/** Idempotent: existing rows are left as they are. */
async function seed() {
  for (const { password, ...user } of USERS) {
    const exists = await User.count({ where: { username: user.username } });
    if (!exists)
      await User.create({
        ...user,
        passwordHash: await bcrypt.hash(password, 12),
      });
  }
  if (!(await Category.count())) await seedCategories(CATEGORIES);
}

module.exports = seed;
