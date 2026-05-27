/**
 * Rate Limiter
 * Controla la velocidad de eventos por usuario
 */

const CONSTANTS = require('../config/constants');

class RateLimiter {
  constructor() {
    this.userLimits = new Map();
  }

  isAllowed(userId, eventType = 'default') {
    const key = `${userId}:${eventType}`;
    const now = Date.now();
    
    if (!this.userLimits.has(key)) {
      this.userLimits.set(key, []);
    }

    const timestamps = this.userLimits.get(key);
    
    // Limpiar timestamps antiguos (última vez hace más de 1 minuto)
    const oneMinuteAgo = now - 60000;
    const recentTimestamps = timestamps.filter(ts => ts > oneMinuteAgo);

    const limit = eventType === 'typing' 
      ? CONSTANTS.RATE_LIMIT_TYPING_PER_SECOND * 60
      : CONSTANTS.RATE_LIMIT_MESSAGES_PER_MINUTE;

    if (recentTimestamps.length >= limit) {
      this.userLimits.set(key, recentTimestamps);
      return false;
    }

    recentTimestamps.push(now);
    this.userLimits.set(key, recentTimestamps);
    return true;
  }

  reset(userId) {
    for (const [key] of this.userLimits) {
      if (key.startsWith(`${userId}:`)) {
        this.userLimits.delete(key);
      }
    }
  }
}

module.exports = new RateLimiter();
