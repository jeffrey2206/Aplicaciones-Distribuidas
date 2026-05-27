/**
 * Auth Service
 * Gestiona autenticación y autorización
 */

const Logger = require('../config/logger');
const UserValidator = require('../validators/userValidator');
const sessionRepository = require('../repositories/sessionRepository');
const CONSTANTS = require('../config/constants');

class AuthService {
  constructor() {
    this.logger = new Logger('AuthService');
  }

  /**
   * Autentica un usuario y crea una sesión
   */
  async authenticateUser(username) {
    try {
      // Validar usuario
      const validation = UserValidator.validateUsername(username);
      if (!validation.isValid) {
        throw {
          code: CONSTANTS.ERROR_CODES.INVALID_USER,
          message: validation.errors.join(', '),
        };
      }

      // Sanitizar username
      const sanitizedUsername = UserValidator.sanitizeUsername(username);

      // Crear sesión
      const session = sessionRepository.createSession(sanitizedUsername);

      this.logger.info('User authenticated', {
        username: sanitizedUsername,
        sessionId: session.id,
      });

      return {
        sessionId: session.id,
        username: sanitizedUsername,
        expiresIn: CONSTANTS.SESSION_TIMEOUT,
      };
    } catch (error) {
      this.logger.error('Authentication failed', error);
      throw error;
    }
  }

  /**
   * Valida una sesión
   */
  async validateSession(sessionId) {
    try {
      const isValid = sessionRepository.isSessionValid(sessionId);

      if (!isValid) {
        throw {
          code: CONSTANTS.ERROR_CODES.SESSION_EXPIRED,
          message: 'Session has expired',
        };
      }

      // Actualizar última actividad
      sessionRepository.updateLastActivity(sessionId);

      const session = sessionRepository.getSession(sessionId);

      this.logger.debug('Session validated', {
        sessionId,
        username: session.userId,
      });

      return session;
    } catch (error) {
      this.logger.error('Session validation failed', error);
      throw error;
    }
  }

  /**
   * Cierra sesión
   */
  async logout(sessionId) {
    try {
      const session = sessionRepository.destroySession(sessionId);

      this.logger.info('User logged out', {
        sessionId,
        username: session?.userId,
      });

      return true;
    } catch (error) {
      this.logger.error('Logout failed', error);
      throw error;
    }
  }

  /**
   * Limpia sesiones expiradas
   */
  async cleanupExpiredSessions() {
    try {
      const count = sessionRepository.cleanupExpiredSessions();
      return count;
    } catch (error) {
      this.logger.error('Failed to cleanup sessions', error);
      throw error;
    }
  }
}

module.exports = new AuthService();
