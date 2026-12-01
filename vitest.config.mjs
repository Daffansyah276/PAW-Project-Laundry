import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    silent: true,
    setupFiles: ['./tests/setup/test-setup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json'],
      include: [
        'controllers/apiController.js',
        'controllers/auth.controller.js',
        'controllers/chat.controller.js',
        'controllers/homeController.js',
        'services/gemini.service.js',
        'middlewares/auth.js',
        'middlewares/validateChatInput.js',
        'utils/validasi.js',
      ],
      exclude: [
        'node_modules/**',
        'tests/**',
        'public/**',
      ],
    },
  },
});
