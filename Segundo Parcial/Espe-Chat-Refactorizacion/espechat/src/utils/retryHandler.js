/**
 * Retry Handler
 * Implementa reintentos con backoff exponencial
 */

const CONSTANTS = require('../config/constants');

class RetryHandler {
  static async executeWithRetry(
    fn,
    options = {}
  ) {
    const maxRetries = options.maxRetries || CONSTANTS.MAX_RETRIES;
    const initialDelay = options.initialDelay || CONSTANTS.RETRY_DELAY_MS;
    const backoffMultiplier = options.backoffMultiplier || CONSTANTS.RETRY_BACKOFF_MULTIPLIER;

    let lastError;
    let delay = initialDelay;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;

        if (attempt < maxRetries) {
          await this._sleep(delay);
          delay *= backoffMultiplier;
        }
      }
    }

    throw lastError;
  }

  static _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = RetryHandler;
