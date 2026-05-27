/**
 * Message Repository
 * Gestiona la persistencia de mensajes (event sourcing)
 */

const fs = require('fs');
const path = require('path');
const Logger = require('../config/logger');

class MessageRepository {
  constructor() {
    this.logger = new Logger('MessageRepository');
    this.storageDir = path.join(__dirname, '../../storage');
    this._ensureStorageDir();
    
    // En memoria para evento sourcing
    this.events = [];
  }

  _ensureStorageDir() {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  /**
   * Guarda un evento de mensaje (Event Sourcing)
   */
  saveMessageEvent(userId, message, metadata = {}) {
    const event = {
      id: this._generateId(),
      type: 'MESSAGE_CREATED',
      userId,
      message,
      timestamp: new Date().toISOString(),
      metadata,
      status: 'CREATED',
    };

    this.events.push(event);
    
    // Persistir a archivo
    this._persistEvent(event);
    
    this.logger.info('Message event saved', {
      eventId: event.id,
      userId,
      messageLength: message.length,
    });

    return event;
  }

  /**
   * Obtiene el historial de eventos
   */
  getEventHistory(options = {}) {
    const { limit = 100, userId = null } = options;
    
    let filtered = this.events;
    
    if (userId) {
      filtered = filtered.filter(e => e.userId === userId);
    }
    
    return filtered.slice(-limit);
  }

  /**
   * Obtiene un evento por ID
   */
  getEventById(eventId) {
    return this.events.find(e => e.id === eventId);
  }

  /**
   * Marca un evento como entregado
   */
  markEventAsDelivered(eventId) {
    const event = this.getEventById(eventId);
    if (event) {
      event.status = 'DELIVERED';
      event.deliveredAt = new Date().toISOString();
    }
    return event;
  }

  /**
   * Obtiene mensajes fallidos
   */
  getFailedMessages() {
    return this.events.filter(e => e.status === 'FAILED');
  }

  /**
   * Reintenta un mensaje fallido
   */
  retryFailedMessage(eventId) {
    const event = this.getEventById(eventId);
    if (event) {
      event.status = 'RETRY_PENDING';
      event.retryCount = (event.retryCount || 0) + 1;
      event.lastRetryAt = new Date().toISOString();
    }
    return event;
  }

  _persistEvent(event) {
    try {
      const date = new Date().toISOString().split('T')[0];
      const filePath = path.join(this.storageDir, `events-${date}.jsonl`);
      
      fs.appendFileSync(filePath, JSON.stringify(event) + '\n');
    } catch (error) {
      this.logger.error('Failed to persist event', error);
    }
  }

  _generateId() {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

module.exports = new MessageRepository();
