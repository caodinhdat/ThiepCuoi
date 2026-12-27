import {test,expect} from "@playwright/test";
import {atelierTemplates} from "../app/lib/atelier-templates";
test.setTimeout(120000);
const origin="http://127.0.0.1:8174";
test("V41 locked catalog has 30 cards and all 18 new sample pages render on mobile and desktop",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.setViewportSize({width:390,height:844});
 await page.goto(origin+"/templates");
 await expect(page.locator(".template-product")).toHaveCount(30);
 await page.getByLabel("Bộ sưu tập").selectOption("atelier");await expect(page.locator(".template-product")).toHaveCount(18);await page.getByLabel("Bộ sưu tập").selectOption("all");
 await page.getByRole("button",{name:"Sang trọng",exact:true}).click();await expect(page.getByRole("heading",{name:/Lam Ngọc/})).toBeVisible();
 await page.getByRole("button",{name:"Tất cả",exact:true}).click();await page.getByLabel("Tìm mẫu",{exact:true}).fill("may mong");await expect(page.locator(".template-product")).toHaveCount(1);
 await page.getByRole("link",{name:"Dùng mẫu này"}).click();await expect(page.locator(".atelier-may-mong.atelier-hero")).toBeVisible();
 await page.getByLabel("Chú rể",{exact:true}).fill("Nguyễn Đặng Quốc Khánh");await page.getByRole("button",{name:"Mẫu thiệp",exact:true}).click();
 await page.getByLabel("Tìm mẫu trong trình chỉnh sửa").fill("hy phuc");await page.getByRole("button",{name:/Hỷ Phúc/}).click();await expect(page.locator(".atelier-hero .couple-names")).toContainText("Nguyễn Đặng Quốc Khánh");await page.getByRole("button",{name:"Đặt lại dữ liệu demo"}).click();
 for(const width of [320,390,1365]){
  await page.setViewportSize({width,height:900});
  for(const item of atelierTemplates){
   const r=await page.goto(origin+"/demo?template="+item.id);expect(r?.status(),item.id).toBe(200);
   await page.getByRole("button",{name:"Mở thiệp không nhạc"}).click();
   const hero=page.locator(".atelier-hero");await expect(hero).toBeVisible();await expect(hero.locator(".couple-names")).toContainText("Minh Quân");
   await expect(hero.locator(".atelier-background")).toHaveAttribute("src","/art/atelier/"+item.id+".svg");
   await expect.poll(()=>hero.locator(".atelier-background").evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),item.id+" "+width).toBe(true);
  }
 }
});
test("V41 upgrades existing review policies without losing existing draft or hidden template",async({page})=>{
 await page.goto(origin+"/review-v41.html");await page.getByRole("button",{name:/Chủ thiệp dùng thử/}).click();
 // Simulate V40 store version with old 12 policies and a hidden known template.
 await page.evaluate(()=>{const k="hy-studio-review-v36-fictional",s=JSON.parse(localStorage.getItem(k)!);s.policies=s.policies.slice(0,12);s.policies[0].visible=false;localStorage.setItem(k,JSON.stringify(s));});await page.reload();
 await page.goto(origin+"/review-v41.html#/templates");await expect(page.locator(".template-product")).toHaveCount(29);
 await expect(page.getByRole("heading",{name:/Mây Mộng/})).toBeVisible();
 await page.goto(origin+"/review-v41.html#/studio");await expect(page.getByRole("heading",{name:"Minh Quân & Thanh Mai"})).toBeVisible();
});
test("V41 new template works with pilot D1, published snapshot and personal data unchanged when switching",async({page,browser})=>{
 const base="http://127.0.0.1:8173";
 await page.setViewportSize({width:390,height:844});await page.goto(base+"/studio?template=lam-ngoc");await page.getByLabel("Mã truy cập").fill("d".repeat(43));await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();await page.getByRole("button",{name:/Tạo thiệp mới/}).click();
 await expect(page.locator(".atelier-lam-ngoc.atelier-hero")).toBeVisible();await page.getByLabel("Chú rể",{exact:true}).fill("Nguyễn Đặng Quốc Khánh");await page.getByRole("button",{name:"Lưu bản nháp"}).click();await expect(page.getByText("Đã lưu bản nháp.",{exact:true})).toBeVisible();await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();await expect(page.getByText("Đã xuất bản nội dung đã lưu.")).toBeVisible();
 const href=await page.getByRole("link",{name:"Mở thiệp đã xuất bản"}).getAttribute("href");const guest=await browser.newPage({reducedMotion:"reduce"});
 try{
  await guest.goto(base+href);await guest.getByRole("button",{name:"Mở thiệp không nhạc"}).click();await expect(guest.locator(".atelier-lam-ngoc.atelier-hero .couple-names")).toContainText("Nguyễn Đặng Quốc Khánh");
  await page.getByRole("button",{name:"Mẫu thiệp",exact:true}).click();await page.getByLabel("Tìm mẫu trong trình chỉnh sửa").fill("bien hen");await page.getByRole("button",{name:/Biển Hẹn/}).click();await page.getByRole("button",{name:"Lưu bản nháp"}).click();await expect(page.getByText("Đã lưu bản nháp.",{exact:true})).toBeVisible();
  await guest.reload();await guest.getByRole("button",{name:"Mở thiệp không nhạc"}).click();await expect(guest.locator(".atelier-lam-ngoc.atelier-hero")).toBeVisible();
  await page.getByRole("button",{name:"Xuất bản bản cập nhật"}).click();await expect(page.getByText("Đã xuất bản nội dung đã lưu.")).toBeVisible();await guest.reload();await guest.getByRole("button",{name:"Mở thiệp không nhạc"}).click();await expect(guest.locator(".atelier-bien-hen.atelier-hero .couple-names")).toContainText("Nguyễn Đặng Quốc Khánh");
 }finally{await guest.close()}
});
