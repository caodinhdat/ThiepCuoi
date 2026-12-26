import {test,expect,type Page} from "@playwright/test";
const base="http://127.0.0.1:8173";
async function login(page:Page,code:string){await page.goto("/studio");await page.getByLabel("Mã truy cập").fill(code);await page.getByRole("button",{name:"Đăng nhập"}).click();await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible()}
test("V21 mobile session security: cancel, revoke current, revoke all, independent admin audit",async({page,browser})=>{
 await page.setViewportSize({width:375,height:812});
 const second=await browser.newContext({baseURL:base,viewport:{width:375,height:812}}),third=await browser.newContext({baseURL:base}),operator=await browser.newContext({baseURL:base});
 try{
  const b=await second.newPage(),c=await third.newPage(),admin=await operator.newPage();
  await login(page,"a".repeat(43));await login(b,"a".repeat(43));await login(c,"a".repeat(43));await login(admin,"b".repeat(43));
  await page.goto("/studio/account");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await page.getByRole("button",{name:"Đăng xuất tất cả thiết bị"}).click();await expect(page.getByRole("group",{name:"Xác nhận đăng xuất tất cả thiết bị"})).toBeVisible();
  await page.getByRole("button",{name:"Hủy",exact:true}).click();await expect(page.getByRole("heading",{name:"Quản lý phiên đăng nhập"})).toBeVisible();
  await page.getByRole("button",{name:"Đăng xuất thiết bị này"}).click();await expect(page.getByLabel("Mã truy cập")).toBeVisible();
  await b.goto("/studio/account");await expect(b.getByRole("heading",{name:"Quản lý phiên đăng nhập"})).toBeVisible();
  await b.getByRole("button",{name:"Đăng xuất tất cả thiết bị"}).click();await b.getByRole("button",{name:"Xác nhận đăng xuất tất cả"}).click();await expect(b.getByLabel("Mã truy cập")).toBeVisible();
  await c.goto("/studio");await expect(c.getByLabel("Mã truy cập")).toBeVisible();
  await admin.goto("/admin/config");await expect(admin.getByRole("heading",{name:"Cấu hình hệ thống"})).toBeVisible();
  const row=admin.locator(".admin-account").filter({has:admin.getByRole("button",{name:"Lưu quyền gói"})});
  await row.getByLabel("Gói thử nghiệm").selectOption("couple");await row.getByRole("button",{name:"Lưu quyền gói"}).click();
  await expect(row.getByText("Nâng cao · quyền thử nghiệm")).toBeVisible();await admin.getByRole("button",{name:"Bảo mật & giới hạn"}).click();
  await expect(admin.getByRole("heading",{name:"Lịch sử cấp quyền thử nghiệm"})).toBeVisible();
  await expect(admin.locator(".audit-list li").first()).toContainText("Cặp đôi");
  await admin.getByRole("button",{name:"Tài khoản & quyền"}).click();await row.getByLabel("Gói thử nghiệm").selectOption("free");await row.getByRole("button",{name:"Lưu quyền gói"}).click();await expect(row.getByText("Dùng thử",{exact:true})).toBeVisible();
 }finally{await second.close();await third.close();await operator.close()}
});
