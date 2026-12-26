// Family feature request-level regression using compiled SSR Worker and local SQLite adapter.
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";
import worker from "../build/server/index.js";
import {localBindings} from "./local-adapter.mjs";
const {env,code,owner,sqlite}=localBindings({limit:false});
const origin="http://localhost:5173";
const get=(path,cookie,bindings=env)=>worker.fetch(new Request(origin+path,{headers:cookie?{cookie}:{}}),bindings);
const post=(path,body,cookie,headers={},bindings=env)=>worker.fetch(new Request(origin+path,{method:"POST",headers:{origin,"content-type":"application/json",...(cookie?{cookie}:{}),...headers},body:JSON.stringify(body)}),bindings);
const result=async(response,status)=>{assert.equal(response.status,status,await response.clone().text());return response.json()};
const login=async(code)=>{const r=await post("/api/auth/login",{code});assert.equal(r.status,200);return r.headers.get("set-cookie").split(";")[0]};
const note={names:"",greeting:"",schedule:"Đổi địa chỉ"};
try{
 const cookie=await login(code),secondCode=randomBytes(32).toString("base64url"),other=randomBytes(16).toString("base64url");
 sqlite.prepare("INSERT INTO creators(id,access_hash) VALUES(?,?)").run(other,createHash("sha256").update(secondCode).digest("hex"));const otherCookie=await login(secondCode);
 const create=async(c)=> (await result(await post("/api/studio/create",{},c),201)).slug;
 const slug=await create(cookie),alien=await create(otherCookie),third=await create(cookie);const base="/api/studio/"+slug+"/";
 assert.equal((await get("/studio/"+slug+"/family",otherCookie)).status,404);assert.equal((await get("/studio/"+slug+"/family")).status,302);assert.match(await(await get("/studio/"+slug+"/family",cookie)).text(),/Hai gia đình/);
 const source=JSON.parse(sqlite.prepare("SELECT draft_json FROM invitations WHERE slug=?").get(slug).draft_json);
 source.wedding.details.invitedSide="groom";source.wedding.details.gift={enabled:true,bank:"Test bank",accountName:"Secret Name",accountNumber:"1234567890",qrPhoto:null};source.wedding.ceremonies[0].address="Private hidden side address";
 await result(await post(base+"save",{draft:source,revision:1},cookie),200);
 const copied=(await result(await post(base+"family-copy",{side:"bride",revision:2},cookie),201)).slug;
 const copy=sqlite.prepare("SELECT draft_json,published_json,response_count FROM invitations WHERE slug=?").get(copied);assert.equal(copy.published_json,null);assert.equal(copy.response_count,0);assert.doesNotMatch(copy.draft_json,/1234567890|Secret Name/);assert.equal(JSON.parse(copy.draft_json).wedding.details.invitedSide,"bride");
 const pair={groomSlug:slug,brideSlug:copied};
 assert.equal((await post(base+"family-link",{groomSlug:slug,brideSlug:alien},cookie)).status,409);
 await result(await post(base+"family-link",pair,cookie),200);
 assert.deepEqual((await result(await post(base+"family-get",{},cookie),200)).pair,pair);
 assert.equal((await post(base+"family-link",{groomSlug:third,brideSlug:slug},cookie)).status,409);
 assert.equal((await post(base+"family-get",{},otherCookie)).status,404);
 assert.equal((await post(base+"review-issue",{side:"groom",revision:2},otherCookie)).status,404);
 const issue=async(side,revision=2)=>result(await post(base+"review-issue",{side,revision},cookie),201);
 const a=await issue("groom"),b=await issue("bride");assert.match(a.token,/^[A-Za-z0-9_-]{43}$/);assert.notEqual(a.token,b.token);
 assert.ok(!sqlite.prepare("SELECT token_hash FROM invitation_reviews WHERE slug=? LIMIT 1").get(slug).token_hash.includes(a.token));
 const review=await result(await post("/api/review/read",{token:a.token}),200);assert.equal(review.side,"groom");assert.equal(review.content.ceremonies.length,1);assert.equal(review.content.ceremonies[0].side,"Nhà trai");assert.doesNotMatch(JSON.stringify(review),/1234567890|Secret Name|Private hidden side|token_hash|response_count|guestId/);
 const generic=await get("/review#"+a.token);assert.equal(generic.status,200);assert.equal(generic.headers.get("cache-control"),"no-store");assert.equal(generic.headers.get("referrer-policy"),"no-referrer");assert.doesNotMatch(await generic.text(),new RegExp(a.token));
 assert.equal((await post("/api/review/read",{token:"Z".repeat(43)})).status,404);
 assert.equal((await post("/api/review/submit",{token:a.token,decision:"changes",notes:note},undefined,{origin:"https://bad.example"})).status,403);
 assert.equal((await post(base+"publish",{revision:2})).status,401);assert.equal((await get("/i/"+slug)).status,404);
 await result(await post("/api/review/submit",{token:a.token,decision:"changes",notes:note}),200);
 assert.equal((await post("/api/review/submit",{token:a.token,decision:"approve",notes:{...note,schedule:""}})).status,409);
 const summaries=await result(await post(base+"family-get",{},cookie),200);assert.equal(summaries.reviews.find(r=>r.side==="groom").notes.schedule,"Đổi địa chỉ");assert.doesNotMatch(JSON.stringify(summaries),new RegExp(a.token));
 sqlite.prepare("UPDATE invitation_reviews SET expires_at=? WHERE slug=? AND family_side='bride'").run(Date.now()-1,slug);
 assert.equal((await post("/api/review/read",{token:b.token})).status,404);const c=await issue("bride");await result(await post(base+"review-revoke",{side:"bride"},cookie),200);assert.equal((await post("/api/review/read",{token:c.token})).status,404);
 const d=await issue("groom");assert.equal((await post("/api/review/read",{token:a.token})).status,404);await result(await post(base+"publish",{revision:2},cookie),200);assert.equal((await post("/api/review/read",{token:d.token})).status,404);
 const published=await get("/i/"+slug);assert.equal(published.status,200);assert.doesNotMatch(await published.text(),/Private hidden side address/);
 // Combined V16–18: lite and OG share the guest-visible ceremony only; changing hidden side alone cannot trigger an update.
 const lite=await get("/i/"+slug+"?view=lite");assert.equal(lite.status,200);const liteHtml=await lite.text();assert.match(liteHtml,/Nhà trai/);assert.doesNotMatch(liteHtml,/Private hidden side address|1234567890|Secret Name/);
 assert.match(liteHtml,/og:image/);assert.match(liteHtml,new RegExp("og:url[^>]+"+slug));
 source.wedding.ceremonies[0].address="Private hidden side updated";
 await result(await post(base+"save",{draft:source,revision:3},cookie),200);await result(await post(base+"publish",{revision:4},cookie),200);
 const hiddenUpdate=await (await get("/i/"+slug+"?view=lite")).text();assert.doesNotMatch(hiddenUpdate,/Lịch cưới đã được cập nhật|Private hidden side updated/);assert.equal(sqlite.prepare("SELECT schedule_changed_at FROM invitations WHERE slug=?").get(slug).schedule_changed_at,null);
 source.wedding.details.invitedSide="bride";source.wedding.ceremonies[0].address="Newly public side address";
 await result(await post(base+"save",{draft:source,revision:5},cookie),200);await result(await post(base+"publish",{revision:6},cookie),200);
 const previous=sqlite.prepare("SELECT previous_schedule_json FROM invitations WHERE slug=?").get(slug).previous_schedule_json;
 assert.equal(JSON.parse(previous).scope,"groom");assert.equal(JSON.parse(previous).ceremonies.length,1);assert.doesNotMatch(previous,/Private hidden side updated|Private hidden side address/);
 const sharePage=await get("/studio/"+slug+"/share",cookie);assert.equal(sharePage.status,200);assert.doesNotMatch((await sharePage.text()).match(/<dl class="schedule-diffs">.*?<\/dl>/s)?.[0]??"",/Private hidden side updated/);


 await result(await post("/api/studio/"+copied+"/publish",{revision:1},cookie),200);await result(await post("/api/rsvp/"+slug,{name:"Khách A",attendance:"yes",guests:1,wish:"",requestId:crypto.randomUUID()}),200);assert.equal(sqlite.prepare("SELECT response_count FROM invitations WHERE slug=?").get(copied).response_count,0);
 await result(await post(base+"family-unlink",pair,cookie),200);assert.equal((await get("/i/"+slug)).status,200);assert.equal((await get("/i/"+copied)).status,200);
 const limited={...env,GLOBAL_WRITE_LIMIT:{limit:async()=>({success:false})}};assert.equal((await post("/api/review/read",{token:d.token},undefined,{},limited)).status,429);
 const locked={PILOT_ENABLED:"0",READ_LIMIT:{limit:async()=>({success:true})}};assert.equal((await get("/review",undefined,locked)).status,404);assert.equal((await post("/api/review/read",{token:d.token},undefined,{},locked)).status,503);
 console.log("PASS V17 compiled Worker: tenant-safe pairing, copy sanitization, side-specific guest privacy, review fragment shell, expiry and revocation, revision invalidation, replay/CSRF/rate gate and separate RSVP.");
}finally{sqlite.close()}
