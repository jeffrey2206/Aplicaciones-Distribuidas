/**
 * Register Script (Refactorizado)
 * Maneja la autenticación de usuario
 */

const login = document.querySelector("#form");
const usernameInput = document.querySelector("#username");
const errorMessage = document.querySelector("#error-message");

// Crear elemento de error si no existe
if (!errorMessage) {
  const errorDiv = document.createElement('div');
  errorDiv.id = 'error-message';
  errorDiv.style.cssText = `
    color: red;
    padding: 10px;
    margin-bottom: 10px;
    display: none;
    border-radius: 4px;
    background-color: #ffe6e6;
  `;
  login.parentElement.insertBefore(errorDiv, login);
}

login.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const user = usernameInput.value.trim();

  if (user === "") {
    showError("Please enter a username");
    return;
  }

  if (user.length < 3) {
    showError("Username must be at least 3 characters");
    return;
  }

  if (user.length > 20) {
    showError("Username cannot exceed 20 characters");
    return;
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(user)) {
    showError("Username can only contain alphanumeric characters, underscores, and dashes");
    return;
  }

  try {
    // Enviar solicitud de autenticación al servidor
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: user }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showError(data.error || "Authentication failed");
      return;
    }

    // Guardar información del usuario en sessionStorage
    sessionStorage.setItem('username', data.username);
    sessionStorage.setItem('sessionId', data.sessionId);

    // Limpiar errores y redirigir
    clearError();
    document.location.href = "/";

  } catch (error) {
    console.error("Registration error:", error);
    showError("Network error. Please try again.");
  }
});

function showError(message) {
  const errorDiv = document.querySelector("#error-message");
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
  } else {
    alert(message);
  }
}

function clearError() {
  const errorDiv = document.querySelector("#error-message");
  if (errorDiv) {
    errorDiv.style.display = 'none';
  }
}

