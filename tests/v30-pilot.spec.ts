import {test,expect} from "@playwright/test";
test.setTimeout(90000);

test("V30 gallery frame choices and movie navigation survive publication without changing old snapshot",async({page})=>{
  const origin="http://127.0.0.1:8173";
  await page.setViewportSize({width:360,height:800});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/studio");
  await page.getByLabel("Mã truy cập").fill("a".repeat(43));
  await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
  const created=await page.request.post("/api/studio/create",{data:{},headers:{origin}});
  expect(created.status()).toBe(201);
  const {slug}=await created.json();
  await page.goto("/studio/"+slug);
  await page.getByRole("button",{name:"Album",exact:true}).click();
  for(const [label,id] of [["Tạp chí","editorial"],["Ảnh lưu niệm","polaroid"],["Khung vòm","arch"],["Ghép ảnh nghệ thuật","mosaic"],["Điện ảnh","cinema"]]){
    await page.getByRole("radio",{name:label,exact:true}).check();
    await expect(page.locator(".gallery-section")).toHaveAttribute("data-album-layout",id);
    const grid=page.locator(".gallery-section [data-gallery-layout]");
    const columns=await grid.evaluate(e=>getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length);
    expect(columns).toBe(id==="mosaic"?6:id==="cinema"?1:2);
    if(id==="arch")expect(await grid.locator(".album-photo").first().evaluate(e=>getComputedStyle(e).borderTopLeftRadius)).not.toBe("0px");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
  const gallery=page.locator(".gallery-section");
  await expect(gallery.locator(".album-cinema-count")).toContainText("01 / 02");
  await gallery.getByRole("button",{name:"Ảnh album tiếp"}).click();
  await expect(gallery.locator(".album-cinema-count")).toContainText("02 / 02");
  await gallery.getByRole("button",{name:/Phóng to Ngôi nhà/}).click();
  await expect(page.getByRole("dialog",{name:"Xem ảnh cưới"})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog",{name:"Xem ảnh cưới"})).not.toBeVisible();
  await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
  await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  const published=await page.request.get("/i/"+slug);
  expect(published.status()).toBe(200);
  expect(await published.text()).toContain('data-album-layout="cinema"');
  await page.getByRole("radio",{name:"Khung vòm",exact:true}).check();
  await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
  expect(await (await page.request.get("/i/"+slug)).text()).toContain('data-album-layout="cinema"');
  await page.getByRole("button",{name:"Xuất bản bản cập nhật",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  expect(await (await page.request.get("/i/"+slug)).text()).toContain('data-album-layout="arch"');
});
