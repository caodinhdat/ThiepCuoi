import {test,expect} from "@playwright/test";
test("Reduced-motion Vietnamese demo and lightweight download on 360px",async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.goto("/demo?template=do-son");
 await expect(page.locator(".invitation")).toBeVisible();
 expect(await page.evaluate(()=>getComputedStyle(document.body).fontFamily)).toContain("Times New Roman");
 await expect(page.getByRole("link",{name:/Xem thông tin tiệc/})).toBeVisible();
 await page.getByRole("link",{name:/Xem thông tin tiệc/}).click();
 await expect(page.getByRole("heading",{name:"Thời gian và địa điểm"})).toBeVisible();
 await expect(page.locator(".guest-lite img,.guest-lite audio")).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const downloadPromise=page.waitForEvent("download");
 await page.getByRole("button",{name:/Tải ảnh/}).click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe("thong-tin-tiec-cuoi.png");
});

test("Vietnamese font and bundled original music load on local preview, play only on tap",async({page,request})=>{
 const font=await request.get("/fonts/LiberationSerif-Regular.ttf");expect(font.status()).toBe(200);expect(font.headers()["content-type"]).toContain("font/ttf");
 const track=await request.get("/music/binh-minh.mp3");expect(track.status()).toBe(200);expect(track.headers()["content-type"]).toContain("audio/mpeg");
 await page.goto("/demo?template=do-son");
 const audio=page.locator("audio");
 expect(await audio.evaluate((el:HTMLAudioElement)=>el.paused)).toBeTruthy();
 await page.getByRole("button",{name:"Bật nhạc",exact:true}).click();
 await expect.poll(()=>audio.evaluate((el:HTMLAudioElement)=>el.paused)).toBe(false);
 await page.getByRole("button",{name:"Tắt nhạc",exact:true}).click();
 await expect.poll(()=>audio.evaluate((el:HTMLAudioElement)=>el.paused)).toBe(true);
});
