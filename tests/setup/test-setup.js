// Setup environment for testing
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-secret-session-key-laundry-123456';
process.env.ADMIN_EMAIL = 'admin@laundrysyahjehan.com';
process.env.PORT = '3001';

// Bisukan console.error, console.warn, dan console.log saat testing agar output terminal bersih
vi.spyOn(console, 'error').mockImplementation(() => {});
vi.spyOn(console, 'warn').mockImplementation(() => {});
vi.spyOn(console, 'log').mockImplementation(() => {});
