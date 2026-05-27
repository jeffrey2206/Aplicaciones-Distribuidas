/**
 * Message Service
 * Orquesta la lógica de negocio para mensajes
 */

const Logger = require('../config/logger');
const MessageValidator = require('../validators/messageValidator');
const messageRepository = require('../repositories/messageRepository');
const RetryHandler = require('../utils/retryHandler');
const RateLimiter = require('../utils/rateLimiter');
const CONSTANTS = require('../config/constants');

class MessageService {
  constructor() {
    this.logger = new Logger('MessageService');
  }

  /**
   * Procesa un mensaje con validación y persistencia
   */
  async processMessage(userId, messageText, io = null) {
    try {
      // Validar mensaje
      const validation = MessageValidator.validate(messageText);
      if (!validation.isValid) {
        throw {
          code: CONSTANTS.ERROR_CODES.INVALID_MESSAGE,
          message: validation.errors.join(', '),
        };
      }

      // Rate limiting
      if (!RateLimiter.isAllowed(userId, 'message')) {
        throw {
          code: CONSTANTS.ERROR_CODES.RATE_LIMIT_EXCEEDED,
          message: 'Too many messages. Please slow down.',
        };
      }

      // Sanitizar mensaje
      const sanitizedMessage = MessageValidator.sanitize(messageText);

      // Guardar evento
      const event = messageRepository.saveMessageEvent(userId, sanitizedMessage, {
        source: 'socket',
      });

      // Registrar en log
      this.logger.info('Message processed successfully', {
        userId,
        eventId: event.id,
        messageLength: sanitizedMessage.length,
      });

      return event;
    } catch (error) {
      this.logger.error('Failed to process message', error);
      throw error;
    }
  }

  /**
   * Obtiene el historial de mensajes
   */
  async getMessageHistory(options = {}) {
    try {
      const events = messageRepository.getEventHistory(options);
      
      return events.map(e => ({
        user: e.userId,
        message: e.message,
        date: new Date(e.timestamp).toLocaleTimeString(),
        eventId: e.id,
        status: e.status,
      }));
    } catch (error) {
      this.logger.error('Failed to get message history', error);
      throw error;
    }
  }

  /**
   * Reintenta mensajes fallidos
   */
  async retryFailedMessages() {
    try {
      const failedMessages = messageRepository.getFailedMessages();

      for (const message of failedMessages) {
        await RetryHandler.executeWithRetry(async () => {
          // Aquí iría la lógica de reintento
          messageRepository.markEventAsDelivered(message.id);
        });
      }

      this.logger.info('Retry completed', {
        retriedCount: failedMessages.length,
      });

      return failedMessages.length;
    } catch (error) {
      this.logger.error('Failed to retry messages', error);
      throw error;
    }
  }

  /**
   * Marca un mensaje como entregado
   */
  async confirmMessageDelivery(eventId) {
    try {
      const event = messageRepository.markEventAsDelivered(eventId);
      
      this.logger.debug('Message delivery confirmed', {
        eventId,
      });

      return event;
    } catch (error) {
      this.logger.error('Failed to confirm delivery', error);
      throw error;
    }
  }
}

module.exports = new MessageService();
