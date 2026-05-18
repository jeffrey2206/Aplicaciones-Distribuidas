const login = document.querySelector("#form");
const usernameInput = document.querySelector("#username");
const registerFeedback = document.querySelector("#register-feedback");
const USERNAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u;

const normalizeUsername = (value) => value.trim().replace(/\s+/g, " ");

const setFeedback = (message) => {
  registerFeedback.textContent = message;
};

login.addEventListener("submit", (event) => {
  event.preventDefault();

  const user = normalizeUsername(usernameInput.value);

  if (!USERNAME_PATTERN.test(user)) {
    setFeedback("Ingresa un nombre valido para el emisor.");
    usernameInput.focus();
    return;
  }

  document.cookie = `username=${encodeURIComponent(
    user,
  )}; path=/; max-age=86400; SameSite=Lax`;
  document.location.href = "/";
});
