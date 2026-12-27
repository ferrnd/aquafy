import next from 'eslint-config-next/core-web-vitals';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const web = ['apps/web/**/*.{ts,tsx}'];

export default defineConfig([
  globalIgnores(['**/dist/', '**/.next/', '**/generated/', '**/next-env.d.ts', '.cache/', '**/api-types.ts', '**/playwright-report/', '**/test-results/']),
  tseslint.configs.recommended,
  next.map((config) => ({ ...config, files: web, settings: { ...config.settings, next: { rootDir: 'apps/web' } } })),
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'off',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },
]);
