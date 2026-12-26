import {test,expect} from "@playwright/test";

test("V36 visible mobile hero cards, touch controls and readable admin navigation",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/");
 const covers=page.locator(".hero-art.v6-hero-art>a");
 await expect(covers).toHaveCount(3);
 for(const cover of await covers.all()){
  const box=await cover.boundingBox();
  expect(box?.width).toBeGreaterThan(60);
  expect(box?.height).toBeGreaterThan(100);
 }
 const noOverflow=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await noOverflow();
 await page.getByRole("link",{name:"Kho mẫu",exact:true}).first().click();
 await expect(page.locator(".template-product").first()).toBeVisible();
 await noOverflow();
 await expect.poll(async()=>await page.locator(".template-product .action-row>*").first().evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await page.goto("/studio");
 await page.getByLabel("Mã truy cập").fill("b".repeat(43));
 await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 await page.locator(".workspace-nav .admin-nav-link").click();
 await expect(page.getByRole("heading",{name:"Cấu hình hệ thống"})).toBeVisible();
 const adminLink=page.locator(".workspace-nav .admin-nav-link");
 await expect(adminLink).toHaveCSS("color","rgb(255, 255, 255)");
 await expect.poll(async()=>await adminLink.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await noOverflow();
 await page.goto("/demo?template=lua-son");
 await page.getByRole("button",{name:"Mở thiệp không nhạc",exact:true}).click();
 const radio=page.locator(".rsvp-form .rsvp-options label").first();
 await expect(radio).toBeVisible();
 await expect.poll(async()=>await radio.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await noOverflow();
});
