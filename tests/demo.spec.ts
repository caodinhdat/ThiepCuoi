import {test,expect} from "@playwright/test";
test("editor updates couple and changes template using shared data",async({page})=>{
 await page.setViewportSize({width:1280,height:900});
 await page.goto("/editor");
 await expect(page.getByRole("heading",{name:"Ngày vui, dấu ấn của riêng bạn."})).toBeVisible();
 await page.getByLabel("Chú rể",{exact:true}).fill("An Khang");
 await expect(page.locator(".couple-names")).toContainText("An Khang");
 await page.getByRole("button",{name:"Mẫu thiệp",exact:true}).click();
 await page.getByRole("button",{name:/Trắng Mộc/}).click();
 await expect(page.locator(".invitation")).toHaveClass(/trang-moc/);
 await expect(page.locator(".couple-names")).toContainText("An Khang");
 await page.getByRole("button",{name:"Đặt lại dữ liệu demo"}).click();
 await expect(page.locator(".couple-names")).toContainText("Minh Quân");
});
test("standalone invitation has SSR metadata, two ceremonies and fits mobile",async({page,request})=>{
 const response=await request.get("/demo?template=ban-in");expect(response.ok()).toBeTruthy();
 const html=await response.text();expect(html).toContain("og:title");expect(html).toContain("Minh Quân");
 await page.setViewportSize({width:375,height:812});
 await page.goto("/demo?template=ban-in");
 await expect(page.locator(".invitation")).toHaveClass(/ban-in/);
 await expect(page.getByText("Nhà gái",{exact:true})).toBeVisible();
 await expect(page.getByText("Nhà trai",{exact:true})).toBeVisible();
 await expect(page.locator(".gallery-grid img")).toHaveCount(2);
 const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
 expect(fits).toBeTruthy();
});
