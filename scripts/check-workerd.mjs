// Workerd + Miniflare local D1 and native rate-limit emulation; no network service, no cloud account.
import {Miniflare,convertV4MiniflareOptions} from "miniflare";
import {readFileSync,readdirSync} from "node:fs";
import {createHash,randomBytes} from "node:crypto";
import assert from "node:assert/strict";
const code=randomBytes(32).toString("base64url"),owner=randomBytes(16).toString("base64url");
const origin="http://localhost:5173";
const limits=(n,id)=>({namespace_id:String(id),simple:{limit:n,period:60}});
const mf=new Miniflare(convertV4MiniflareOptions({host:"127.0.0.1",port:0,name:"pilot-test",
 modules:["index.js",...readdirSync("build/server/assets").filter(n=>n.endsWith(".js")).map(n=>"assets/"+n)].map(path=>({type:"ESModule",path:"build/server/"+path})),modulesRoot:"build/server",compatibilityDate:"2026-12-17",
 bindings:{PILOT_ENABLED:"1",LOCAL_PILOT:"1",SESSION_SECRET:randomBytes(32).toString("base64url")},
 d1Databases:{DB:"thiepcuoi-integration"},
 ratelimits:{READ_LIMIT:limits(120,732101),LOGIN_LIMIT:limits(6,732102),WRITE_LIMIT:limits(20,732103),RSVP_LIMIT:limits(8,732104),GLOBAL_WRITE_LIMIT:limits(180,732105)}
}));
try{
 const db=await mf.getD1Database("DB");
 // SQL exec requires one complete statement per line; apply migration using D1 batch on parsed individual statements.
 const sql=readFileSync(new URL("../migrations/0001_pilot.sql",import.meta.url),"utf8");
 const prefix=sql.slice(0,sql.indexOf("CREATE TRIGGER"));
 const trigger=sql.slice(sql.indexOf("CREATE TRIGGER")).trim();
 await db.batch([...prefix.split(";").map(x=>x.trim()).filter(Boolean),trigger].map(statement=>db.prepare(statement)));
 const guestSql=readFileSync(new URL("../migrations/0002_guest_planner.sql",import.meta.url),"utf8");await db.batch(guestSql.split(";").map(x=>x.trim()).filter(Boolean).map(x=>db.prepare(x)));
 await db.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").bind(owner,createHash("sha256").update(code).digest("hex")).run();
 let cookie;
 const get=path=>mf.dispatchFetch(origin+path,{headers:cookie?{cookie}:{}});
 const post=(path,body)=>mf.dispatchFetch(origin+path,{method:"POST",headers:{origin,"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(body)});
 const login=await post("/api/auth/login",{code});assert.equal(login.status,200,await login.clone().text());cookie=login.headers.get("set-cookie").split(";")[0];
 const created=await post("/api/studio/create",{});assert.equal(created.status,201,await created.clone().text());const {slug}=await created.json();
 for(const path of ["/","/templates","/editor","/guide","/pricing"])assert.equal((await get(path)).status,200);
 const guestPrefix="/api/studio/"+slug+"/guest-";
 const added=await post(guestPrefix+"add",{name:"Đặng Thị Huyền",group:"Bạn bè"});assert.equal(added.status,201);const {id}=await added.json();
 assert.equal((await post(guestPrefix+"update",{id,invited:true})).status,200);
 assert.equal((await (await post(guestPrefix+"list",{})).json()).guests[0].invited,true);
 assert.equal((await get("/i/"+slug)).status,404);
 assert.equal((await post("/api/studio/"+slug+"/publish",{revision:1})).status,200);
 const guest=await get("/i/"+slug);assert.equal(guest.status,200);const guestHtml=await guest.text();assert.match(guestHtml,/og:title/);assert.ok(!guestHtml.includes("Đặng Thị Huyền"));
 const r={name:"Khách kiểm thử",attendance:"yes",guests:2,wish:"Chúc mừng",requestId:crypto.randomUUID()};
 assert.equal((await post("/api/rsvp/"+slug,r)).status,200);
 assert.equal((await post("/api/rsvp/"+slug,r)).status,200);
 assert.equal((await (await post("/api/studio/"+slug+"/responses",{})).json()).total,1);
 assert.equal((await post("/api/studio/"+slug+"/unpublish",{revision:2})).status,200);
 assert.equal((await get("/i/"+slug)).status,404);
 const attempts=[];for(let i=0;i<6;i++)attempts.push((await post("/api/auth/login",{code:"z".repeat(43)})).status);
 assert.ok(attempts.includes(429),"local native rate limit must reject repeated login");
 console.log("PASS Workerd + local D1 + rate binding emulation: catalog/routes, private guest planner, lifecycle, SSR, unique RSVP, unpublish, and local login 429.");
}finally{await mf.dispose()}
