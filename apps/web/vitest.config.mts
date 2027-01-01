import { fileURLToPath } from 'node:url';
import { transformAsync } from '@babel/core';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';

const SOURCE_FILE = /\/src\/.*(?<!\.test)\.tsx?$/;
/** Server component. Next cũng không chạy compiler cho code phía server. */
const ASYNC_COMPONENT = /^export (?:default )?async function [A-Z]/m;

/**
 * `next.config.ts` bật React Compiler nên test phải chạy code đã biên dịch. Không có bước này, lỗi chỉ
 * xuất hiện khi compiler ghi nhớ giá trị (ví dụ `register()` sau `reset()`) sẽ lọt qua test.
 */
function reactCompiler(): Plugin {
  return {
    name: 'react-compiler',
    enforce: 'pre',
    async transform(code, id) {
      const filename = id.split('?')[0] ?? id;
      if (!SOURCE_FILE.test(filename) || ASYNC_COMPONENT.test(code)) return null;
      const result = await transformAsync(code, {
        filename,
        babelrc: false,
        configFile: false,
        sourceMaps: true,
        parserOpts: { plugins: ['typescript', 'jsx'] },
        plugins: ['babel-plugin-react-compiler'],
      });
      return result?.code ? { code: result.code, map: result.map } : null;
    },
  };
}

export default defineConfig({
  plugins: [reactCompiler(), react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
