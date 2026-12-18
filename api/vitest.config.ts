import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: 'test/setup.ts',
    env: { DATABASE_URL: 'file:./test.db', JWT_SECRET: 'only-for-tests-0123456789-0123456789' },
  },
})
