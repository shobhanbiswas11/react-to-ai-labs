import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': import.meta.dirname } },
  test: { include: ['tests/**/*.test.{ts,tsx}'], env: { MOCK_INSTANT: '1' }, reporters: ['verbose'] },
});
