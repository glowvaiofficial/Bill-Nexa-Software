import { defineConfig } from 'vitest/config';
import path from 'path';

// Unit tests cover pure logic only (coupons, PIN hashing, role rules, receipt bytes).
// Firebase, the browser and the live database are covered by docs/45_TEST_CHECKLIST.md.
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // The emulator tests include two-till races and retried transactions, which can take longer than vitest's 5 seconds.
    testTimeout: 20_000,
  },
});
