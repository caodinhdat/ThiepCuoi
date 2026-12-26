import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./tests",testMatch:["pilot.spec.ts","v*-pilot.spec.ts","v27-ops.spec.ts","v27-demo.spec.ts"],workers:1,
 use:{baseURL:"http://127.0.0.1:8173",headless:true,launchOptions:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{}},
 webServer:[{command:"node scripts/preview-pilot.mjs",url:"http://127.0.0.1:8173/studio",env:{PORT:"8173",PILOT_TEST_CODE:"a".repeat(43),PILOT_ADMIN_TEST_CODE:"b".repeat(43),PILOT_TEST_EXTRA_CODES:["c".repeat(43),"d".repeat(43)].join(",")},reuseExistingServer:false,timeout:30000},{command:"node scripts/preview-pilot.mjs",url:"http://127.0.0.1:8174/studio",env:{PORT:"8174",PREVIEW_LOCKED_DEMO:"1",PILOT_TEST_CODE:"a".repeat(43)},reuseExistingServer:false,timeout:30000}]
});
