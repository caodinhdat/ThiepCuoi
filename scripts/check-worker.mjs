// Request-level integration against the compiled Worker entry, including real SSR and SQLite DDL.
import assert from "node:assert/strict";
import worker from "../build/server/index.js";
import {localBindings} from "./local-adapter.mjs";
const {env,code,sqlite}=localBindings({limit:false});
const origin="http://localhost:5173";
let cookie;
async function get(path){return worker.fetch(new Request(origin+path,{headers:cookie?{cookie}:{}}),env)}
async function post(path,body){return worker.fetch(new Request(origin+path,{method:"POST",headers:{origin,"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(body)}),env)}
try{
 const locked={PILOT_ENABLED:"0",READ_LIMIT:{limit:async()=>({success:true})}};
 assert.equal((await worker.fetch(new Request(origin+"/admin/config"),locked)).status,404);
 assert.equal((await worker.fetch(new Request(origin+"/pricing"),locked)).status,200);
 assert.equal((await worker.fetch(new Request(origin+"/api/admin/settings-save",{method:"POST",headers:{origin,"content-type":"application/json"},body:"{}"}),locked)).status,503);
 const login=await post("/api/auth/login",{code});assert.equal(login.status,200);cookie=login.headers.get("set-cookie").split(";")[0];
 const dashboard=await get("/studio");assert.equal(dashboard.status,200);assert.match(await dashboard.text(),/Thiệp của bạn/);
 const newInvite=await post("/api/studio/create",{});assert.equal(newInvite.status,201);const {slug}=await newInvite.json();
 const pretty="/i/cap-doi-hai-nha~"+slug;
 assert.equal((await worker.fetch(new Request(origin+pretty),locked)).status,503);
 assert.equal((await worker.fetch(new Request(origin+pretty),{...env,READ_LIMIT:{limit:async()=>({success:false})}})).status,429);
 let guest=await get("/i/"+slug);assert.equal(guest.status,404);assert.equal((await get(pretty)).status,404);
 let studio=await get("/studio/"+slug);assert.equal(studio.status,200);const editorHtml=await studio.text();assert.match(editorHtml,/Xuất bản thiệp/);assert.match(editorHtml,/Minh Quân/);
 const nonce=studio.headers.get("content-security-policy").match(/'nonce-([^']+)'/)[1];
 assert.ok(editorHtml.includes('nonce="'+nonce+'"'));assert.equal(studio.headers.get("cache-control"),"no-store");
 assert.equal((await post("/api/studio/"+slug+"/publish",{revision:1})).status,200);
 guest=await get("/i/"+slug);assert.equal(guest.status,200);const html=await guest.text();
 assert.match(html,/Minh Quân/);assert.match(html,/og:title/);assert.match(html,/Xác nhận tham dự/i);assert.ok(!html.includes(env.SESSION_SECRET));assert.ok(!html.includes(code));
 const alias=await get(pretty);assert.equal(alias.status,200);assert.equal(alias.headers.get("cache-control"),"no-store");assert.match(await alias.text(),/noindex/);
 const add=await post("/api/studio/"+slug+"/guest-add",{name:"Khách Giả Lập",group:""});assert.equal(add.status,201);const {id}=await add.json();
 const personal=await get(pretty+"/"+id);assert.equal(personal.status,200);const personalHtml=await personal.text();
 const ogTag=personalHtml.match(/<meta[^>]*property="og:url"[^>]*>/)?.[0];assert.ok(ogTag?.includes('content="'+origin+'/i/'+slug+'"'));
 assert.equal((await get("/i/"+slug+"?guest="+id)).status,200);
 for(const p of [pretty+"/"+id+"?guest="+id,pretty+"/"+id+"?guest=",pretty+"?guest="+id,"/i/"+slug+"/"+id,pretty+"/bad",pretty+"/"+"Z".repeat(22),"/i/"+slug+"?guest="+id+"&guest="+id])assert.equal((await get(p)).status,404);
 assert.equal((await post("/api/rsvp/"+slug,{name:"Khách Minh Hoạ",attendance:"yes",guests:2,wish:"Chúc mừng",requestId:crypto.randomUUID()})).status,200);
 const rsvp=await post("/api/studio/"+slug+"/responses",{});assert.equal((await rsvp.json()).total,1);
 const updated=JSON.parse(sqlite.prepare("SELECT draft_json FROM invitations WHERE slug=?").get(slug).draft_json);updated.wedding.groom="Đặng Anh";
 assert.equal((await post("/api/studio/"+slug+"/save",{revision:2,draft:updated})).status,200);
 const publicBefore=await (await get(pretty)).text();assert.ok(!publicBefore.includes("Đặng Anh"));
 assert.equal((await post("/api/studio/"+slug+"/publish",{revision:3})).status,200);
 assert.match(await (await get(pretty+"/"+id)).text(),/Đặng Anh/);
 assert.equal((await post("/api/studio/"+slug+"/unpublish",{revision:4})).status,200);assert.equal((await get("/i/"+slug)).status,404);assert.equal((await get(pretty+"/"+id)).status,404);
 cookie=undefined;assert.equal((await get("/studio/"+slug)).status,302);assert.equal((await post("/api/studio/"+slug+"/responses",{})).status,401);
 console.log("PASS compiled Worker: login, owner dashboard SSR, private draft, editor SSR, per-response CSP nonce, publish, public SEO metadata, RSVP, owner feedback, unpublish, auth guard.");
}finally{sqlite.close()}
await import("./check-memory-v19.mjs");
