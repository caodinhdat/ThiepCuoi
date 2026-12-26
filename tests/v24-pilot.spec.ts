import {test,expect} from "@playwright/test";
// Multi-step regression; individual actions and network requests have bounded deadlines.
test.setTimeout(90000);
test("V24 mobile: archive, withdraw guest link, data file, restore draft, request and cancel account deletion",async({page,request})=>{
 page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(15000);
 await page.setViewportSize({width:360,height:800});
 const link=await test.step("Create and publish a fictional invitation",async()=>{
  await page.goto("/studio");await page.getByLabel("Mã truy cập").fill("a".repeat(43));await page.getByRole("button",{name:"Đăng nhập"}).click();await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
  await page.getByRole("button",{name:/Tạo thiệp mới/}).click();
  await page.getByLabel("Chú rể",{exact:true}).fill("V24 Kiểm thử");
  await page.getByRole("button",{name:"Lưu bản nháp"}).click();await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
  await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  const href=await page.getByRole("link",{name:"Mở thiệp đã xuất bản"}).getAttribute("href");expect(href).toMatch(/^\/i\//);return href!;
 });
 // The request fixture has its own cookie jar, unlike page.request. Probe the
 // anonymous SSR route without a second browser page or its background assets.
 const guest=()=>request.get(link,{timeout:10000});
 expect((await guest()).status()).toBe(200);
 await page.goto("/studio/data");await expect(page.getByRole("heading",{name:"Lưu trữ & dữ liệu"})).toBeVisible();
 const card=page.locator(".family-card").filter({hasText:"V24 Kiểm thử"});
 await test.step("Archive and deny anonymous access",async()=>{
  await card.getByRole("button",{name:"Lưu trữ",exact:true}).click();await page.getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(card.getByText("Đã lưu trữ",{exact:true})).toBeVisible();expect((await guest()).status()).toBe(404);
 });
 await test.step("Download owner text data",async()=>{
  await card.getByRole("button",{name:"Tải JSON văn bản"}).click();
  const [download]=await Promise.all([page.waitForEvent("download",{timeout:15000}),page.getByRole("button",{name:"Xác nhận",exact:true}).click()]);
  expect(download.suggestedFilename()).toBe("hy-studio-du-lieu-thiep.json");
 });
 await test.step("Restore as a draft, not public",async()=>{
  await card.getByRole("button",{name:"Khôi phục",exact:true}).click();await page.getByRole("button",{name:"Xác nhận",exact:true}).click();await expect(card.getByText("Bản nháp",{exact:true})).toBeVisible();
  expect((await guest()).status()).toBe(404);
 });
 await test.step("Request and cancel account deletion",async()=>{
  await page.getByRole("button",{name:"Gửi yêu cầu xóa tài khoản"}).click();await page.getByRole("button",{name:"Xác nhận",exact:true}).click();await expect(page.getByText("Đang chờ xác minh.",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"Hủy yêu cầu xóa"}).click();await page.getByRole("button",{name:"Xác nhận",exact:true}).click();await expect(page.getByText("Đã hủy yêu cầu xóa.",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 });
});
