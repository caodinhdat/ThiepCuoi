import {test,expect} from "@playwright/test";
import {initialDraft} from "../app/lib/lifecycle";
test("V22 mobile local cropping and explicit upload, safe QR remains full image",async({page,browser})=>{
 const origin="http://127.0.0.1:8173";
 await page.setViewportSize({width:360,height:800});await page.goto("/studio");
 await page.getByLabel("Mã truy cập").fill("a".repeat(43));await page.getByRole("button",{name:"Đăng nhập"}).click();await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 const response=await page.request.post("/api/studio/create",{data:{draft:initialDraft()},headers:{origin}});expect(response.status()).toBe(201);const {slug}=await response.json();
 await page.goto("/studio/"+slug+"/album");
 const file=page.getByLabel("Chọn ảnh tải lên");await expect(file).toBeDisabled();
 await page.getByLabel("Tôi có quyền sử dụng và chia sẻ ảnh này.").check();
 let requests=0;page.on("request",r=>{if(r.method()==="POST"&&r.url().endsWith("/media-upload"))requests++});
 await file.setInputFiles("tests/fixtures/synthetic.jpg");
 await expect(page.getByRole("img",{name:"Xem trước ảnh sau khi căn"})).toBeVisible();expect(requests).toBe(0);
 await page.getByRole("radio",{name:"Dọc 2:3 (bìa)"}).check();
 await page.getByRole("slider",{name:/Căn trái/}).focus();await page.keyboard.press("End");
 expect(await page.locator(".crop-stage canvas").evaluate((c:HTMLCanvasElement)=>c.width/c.height)).toBeCloseTo(2/3,1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole("button",{name:"Dùng ảnh này & tải lên"}).click();await expect(page.getByText(/Đã tải ảnh/)).toBeVisible();expect(requests).toBe(1);
 const photo=page.locator(".media-grid article").first();await expect(photo).toContainText("53 × 80");await photo.getByRole("button",{name:"Dùng làm ảnh bìa"}).click();await photo.getByRole("button",{name:"Đưa vào album"}).click();
 await file.setInputFiles("tests/fixtures/gift-qr-demo.jpg");await expect(page.getByRole("img",{name:"Xem trước ảnh sau khi căn"})).toBeVisible();await expect(page.getByRole("radio",{name:"Giữ nguyên / QR"})).toBeChecked();
 await page.getByRole("button",{name:"Dùng ảnh này & tải lên"}).click();await expect(page.locator(".media-grid article")).toHaveCount(2);
 await page.locator(".media-grid article").first().getByRole("button",{name:"Dùng làm QR mừng cưới"}).click();await expect(page.getByText(/Đọc được mã QR/)).toBeVisible();
 await page.getByRole("button",{name:"Lưu album vào thiệp"}).click();await expect(page.getByText(/Đã lưu album/)).toBeVisible();
 const url=await page.locator(".media-grid article").nth(1).locator("img").getAttribute("src"),qrUrl=await page.locator(".media-grid article").first().locator("img").getAttribute("src");expect(url).toBeTruthy();expect(qrUrl).toBeTruthy();
 // Before publication, anonymous guests cannot read the cropped album asset.
 const guest=await browser.newContext({baseURL:origin});
 try{
  expect((await guest.request.get(url!)).status()).toBe(404);
  await page.goto("/studio/"+slug+"/share");await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();await expect(page.getByText("Đã xuất bản bản nháp đã lưu.")).toBeVisible();
  expect((await guest.request.get(url!)).status()).toBe(200);expect((await guest.request.get(qrUrl!)).status()).toBe(404); // gift disabled
 }finally{await guest.close()}
});
