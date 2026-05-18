const socket = io();

const alertForm = document.querySelector("#alert-form");
const send = document.querySelector("#send-message");
const allMessages = document.querySelector("#all-messages");
const messageInput = document.querySelector("#message");
const typeButtons = document.querySelectorAll("[data-alert-type]");
const operatorName = document.querySelector("#operator-name");
const connectionStatus = document.querySelector("#connection-status");
const connectedCount = document.querySelector("#connected-count");
const lastAlertTime = document.querySelector("#last-alert-time");
const formFeedback = document.querySelector("#form-feedback");
const emptyState = document.querySelector("#empty-state");

const getCurrentUser = () => {
  const cookies = document.cookie.split("; ");
  const userCookie = cookies.find((cookie) => cookie.startsWith("username="));
  if (!userCookie) {
    return null;
  }

  try {
    return decodeURIComponent(userCookie.split("=").slice(1).join("="));
  } catch (error) {
    return null;
  }
};

const currentUser = getCurrentUser();
let selectedAlertType = "Seguridad";

if (operatorName) {
  operatorName.textContent = currentUser || "Registrado";
}

const setConnectionStatus = (label, modifier) => {
  connectionStatus.textContent = label;
  connectionStatus.className = `status-chip ${modifier}`;
};

const setFeedback = (message, type = "neutral") => {
  formFeedback.textContent = message;
  formFeedback.dataset.type = type;
};

const activateType = (selectedButton) => {
  typeButtons.forEach((button) => {
    button.classList.toggle("is-active", button === selectedButton);
  });
  selectedAlertType = selectedButton.dataset.alertType;
};

typeButtons.forEach((button) => {
  button.addEventListener("click", () => activateType(button));
});

alertForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const message = messageInput.value.trim();

  if (!message) {
    setFeedback("Escribe el detalle de la alerta.", "error");
    messageInput.focus();
    return;
  }

  send.disabled = true;
  socket.emit("alert", {
    type: selectedAlertType,
    message,
  });

  messageInput.value = "";
  setFeedback("Alerta enviada al canal en vivo.", "success");
  setTimeout(() => {
    send.disabled = false;
  }, 300);
});

const createMetaItem = (label, value) => {
  const item = document.createElement("span");
  item.className = "alert-meta-item";
  item.textContent = `${label}: ${value}`;
  return item;
};

const renderAlert = (alert) => {
  if (emptyState) {
    emptyState.remove();
  }

  const item = document.createElement("article");
  const ownAlert = alert.user === currentUser || alert.emitter === currentUser;
  item.className = `alert-item ${ownAlert ? "own-alert" : ""}`;

  const marker = document.createElement("span");
  marker.className = "alert-marker";
  marker.textContent = "!";

  const body = document.createElement("div");
  body.className = "alert-body";

  const header = document.createElement("div");
  header.className = "alert-header";

  const type = document.createElement("strong");
  type.className = "alert-type";
  type.textContent = alert.type || "General";

  const time = document.createElement("time");
  time.dateTime = alert.sentAt || "";
  time.textContent = alert.time || alert.date || "--:--:--";

  header.append(type, time);

  const detail = document.createElement("p");
  detail.textContent = alert.message;

  const meta = document.createElement("div");
  meta.className = "alert-meta";
  meta.append(
    createMetaItem("Emisor", alert.emitter || alert.user || "No identificado"),
    createMetaItem("Estado", ownAlert ? "Emitida por ti" : "Recibida"),
  );

  body.append(header, detail, meta);
  item.append(marker, body);
  allMessages.prepend(item);

  if (lastAlertTime) {
    lastAlertTime.textContent = alert.time || alert.date || "--:--:--";
  }
};

socket.on("connect", () => {
  setConnectionStatus("En linea", "is-online");
  send.disabled = false;
});

socket.on("disconnect", () => {
  setConnectionStatus("Sin conexion", "is-offline");
  send.disabled = true;
});

socket.on("connect_error", () => {
  setConnectionStatus("Registro requerido", "is-offline");
  window.location.href = "/register";
});

socket.on("session", ({ user }) => {
  operatorName.textContent = user || currentUser || "Registrado";
});

socket.on("presence", ({ connected }) => {
  connectedCount.textContent = connected;
});

socket.on("alert", renderAlert);

socket.on("alertError", ({ message }) => {
  setFeedback(message, "error");
  send.disabled = false;
});
