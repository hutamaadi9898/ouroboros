import { defineConfig } from '@playwright/test';

const env=(globalThis as typeof globalThis & {process:{env:Record<string,string|undefined>}}).process.env;
export default defineConfig({
  testDir:'e2e',
  timeout:90000,
  workers:1,
  use:{
    baseURL:'http://127.0.0.1:4183',
    viewport:{width:1280,height:800},
    launchOptions:{executablePath:env.PW_CHROMIUM_EXECUTABLE},
    screenshot:'only-on-failure'
  },
  webServer:{command:'npm run build && npx vite preview --host 127.0.0.1 --port 4183 --strictPort',url:'http://127.0.0.1:4183',reuseExistingServer:false,timeout:120000}
});
