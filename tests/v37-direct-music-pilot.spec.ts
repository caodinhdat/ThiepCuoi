import {test,expect} from "@playwright/test";
import {readFileSync} from "node:fs";
import {initialDraft} from "../app/lib/lifecycle";
test.setTimeout(90000);
test("V37 direct licensed file: validate source, publish snapshot, explicit audio on opening, silent and lite",async({page,browser})=>{
 const origin="http://127.0.0.1:8173",url="https://audio.example.com/wedding/sample.mp3",data=readFileSync("public/music/binh-minh.mp3");
 await page.goto("/studio");
 await page.getByLabel("Mã truy cập").fill("d".repeat(43));await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 const created=await page.request.post("/api/studio/create",{data:{},headers:{origin}});expect(created.status()).toBe(201);
 const {slug}=await created.json();
 const bad=initialDraft();bad.wedding.details!.backgroundAudio={url,title:"Nhạc thử",authorized:false as true};
 expect((await page.request.post("/api/studio/"+slug+"/save",{data:{revision:1,draft:bad},headers:{origin}})).status()).toBe(400);
 const observed:string[]=[];
 // Every nonlocal request is intercepted. Play only the existing original fixture; never fetch commercial recordings.
 const mock=async(ctx:import("@playwright/test").BrowserContext)=>ctx.route(/^https:\/\//,async r=>{
  const request=r.request();observed.push(request.url());expect(request.url()).toBe(url);expect(request.headers()["referer"]).toBeUndefined();
  const range=request.headers()["range"],m=range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=m?Number(m[1]):0,end=m?.[2]?Math.min(Number(m[2]),data.length-1):data.length-1;
  await r.fulfill({status:m?206:200,headers:{"content-type":"audio/mpeg","access-control-allow-origin":"*","accept-ranges":"bytes",...(m?{"content-range":`bytes ${start}-${end}/${data.length}`}:{})},body:data.subarray(start,end+1)});
 });
 await mock(page.context());
 await page.goto("/studio/"+slug);
 await page.getByRole("button",{name:"Nhạc nền",exact:true}).click();
 const panel=page.getByRole("region",{name:"Gắn link phát nhạc nền"});
 await panel.getByLabel("URL tệp nhạc nền").fill("https://open.spotify.com/track/"+"Z".repeat(22));
 await panel.getByRole("button",{name:"Dùng làm nhạc nền"}).click();await expect(panel.getByRole("alert")).toContainText("link trang bài hát");
 await panel.getByLabel("URL tệp nhạc nền").fill(url);
 await panel.getByLabel("Tên nhạc nền").fill("Nhạc gốc kiểm thử");
 await panel.getByRole("checkbox").check();
 await panel.getByRole("button",{name:"Dùng làm nhạc nền"}).click();
 expect(observed).toEqual([]);
 await panel.getByRole("button",{name:"Nghe thử nhạc từ link"}).click();
 await expect(panel.getByRole("button",{name:"Dừng nhạc từ link"})).toBeVisible();
 await panel.getByRole("button",{name:"Dừng nhạc từ link"}).click();
 expect(observed.length).toBeGreaterThan(0);observed.length=0;
 await page.getByRole("button",{name:"Lưu bản nháp",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 await page.getByRole("button",{name:"Xuất bản thiệp",exact:true}).click();await expect(page.getByRole("status").filter({hasText:"Đã xuất bản"})).toBeVisible();
 const ctx=await browser.newContext({baseURL:origin,viewport:{width:390,height:844}});await mock(ctx);const guest=await ctx.newPage();
 try{
  await guest.goto("/i/"+slug);await expect(guest.getByRole("button",{name:"Mở thiệp & nghe nhạc"})).toBeVisible();
  const audio=guest.locator("audio");
  await expect(audio).not.toHaveAttribute("src",url);expect(observed).toEqual([]);
  await guest.getByRole("button",{name:"Mở thiệp không nhạc"}).click();await expect(guest.locator("article.invitation")).toBeVisible();expect(observed).toEqual([]);
  await guest.getByRole("button",{name:"Bật nhạc",exact:true}).click();await expect.poll(()=>audio.evaluate((el:HTMLAudioElement)=>el.paused)).toBe(false);
  await guest.getByRole("button",{name:"Tắt nhạc",exact:true}).click();await expect.poll(()=>audio.evaluate((el:HTMLAudioElement)=>el.paused)).toBe(true);
  await guest.reload();await guest.getByRole("button",{name:"Mở thiệp & nghe nhạc"}).click();await expect.poll(()=>audio.evaluate((el:HTMLAudioElement)=>el.paused)).toBe(false);
  await expect(guest.locator(".song-dedication")).toHaveCount(0);
  await guest.goto("/i/"+slug+"?view=lite");await expect(guest.locator("audio")).toHaveCount(0);
  expect((await (await guest.request.get("/i/"+slug+"?view=lite")).text())).not.toContain(url);
 }finally{await ctx.close()}
});
