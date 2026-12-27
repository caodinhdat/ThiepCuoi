import {test,expect} from "@playwright/test";
type MotionLog={cls:string;text:string;duration:number;translate?:string};
test.setTimeout(60000);
test("V40 LED public designer, album, ratios, fullscreen and owner-scoped source",async({page,context})=>{
 const calls:string[]=[];context.on("request",r=>{if(/^\/(api|auth)\//.test(new URL(r.url()).pathname))calls.push(r.url())});
 await page.setViewportSize({width:390,height:844});await page.goto("/review-v40.html");await page.getByRole("link",{name:"Trình chiếu LED",exact:true}).first().click();
 await expect(page.getByRole("heading",{name:"Tạo màn hình cưới của hai bạn"})).toBeVisible();await page.getByRole("button",{name:/Hỷ Son/}).click();await page.getByLabel("Tỷ lệ màn hình").selectOption("9:16");await page.getByLabel("Chú rể",{exact:true}).fill("Nguyễn Đặng Quốc Khánh");await page.getByLabel("Cô dâu",{exact:true}).fill("Trần Thị Huyền My");
 await expect(page.locator(".stage-visual")).toHaveClass(/stage-red-silk/);await expect(page.locator(".stage-copy h2")).toContainText("Nguyễn Đặng Quốc Khánh");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByLabel("Kiểu trình chiếu").selectOption("album");await page.getByRole("button",{name:"Cảnh tiếp",exact:true}).click();await expect(page.locator(".stage-photo img")).toBeVisible();
 await page.getByRole("button",{name:"Phát thử trình chiếu"}).click();await expect(page.getByRole("button",{name:"Tạm dừng xem thử"})).toBeVisible();await page.getByRole("button",{name:"Tạm dừng xem thử"}).click();
 await page.getByLabel("Tỷ lệ màn hình").selectOption("21:9");await page.getByRole("button",{name:"Trình chiếu toàn màn hình"}).click();await expect(page.locator(".stage-presenting")).toBeVisible();await page.locator(".stage-present-controls").getByRole("button",{name:"Tạm dừng"}).click();await expect(page.locator(".stage-present-controls").getByRole("button",{name:"Tiếp tục"})).toBeVisible();await page.locator(".stage-present-controls").getByRole("button",{name:"Thoát"}).click();await expect(page.locator(".stage-presenting")).toHaveCount(0);
 await page.getByRole("button",{name:/Chủ thiệp dùng thử/}).click();const slug="D".repeat(22);await page.goto("/review-v40.html#/studio/"+slug+"/stage");await expect(page.getByLabel("Chú rể",{exact:true})).toHaveValue("Minh Quân");
 await page.getByRole("button",{name:/Chủ thiệp nâng cao/}).click();await page.goto("/review-v40.html#/studio/"+slug+"/stage");await expect(page.getByRole("heading",{name:"Không tìm thấy thiệp thử"})).toBeVisible();await page.goto("http://127.0.0.1:8174/trinh-chieu");await expect(page.getByRole("heading",{name:"Tạo màn hình cưới của hai bạn"})).toBeVisible();expect(calls).toEqual([]);
});
test("V40 default animation on real public demo; envelope, cover, scroll heading, replay, reduced motion",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:"no-preference"});
 await page.addInitScript(()=>{const l:MotionLog[]=[];(window as any).motionLogs=l;const prev=Element.prototype.animate;Element.prototype.animate=function(frames,options){if(Array.isArray(frames)&&typeof options==="object"&&options&&typeof options.duration==="number")l.push({cls:typeof this.className==="string"?this.className:"",text:(this.textContent??"").trim(),duration:options.duration,translate:frames[0]?.translate as string});return prev.call(this,frames,options)}});
 const logs=()=>page.evaluate(()=>(window as any).motionLogs as MotionLog[]);
 await page.goto("http://127.0.0.1:8174/demo?template=lua-son");
 await expect(page.getByRole("button",{name:"Tắt hiệu ứng chữ"})).toBeVisible();await expect.poll(async()=>(await logs()).some(x=>x.duration===1200&&x.translate==="0 28px")).toBe(true);
 await page.getByRole("button",{name:"Mở thiệp không nhạc"}).click();await page.locator(".couple-names").scrollIntoViewIfNeeded();
 await expect.poll(async()=>(await logs()).some(x=>x.cls==="couple-names"&&x.duration===1300&&x.translate==="0 28px")).toBe(true);
 await page.locator(".events-section h2").scrollIntoViewIfNeeded();await expect.poll(async()=>(await logs()).some(x=>x.text==="Hẹn gặp bạn"&&x.duration===1100&&x.translate==="0 28px")).toBe(true);
 const before=(await logs()).filter(x=>x.cls==="couple-names").length;await page.getByRole("button",{name:"Phát lại hiệu ứng"}).click();await expect.poll(async()=>(await logs()).filter(x=>x.cls==="couple-names").length).toBeGreaterThan(before);
 await page.emulateMedia({reducedMotion:"reduce"});await page.reload();await page.getByRole("button",{name:"Mở thiệp không nhạc"}).click();await page.locator(".events-section h2").scrollIntoViewIfNeeded();expect(await logs()).toEqual([]);
});
