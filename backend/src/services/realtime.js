const { Server } = require("socket.io");
const env = require("../config/env");
const { authenticate } = require("./session");

let io;

const room = (userId) => `user:${userId}`;

function initRealtime(httpServer) {
  io = new Server(httpServer, { cors: { origin: env.corsOrigins } });

  io.use(async (socket, next) => {
    try {
      const { user, sessionId } = await authenticate(
        socket.handshake.auth?.token,
      );
      socket.data = { userId: user.id, sessionId };
      next();
    } catch (error) {
      const failure = new Error(error.message);
      failure.data = { code: error.code };
      next(failure);
    }
  });

  io.on("connection", async (socket) => {
    socket.join(room(socket.data.userId));
    // Re-check after joining: a newer login may have happened during the handshake.
    try {
      await authenticate(socket.handshake.auth.token);
    } catch (error) {
      socket.emit("session:revoked", {
        code: error.code,
        message: error.message,
      });
      socket.disconnect(true);
    }
  });

  return io;
}

/** Notifies and disconnects every socket of the user that is not on `keepSessionId`. */
async function revokeOtherSessions(userId, keepSessionId, payload) {
  if (!io) return;
  const sockets = await io.in(room(userId)).fetchSockets();
  for (const socket of sockets) {
    if (socket.data.sessionId !== keepSessionId) {
      socket.emit("session:revoked", payload);
      socket.disconnect(true);
    }
  }
}

module.exports = { initRealtime, revokeOtherSessions };
