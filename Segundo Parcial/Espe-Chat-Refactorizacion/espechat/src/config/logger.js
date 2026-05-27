/**
 * Logger Configuration
 * Proporciona logging estructurado para toda la aplicación
 */

const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../logs');

// Crear directorio de logs si no existe
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG',
};

class Logger {
  constructor(moduleName) {
    this.moduleName = moduleName;
    this.logFile = path.join(logsDir, `app-${new Date().toISOString().split('T')[0]}.log`);
  }

  _formatLog(level, message, data = {}) {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      module: this.moduleName,
      message,
      data,
    });
  }

  _writeLog(level, message, data) {
    const logEntry = this._formatLog(level, message, data);
    
    // Console output
    console.log(logEntry);
    
    // File output
    fs.appendFileSync(this.logFile, logEntry + '\n');
  }

  error(message, error = {}) {
    this._writeLog(LOG_LEVELS.ERROR, message, {
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }

  warn(message, data) {
    this._writeLog(LOG_LEVELS.WARN, message, data);
  }

  info(message, data) {
    this._writeLog(LOG_LEVELS.INFO, message, data);
  }

  debug(message, data) {
    this._writeLog(LOG_LEVELS.DEBUG, message, data);
  }
}

module.exports = Logger;
