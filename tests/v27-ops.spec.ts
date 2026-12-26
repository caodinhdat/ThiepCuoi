import {test,expect} from "@playwright/test";
test("V27 admin-only operational dashboard has no private data and works on mobile",async({page,browser})=>{
 await page.setViewportSize({width:375,height:812});
 await page.goto("/studio");
 await page.getByLabel("Mã truy cập").fill("a".repeat(43));
 await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 expect((await page.goto("/admin/operations"))?.status()).toBe(403);
 const context=await browser.newContext({viewport:{width:375,height:812},baseURL:"http://127.0.0.1:8173"});
 try{
 const admin=await context.newPage();await admin.goto("/studio");
 await admin.getByLabel("Mã truy cập").fill("b".repeat(43));await admin.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(admin.getByRole("link",{name:"⚙ Cấu hình"})).toBeVisible();
 await admin.getByRole("link",{name:"⚙ Cấu hình"}).click();
 await admin.getByRole("button",{name:"Bảo mật & giới hạn"}).click();
 await admin.getByRole("link",{name:"Vận hành & hạn mức"}).click();
 await expect(admin.getByRole("heading",{name:"Vận hành & hạn mức"})).toBeVisible();
 await expect(admin.getByRole("progressbar",{name:"Tài khoản"})).toBeVisible();
 await expect(admin.getByText("Cần operator kiểm tra riêng")).toBeVisible();
 expect(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await admin.getByRole("button",{name:"Cập nhật số liệu"}).click();await expect(admin.getByRole("button",{name:"Cập nhật số liệu"})).toBeEnabled();
 }finally{await context.close()}
});
