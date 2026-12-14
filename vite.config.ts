import { defineConfig } from 'vitest/config';
export default defineConfig({
  base:'./',
  build:{rollupOptions:{input:{game:'index.html',codex:'codex.html'}}},
  test:{include:['tests/**/*.test.ts']}
});
