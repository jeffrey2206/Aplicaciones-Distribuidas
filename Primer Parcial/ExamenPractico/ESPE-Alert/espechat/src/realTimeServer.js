const { Server } = require("socket.io");
const { getEmitterFromCookieHeader } = require("./utils/identity");

const ALERT_TYPES = new Set([
  "Seguridad",
  "Incendio",
  "Medica",
  "Evacuacion",
  "Infraestructura",
  "General",
]);

const getAlertType = (type) => {
  const value = String(type || "General").trim();
  return ALERT_TYPES.has(value) ? value : "General";
};

const getAlertMessage = (message) => String(message || "").trim().slice(0, 500);

const formatAlertTime = (date) =>
  new Intl.DateTimeFormat("es-EC", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

module.exports = (httpServer) => {
  const io = new Server(httpServer);

  io.use((socket, next) => {
    const emitter = getEmitterFromCookieHeader(socket.request.headers.cookie);

    if (!emitter) {
      return next(new Error("UNAUTHORIZED_EMITTER"));
    }

    socket.data.emitter = emitter;
    return next();
  });

  const broadcastPresence = () => {
    io.emit("presence", { connected: io.of("/").sockets.size });
  };

  io.on("connection", (socket) => {
    socket.emit("session", { user: socket.data.emitter });
    broadcastPresence();

    const publishAlert = (payload = {}) => {
      const message =
        typeof payload === "string"
          ? getAlertMessage(payload)
          : getAlertMessage(payload.message);

      if (!message) {
        socket.emit("alertError", {
          message: "La alerta no puede estar vacia.",
        });
        return;
      }

      const now = new Date();
      const alert = {
        id: `${now.getTime()}-${socket.id}`,
        type: getAlertType(payload.type),
        message,
        user: socket.data.emitter,
        emitter: socket.data.emitter,
        date: formatAlertTime(now),
        time: formatAlertTime(now),
        sentAt: now.toISOString(),
      };

      io.emit("alert", alert);
      io.emit("message", alert);
    };

    socket.on("alert", publishAlert);
    socket.on("message", (message) =>
      publishAlert({ type: "General", message }),
    );

    socket.on("typing", () => {
      socket.broadcast.emit("typing", socket.data.emitter);
    });

    socket.on("stopTyping", () => {
      socket.broadcast.emit("stopTyping");
    });

    socket.on("disconnect", broadcastPresence);
  });

  return io;
};
