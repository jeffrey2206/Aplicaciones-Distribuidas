/**
 * Message Validator
 * Valida y sanitiza mensajes antes de procesarlos
 */

const CONSTANTS = require('../config/constants');

class MessageValidator {
  static validate(message) {
    const errors = [];

    if (!message) {
      errors.push('Message is required');
    }

    if (typeof message !== 'string') {
      errors.push('Message must be a string');
    }

    if (message.trim().length === 0) {
      errors.push('Message cannot be empty');
    }

    if (message.length > CONSTANTS.MAX_MESSAGE_LENGTH) {
      errors.push(`Message exceeds maximum length of ${CONSTANTS.MAX_MESSAGE_LENGTH}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  static sanitize(message) {
    if (typeof message !== 'string') {
      return '';
    }
    
    // Remover etiquetas HTML
    return message
      .replace(/<[^>]*>/g, '')
      .trim();
  }
}

module.exports = MessageValidator;
