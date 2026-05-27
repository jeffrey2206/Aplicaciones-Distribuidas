/**
 * Real Time Server (Refactorizado)
 * Manejo de socket.io con resiliencia transaccional
 */

const Logger = require('./config/logger');
const CONSTANTS = require('./config/constants');
const authMiddleware = require('./middleware/authenticate');
const messageService = require('./services/messageService');
const authService = require('./services/authService');
const eventService = require('./services/eventService');
const RateLimiter = require('./utils/rateLimiter');

const logger = new Logger('RealTimeServer');

module.exports = (httpServer) => {
  const { Server } = require('socket.io');
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // Middleware de autenticación
  io.use(authMiddleware);

  io.on('connection', (socket) => {
    logger.info('User connected', {
      socketId: socket.id,
      userId: socket.userId,
    });

    // ========== EVENT LISTENERS ==========

    /**
     * Evento: message
     * Procesa mensajes de chat
     */
    socket.on(CONSTANTS.EVENTS.MESSAGE, async (message, callback) => {
      try {
        // Validar rate limit
        if (!RateLimiter.isAllowed(socket.userId, 'message')) {
          const error = new Error(CONSTANTS.ERROR_CODES.RATE_LIMIT_EXCEEDED);
          
          logger.warn('Rate limit exceeded', {
            userId: socket.userId,
            socketId: socket.id,
          });

          if (typeof callback === 'function') {
            callback({ success: false, error: 'Rate limit exceeded' });
          }
          return;
        }

        // Procesar mensaje
        const event = await messageService.processMessage(socket.userId, message);

        // Emitir a todos
        io.emit(CONSTANTS.EVENTS.MESSAGE, {
          user: socket.userId,
          message: event.message,
          date: new Date(event.timestamp).toLocaleTimeString(),
          eventId: event.id,
        });

        // Confirmación al cliente
        if (typeof callback === 'function') {
          callback({ 
            success: true, 
            eventId: event.id,
          });
        }

        logger.debug('Message broadcasted', {
          userId: socket.userId,
          eventId: event.id,
        });

      } catch (error) {
        logger.error('Error processing message', {
          userId: socket.userId,
          error: error.message || error.code,
        });

        const errorMessage = error.message || error.code || 'Internal error';
        
        if (typeof callback === 'function') {
          callback({ 
            success: false, 
            error: errorMessage,
          });
        }

        socket.emit(CONSTANTS.EVENTS.ERROR, {
          code: error.code,
          message: errorMessage,
        });
      }
    });

    /**
     * Evento: typing
     * Notifica cuando el usuario está escribiendo
     */
    socket.on(CONSTANTS.EVENTS.TYPING, (callback) => {
      try {
        // Rate limiting para typing
        if (!RateLimiter.isAllowed(socket.userId, 'typing')) {
          if (typeof callback === 'function') {
            callback({ success: false });
          }
          return;
        }

        socket.broadcast.emit(CONSTANTS.EVENTS.TYPING, {
          user: socket.userId,
        });

        if (typeof callback === 'function') {
          callback({ success: true });
        }

      } catch (error) {
        logger.error('Error in typing event', {
          userId: socket.userId,
          error: error.message,
        });

        if (typeof callback === 'function') {
          callback({ success: false });
        }
      }
    });

    /**
     * Evento: stopTyping
     */
    socket.on(CONSTANTS.EVENTS.STOP_TYPING, (callback) => {
      try {
        socket.broadcast.emit(CONSTANTS.EVENTS.STOP_TYPING, {
          user: socket.userId,
        });

        if (typeof callback === 'function') {
          callback({ success: true });
        }

      } catch (error) {
        logger.error('Error in stopTyping event', {
          userId: socket.userId,
          error: error.message,
        });
      }
    });

    /**
     * Evento: disconnect
     * Limpia recursos cuando desconecta
     */
    socket.on('disconnect', () => {
      try {
        RateLimiter.reset(socket.userId);
        
        logger.info('User disconnected', {
          socketId: socket.id,
          userId: socket.userId,
        });

        // Notificar a otros usuarios
        socket.broadcast.emit(CONSTANTS.EVENTS.USER_LEFT, {
          user: socket.userId,
        });

      } catch (error) {
        logger.error('Error in disconnect', {
          userId: socket.userId,
          error: error.message,
        });
      }
    });

    /**
     * Evento: error
     */
    socket.on('error', (error) => {
      logger.error('Socket error', {
        socketId: socket.id,
        userId: socket.userId,
        error: error.message || error,
      });
    });
  });

  // ========== SCHEDULED TASKS ==========

  // Limpiar sesiones expiradas cada 5 minutos
  setInterval(() => {
    authService.cleanupExpiredSessions().catch(error => {
      logger.error('Error in cleanup task', error);
    });
  }, 5 * 60 * 1000);

  // Reintenta mensajes fallidos cada 10 segundos
  setInterval(() => {
    messageService.retryFailedMessages().catch(error => {
      logger.error('Error in retry task', error);
    });
  }, 10 * 1000);

  // Reintenta dead letter queue cada 30 segundos
  setInterval(() => {
    eventService.retryDeadLetterQueue().catch(error => {
      logger.error('Error in DLQ retry task', error);
    });
  }, 30 * 1000);

  logger.info('Real Time Server initialized');
};

