import {test,expect} from "@playwright/test";
test.setTimeout(90000);
test("V31 three premium compositions render at mobile and desktop, no overflow and real share art",async({page})=>{
 for(const width of [320,390,1024]){
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  for(const [id,layout] of [["bao-hy","editorial"],["buu-thiep","polaroid"],["chuyen-minh","mosaic"]]){
   await page.goto("/demo?template="+id);
   await page.getByRole("button",{name:"Mở thiệp không nhạc",exact:true}).click();
   const cover=page.locator(".premium-hero");
   await expect(cover).toBeVisible();
   await expect(cover.locator(".couple-names")).toContainText("Minh Quân");
   await expect(cover.locator("img")).toBeVisible();
   expect(await cover.locator("img").evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBeTruthy();
   await expect(page.locator(".gallery-section")).toHaveAttribute("data-album-layout",layout);
   await expect(page.getByRole("heading",{name:"Đôi lời từ chúng mình"})).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
   expect((await page.request.get("/art/share/"+id+".jpg")).status()).toBe(200);
  }
 }
});
test("V31 notes save and publish using long Vietnamese names without leaking unsaved changes",async({page})=>{
 const origin="http://127.0.0.1:8173";
 await page.setViewportSize({width:320,height:900});
 await page.goto("/studio");
 await page.getByLabel("Mã truy cập").fill("a".repeat(43));
 await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 const created=await page.request.post("/api/studio/create",{data:{},headers:{origin}});
 expect(created.status()).toBe(201);
 const {slug}=await created.json();
 await page.goto("/studio/"+slug);
 await page.getByLabel("Chú rể",{exact:true}).fill("Nguyễn Đặng Quốc Khánh");
 await page.getByLabel("Cô dâu",{exact:true}).fill("Trần Thị Huyền My");
 await page.getByLabel("Lời nhắn của chú rể").fill("Chúng mình cùng nhau đi qua những năm tháng dịu dàng.");
 await page.getByLabel("Lời cảm ơn cuối thiệp").fill("Cảm ơn mọi người đã đồng hành cùng hai đứa.");
 await page.getByRole("button",{name:"Mẫu thiệp",exact:true}).click();
 await page.getByRole("button",{name:/Báo Hỷ/}).click();
 await expect(page.locator(".premium-hero .couple-names")).toContainText("Nguyễn Đặng Quốc Khánh");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
 const published=await (await page.request.get("/i/"+slug)).text();
 expect(published).toContain("Chúng mình cùng nhau đi qua những năm tháng dịu dàng.");
 expect(published).toContain("/art/share/bao-hy.jpg");
 await page.getByRole("button",{name:"Cặp đôi",exact:true}).click();
 await page.getByLabel("Lời nhắn của chú rể").fill("Bản nháp chưa xuất bản.");
 await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 expect(await (await page.request.get("/i/"+slug)).text()).not.toContain("Bản nháp chưa xuất bản.");
});
