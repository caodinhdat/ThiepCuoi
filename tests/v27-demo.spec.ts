import {test,expect} from "@playwright/test";
test("Reduced-motion Vietnamese demo and lightweight download on 360px",async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.goto("/demo?template=do-son");
 await expect(page.locator(".invitation")).toBeVisible();
 expect(await page.evaluate(()=>getComputedStyle(document.body).fontFamily)).toContain("Times New Roman");
 await expect(page.getByRole("link",{name:/Xem thông tin tiệc/})).toBeVisible();
 await page.getByRole("link",{name:/Xem thông tin tiệc/}).click();
 await expect(page.getByRole("heading",{name:"Thời gian và địa điểm"})).toBeVisible();
 await expect(page.locator(".guest-lite img,.guest-lite audio")).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const downloadPromise=page.waitForEvent("download");
 await page.getByRole("button",{name:/Tải ảnh/}).click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe("thong-tin-tiec-cuoi.png");
});
