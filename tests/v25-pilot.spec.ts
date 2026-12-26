import {test,expect} from "@playwright/test";
test("V25 targeted collaboration on mobile keeps publishing with the owner",async({page,browser})=>{
 const origin="http://127.0.0.1:8173";
 await page.setViewportSize({width:360,height:800});
 await page.goto("/studio");await page.getByLabel("Mã truy cập").fill("a".repeat(43));await page.getByRole("button",{name:"Đăng nhập"}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();await page.getByRole("link",{name:"Cộng tác được mời"}).click();
 const memberId=await page.getByLabel("Mã tài khoản của bạn").inputValue();expect(memberId).toMatch(/^[A-Za-z0-9_-]{22}$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const ownerContext=await browser.newContext({baseURL:origin,viewport:{width:360,height:800}}),owner=await ownerContext.newPage();
 try{
  await owner.goto("/studio");await owner.getByLabel("Mã truy cập").fill("b".repeat(43));await owner.getByRole("button",{name:"Đăng nhập"}).click();
  await expect(owner.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
  const created=await owner.request.post("/api/studio/create",{data:{},headers:{origin}});expect(created.status()).toBe(201);const {slug}=await created.json();
  const published=await owner.request.post("/api/studio/"+slug+"/publish",{data:{revision:1},headers:{origin}});expect(published.status()).toBe(200);
  await owner.goto("/studio/"+slug+"/collaborators");
  await expect(owner.getByRole("heading",{name:"Cộng tác từng thiệp"})).toBeVisible();await owner.getByLabel("Mã tài khoản người nhận").fill(memberId);await owner.getByRole("button",{name:"Tạo mã mời cộng tác"}).click();
  const token=await owner.getByLabel("Mã mời riêng").inputValue();expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(await owner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await page.getByLabel("Mã mời cộng tác").fill(token);await page.getByRole("button",{name:"Nhận quyền cộng tác"}).click();
  const card=page.locator(".collab-projects .collab-card").filter({hasText:"Minh Quân"});await expect(card).toHaveCount(1);
  await card.getByLabel("Tên chú rể").fill("Đặng Văn Minh V25");await card.getByRole("button",{name:"Lưu tên và lời mời"}).click();
  await expect(page.locator(".collab-projects .collab-card").getByRole("heading",{name:"Đặng Văn Minh V25 & Thanh Mai"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  const guest=await owner.request.get("/i/"+slug);expect(guest.status()).toBe(200);expect(await guest.text()).not.toContain("Đặng Văn Minh V25");
  expect((await page.request.post("/api/studio/"+slug+"/publish",{data:{revision:3},headers:{origin}})).status()).toBe(404);
  await owner.reload();await expect(owner.getByText("Đang cộng tác",{exact:true})).toBeVisible();owner.once("dialog",d=>d.accept());await owner.getByRole("button",{name:"Thu hồi quyền"}).click();await expect(owner.getByText("Đã thu hồi quyền.",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Tải lại dự án"}).click();await expect(page.getByText("Bạn chưa có dự án cộng tác đang hoạt động.")).toBeVisible();
 }finally{await ownerContext.close()}
});
