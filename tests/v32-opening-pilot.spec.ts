import {test,expect} from "@playwright/test";
test.setTimeout(90000);
test("V32 private preview name stays local; personalized published greeting, side date and both opening arts work",async({page,browser})=>{
 const origin="http://127.0.0.1:8173";
 await page.setViewportSize({width:360,height:800});
 await page.goto("/studio");await page.getByLabel("Mã truy cập").fill("a".repeat(43));await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 const created=await page.request.post("/api/studio/create",{data:{},headers:{origin}});expect(created.status()).toBe(201);
 const {slug}=await created.json();await page.goto("/studio/"+slug);
 await page.getByLabel("Chú rể",{exact:true}).fill("Nguyễn Đặng Quốc Khánh");
 await page.getByLabel("Cô dâu",{exact:true}).fill("Trần Thị Huyền My");
 await page.getByRole("button",{name:"Tuỳ chọn",exact:true}).click();
 await page.getByRole("radio",{name:"Lụa Ngà",exact:true}).check();
 const previewName="Khách chỉ xem thử";
 await page.getByLabel("Tên khách xem thử (không lưu)").fill(previewName);
 await page.getByRole("button",{name:"Thử mở phong bì",exact:true}).click();
 await expect(page.locator(".opening-stage")).toHaveAttribute("data-opening-art","ivory-folds");
 await expect(page.locator(".opening-guest")).toHaveText(previewName);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
 const published=await page.request.get("/i/"+slug);expect(await published.text()).not.toContain(previewName);
 const add=await page.request.post("/api/studio/"+slug+"/guest-add",{data:{name:"Bạn Minh Hoạ",group:"Bạn bè"},headers:{origin}});expect(add.status()).toBe(201);
 const guests=await (await page.request.post("/api/studio/"+slug+"/guest-list",{data:{},headers:{origin}})).json();
 const id=guests.guests.find((g:{name:string})=>g.name==="Bạn Minh Hoạ").id;
 const ctx=await browser.newContext({baseURL:origin});const guest=await ctx.newPage();
 try{
  await guest.setViewportSize({width:320,height:750});
  await guest.goto("/i/"+slug+"?guest="+id);
  await expect(guest.locator(".opening-stage")).toHaveAttribute("data-opening-art","ivory-folds");
  await expect(guest.locator(".opening-guest")).toHaveText("Bạn Minh Hoạ");
  expect(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await guest.getByRole("button",{name:"Mở thiệp",exact:true}).click();
  await expect(guest.locator(".opening-stage")).not.toBeVisible();
  expect(await guest.locator("audio").evaluate((el:HTMLAudioElement)=>el.paused)).toBeTruthy();
  // Save a different style; old public snapshot must retain the old opening until republish.
  await page.getByRole("radio",{name:"Nhánh Ô-liu",exact:true}).check();
  await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
  await guest.reload();await expect(guest.locator(".opening-stage")).toHaveAttribute("data-opening-art","ivory-folds");
  await page.getByRole("button",{name:"Xuất bản bản cập nhật",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  await guest.reload();await expect(guest.locator(".opening-stage")).toHaveAttribute("data-opening-art","olive-paper");
  await expect(guest.locator(".opening-guest")).toHaveText("Bạn Minh Hoạ");
 }finally{await ctx.close()}
});
