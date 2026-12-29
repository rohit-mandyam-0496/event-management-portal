const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const { Router } = require("express");
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const env = require("../config/env");
const { User } = require("../models");
const { requireAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
const { signToken } = require("../services/session");
const { revokeOtherSessions } = require("../services/realtime");
const AppError = require("../utils/AppError");
const browserName = require("../utils/userAgent");

const router = Router();

// Compared when the username is unknown, so response time does not reveal it.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomUUID(), 12);

const publicUser = ({ id, username, fullName, role }) => ({
  id,
  username,
  fullName,
  role,
});

const loginLimiter = rateLimit({
  windowMs: env.loginRateWindowMinutes * 60 * 1000,
  limit: env.loginRateMax,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip)}:${String(req.body?.username ?? "")
      .trim()
      .toLowerCase()}`,
  message: {
    message: `Too many failed attempts. Try again in ${env.loginRateWindowMinutes} minutes.`,
  },
});

router.post(
  "/login",
  loginLimiter,
  validate(schemas.login),
  async (req, res) => {
    const { username, password } = req.valid.body;
    const user = await User.findOne({
      where: { username: username.toLowerCase() },
    });
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !matches)
      throw new AppError(401, "Invalid username or password");

    const sessionId = crypto.randomUUID();
    const browser = browserName(req.get("user-agent"));
    await user.update({
      activeSessionId: sessionId,
      activeSessionBrowser: browser,
      lastLoginAt: new Date(),
    });

    await revokeOtherSessions(user.id, sessionId, {
      code: "SESSION_REPLACED",
      message: `You have logged in from another browser (${browser}), so you are logged out from here.`,
    });

    res.status(200).json({ token: signToken(user.id, sessionId), user: publicUser(user) });
  },
);

router.get("/me", requireAuth, (req, res) =>
  res.json({ user: publicUser(req.user) }),
);

router.post("/logout", requireAuth, async (req, res) => {
  // Conditional update so a logout cannot end a newer session.
  await User.update(
    { activeSessionId: null, activeSessionBrowser: null },
    { where: { id: req.user.id, activeSessionId: req.user.activeSessionId } },
  );
  await revokeOtherSessions(req.user.id, null, {
    code: "SESSION_EXPIRED",
    message: "You have been logged out.",
  });
  res.status(204).end();
});

module.exports = router;
