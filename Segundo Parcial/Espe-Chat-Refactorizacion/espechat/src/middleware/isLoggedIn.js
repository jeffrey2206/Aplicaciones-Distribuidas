/**
 * isLoggedIn Middleware (Mejorado)
 * Valida que el usuario tenga una sesión válida
 */

const sessionRepository = require('../repositories/sessionRepository');
const CONSTANTS = require('../config/constants');
const Logger = require('../config/logger');

const logger = new Logger('isLoggedInMiddleware');

module.exports = (req, res, next) => {
  try {
    // Obtener session token de cookies
    const sessionToken = req.cookies[CONSTANTS.SESSION_COOKIE_NAME];

    if (!sessionToken) {
      logger.warn('Request without session token', {
        ip: req.ip,
      });
      return res.redirect('/register');
    }

    // Validar sesión
    const isValid = sessionRepository.isSessionValid(sessionToken);

    if (!isValid) {
      logger.warn('Request with expired session', {
        ip: req.ip,
        sessionToken: sessionToken.substring(0, 10) + '...',
      });
      return res.redirect('/register');
    }

    // Actualizar última actividad
    sessionRepository.updateLastActivity(sessionToken);

    // Guardar información en request
    const session = sessionRepository.getSession(sessionToken);
    req.user = {
      id: session.userId,
      sessionId: sessionToken,
    };

    logger.debug('Session validated', {
      userId: session.userId,
    });

    next();
  } catch (error) {
    logger.error('Error validating session', error);
    res.redirect('/register');
  }
};
