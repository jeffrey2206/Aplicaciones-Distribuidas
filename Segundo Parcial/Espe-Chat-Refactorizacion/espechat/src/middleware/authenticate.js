/**
 * Authentication Middleware
 * Valida la autenticación en socket.io
 */

const sessionRepository = require('../repositories/sessionRepository');
const Logger = require('../config/logger');
const CONSTANTS = require('../config/constants');

const logger = new Logger('AuthMiddleware');

module.exports = (socket, next) => {
  try {
    const cookies = socket.request.headers.cookie;
    
    if (!cookies) {
      logger.warn('Socket connection without cookies', {
        socketId: socket.id,
      });
      return next(new Error(CONSTANTS.ERROR_CODES.AUTHENTICATION_FAILED));
    }

    // Parsear cookies
    const cookieArray = cookies.split('; ');
    const sessionTokenCookie = cookieArray.find(c => 
      c.startsWith(CONSTANTS.SESSION_COOKIE_NAME)
    );

    if (!sessionTokenCookie) {
      logger.warn('Socket connection without session token', {
        socketId: socket.id,
      });
      return next(new Error(CONSTANTS.ERROR_CODES.SESSION_EXPIRED));
    }

    const sessionId = sessionTokenCookie.split('=')[1];
    const isValid = sessionRepository.isSessionValid(sessionId);

    if (!isValid) {
      logger.warn('Socket connection with invalid session', {
        socketId: socket.id,
        sessionId,
      });
      return next(new Error(CONSTANTS.ERROR_CODES.SESSION_EXPIRED));
    }

    // Guardar información en el socket
    const session = sessionRepository.getSession(sessionId);
    socket.userId = session.userId;
    socket.sessionId = sessionId;

    logger.debug('Socket authenticated', {
      socketId: socket.id,
      userId: socket.userId,
    });

    next();
  } catch (error) {
    logger.error('Socket authentication error', error);
    next(new Error(CONSTANTS.ERROR_CODES.INTERNAL_ERROR));
  }
};
