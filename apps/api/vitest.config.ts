import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Nest reads the constructor types that SWC emits and esbuild does not.
  plugins: [swc.vite({ jsc: { transform: { legacyDecorator: true, decoratorMetadata: true }, parser: { syntax: 'typescript', decorators: true } } })],
  test: {
    env: {
      LOG_LEVEL: 'silent',
      RATE_LIMIT_PER_MINUTE: '100000',
      ADMIN_API_KEY: 'test-admin-key-0123456789',
      INTERNAL_API_KEY: 'test-internal-key-0123456789',
    },
  },
});
