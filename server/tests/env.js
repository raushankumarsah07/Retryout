// Must be imported before any server module: pins the test environment.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-only-jwt-secret-0123456789abcdef0123456789';
process.env.MONGODB_URI_TEST ||= 'mongodb://127.0.0.1:27017/retryout_test';
process.env.GOOGLE_CLIENT_ID = '';
process.env.AI_PROVIDER = 'offline';
