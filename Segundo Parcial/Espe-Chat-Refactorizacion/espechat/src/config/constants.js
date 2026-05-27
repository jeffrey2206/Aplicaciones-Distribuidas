/**
 * Constants Configuration
 */

module.exports = {
  // Autenticación
  SESSION_COOKIE_NAME: 'sessionToken',
  AUTH_COOKIE_NAME: 'username',
  SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 horas
  
  // Validación de mensajes
  MAX_MESSAGE_LENGTH: 1000,
  MIN_USERNAME_LENGTH: 3,
  MAX_USERNAME_LENGTH: 20,
  
  // Rate limiting
  RATE_LIMIT_MESSAGES_PER_MINUTE: 30,
  RATE_LIMIT_TYPING_PER_SECOND: 5,
  
  // Resiliencia
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 1000,
  RETRY_BACKOFF_MULTIPLIER: 2,
  CIRCUIT_BREAKER_THRESHOLD: 5,
  CIRCUIT_BREAKER_TIMEOUT: 30000,
  
  // Timeouts
  SOCKET_TIMEOUT: 30000,
  TYPING_TIMEOUT: 3000,
  
  // Events
  EVENTS: {
    MESSAGE: 'message',
    TYPING: 'typing',
    STOP_TYPING: 'stopTyping',
    USER_JOINED: 'userJoined',
    USER_LEFT: 'userLeft',
    ERROR: 'error',
    ACKNOWLEDGE: 'acknowledge',
  },
  
  // Error codes
  ERROR_CODES: {
    INVALID_MESSAGE: 'INVALID_MESSAGE',
    INVALID_USER: 'INVALID_USER',
    SESSION_EXPIRED: 'SESSION_EXPIRED',
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    AUTHENTICATION_FAILED: 'AUTHENTICATION_FAILED',
  },
};
