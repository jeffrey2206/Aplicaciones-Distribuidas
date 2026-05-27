/**
 * Session Repository
 * Gestiona las sesiones de usuario
 */

const CONSTANTS = require('../config/constants');
const Logger = require('../config/logger');

class SessionRepository {
  constructor() {
    this.logger = new Logger('SessionRepository');
    this.sessions = new Map();
  }

  /**
   * Crea una sesión
   */
  createSession(userId, metadata = {}) {
    const sessionId = this._generateSessionId();
    const session = {
      id: sessionId,
      userId,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      isActive: true,
      metadata,
    };

    this.sessions.set(sessionId, session);
    
    this.logger.info('Session created', {
      sessionId,
      userId,
    });

    return session;
  }

  /**
   * Obtiene una sesión
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * Valida si una sesión es válida
   */
  isSessionValid(sessionId) {
    const session = this.getSession(sessionId);
    
    if (!session) {
      return false;
    }

    const ageInMs = Date.now() - session.createdAt;
    const isExpired = ageInMs > CONSTANTS.SESSION_TIMEOUT;

    return session.isActive && !isExpired;
  }

  /**
   * Actualiza la última actividad
   */
  updateLastActivity(sessionId) {
    const session = this.getSession(sessionId);
    if (session) {
      session.lastActivity = Date.now();
    }
    return session;
  }

  /**
   * Elimina una sesión
   */
  destroySession(sessionId) {
    const session = this.getSession(sessionId);
    if (session) {
      session.isActive = false;
      this.sessions.delete(sessionId);
      
      this.logger.info('Session destroyed', {
        sessionId,
        userId: session.userId,
      });
    }
    return session;
  }

  /**
   * Obtiene todas las sesiones activas de un usuario
   */
  getUserSessions(userId) {
    return Array.from(this.sessions.values())
      .filter(s => s.userId === userId && s.isActive);
  }

  /**
   * Limpia sesiones expiradas
   */
  cleanupExpiredSessions() {
    let cleanedCount = 0;
    
    for (const [sessionId, session] of this.sessions) {
      const ageInMs = Date.now() - session.createdAt;
      if (ageInMs > CONSTANTS.SESSION_TIMEOUT) {
        this.sessions.delete(sessionId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.logger.info('Expired sessions cleaned up', {
        cleanedCount,
      });
    }

    return cleanedCount;
  }

  _generateSessionId() {
    return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

module.exports = new SessionRepository();
