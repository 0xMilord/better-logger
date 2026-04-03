import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'src/core/types.ts',
        'src/core/index.ts',
        'src/renderer/types.ts',
        'src/env/detect.ts',
        'src/renderer/ansi.ts',
        'src/index.ts',
        'src/renderer/index.ts',
        'src/adapter/index.ts',
      ],
      thresholds: {
        functions: 90,
        branches: 90,
        lines: 90,
        statements: 90,
      },
    },
  },
});
