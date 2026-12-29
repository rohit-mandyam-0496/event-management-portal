/*
 * Integration tests against a real PostgreSQL database named "<DB_NAME>_test".
 * The test database is wiped on every run.
 */
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const http = require("node:http");
const { execFileSync } = require("node:child_process");
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

require("dotenv").config({
  path: path.join(__dirname, "../.env"),
  quiet: true,
});
process.env.NODE_ENV = "test";
process.env.DB_NAME = `${process.env.DB_NAME || "event_portal"}_test`;
process.env.UPLOAD_DIR = fs.mkdtempSync(
  path.join(os.tmpdir(), "event-portal-"),
);
process.env.LOGIN_RATE_MAX = "5";

const request = require("supertest");
const { io: connect } = require("socket.io-client");

execFileSync(
  process.execPath,
  [path.join(__dirname, "../scripts/create-db.js")],
  { env: process.env },
);

const app = require("../src/app");
const { sequelize } = require("../src/models");
const migrator = require("../src/db/migrator");
const seed = require("../src/db/seed");
const { initRealtime } = require("../src/services/realtime");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const SAFARI =
  "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const CHROME =
  "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

let server;
let io;
let url;
let api;
let admin;
let alice;
let bob;
let categoryId;

const login = async (
  username,
  password = username === "admin" ? "Admin@123" : "User@123",
  agent = CHROME,
) => {
  const res = await api
    .post("/api/auth/login")
    .set("User-Agent", agent)
    .send({ username, password });
  assert.equal(res.status, 200, res.text);
  return res.body.token;
};
const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createEvent = (
  token,
  fields = {},
  files = [[PNG, "photo.png", "image/png"]],
) => {
  const req = api.post("/api/events").set(auth(token));
  const body = {
    title: "Sample event",
    description: "A description long enough",
    categoryId,
    publishDate: "2020-01-15",
    publishTime: "10:30",
    timezone: "Asia/Kolkata",
    ...fields,
  };
  Object.entries(body).forEach(([key, value]) => req.field(key, String(value)));
  files.forEach(([buffer, filename, contentType]) =>
    req.attach("photos", buffer, { filename, contentType }),
  );
  return req;
};

before(async () => {
  await sequelize.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await migrator.up();
  await seed();
  server = http.createServer(app);
  io = initRealtime(server);
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
  api = request(url);
  admin = await login("admin");
  alice = await login("alice");
  bob = await login("bob");
  categoryId = (await api.get("/api/categories").set(auth(admin))).body.data[0]
    .id;
});

after(async () => {
  await new Promise((resolve) => io.close(resolve));
  await sequelize.close();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

test("login validates input and rejects bad credentials", async () => {
  assert.equal((await api.post("/api/auth/login").send({})).status, 422);
  assert.equal(
    (
      await api
        .post("/api/auth/login")
        .send({ username: "ghost", password: "whatever1" })
    ).status,
    401,
  );
  assert.equal((await api.get("/api/events")).status, 401);
});

test("failed logins are rate limited", async () => {
  const attempt = () =>
    api
      .post("/api/auth/login")
      .send({ username: "victim", password: "wrongpass" });
  for (let i = 0; i < 5; i += 1) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});

test("a second login logs the first browser out, in real time and on HTTP", async () => {
  const safari = await login("alice", "User@123", SAFARI);
  const socket = connect(url, {
    auth: { token: safari },
    transports: ["websocket"],
  });
  await new Promise((resolve, reject) => {
    socket.on("connect", resolve);
    socket.on("connect_error", reject);
  });

  const revoked = new Promise((resolve) =>
    socket.on("session:revoked", resolve),
  );
  alice = await login("alice", "User@123", CHROME);
  const event = await revoked;
  assert.equal(event.code, "SESSION_REPLACED");
  assert.match(event.message, /another browser \(Chrome\)/);

  const stale = await api.get("/api/auth/me").set(auth(safari));
  assert.equal(stale.status, 401);
  assert.equal(stale.body.code, "SESSION_REPLACED");
  assert.equal((await api.get("/api/auth/me").set(auth(alice))).status, 200);
  socket.close();

  const rejected = connect(url, {
    auth: { token: safari },
    transports: ["websocket"],
  });
  const error = await new Promise((resolve) =>
    rejected.on("connect_error", resolve),
  );
  assert.equal(error.data.code, "SESSION_REPLACED");
  rejected.close();
});

test("logout ends the session", async () => {
  const token = await login("bob");
  assert.equal(
    (await api.post("/api/auth/logout").set(auth(token))).status,
    204,
  );
  assert.equal((await api.get("/api/auth/me").set(auth(token))).status, 401);
  bob = await login("bob");
});

test("categories nest to any depth; names are unique per level", async () => {
  const add = (name, parentId, token = admin) =>
    api.post("/api/categories").set(auth(token)).send({ name, parentId });
  let parentId = null;
  for (const name of ["Level one", "Level two", "Level three", "Level four"]) {
    const res = await add(name, parentId);
    assert.equal(res.status, 201, res.text);
    parentId = res.body.data.id;
  }
  assert.equal((await add("level ONE", null)).status, 409);
  assert.equal((await add("Orphan", 999999)).status, 422);
  assert.equal((await add("Nope", null, alice)).status, 403);

  const tree = (await api.get("/api/categories").set(auth(alice))).body.data;
  const root = tree.find((c) => c.name === "Level one");
  assert.equal(root.children[0].children[0].children[0].name, "Level four");
  assert.equal(
    (await api.delete(`/api/categories/${root.id}`).set(auth(admin))).status,
    409,
  );
});

test("event creation is validated and rejects fake images", async () => {
  assert.equal((await createEvent(alice, { title: "x" })).status, 422);
  assert.equal((await createEvent(alice, {}, [])).status, 422);
  assert.equal(
    (await createEvent(alice, { publishDate: "2026-02-30" })).status,
    422,
  );
  assert.equal(
    (await createEvent(alice, { timezone: "Mars/Base" })).status,
    422,
  );
  assert.equal((await createEvent(alice, { categoryId: 999999 })).status, 422);
  assert.equal(
    (
      await createEvent(alice, {}, [
        [Buffer.from("<script>"), "a.png", "image/png"],
      ])
    ).status,
    422,
  );
  assert.equal(
    (await createEvent(alice, {}, [[PNG, "a.svg", "image/svg+xml"]])).status,
    422,
  );
  // 02:30 is skipped when New York moves to daylight saving time.
  const gap = await createEvent(alice, {
    publishDate: "2026-03-08",
    publishTime: "02:30",
    timezone: "America/New_York",
  });
  assert.equal(gap.status, 422);
  assert.deepEqual(
    fs.readdirSync(process.env.UPLOAD_DIR),
    [],
    "rejected uploads are removed",
  );
});

test("scheduled events stay hidden and times follow the viewer zone", async () => {
  const past = await createEvent(alice, { title: "Already live" }, [
    [PNG, "one.png", "image/png"],
    [PNG, "फोटो.png", "image/png"],
  ]);
  assert.equal(past.status, 201, past.text);
  assert.equal(past.body.data.publishAt, "2020-01-15T05:00:00.000Z");
  assert.equal(past.body.data.images.length, 2);
  assert.equal(past.body.data.images[1].originalName, "फोटो.png");
  const future = await createEvent(alice, {
    title: "Still scheduled",
    publishDate: "2099-01-01",
  });
  assert.equal(future.body.data.status, "unpublished");

  const titles = async (path_, token) =>
    (await api.get(path_).set(auth(token))).body.data.map((e) => e.title);
  assert.deepEqual(await titles("/api/events", bob), ["Already live"]);
  assert.deepEqual(await titles("/api/events/mine", alice), [
    "Still scheduled",
    "Already live",
  ]);
  assert.deepEqual(await titles("/api/admin/events?status=published", admin), [
    "Already live",
  ]);
  assert.deepEqual(
    await titles("/api/admin/events?status=unpublished", admin),
    ["Still scheduled"],
  );

  const view = async (zone) =>
    (await api.get("/api/events").set(auth(bob)).set("X-Timezone", zone)).body
      .data[0];
  assert.match(
    (await view("Asia/Kolkata")).publishAtLocal,
    /15 Jan 2020, 10:30/,
  );
  assert.match(
    (await view("America/New_York")).publishAtLocal,
    /15 Jan 2020, 12:00.*UTC-05:00/,
  );
  assert.equal(
    (await api.get("/api/events?timezone=Bad/Zone").set(auth(bob))).status,
    400,
  );

  const listed = await view("UTC");
  assert.equal(listed.createdBy.email, undefined, "emails are admin only");
  const adminView = (await api.get("/api/admin/events").set(auth(admin))).body
    .data[0];
  assert.equal(adminView.createdBy.email, "alice@example.com");
  assert.ok(adminView.images[0].sizeBytes > 0);

  const image = await api.get(listed.images[0].url);
  assert.equal(image.status, 200);
  assert.equal(image.headers["content-type"], "image/png");
  assert.equal((await api.get(`${listed.images[0].url}x`)).status, 403);
});

test("category filter includes sub-categories", async () => {
  const tree = (await api.get("/api/categories").set(auth(admin))).body.data;
  const tech = tree.find((c) => c.name === "Technology");
  const leaf = tech.children.find((c) => c.name === "Web Development")
    .children[0];
  await createEvent(alice, { title: "Deep category", categoryId: leaf.id });
  const res = await api.get(`/api/events?categoryId=${tech.id}`).set(auth(bob));
  const event = res.body.data.find((e) => e.title === "Deep category");
  assert.match(event.category.path, /^Technology \/ Web Development \//);
});

test("temporary delete, restore and permanent delete", async () => {
  const { id } = (await createEvent(alice, { title: "To delete" })).body.data;
  const files = () => fs.readdirSync(process.env.UPLOAD_DIR).length;
  const has = async (status) =>
    (
      await api
        .get(`/api/admin/events?status=${status}&limit=50`)
        .set(auth(admin))
    ).body.data.some((e) => e.id === id);
  const remove = (mode) =>
    api.delete(`/api/admin/events/${id}?mode=${mode}`).set(auth(admin));

  assert.equal(
    (await api.delete(`/api/events/${id}`).set(auth(bob))).status,
    404,
    "not the owner",
  );
  assert.equal(
    (await api.delete(`/api/events/${id}`).set(auth(alice))).status,
    204,
  );
  assert.equal(await has("deleted"), true);
  assert.equal(await has("all"), false);

  assert.equal(
    (await api.post(`/api/admin/events/${id}/restore`).set(auth(admin))).status,
    204,
  );
  assert.equal(await has("all"), true);
  assert.equal((await remove("oops")).status, 422);
  assert.equal((await remove("soft")).status, 204);

  const count = files();
  assert.equal((await remove("permanent")).status, 204);
  assert.equal(files(), count - 1, "file removed from disk");
  assert.equal(await has("deleted"), false);
  assert.equal((await remove("permanent")).status, 404);
});
