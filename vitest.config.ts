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
        // Environment detection — unreachable branches in Node
        'src/env/detect.ts',
        // ANSI colors — both branches tested via _applyColor;
        // shouldUseColors browser branch and _useColors false branch
        // are environment-specific (unreachable in Node)
        'src/renderer/ansi.ts',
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
