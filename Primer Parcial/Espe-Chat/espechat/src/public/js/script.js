const socket = io();

const send = document.querySelector("#send-message");
const allMessages = document.querySelector("#all-messages");
const messageInput = document.querySelector("#message");

// Get current user from cookies
const getCurrentUser = () => {
  const cookies = document.cookie.split("; ");
  const userCookie = cookies.find(cookie => cookie.startsWith("username="));
  return userCookie ? userCookie.split("=")[1] : null;
};

const currentUser = getCurrentUser();
console.log("Current user:", currentUser); // Debug log

// Typing indicator variables
let typingTimeout;
const TYPING_DELAY = 1000; // 1 second of no typing before sending stopTyping

// Detect when user starts typing
messageInput.addEventListener("input", () => {
  // Emit typing event to server
  socket.emit("typing");

  // Clear existing timeout and set a new one
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.emit("stopTyping");
  }, TYPING_DELAY);
});

send.addEventListener("click", () => {
  const message = document.querySelector("#message");
  socket.emit("message", message.value);
  message.value = "";
  // Send stopTyping when message is sent
  socket.emit("stopTyping");
  clearTimeout(typingTimeout);
});

socket.on("message", ({ user, message, date }) => {
  const isOwnMessage = user === currentUser;
  console.log("Message from:", user, "Is own message:", isOwnMessage, "Current user:", currentUser);
  const msg = document.createRange().createContextualFragment(`
    <div class="message ${isOwnMessage ? 'own-message' : ''}">
      <div class="image-container">
        <img src="/img/Jeffrey.png" alt="" />
      </div>
      <div class="message-body">
        <div class="user-info">
          <span class="username">${user}</span>
          <span class="time">${date}</span>
          <p>
            ${message}
          </p>
        </div>
      </div>
    </div>
  `);
  allMessages.append(msg);
});

// Listen for typing events from server
socket.on("typing", (user) => {
  const typingIndicator = document.querySelector("#typing-indicator");
  if (!typingIndicator) {
    const indicator = document.createElement("div");
    indicator.id = "typing-indicator";
    indicator.className = "typing-indicator";
    indicator.textContent = `${user} está escribiendo...`;
    allMessages.appendChild(indicator);
  } else {
    typingIndicator.textContent = `${user} está escribiendo...`;
  }
  // Scroll to bottom to show typing indicator
  allMessages.scrollTop = allMessages.scrollHeight;
});

// Listen for stopTyping events from server
socket.on("stopTyping", () => {
  const typingIndicator = document.querySelector("#typing-indicator");
  if (typingIndicator) {
    typingIndicator.remove();
  }
});
