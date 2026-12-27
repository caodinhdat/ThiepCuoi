import {test,expect,type Page} from "@playwright/test";
import {initialDraft} from "../app/lib/lifecycle";
test.setTimeout(90000);
type MotionLog={className:string;text:string;duration:number;delay:number;translate?:string;scale?:string;clipPath?:string};
async function capture(page:Page){
 await page.addInitScript(()=>{
  const logs:MotionLog[]=[];(window as unknown as {motionLogs:MotionLog[]}).motionLogs=logs;
  const original=Element.prototype.animate;
  Element.prototype.animate=function(frames,options){
   if(Array.isArray(frames)&&typeof options==="object"&&options&&typeof options.duration==="number"){
    logs.push({className:typeof this.className==="string"?this.className:"",text:(this.textContent??"").trim(),duration:options.duration,delay:options.delay??0,translate:frames[0]?.translate as string,scale:frames[0]?.scale as string,clipPath:frames[0]?.clipPath as string});
   }
   return original.call(this,frames,options);
  };
 });
}
const logs=(page:Page)=>page.evaluate(()=>(window as unknown as {motionLogs:MotionLog[]}).motionLogs??[]);
test("V33 animation pane, live entrance, independent text group, published snapshot and reduced motion",async({page,browser})=>{
 const origin="http://127.0.0.1:8173";
 await page.setViewportSize({width:390,height:844});await capture(page);
 await page.goto("/studio");await page.getByLabel("Mã truy cập").fill("a".repeat(43));await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 const created=await page.request.post("/api/studio/create",{data:{},headers:{origin}});expect(created.status()).toBe(201);
 const {slug}=await created.json();
 const invalid=initialDraft();(invalid.wedding.details as unknown as Record<string,unknown>).textMotion={"cover:title":{effect:"fade",duration:10000,delay:0}};
 expect((await page.request.post("/api/studio/"+slug+"/save",{headers:{origin},data:{draft:invalid,revision:1}})).status()).toBe(400);
 await page.goto("/studio/"+slug);
 await page.getByRole("button",{name:"Tuỳ chọn",exact:true}).click();
 await page.getByRole("radio",{name:"Lụa Ngà",exact:true}).check();
 await page.locator(".motion-editor summary").click();
 const area=page.locator(".motion-editor");
 await area.getByRole("button",{name:"Tắt toàn bộ hiệu ứng"}).click();
 await area.getByLabel("Hiệu ứng xuất hiện").selectOption("left");
 await area.getByLabel(/Thời lượng/).fill("1200");
 await area.getByLabel(/Độ trễ/).fill("300");
 await area.getByRole("button",{name:"Phát thử hiệu ứng"}).click();
 await expect.poll(async()=>(await logs(page)).some(x=>x.className==="motion-sample-title"&&x.duration===1200&&x.delay===300)).toBe(true);
 await area.getByLabel("Phần thiệp").selectOption("opening");
 await area.getByLabel("Hiệu ứng xuất hiện").selectOption("zoom");
 await area.getByLabel("Phần thiệp").selectOption("story");
 await area.getByRole("button",{name:"Nội dung chữ",exact:true}).click();
 await area.getByLabel("Hiệu ứng xuất hiện").selectOption("right");
 await expect(page.locator(".motion-count")).toHaveText("3 nhóm");
 const previewStart=(await logs(page)).length;
 await page.getByRole("button",{name:"Xem trước toàn màn hình",exact:true}).click();
 const preview=page.getByRole("dialog",{name:"Xem trước thiệp toàn màn hình"});
 await expect(preview.locator(".opening-stage")).toBeVisible();
 await expect.poll(async()=>(await logs(page)).slice(previewStart).some(x=>x.scale==="0.94"&&x.text.includes("Minh Quân"))).toBe(true);
 await preview.getByRole("button",{name:"Mở thiệp",exact:true}).click();
 await expect.poll(async()=>(await logs(page)).slice(previewStart).some(x=>x.className==="couple-names"&&x.duration===1200&&x.translate==="-12px 0")).toBe(true);
 await preview.getByRole("button",{name:"Đóng xem trước"}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
 const ctx=await browser.newContext({baseURL:origin,viewport:{width:390,height:844},reducedMotion:"no-preference"});
 const guest=await ctx.newPage();await capture(guest);
 try{
  await guest.goto("/i/"+slug);
  await expect.poll(async()=>(await logs(guest)).some(x=>x.scale==="0.94"&&x.text.includes("Minh Quân"))).toBe(true);
  await guest.getByRole("button",{name:"Mở thiệp",exact:true}).click();
  const cover=guest.locator("article.invitation .couple-names");
  await expect(cover).toBeVisible();await cover.scrollIntoViewIfNeeded();
  await expect.poll(async()=>(await logs(guest)).some(x=>x.className==="couple-names"&&x.translate==="-12px 0"&&x.duration===1200&&x.delay===300)).toBe(true);
  const story=guest.locator(".love-story-intro");await story.scrollIntoViewIfNeeded();
  await expect.poll(async()=>(await logs(guest)).some(x=>x.className==="love-story-intro"&&x.translate==="12px 0")).toBe(true);
  const before=(await logs(guest)).filter(x=>x.className==="love-story-intro").length;
  await cover.scrollIntoViewIfNeeded();await story.scrollIntoViewIfNeeded();
  expect((await logs(guest)).filter(x=>x.className==="love-story-intro")).toHaveLength(before);
  expect(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await guest.getByRole("button",{name:"Tắt hiệu ứng chữ"}).click();
  await expect(guest.getByRole("button",{name:"Bật lại hiệu ứng chữ"})).toBeVisible();
  expect(await guest.evaluate(()=>document.getAnimations().filter(a=>a instanceof Animation&&a.effect?.getTiming().duration===1200).length)).toBe(0);
  await guest.emulateMedia({reducedMotion:"reduce"});await guest.reload();
  await guest.getByRole("button",{name:"Mở thiệp",exact:true}).click();await story.scrollIntoViewIfNeeded();
  await expect(story).toBeVisible();expect(await logs(guest)).toEqual([]);
  await guest.goto("/i/"+slug+"?view=lite");
  await expect(guest.getByRole("button",{name:"Tắt hiệu ứng chữ"})).toHaveCount(0);expect(await logs(guest)).toEqual([]);
  // Draft change leaves the published version intact until republished.
  await area.getByLabel("Phần thiệp").selectOption("cover");
  await area.getByRole("button",{name:/Tiêu đề \/ tên cặp đôi/}).click();
  await area.getByLabel("Hiệu ứng xuất hiện").selectOption("fade");
  await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
  await guest.emulateMedia({reducedMotion:"no-preference"});await guest.goto("/i/"+slug);
  await guest.getByRole("button",{name:"Mở thiệp",exact:true}).click();await cover.scrollIntoViewIfNeeded();
  await expect.poll(async()=>(await logs(guest)).some(x=>x.className==="couple-names"&&x.translate==="-12px 0"&&x.duration===1200)).toBe(true);
  await page.getByRole("button",{name:"Xuất bản bản cập nhật",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
  await guest.emulateMedia({reducedMotion:"no-preference"});await guest.goto("/i/"+slug);
  await guest.getByRole("button",{name:"Mở thiệp",exact:true}).click();
  await cover.scrollIntoViewIfNeeded();
  await expect.poll(async()=>(await logs(guest)).some(x=>x.className==="couple-names"&&x.duration===1200&&x.delay===300&&!x.translate)).toBe(true);
 }finally{await ctx.close()}
});
