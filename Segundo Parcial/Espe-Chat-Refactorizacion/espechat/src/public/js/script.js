/**
 * Chat Script (Refactorizado)
 * Cliente de chat con validación y manejo de errores mejorado
 */

const socket = io();
const send = document.querySelector("#send-message");
const allMessages = document.querySelector("#all-messages");
const messageInput = document.querySelector("#message");

// Constants
const MAX_MESSAGE_LENGTH = 1000;
const TYPING_DELAY = 1000;

// Estado
let currentUser = null;
let typingTimeout;
let typingIndicators = new Map();

// ========== INICIALIZACIÓN ==========

window.addEventListener('load', initializeChat);

function initializeChat() {
  // Obtener usuario de sessionStorage
  currentUser = sessionStorage.getItem('username');
  
  if (!currentUser) {
    console.warn('User not found in session');
    window.location.href = '/register';
    return;
  }

  console.log("Current user:", currentUser);
  displaySystemMessage(`Bienvenido ${currentUser}`);
}

// ========== EVENT LISTENERS - INPUT ==========

send.addEventListener("click", sendMessage);
messageInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

messageInput.addEventListener("input", onUserTyping);

// ========== SOCKET EVENTS - SEND ==========

function sendMessage() {
  const messageText = messageInput.value.trim();

  if (!messageText) {
    showClientError("Message cannot be empty");
    return;
  }

  if (messageText.length > MAX_MESSAGE_LENGTH) {
    showClientError(`Message exceeds ${MAX_MESSAGE_LENGTH} characters`);
    return;
  }

  // Deshabilitar botón mientras se envía
  send.disabled = true;

  // Enviar mensaje con callback
  socket.emit("message", messageText, (response) => {
    send.disabled = false;

    if (response.success) {
      messageInput.value = "";
      socket.emit("stopTyping");
      clearTimeout(typingTimeout);
      
      console.log("Message sent successfully", response.eventId);
    } else {
      showClientError(response.error || "Failed to send message");
      console.error("Message send failed:", response);
    }
  });
}

function onUserTyping() {
  socket.emit("typing", (response) => {
    if (!response || !response.success) {
      console.warn("Typing event rejected (rate limited?)");
    }
  });

  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.emit("stopTyping");
  }, TYPING_DELAY);
}

// ========== SOCKET EVENTS - RECEIVE ==========

socket.on("message", ({ user, message, date, eventId }) => {
  const isOwnMessage = user === currentUser;
  
  const msg = document.createRange().createContextualFragment(`
    <div class="message ${isOwnMessage ? 'own-message' : ''}">
      <div class="image-container">
        <img src="/img/Jeffrey.png" alt="" />
      </div>
      <div class="message-body">
        <div class="user-info">
          <span class="username">${escapeHtml(user)}</span>
          <span class="time">${date}</span>
          ${eventId ? `<span class="event-id" data-event-id="${eventId}"></span>` : ''}
          <p>${escapeHtml(message)}</p>
        </div>
      </div>
    </div>
  `);
  
  allMessages.appendChild(msg);
  scrollToBottom();
});

socket.on("typing", ({ user }) => {
  if (user === currentUser) return; // No mostrar para el usuario actual

  clearTypingTimeout(user);

  let indicator = typingIndicators.get(user);
  if (!indicator) {
    indicator = document.createElement("div");
    indicator.className = "typing-indicator";
    indicator.id = `typing-${user}`;
    indicator.innerHTML = `
      <span class="typing-text">${escapeHtml(user)} está escribiendo</span>
      <span class="typing-dots"><span></span><span></span><span></span></span>
    `;
    allMessages.appendChild(indicator);
    typingIndicators.set(user, indicator);
  }

  scrollToBottom();

  // Auto-limpiar después de 10 segundos
  typingIndicators.set(`${user}_timeout`, setTimeout(() => {
    removeTypingIndicator(user);
  }, 10000));
});

socket.on("stopTyping", ({ user }) => {
  removeTypingIndicator(user);
});

socket.on("error", (error) => {
  console.error("Socket error:", error);
  showClientError(error.message || "Connection error");
});

socket.on("disconnect", () => {
  displaySystemMessage("Desconectado del servidor");
  send.disabled = true;
});

socket.on("connect", () => {
  displaySystemMessage("Conectado al servidor");
  send.disabled = false;
});

// ========== UTILIDADES ==========

function scrollToBottom() {
  allMessages.scrollTop = allMessages.scrollHeight;
}

function displaySystemMessage(text) {
  const msg = document.createRange().createContextualFragment(`
    <div class="system-message">
      <p>${escapeHtml(text)}</p>
    </div>
  `);
  allMessages.appendChild(msg);
  scrollToBottom();
}

function showClientError(errorText) {
  const error = document.createRange().createContextualFragment(`
    <div class="error-message">
      <span class="close" onclick="this.parentElement.remove()">×</span>
      <strong>Error:</strong> ${escapeHtml(errorText)}
    </div>
  `);
  allMessages.appendChild(error);
  scrollToBottom();
}

function removeTypingIndicator(user) {
  const indicator = typingIndicators.get(user);
  if (indicator) {
    indicator.remove();
    typingIndicators.delete(user);
  }
  clearTypingTimeout(user);
}

function clearTypingTimeout(user) {
  const timeoutKey = `${user}_timeout`;
  const timeout = typingIndicators.get(timeoutKey);
  if (timeout) {
    clearTimeout(timeout);
    typingIndicators.delete(timeoutKey);
  }
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

