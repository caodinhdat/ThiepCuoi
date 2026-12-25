import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir:"./tests",testMatch:"**/demo.spec.ts",
  use:{baseURL:"http://127.0.0.1:5173",headless:true,launchOptions:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{}},
  webServer:{command:"npm run dev -- --host 127.0.0.1 --port 5173 --strictPort",url:"http://127.0.0.1:5173",reuseExistingServer:!process.env.CI,timeout:120000},
  workers:1
});
