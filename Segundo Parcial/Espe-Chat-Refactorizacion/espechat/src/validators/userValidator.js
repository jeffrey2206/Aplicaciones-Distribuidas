/**
 * User Validator
 * Valida y sanitiza información de usuario
 */

const CONSTANTS = require('../config/constants');

class UserValidator {
  static validateUsername(username) {
    const errors = [];

    if (!username) {
      errors.push('Username is required');
    }

    if (typeof username !== 'string') {
      errors.push('Username must be a string');
    }

    if (username.length < CONSTANTS.MIN_USERNAME_LENGTH) {
      errors.push(`Username must be at least ${CONSTANTS.MIN_USERNAME_LENGTH} characters`);
    }

    if (username.length > CONSTANTS.MAX_USERNAME_LENGTH) {
      errors.push(`Username cannot exceed ${CONSTANTS.MAX_USERNAME_LENGTH} characters`);
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      errors.push('Username can only contain alphanumeric characters, underscores, and dashes');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  static sanitizeUsername(username) {
    if (typeof username !== 'string') {
      return '';
    }
    
    return username
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .substring(0, CONSTANTS.MAX_USERNAME_LENGTH);
  }
}

module.exports = UserValidator;
