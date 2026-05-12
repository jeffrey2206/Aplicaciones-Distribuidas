

describe('getCurrentUser function', () => {
  const mockCookie = (cookieString) => {
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: cookieString
    });
  };

  beforeEach(() => {
    delete document.cookie;
  });

  test('should extract username from cookie when cookie exists', () => {
    mockCookie('username=Jeffrey');
    
    const getCurrentUser = () => {
      const cookies = document.cookie.split("; ");
      const userCookie = cookies.find(cookie => cookie.startsWith("username="));
      return userCookie ? userCookie.split("=")[1] : null;
    };

    expect(getCurrentUser()).toBe('Jeffrey');
  });

  test('should return null when cookie does not exist', () => {
    mockCookie('');
    
    const getCurrentUser = () => {
      const cookies = document.cookie.split("; ");
      const userCookie = cookies.find(cookie => cookie.startsWith("username="));
      return userCookie ? userCookie.split("=")[1] : null;
    };

    expect(getCurrentUser()).toBeNull();
  });

  test('should handle multiple cookies correctly', () => {
    mockCookie('session=abc123; username=Paulo; other=value');
    
    const getCurrentUser = () => {
      const cookies = document.cookie.split("; ");
      const userCookie = cookies.find(cookie => cookie.startsWith("username="));
      return userCookie ? userCookie.split("=")[1] : null;
    };

    expect(getCurrentUser()).toBe('Paulo');
  });

  test('should handle username with special characters', () => {
    mockCookie('username=Juan_Perez2024');
    
    const getCurrentUser = () => {
      const cookies = document.cookie.split("; ");
      const userCookie = cookies.find(cookie => cookie.startsWith("username="));
      return userCookie ? userCookie.split("=")[1] : null;
    };

    expect(getCurrentUser()).toBe('Juan_Perez2024');
  });
});
