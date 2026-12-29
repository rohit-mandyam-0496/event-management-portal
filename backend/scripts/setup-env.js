const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const target = path.join(root, ".env");

if (fs.existsSync(target)) {
  console.log(".env already exists, leaving it untouched");
} else {
  const template = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  const secret = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(
    target,
    template.replace("JWT_SECRET=change-me", `JWT_SECRET=${secret}`),
  );
  console.log(
    "Created .env - update DB_USER / DB_PASSWORD to match your PostgreSQL",
  );
}
