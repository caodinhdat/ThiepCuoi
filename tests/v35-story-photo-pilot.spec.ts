import {test,expect} from "@playwright/test";
import {readFileSync} from "node:fs";
test.setTimeout(90000);
test("V35 selects a real local pilot photo for a story, persists frame and hides it independently of album",async({page,browser})=>{
 const origin="http://127.0.0.1:8173";
 await page.setViewportSize({width:360,height:800});
 await page.goto("/studio");await page.getByLabel("Mã truy cập").fill("a".repeat(43));await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 const created=await page.request.post("/api/studio/create",{data:{},headers:{origin}});expect(created.status()).toBe(201);const {slug}=await created.json();
 const upload=await page.request.post("/api/studio/"+slug+"/media-upload",{headers:{origin,"content-type":"image/jpeg"},data:readFileSync("tests/fixtures/synthetic.jpg")});expect(upload.status()).toBe(201);const {asset}=await upload.json();const path="/m/"+slug+"/"+asset.id;
 await page.goto("/studio/"+slug);await expect(page.locator("[data-editor-ready]")).toHaveAttribute("data-editor-ready","true");
 const first=page.locator(".story-photo-picker").nth(0);await first.locator("summary").click();
 await first.getByLabel("Ảnh cho mốc 1").selectOption("uploaded:"+asset.id);
 await first.getByRole("button",{name:"Khung vòm"}).click();await first.getByLabel("Chú thích ảnh 1").fill("Chú thích kiểm thử V35");
 await expect(page.locator(".love-story-chapter").first().locator(".story-photo")).toHaveAttribute("data-story-frame","arch");
 await expect(page.locator(".love-story-chapter").first().locator("img")).toHaveAttribute("src",path);
 await page.getByRole("button",{name:"Tuỳ chọn",exact:true}).click();await page.getByRole("checkbox",{name:"Album ảnh",exact:true}).uncheck();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 const ctx=await browser.newContext({baseURL:origin,viewport:{width:360,height:800}}),guest=await ctx.newPage();
 try{
  expect((await ctx.request.get(path)).status()).toBe(404);
  await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  await guest.goto("/i/"+slug);const photo=guest.locator(".love-story-chapter .story-photo img");
  await photo.scrollIntoViewIfNeeded();await expect.poll(()=>photo.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  expect((await ctx.request.get(path)).status()).toBe(200);
  await expect(guest.locator(".gallery-section")).toHaveCount(0);
  expect(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await page.getByRole("checkbox",{name:"Câu chuyện tình yêu",exact:true}).uncheck();
  await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();expect((await ctx.request.get(path)).status()).toBe(200);
  await page.getByRole("button",{name:"Xuất bản bản cập nhật",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  expect((await ctx.request.get(path)).status()).toBe(404);
  const hidden=await (await ctx.request.get("/i/"+slug)).text();expect(hidden).not.toContain(asset.id);expect(hidden).not.toContain("Chú thích kiểm thử V35");
  expect((await page.request.post("/api/studio/"+slug+"/media-remove",{headers:{origin},data:{id:asset.id}})).status()).toBe(409);
 }finally{await ctx.close()}
});
