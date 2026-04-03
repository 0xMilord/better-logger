import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      // Type-only files excluded — no runtime code to execute
      exclude: [
        'src/core/types.ts',
        'src/core/index.ts',
        'src/renderer/types.ts',
      ],
      thresholds: {
        functions: 100,
        branches: 100,
        lines: 100,
        statements: 100,
      },
    },
  },
});
