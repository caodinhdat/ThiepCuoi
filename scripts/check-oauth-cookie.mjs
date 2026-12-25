// Chromium cookie semantics only: intercepted origins, no live Google/staging request.
// OAuth cross-site top-level callback sets Strict owner session; explicit same-site link sends it.
import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}),args:["--no-sandbox"]});
try{
 const context=await browser.newContext(),page=await context.newPage();
 const local="https://staging.example.test",provider="https://provider.example.invalid";let callbackCookie="",landingCookie="",continuedCookie="";
 await page.route("**/*",async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===provider){return route.fulfill({status:200,contentType:"text/html",body:'<a href="'+local+'/auth/google/callback">Approve login</a>'})}
  if(u.origin!==local)return route.abort();
  if(u.pathname==="/studio"&&u.searchParams.has("oauth")){
   landingCookie=(await req.allHeaders()).cookie??"";
   return route.fulfill({status:200,contentType:"text/html",body:'<a href="/studio/continue">Tiếp tục</a>'});
  }
  if(u.pathname==="/studio/continue"){
   continuedCookie=(await req.allHeaders()).cookie??"";
   return route.fulfill({status:200,body:"Done"});
  }
  if(u.pathname==="/auth/google/callback"){
   callbackCookie=(await req.allHeaders()).cookie??"";
   return route.fulfill({status:303,headers:{Location:local+"/studio?oauth=success","Set-Cookie":"__Host-hy=fixture; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800"}});
  }
  return route.fulfill({status:200,contentType:"text/html",headers:{"Set-Cookie":"__Host-hy_oauth=fixture; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600"},body:'<a href="'+provider+'">Open provider</a>'});
 });
 await page.goto(local+"/studio");await page.getByText("Open provider").click();await page.getByText("Approve login").click();
 assert.match(callbackCookie,/__Host-hy_oauth=fixture/);
 await page.getByText("Tiếp tục").click();assert.match(continuedCookie,/__Host-hy=fixture/);
 const c=await context.cookies(local);assert.ok(c.some(x=>x.name==="__Host-hy"&&x.sameSite==="Strict"&&x.secure&&x.httpOnly));
 console.log("PASS Chromium: cross-site callback receives Lax state; Strict session accepted and sent on same-site continuation. Immediate redirect cookie present:",landingCookie.includes("__Host-hy=fixture"));
}finally{await browser.close()}
