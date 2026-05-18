
const realTimeServer = require('../src/realTimeServer');

describe('Socket.IO Server Module', () => {
  test('should export a function', () => {
    expect(typeof realTimeServer).toBe('function');
  });

  test('should accept an httpServer parameter', () => {
    const mockHttpServer = {
      on: jest.fn()
    };
    
    expect(() => {
      realTimeServer(mockHttpServer);
    }).not.toThrow();
  });
});
