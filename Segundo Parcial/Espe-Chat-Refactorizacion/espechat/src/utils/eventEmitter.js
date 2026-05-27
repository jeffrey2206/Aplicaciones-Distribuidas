/**
 * Event Emitter
 * Sistema de eventos desacoplado para la aplicación
 */

class EventEmitter {
  constructor() {
    this.events = {};
  }

  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }

  off(event, callback) {
    if (!this.events[event]) return;
    
    this.events[event] = this.events[event].filter(cb => cb !== callback);
  }

  async emit(event, data) {
    if (!this.events[event]) return;

    for (const callback of this.events[event]) {
      try {
        await callback(data);
      } catch (error) {
        console.error(`Error in event ${event}:`, error);
      }
    }
  }

  once(event, callback) {
    const onceWrapper = async (data) => {
      await callback(data);
      this.off(event, onceWrapper);
    };

    this.on(event, onceWrapper);
  }

  removeAllListeners(event) {
    if (event) {
      delete this.events[event];
    } else {
      this.events = {};
    }
  }
}

module.exports = EventEmitter;
