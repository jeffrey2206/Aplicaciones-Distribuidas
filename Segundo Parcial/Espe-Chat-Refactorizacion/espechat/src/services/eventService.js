/**
 * Event Service
 * Gestiona la emisión y suscripción de eventos de forma resiliente
 */

const Logger = require('../config/logger');
const EventEmitter = require('../utils/eventEmitter');
const CircuitBreaker = require('../utils/circuitBreaker');
const RetryHandler = require('../utils/retryHandler');
const CONSTANTS = require('../config/constants');

class EventService {
  constructor() {
    this.logger = new Logger('EventService');
    this.eventEmitter = new EventEmitter();
    this.deadLetterQueue = [];
    
    // Crear circuit breaker para emisión de eventos
    this.circuitBreaker = new CircuitBreaker(
      this._emitSafe.bind(this),
      {
        threshold: CONSTANTS.CIRCUIT_BREAKER_THRESHOLD,
        timeout: CONSTANTS.CIRCUIT_BREAKER_TIMEOUT,
      }
    );
  }

  /**
   * Emite un evento con resiliencia
   */
  async emitEvent(eventType, data, options = {}) {
    try {
      await this.circuitBreaker.execute(eventType, data);
      
      this.logger.debug('Event emitted successfully', {
        eventType,
        dataSize: JSON.stringify(data).length,
      });

      return { success: true, eventType };
    } catch (error) {
      this.logger.error('Failed to emit event', {
        eventType,
        error: error.message,
      });

      // Agregar a dead letter queue
      this._addToDeadLetterQueue(eventType, data, error);

      // Si hay callback de error, ejecutarlo
      if (options.onError) {
        options.onError(error);
      }

      throw error;
    }
  }

  /**
   * Escucha un evento
   */
  onEvent(eventType, callback) {
    this.eventEmitter.on(eventType, callback);
    
    this.logger.debug('Event listener registered', {
      eventType,
    });
  }

  /**
   * Escucha un evento una sola vez
   */
  onceEvent(eventType, callback) {
    this.eventEmitter.once(eventType, callback);
  }

  /**
   * Deja de escuchar un evento
   */
  offEvent(eventType, callback) {
    this.eventEmitter.off(eventType, callback);
  }

  /**
   * Obtiene el estado del circuit breaker
   */
  getCircuitBreakerState() {
    return this.circuitBreaker.getState();
  }

  /**
   * Obtiene los mensajes en la dead letter queue
   */
  getDeadLetterQueue() {
    return this.deadLetterQueue;
  }

  /**
   * Reintenta procesar mensajes de la dead letter queue
   */
  async retryDeadLetterQueue() {
    const originalQueue = [...this.deadLetterQueue];
    this.deadLetterQueue = [];

    for (const { eventType, data, originalError } of originalQueue) {
      try {
        await RetryHandler.executeWithRetry(() => 
          this._emitSafe(eventType, data)
        );

        this.logger.info('Dead letter message processed', {
          eventType,
        });
      } catch (error) {
        this.logger.warn('Dead letter retry failed', {
          eventType,
          error: error.message,
        });

        // Volver a agregar a la queue
        this._addToDeadLetterQueue(eventType, data, error);
      }
    }

    return {
      processed: originalQueue.length - this.deadLetterQueue.length,
      failed: this.deadLetterQueue.length,
    };
  }

  async _emitSafe(eventType, data) {
    return this.eventEmitter.emit(eventType, data);
  }

  _addToDeadLetterQueue(eventType, data, error) {
    this.deadLetterQueue.push({
      eventType,
      data,
      originalError: error.message,
      timestamp: new Date().toISOString(),
      retryCount: 0,
    });

    this.logger.warn('Message added to dead letter queue', {
      eventType,
      queueLength: this.deadLetterQueue.length,
    });
  }
}

module.exports = new EventService();
