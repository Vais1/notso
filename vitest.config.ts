import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'

const alias = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
  '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
}

export default defineConfig(async () => {
  const migrations = await readD1Migrations('./drizzle/migrations')
  return {
    test: {
      projects: [
        {
          resolve: { alias },
          test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] },
        },
        {
          resolve: { alias },
          plugins: [
            cloudflareTest({
              wrangler: { configPath: './wrangler.jsonc' },
              miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
            }),
          ],
          test: {
            name: 'api',
            include: ['tests/api/**/*.test.ts'],
            setupFiles: ['./tests/api/apply-migrations.ts'],
          },
        },
      ],
    },
  }
})
