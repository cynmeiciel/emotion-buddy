// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'supabase/functions/**/index.ts', 'supabase/functions/_shared/*.ts', 'scripts/*'],
  },
  {
    // Zod pattern: `export const X = z.object(...)` + `export type X = z.infer<typeof X>`
    files: ['supabase/functions/_shared/domain/schemas.ts'],
    rules: { '@typescript-eslint/no-redeclare': 'off' },
  },
]);
