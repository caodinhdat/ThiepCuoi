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
 bindings:{PILOT_ENABLED:"1",LOCAL_PILOT:"1",MEDIA_ENABLED:"1",SESSION_SECRET:randomBytes(32).toString("base64url")},
 d1Databases:{DB:"thiepcuoi-integration"},r2Buckets:{PHOTOS:"thiepcuoi-r2-test"},
 ratelimits:{READ_LIMIT:limits(120,732101),LOGIN_LIMIT:limits(6,732102),WRITE_LIMIT:limits(50,732103),RSVP_LIMIT:limits(8,732104),GLOBAL_WRITE_LIMIT:limits(180,732105),MEDIA_LIMIT:limits(6,732106),MEDIA_READ_LIMIT:limits(90,732107)}
}));
try{
 const db=await mf.getD1Database("DB");
 // SQL exec requires one complete statement per line; apply migration using D1 batch on parsed individual statements.
 const sql=readFileSync(new URL("../migrations/0001_pilot.sql",import.meta.url),"utf8");
 const prefix=sql.slice(0,sql.indexOf("CREATE TRIGGER"));
 const trigger=sql.slice(sql.indexOf("CREATE TRIGGER")).trim();
 await db.batch([...prefix.split(";").map(x=>x.trim()).filter(Boolean),trigger].map(statement=>db.prepare(statement)));
 const guestSql=readFileSync(new URL("../migrations/0002_guest_planner.sql",import.meta.url),"utf8");await db.batch(guestSql.split(";").map(x=>x.trim()).filter(Boolean).map(x=>db.prepare(x)));
 const mediaSql=readFileSync(new URL("../migrations/0003_media_profile.sql",import.meta.url),"utf8");const mediaPrefix=mediaSql.slice(0,mediaSql.indexOf("CREATE TRIGGER")),mediaTrigger=mediaSql.slice(mediaSql.indexOf("CREATE TRIGGER")).trim();await db.batch([...mediaPrefix.split(";").map(x=>x.trim()).filter(Boolean),mediaTrigger].map(x=>db.prepare(x)));
 const personalSql=readFileSync(new URL("../migrations/0004_personal_guest.sql",import.meta.url),"utf8").replace(/^--.*$/gm,"");await db.batch(personalSql.split(";").map(x=>x.trim()).filter(Boolean).map(x=>db.prepare(x)));
 const oauthSql=readFileSync(new URL("../migrations/0005_google_oidc.sql",import.meta.url),"utf8").replace(/^--.*$/gm,"");await db.batch(oauthSql.split(";").map(x=>x.trim()).filter(Boolean).map(x=>db.prepare(x)));
 await db.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").bind(owner,createHash("sha256").update(code).digest("hex")).run();
 let cookie;
 const get=path=>mf.dispatchFetch(origin+path,{headers:cookie?{cookie}:{}});
 const post=(path,body)=>mf.dispatchFetch(origin+path,{method:"POST",headers:{origin,"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(body)});
 assert.equal((await get("/auth/google/start")).status,404);assert.equal((await get("/auth/google/callback")).status,404);
 const login=await post("/api/auth/login",{code});assert.equal(login.status,200,await login.clone().text());cookie=login.headers.get("set-cookie").split(";")[0];
 const created=await post("/api/studio/create",{});assert.equal(created.status,201,await created.clone().text());const {slug}=await created.json();
 for(const path of ["/","/templates","/editor","/guide","/pricing","/studio/account","/studio/billing","/studio/albums","/studio/"+slug+"/album","/studio/"+slug+"/guests","/studio/"+slug+"/share"])assert.equal((await get(path)).status,200);
 const guestPrefix="/api/studio/"+slug+"/guest-";
 const added=await post(guestPrefix+"add",{name:"Đặng Thị Huyền",group:"Bạn bè"});assert.equal(added.status,201);const {id}=await added.json();
 const imported=await post(guestPrefix+"import",{guests:[{name:"Mai Anh",group:"Gia đình"},{name:"Minh An",group:"Gia đình"}]});assert.equal(imported.status,201,await imported.clone().text());assert.equal((await imported.json()).guests.length,2);
 assert.equal((await post(guestPrefix+"import",{guests:[{name:"Mai Anh",group:"Gia đình"},{name:"Không nhập",group:""}]})).status,409);
 assert.equal((await post(guestPrefix+"update",{id,invited:true})).status,200);
 assert.equal((await (await post(guestPrefix+"list",{})).json()).guests.find(g=>g.id===id).invited,true);
 assert.equal((await post("/api/studio/profile-save",{displayName:"Đặng Test",workspaceName:"Studio Minh Hoạ",workspaceType:"studio"})).status,200);
 assert.equal((await (await post("/api/studio/profile-get",{})).json()).profile.workspaceName,"Studio Minh Hoạ");
 const jpeg=readFileSync(new URL("../tests/fixtures/synthetic.jpg",import.meta.url));
 const upload=(path,buffer,headers={})=>mf.dispatchFetch(origin+path,{method:"POST",headers:{origin,"content-type":"image/jpeg",...(cookie?{cookie}:{}),...headers},body:buffer});
 const uploadPath="/api/studio/"+slug+"/media-upload";
 assert.equal((await upload(uploadPath,new Uint8Array(307201))).status,413);
 assert.equal((await upload(uploadPath,Buffer.from("<svg/>"))).status,400);
 const photo=await upload(uploadPath,jpeg);assert.equal(photo.status,201,await photo.clone().text());const asset=(await photo.json()).asset;
 const photoPath="/m/"+slug+"/"+asset.id;
 const originalCookie=cookie,codeB=randomBytes(32).toString("base64url"),ownerB=randomBytes(16).toString("base64url");
 await db.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").bind(ownerB,createHash("sha256").update(codeB).digest("hex")).run();
 const other=await post("/api/auth/login",{code:codeB});assert.equal(other.status,200);cookie=other.headers.get("set-cookie").split(";")[0];
 assert.equal((await get(photoPath)).status,404);assert.equal((await post("/api/studio/"+slug+"/media-list",{})).status,404);assert.equal((await upload(uploadPath,jpeg)).status,404);
 cookie=originalCookie;
 assert.equal((await get(photoPath)).status,200);
 const guestPhoto=()=>mf.dispatchFetch(origin+photoPath);
 assert.equal((await guestPhoto()).status,404);
 const list=await (await post("/api/studio/"+slug+"/media-list",{})).json();assert.equal(list.assets[0].id,asset.id);
 const draftRes=await mf.dispatchFetch(origin+"/studio/"+slug);assert.equal(draftRes.status,200);
 // Fetch a known initial record from D1, attach allowed ID, save through API.
 const row=await db.prepare("SELECT draft_json FROM invitations WHERE slug=?").bind(slug).first();
 const draft=JSON.parse(row.draft_json);draft.wedding.details.photos=["A".repeat(22)];
 assert.equal((await post("/api/studio/"+slug+"/save",{revision:1,draft})).status,409);
 draft.wedding.details.photos=[asset.id];
 assert.equal((await post("/api/studio/"+slug+"/save",{revision:1,draft})).status,200);
 assert.equal((await post("/api/studio/"+slug+"/media-remove",{id:asset.id})).status,409);
 assert.equal((await get("/i/"+slug)).status,404);assert.equal((await get("/i/"+slug+"?guest="+id)).status,404);
 assert.equal((await post("/api/studio/"+slug+"/publish",{revision:2})).status,200);
 const publicPhoto=await guestPhoto();assert.equal(publicPhoto.status,200);assert.equal(publicPhoto.headers.get("content-type"),"image/jpeg");assert.equal(publicPhoto.headers.get("cache-control"),"no-store");assert.deepEqual(Buffer.from(await publicPhoto.arrayBuffer()),jpeg);
 const guest=await get("/i/"+slug);assert.equal(guest.status,200);const guestHtml=await guest.text();assert.match(guestHtml,/og:title/);assert.ok(!guestHtml.includes("Đặng Thị Huyền"));assert.ok(guestHtml.includes(photoPath));
 const personalPath="/i/"+slug+"?guest="+id;
 const personal=await mf.dispatchFetch(origin+personalPath);assert.equal(personal.status,200);
 const personalHtml=await personal.text();assert.ok(personalHtml.includes("Đặng Thị Huyền"));assert.ok(!personalHtml.includes("Bạn bè"));assert.ok(!personalHtml.match(/<meta[^>]+Đặng Thị Huyền[^>]*>/));assert.equal(personal.headers.get("cache-control"),"no-store");
 assert.equal((await get("/i/"+slug+"?guest=invalid")).status,404);
 assert.equal((await get(personalPath+"&guest="+id)).status,404);
 const jpegB=readFileSync(new URL("../tests/fixtures/synthetic-b.jpg",import.meta.url));const uploadedB=await upload(uploadPath,jpegB);assert.equal(uploadedB.status,201,await uploadedB.clone().text());const assetB=(await uploadedB.json()).asset;
 const bpath="/m/"+slug+"/"+assetB.id,guestB=()=>mf.dispatchFetch(origin+bpath);
 draft.wedding.details.photos=[assetB.id];assert.equal((await post("/api/studio/"+slug+"/save",{revision:3,draft})).status,200);
 assert.equal((await guestPhoto()).status,200);assert.equal((await guestB()).status,404);assert.equal((await get(bpath)).status,200);
 assert.equal((await post("/api/studio/"+slug+"/media-remove",{id:asset.id})).status,409);
 assert.equal((await post("/api/studio/"+slug+"/publish",{revision:4})).status,200);
 assert.equal((await guestPhoto()).status,404);const bresponse=await guestB();assert.equal(bresponse.status,200);assert.deepEqual(Buffer.from(await bresponse.arrayBuffer()),jpegB);
 assert.equal((await post("/api/studio/"+slug+"/media-remove",{id:asset.id})).status,200);
 const r={name:"Khách kiểm thử",attendance:"yes",guests:2,wish:"Chúc mừng",requestId:crypto.randomUUID()};
 assert.equal((await post("/api/rsvp/"+slug,r)).status,200);
 assert.equal((await post("/api/rsvp/"+slug,r)).status,200);
 const personalRsvp={...r,guestId:id,requestId:crypto.randomUUID()};
 assert.equal((await post("/api/rsvp/"+slug,personalRsvp)).status,200);
 assert.equal((await post("/api/rsvp/"+slug,personalRsvp)).status,200);
 assert.equal((await post("/api/rsvp/"+slug,{...personalRsvp,requestId:crypto.randomUUID()})).status,409);
 const guestList=await (await post(guestPrefix+"list",{})).json();assert.equal(guestList.guests.find(g=>g.id===id).rsvpGuests,2);
 const responseList=await (await post("/api/studio/"+slug+"/responses",{})).json();assert.equal(responseList.total,2);assert.ok(responseList.responses.some(r=>r.name==="Đặng Thị Huyền"));
 assert.equal((await post(guestPrefix+"remove",{id})).status,200);
 assert.equal((await get(personalPath)).status,404);
 assert.equal((await post("/api/rsvp/"+slug,personalRsvp)).status,404);
 assert.equal((await post("/api/studio/"+slug+"/unpublish",{revision:5})).status,200);
 assert.equal((await get("/i/"+slug)).status,404);assert.equal((await guestPhoto()).status,404);assert.equal((await guestB()).status,404);
 draft.wedding.details.photos=[];assert.equal((await post("/api/studio/"+slug+"/save",{revision:6,draft})).status,200);
 assert.equal((await post("/api/studio/"+slug+"/media-remove",{id:assetB.id})).status,200);assert.equal((await get(bpath)).status,404);
 const budget=await db.prepare("SELECT attempts FROM media_daily WHERE owner_id=?").bind(owner).first();assert.equal(budget.attempts,2);
 await db.prepare("UPDATE media_daily SET attempts=20 WHERE owner_id=?").bind(owner).run();assert.equal((await upload(uploadPath,jpeg)).status,409);
 const attempts=[];for(let i=0;i<6;i++)attempts.push((await post("/api/auth/login",{code:"z".repeat(43)})).status);
 assert.ok(attempts.includes(429),"local native rate limit must reject repeated login");
 console.log("PASS Workerd + local D1 + rate binding emulation: catalog/routes, profile, local R2 upload, cross-owner denial, snapshot replace/share/revoke/delete and daily cap, private guest planner, atomic import, personal guest RSVP/revocation, lifecycle, SSR, unique RSVP, unpublish, and local login 429.");
}finally{await mf.dispose()}
