import { defineConfig } from 'vitest/config';

const isLiveRun =
  process.env.LIVE_TESTS === '1' ||
  process.argv.some((arg) => arg.includes('live.smoke'));

export default defineConfig({
  test: {
    environment: 'node',
    include: isLiveRun
      ? ['tests/scrapers/**/*.smoke.ts']
      : ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    testTimeout: isLiveRun ? 30000 : 15000,
    reporters: ['verbose'],
  },
});
