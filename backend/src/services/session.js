const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { User } = require("../models");
const AppError = require("../utils/AppError");

const signToken = (userId, sessionId) =>
  jwt.sign({ sub: String(userId), sid: sessionId }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn,
  });

const unauthorized = (message, code) => new AppError(401, message, { code });

/**
 * A token is only valid while its session id is the one stored on the user,
 * which is what enforces "one login at a time". Used by HTTP and WebSocket.
 */
async function authenticate(token) {
  if (!token) throw unauthorized("Please log in", "NO_TOKEN");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw unauthorized(
      "Your session has expired, please log in again",
      "SESSION_EXPIRED",
    );
  }

  const user = await User.findByPk(Number(payload.sub), {
    attributes: [
      "id",
      "username",
      "fullName",
      "role",
      "activeSessionId",
      "activeSessionBrowser",
    ],
  });
  if (!user?.activeSessionId)
    throw unauthorized(
      "Your session has ended, please log in again",
      "SESSION_EXPIRED",
    );
  if (user.activeSessionId !== payload.sid) {
    throw unauthorized(
      `You have logged in from another browser (${user.activeSessionBrowser}), so you are logged out from here.`,
      "SESSION_REPLACED",
    );
  }
  return { user, sessionId: payload.sid };
}

module.exports = { signToken, authenticate };
