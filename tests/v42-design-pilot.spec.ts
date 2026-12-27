import {test,expect} from "@playwright/test";
const origin="http://127.0.0.1:8174";
test("V42 dashboard hierarchy, search and project actions with responsive owner/admin chrome",async({page})=>{
 const api:string[]=[];page.on("request",r=>{if(new URL(r.url()).pathname.startsWith("/api/"))api.push(r.url())});
 await page.goto(origin+"/review-v42.html");await page.getByRole("button",{name:/Chủ thiệp dùng thử/}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 await page.getByRole("button",{name:"Thu gọn review"}).click();
 const heading=page.locator(".dashboard-heading"),stats=page.locator(".dashboard-summary"),list=page.locator(".dashboard-invitations");
 for(const width of [1365,1024,768,390,320]){
  await page.setViewportSize({width,height:900});
  await expect(heading).toBeVisible();await expect(stats.locator("article")).toHaveCount(3);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBe(true);
  const cta=await page.getByRole("button",{name:/Tạo thiệp mới/}).boundingBox(),metrics=await stats.boundingBox(),projects=await list.boundingBox();
  expect(cta!.height).toBeGreaterThanOrEqual(44);expect(metrics!.y).toBeGreaterThan(cta!.y);expect(projects!.y).toBeGreaterThan(metrics!.y);
  if(width>=1080){const nav=await page.locator(".workspace-nav").boundingBox();expect(nav!.x+nav!.width).toBeLessThanOrEqual(projects!.x)}
 }
 await page.getByRole("button",{name:"Menu",exact:true}).click();await expect(page.locator(".workspace-nav-links")).toBeVisible();await expect(page.getByRole("link",{name:"Hồ sơ & studio"})).toBeVisible();await page.getByRole("button",{name:"Thu gọn",exact:true}).click();
 await page.getByLabel("Tìm thiệp").fill("minh quan");await expect(page.locator(".dashboard-card")).toHaveCount(1);
 await page.getByLabel("Tìm thiệp").fill("khong co tên này");await expect(page.getByRole("heading",{name:"Không có thiệp phù hợp"})).toBeVisible();
 await page.getByRole("button",{name:"Xoá bộ lọc"}).click();
 await page.getByRole("link",{name:"Chỉnh thiệp",exact:true}).click();await expect(page.locator("[data-editor-ready=true]")).toBeVisible();
 await page.getByRole("button",{name:"Chọn vai trò"}).click();await page.getByRole("button",{name:/Quản trị/}).click();
 await expect(page.getByRole("heading",{name:"Cấu hình hệ thống"})).toBeVisible();
 await expect(page.locator(".workspace-nav .admin-nav-link")).toHaveCSS("color","rgb(255, 255, 255)");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(api).toEqual([]);
});
test("V42 Atelier filter clear and collection URL survive reload and Back",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(origin+"/templates?collection=atelier");
 await expect(page.locator(".template-product")).toHaveCount(18);
 await page.getByRole("button",{name:"Xoá bộ lọc"}).click();await expect(page.locator(".template-product")).toHaveCount(30);await expect(page).toHaveURL(/\/templates$/);
 await page.getByLabel("Bộ sưu tập").selectOption("classic");await expect(page).toHaveURL(/collection=classic/);await expect(page.locator(".template-product")).toHaveCount(12);
 await page.reload();await expect(page.getByLabel("Bộ sưu tập")).toHaveValue("classic");await expect(page.locator(".template-product")).toHaveCount(12);
 await page.getByLabel("Bộ sưu tập").selectOption("atelier");await expect(page.locator(".template-product")).toHaveCount(18);
 await page.goBack();await expect(page.getByLabel("Bộ sưu tập")).toHaveValue("classic");await expect(page.locator(".template-product")).toHaveCount(12);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("V42 guest opening waits for hydration and first enabled tap opens the card",async({page})=>{
 let unblock!:()=>void;const jsReady=new Promise<void>(resolve=>{unblock=resolve});
 await page.route("**/assets/*.js",async route=>{await jsReady;await route.continue()});
 try{
  await page.goto(origin+"/demo?template=oai-huong",{waitUntil:"commit"});
  const silent=page.getByRole("button",{name:"Mở thiệp không nhạc"});
  await expect(silent).toBeDisabled();
  await expect(page.getByText("Đang chuẩn bị thiệp…")).toBeVisible();
  unblock();await expect(silent).toBeEnabled();await silent.click();
  await expect(page.locator(".atelier-hero")).toBeVisible();
 }finally{unblock()}
});
