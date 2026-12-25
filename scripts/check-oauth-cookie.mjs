// Isolated Chromium cookie semantics: two distinct LOCAL HTTPS origins, no Google/cloud request.
// A real HTTP redirect is needed; Playwright route.fulfill may not route subsequent requests in a redirect chain.
import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
import {createServer} from "node:https";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
const temp=mkdtempSync(join(tmpdir(),"hy-cookie-"));
const key=join(temp,"key.pem"),cert=join(temp,"cert.pem");
execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost","-addext","subjectAltName=DNS:localhost,IP:127.0.0.1","-keyout",key,"-out",cert],{stdio:"ignore"});
let callbackCookie="",landingCookie="",continuedCookie="",local="",provider="";
const app=createServer({key:readFileSync(key),cert:readFileSync(cert)},(req,res)=>{
 const url=new URL(req.url,"https://"+req.headers.host);
 res.setHeader("Content-Type","text/html; charset=utf-8");
 res.setHeader("Cache-Control","no-store");
 if(url.origin===provider){
  res.end('<a href="'+local+'/auth/google/callback">Approve login</a>');return;
 }
 if(url.origin!==local){res.statusCode=404;res.end("Unknown origin");return}
 if(url.pathname==="/auth/google/callback"){
  callbackCookie=req.headers.cookie??"";
  res.writeHead(303,{Location:local+"/studio?oauth=success","Set-Cookie":"__Host-hy=fixture; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800"});res.end();return;
 }
 if(url.pathname==="/studio"&&url.searchParams.has("oauth")){
  landingCookie=req.headers.cookie??"";
  res.end('<a href="/studio/continue">Continue to studio</a>');return;
 }
 if(url.pathname==="/studio/continue"){continuedCookie=req.headers.cookie??"";res.end("Done");return;}
 res.setHeader("Set-Cookie","__Host-hy_oauth=fixture; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600");
 res.end('<a href="'+provider+'">Open provider</a>');
});
let browser;
try{
 await new Promise((ok,reject)=>{app.once("error",reject);app.listen(0,"127.0.0.1",ok)});
 const port=app.address().port;
 local="https://localhost:"+port;provider="https://127.0.0.1:"+port;
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}),args:["--no-sandbox"]});
 const context=await browser.newContext({ignoreHTTPSErrors:true}),page=await context.newPage();
 // Reject any accidental outbound request from fixture; only loopback origins allowed.
 await page.route("**/*",route=>{try{const u=new URL(route.request().url());if(u.origin===local||u.origin===provider)return route.continue()}catch{}return route.abort()});
 await page.goto(local+"/studio");await page.getByRole("link",{name:"Open provider"}).click();
 await page.waitForURL(provider+"/");await page.getByRole("link",{name:"Approve login"}).click();
 await page.waitForURL(local+"/studio?oauth=success");assert.match(callbackCookie,/__Host-hy_oauth=fixture/);
 await page.getByRole("link",{name:"Continue to studio"}).click();await page.waitForURL(local+"/studio/continue");
 assert.match(continuedCookie,/__Host-hy=fixture/);
 const c=await context.cookies(local);assert.ok(c.some(x=>x.name==="__Host-hy"&&x.sameSite==="Strict"&&x.secure&&x.httpOnly));
 console.log("PASS Chromium: cross-site callback receives Lax state; Strict session accepted and sent on same-site continuation. Immediate redirect cookie present:",landingCookie.includes("__Host-hy=fixture"));
}finally{await browser?.close();await new Promise(ok=>app.close(ok));rmSync(temp,{recursive:true,force:true})}
