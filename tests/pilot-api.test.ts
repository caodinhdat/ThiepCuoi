import { beforeEach,afterEach,describe,it,expect,vi } from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {handleApi} from "../app/server/api.server";
import {digest,makeSession,sessionOwner,ready,secured,verifyTurnstile,type PilotEnv,type Limiter} from "../app/server/security.server";
import {defaultPolicies} from "../app/lib/template-policy";
import {initialDraft,parseDraft,parseRsvp,previewGuestImport} from "../app/lib/lifecycle";
import {createInvite,mutateInvite,publicInvite,personalInvite,publicWishes,ownerInvite} from "../app/server/repository.server";

class TestDatabase {
 sql=new DatabaseSync(":memory:");
 count=0;
 constructor(){this.sql.exec(readFileSync(new URL("../migrations/0001_pilot.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0002_guest_planner.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0003_media_profile.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0004_personal_guest.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0005_google_oidc.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0006_wishbook.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0007_plan_interest.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0008_admin_access.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0009_template_settings.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0010_family_reviews.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0011_meal_planning_updates.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0012_memory_album.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0013_studio_portfolio.sql",import.meta.url),"utf8"));this.sql.exec(readFileSync(new URL("../migrations/0018_template_metadata.sql",import.meta.url),"utf8"))}
 prepare(sql:string){this.count++;const st=this.sql.prepare(sql);
  const wrapped=(args:unknown[])=>({first:async()=>st.get(...args as never[])??null,all:async()=>({results:st.all(...args as never[])}),run:async()=>({meta:{changes:Number(st.run(...args as never[]).changes)}})});
  return {bind:(...args:unknown[])=>wrapped(args),...wrapped([])}
 }
}
const codeA="a".repeat(43),codeB="b".repeat(43),idA="A".repeat(22),idB="B".repeat(22);
const allow=():Limiter=>({limit:async()=>({success:true})});
const deny=():Limiter=>({limit:async()=>({success:false})});
let db:TestDatabase, env:PilotEnv, cookieA:string,cookieB:string;
const origin="http://localhost:5173";
const request=(path:string,body:unknown={},cookie?:string,headers:Record<string,string>={},base=origin)=>new Request(base+path,{method:"POST",headers:{"Origin":base,"Content-Type":"application/json",...(cookie?{"Cookie":cookie}:{}),...headers},body:typeof body==="string"?body:JSON.stringify(body)});
const call=(path:string,body:unknown={},cookie?:string,headers:Record<string,string>={})=>handleApi(request(path,body,cookie,headers),env);
const rsvp=(overrides:Record<string,unknown>={})=>({name:"Khách Mời",attendance:"yes",guests:2,wish:"Trăm năm hạnh phúc",requestId:crypto.randomUUID(),website:"",...overrides});
async function create(cookie=cookieA){const r=await call("/api/studio/create",{},cookie);expect(r.status).toBe(201);return (await r.json() as {slug:string}).slug}
async function publish(slug:string,revision=1,cookie=cookieA){return call("/api/studio/"+slug+"/publish",{revision},cookie)}
beforeEach(async()=>{
 db=new TestDatabase();
 db.sql.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").run(idA,await digest(codeA));
 db.sql.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").run(idB,await digest(codeB));
 env={DB:db as unknown as D1Database,SESSION_SECRET:"fixture-secret-".repeat(4),PILOT_ENABLED:"1",LOCAL_PILOT:"1",READ_LIMIT:allow(),LOGIN_LIMIT:allow(),WRITE_LIMIT:allow(),RSVP_LIMIT:allow(),GLOBAL_WRITE_LIMIT:allow()};
 cookieA=(await makeSession(request("/"),env,idA)).split(";")[0];cookieB=(await makeSession(request("/"),env,idB)).split(";")[0];
});
afterEach(()=>db.sql.close());
describe("pilot lifecycle + real SQLite schema with D1-shaped adapter",()=>{
 it("V18 counts phone and online RSVP atomically, excludes declined and distinguishes uninvited/unmatched",async()=>{
  const slug=await create(),api="/api/studio/"+slug+"/";
  const add=async(name:string)=>{const res=await call(api+"guest-add",{name,group:"Private group"},cookieA);expect(res.status).toBe(201);return (await res.json() as {id:string}).id};
  const phone=await add("Phone guest"),online=await add("Online guest"),pending=await add("Pending guest"),uninvited=await add("Uninvited guest");
  await call(api+"guest-update",{id:pending,invited:true},cookieA);
  const body={id:phone,attendance:"yes",guests:3,children:1,confirmed:true};
  expect((await call(api+"guest-phone-rsvp",body)).status).toBe(401);
  expect((await call(api+"guest-phone-rsvp",body,cookieB)).status).toBe(404);
  expect((await call(api+"meal-plan",{},cookieB)).status).toBe(404);
  expect((await call(api+"guest-phone-rsvp",{...body,confirmed:false},cookieA)).status).toBe(400);
  expect((await call(api+"guest-phone-rsvp",{...body,children:4},cookieA)).status).toBe(400);
  expect((await call(api+"guest-phone-rsvp",body,cookieA,{Origin:"https://other.test"})).status).toBe(403);
  env.WRITE_LIMIT=deny();const n=db.count;expect((await call(api+"guest-phone-rsvp",body,cookieA)).status).toBe(429);expect(db.count).toBe(n);env.WRITE_LIMIT=allow();
  expect((await call(api+"guest-phone-rsvp",body,cookieA)).status).toBe(201);
  expect((await call(api+"guest-phone-rsvp",body,cookieA)).status).toBe(409);
  expect((await publish(slug)).status).toBe(200);
  expect((await personalInvite(env.DB!,slug,phone))?.responded).toBe(true);
  expect((await call("/api/rsvp/"+slug,rsvp({guestId:phone}))).status).toBe(409);
  expect((await call("/api/rsvp/"+slug,rsvp({guestId:online,attendance:"no",guests:0,children:0}))).status).toBe(200);
  expect((await call("/api/rsvp/"+slug,rsvp({guests:2,children:3}))).status).toBe(400);
  expect((await call("/api/rsvp/"+slug,rsvp({guests:2}))).status).toBe(200);
  const result=await call(api+"meal-plan",{},cookieA);expect(result.status).toBe(200);
  expect(await result.json()).toEqual({stats:{yes:2,no:1,headcount:5,knownAdults:2,knownChildren:1,unknownAges:2,unanswered:1,notInvited:1,unmatchedYes:1,phone:1}});
  const response=await (await call(api+"responses",{},cookieA)).json() as {responses:{source:string;children:number|null;requestId:string;revision:number}[]};
  const row=response.responses.find(r=>r.source==="phone")!;expect(row.children).toBe(1);
  expect((await call(api+"response-update",{requestId:row.requestId,revision:row.revision,attendance:"yes",guests:1,children:0},cookieA)).status).toBe(200);
  expect((await call(api+"response-update",{requestId:row.requestId,revision:row.revision,attendance:"no",guests:0},cookieA)).status).toBe(409);
  expect(await (await call(api+"meal-plan",{},cookieA)).json()).toMatchObject({stats:{headcount:3,knownAdults:1,knownChildren:0,unknownAges:2}});
  const stmt=db.sql.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at) VALUES (?,?,?,?,?,?,?)");
  for(let i=0;i<497;i++)stmt.run(slug,crypto.randomUUID(),"Fixture","no",0,"",i);
  expect((await call(api+"guest-phone-rsvp",{...body,id:uninvited},cookieA)).status).toBe(409);
  expect(db.sql.prepare("SELECT response_count FROM invitations WHERE slug=?").get(slug)?.response_count).toBe(500);
 });
 it("V18 ignores object key ordering when initial fixture is normalized on first save",async()=>{
  const slug=await create(),api="/api/studio/"+slug+"/",draft=initialDraft();
  expect((await publish(slug)).status).toBe(200);
  draft.wedding.story="Only story changed";
  expect((await call(api+"save",{revision:2,draft},cookieA)).status).toBe(200);
  expect((await publish(slug,3)).status).toBe(200);
  expect((await publicInvite(env.DB!,slug))?.scheduleChangedAt).toBeNull();
 });
 it("V18 records only published schedule change atomically and never leaks prior address or owner schedule to guest",async()=>{
  const slug=await create(),api="/api/studio/"+slug+"/",draft=initialDraft();
  draft.wedding.ceremonies[0].address="Địa chỉ cũ";
  expect((await call(api+"save",{revision:1,draft},cookieA)).status).toBe(200);
  expect((await publish(slug,2)).status).toBe(200);expect((await publicInvite(env.DB!,slug))?.scheduleChangedAt).toBeNull();
  draft.wedding.ceremonies[0].address="Địa chỉ mới";draft.wedding.ceremonies[0].time="10:30";
  expect((await call(api+"save",{revision:3,draft},cookieA)).status).toBe(200);
  expect((await publicInvite(env.DB!,slug))?.wedding.ceremonies[0].address).toBe("Địa chỉ cũ");expect((await publicInvite(env.DB!,slug))?.scheduleChangedAt).toBeNull();
  expect((await publish(slug,3)).status).toBe(409);
  expect((await publish(slug,4)).status).toBe(200);
  const current=await publicInvite(env.DB!,slug);expect(current?.scheduleChangedAt).toBeGreaterThan(0);expect(current?.wedding.ceremonies[0].address).toBe("Địa chỉ mới");expect(JSON.stringify(current)).not.toContain("Địa chỉ cũ");
  const owner=await ownerInvite(env.DB!,idA,slug);expect(owner?.scheduleChange?.before.ceremonies[0].address).toBe("Địa chỉ cũ");
  expect(await ownerInvite(env.DB!,idB,slug)).toBeNull();
  draft.wedding.story="Câu chuyện mới";expect((await call(api+"save",{revision:5,draft},cookieA)).status).toBe(200);expect((await publish(slug,6)).status).toBe(200);
  expect((await publicInvite(env.DB!,slug))?.scheduleChangedAt).toBe(current?.scheduleChangedAt);
  expect((await call(api+"unpublish",{revision:7},cookieA)).status).toBe(200);expect(await publicInvite(env.DB!,slug)).toBeNull();expect((await ownerInvite(env.DB!,idA,slug))?.scheduleChange).toBeNull();
  expect((await publish(slug,8)).status).toBe(200);expect((await publicInvite(env.DB!,slug))?.scheduleChangedAt).toBeNull();
 });

 it("admin controls template catalog without leaking or breaking existing invitations",async()=>{
  const adminId="C".repeat(22);db.sql.prepare("INSERT INTO creators(id,access_hash,role) VALUES (?,?,'admin')").run(adminId,"fixture-admin");
  const admin=(await makeSession(request("/"),env,adminId)).split(";")[0],update="/api/admin/template-save",createPath="/api/studio/create";
  const p=defaultPolicies().find(p=>p.id==="lua-son")!,draft={...initialDraft(),template:"lua-son" as const};
  const existing=await call(createPath,{draft},cookieA);expect(existing.status).toBe(201);const {slug}=await existing.json() as {slug:string};expect((await publish(slug)).status).toBe(200);
  expect((await call(update,{...p,tier:"paid"},cookieA)).status).toBe(403);expect((await call(update,{...p,tier:"paid",owner:idA},admin)).status).toBe(400);
  const n=db.count;env.WRITE_LIMIT=deny();expect((await call(update,{...p,tier:"paid"},admin)).status).toBe(429);expect(db.count).toBe(n);env.WRITE_LIMIT=allow();
  expect((await call(update,{...p,tier:"paid"},admin,{Origin:"https://other.test"})).status).toBe(403);
  expect((await call(update,{...p,tier:"paid"},admin)).status).toBe(200);expect((await call(update,{...p,visible:false},admin)).status).toBe(409);
  expect((await call(createPath,{draft},cookieA)).status).toBe(403);expect(await createInvite(env.DB!,idA,draft)).toBeNull();
  const other=await create();expect((await call("/api/studio/"+other+"/save",{revision:1,draft},cookieA)).status).toBe(403);expect(await mutateInvite(env.DB!,idA,other,1,"save",draft)).toBe(false);
  expect((await call("/api/admin/access-save",{id:idA,plan:"couple",days:30,revision:1},admin)).status).toBe(200);
  expect((await call(createPath,{draft},cookieA)).status).toBe(201);
  expect((await call("/api/studio/"+other+"/save",{revision:1,draft},cookieA)).status).toBe(200);
  expect((await call(update,{...p,tier:"paid",visible:false,revision:2},admin)).status).toBe(200);
  expect((await call(createPath,{draft},cookieA)).status).toBe(403);expect(await createInvite(env.DB!,idA,draft)).toBeNull();
  db.sql.prepare("UPDATE creators SET paid_until=0 WHERE id=?").run(idA);
  expect((await publicInvite(env.DB!,slug))?.template).toBe("lua-son");draft.wedding.groom="Đã cập nhật thiệp cũ";
  expect((await call("/api/studio/"+slug+"/save",{revision:2,draft},cookieA)).status).toBe(200);
  expect((await publish(slug,3)).status).toBe(200);expect((await publicInvite(env.DB!,slug))?.wedding.groom).toBe("Đã cập nhật thiệp cũ");
  expect((await call("/api/studio/"+slug+"/save",{revision:4,draft},cookieB)).status).toBe(404);
  for(const config of defaultPolicies().filter(x=>x.id!=="lua-son"&&x.id!=="do-son"))expect((await call(update,{...config,visible:false},admin)).status).toBe(200);
  const last=defaultPolicies().find(x=>x.id==="do-son")!;
  expect((await call(update,{...last,visible:false},admin)).status).toBe(409);expect((await call(update,{...last,tier:"paid"},admin)).status).toBe(409);
  expect(db.sql.prepare("SELECT COUNT(*) n FROM template_settings WHERE visible=1 AND tier='free'").get()?.n).toBe(1);
 });
 it("separates admin, free, paid and expired access; guards settings and exports",async()=>{
  const adminId="C".repeat(22);db.sql.prepare("INSERT INTO creators(id,access_hash,role) VALUES (?,?,'admin')").run(adminId,"fixture-admin");
  const admin=(await makeSession(request("/"),env,adminId)).split(";")[0],set="/api/admin/settings-save",grant="/api/admin/access-save";
  const config={couplePrice:199000,studioPrice:499000,acceptInterest:false,revision:1},paid={id:idA,plan:"couple",days:30,revision:1};
  expect((await call(set,config)).status).toBe(401);expect((await call(set,config,cookieA)).status).toBe(403);expect((await call(grant,paid,cookieA)).status).toBe(403);
  expect((await call(grant,{...paid,role:"admin"},admin)).status).toBe(400);
  expect((await call(grant,{...paid,id:adminId},admin)).status).toBe(409);
  expect((await call(set,config,admin,{Origin:"https://foreign.test"})).status).toBe(403);
  const n=db.count;env.WRITE_LIMIT=deny();expect((await call(set,config,admin)).status).toBe(429);expect(db.count).toBe(n);env.WRITE_LIMIT=allow();
  expect((await call(set,config,admin)).status).toBe(200);expect(db.sql.prepare("SELECT updated_by FROM product_settings WHERE id=1").get()).toMatchObject({updated_by:adminId});expect((await call(set,config,admin)).status).toBe(409);
  expect((await call("/api/studio/plan-save",{plan:"couple",quantity:1,revision:0},cookieA)).status).toBe(409);
  expect((await call(set,{...config,revision:2,acceptInterest:true},admin)).status).toBe(200);
  expect((await call("/api/studio/plan-save",{plan:"couple",quantity:1,revision:0},cookieA)).status).toBe(200);
  const slug=await create();await publish(slug);await call("/api/rsvp/"+slug,rsvp({name:"=1+1"}));const path="/api/studio/"+slug+"/response-export";
  expect((await call(path,{},cookieA)).status).toBe(403);expect((await call(path,{},cookieB)).status).toBe(404);expect((await call(path,{},admin)).status).toBe(404);
  expect((await call(grant,paid,admin)).status).toBe(200);expect(db.sql.prepare("SELECT access_updated_by FROM creators WHERE id=?").get(idA)).toMatchObject({access_updated_by:adminId});expect((await call(grant,paid,admin)).status).toBe(409);
  const exported=await call(path,{},cookieA);expect(exported.status).toBe(200);expect(await exported.json()).toMatchObject({rows:[{name:"=1+1",guests:2}]});
  expect((await call(set,{...config,revision:3},cookieA)).status).toBe(403);
  db.sql.prepare("UPDATE creators SET paid_until=0 WHERE id=?").run(idA);expect((await call(path,{},cookieA)).status).toBe(403);
  expect((await call(grant,{...paid,revision:2},admin)).status).toBe(200);
  expect((await call(grant,{...paid,plan:"free",days:0,revision:3},admin)).status).toBe(200);expect((await call(path,{},cookieA)).status).toBe(403);
  db.sql.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(adminId);expect((await call(set,{...config,revision:3},admin)).status).toBe(401);
 });
 it("saves a private plan interest, never charges or changes rights",async()=>{
  const get="/api/studio/plan-get",save="/api/studio/plan-save";
  expect((await call(save,{plan:"studio",quantity:6,revision:0})).status).toBe(401);
  const count=db.count;
  expect((await call(save,{plan:"studio",quantity:6,revision:0},cookieA,{Origin:"https://foreign.test"})).status).toBe(403);
  expect(db.count).toBe(count);
  env.WRITE_LIMIT=deny();expect((await call(save,{plan:"studio",quantity:6,revision:0},cookieA)).status).toBe(429);expect(db.count).toBe(count);env.WRITE_LIMIT=allow();
  expect((await call(save,"x".repeat(17000),cookieA)).status).toBe(413);expect(db.count).toBe(count);
  expect((await call(save,{plan:"studio",quantity:6,revision:0,paid:true},cookieA)).status).toBe(400);
  expect((await call(save,{plan:"studio",quantity:6,revision:1},cookieA)).status).toBe(409);
  const first=await call(save,{plan:"studio",quantity:6,revision:0},cookieA);expect(first.status).toBe(200);expect(await first.json()).toMatchObject({choice:{plan:"studio",quantity:6,revision:1}});
  expect((await (await call(get,{},cookieB)).json())).toEqual({choice:{plan:"free",quantity:1,revision:0,updatedAt:null}});
  expect((await call(save,{plan:"couple",quantity:1,revision:0},cookieA)).status).toBe(409);
  expect((await call(save,{plan:"couple",quantity:1,revision:1},cookieA)).status).toBe(200);
  expect((await (await call(get,{},cookieA)).json())).toMatchObject({choice:{plan:"couple",quantity:1,revision:2}});
  expect(db.sql.prepare("SELECT COUNT(*) n FROM creator_plan_interest").get()?.n).toBe(1);
  for(let i=0;i<20;i++)await create();
  expect((await call("/api/studio/create",{},cookieA)).status).toBe(409);
  db.sql.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(idA);
  expect((await call(save,{plan:"free",quantity:1,revision:2},cookieA)).status).toBe(401);
 });
 it("denies unauthenticated create, creates a private draft and keeps snapshots stable",async()=>{
  expect((await call("/api/studio/create")).status).toBe(401);
  const slug=await create();
  expect(await publicInvite(env.DB!,slug)).toBeNull();
  expect((await publish(slug)).status).toBe(200);
  expect((await publicInvite(env.DB!,slug))?.wedding.groom).toBe("Minh Quân");
  const draft=initialDraft();draft.wedding.groom="Nguyễn Đặng Quốc Khánh";draft.template="dong-co";
  expect((await call("/api/studio/"+slug+"/save",{draft,revision:2},cookieA)).status).toBe(200);
  expect((await publicInvite(env.DB!,slug))?.wedding.groom).toBe("Minh Quân");
  expect((await publish(slug,2)).status).toBe(409);
  expect((await publish(slug,3)).status).toBe(200);
  expect((await publicInvite(env.DB!,slug))?.wedding.groom).toBe(draft.wedding.groom);
  expect((await publicInvite(env.DB!,slug))?.template).toBe("dong-co");
  expect((await call("/api/studio/"+slug+"/unpublish",{revision:4},cookieA)).status).toBe(200);
  expect(await publicInvite(env.DB!,slug)).toBeNull();
 });
 it("rejects cross-tenant writes and response reads",async()=>{
  const slug=await create();
  for(const kind of ["save","publish","unpublish","responses","guest-list","guest-add","guest-import","guest-update","guest-remove"])expect((await call("/api/studio/"+slug+"/"+kind,{revision:1,draft:initialDraft()},cookieB)).status).toBe(404)
 });
 it("guest planner is private, validated, capped and not in a published snapshot",async()=>{
  const slug=await create();const prefix="/api/studio/"+slug+"/guest-";
  expect((await call(prefix+"add",{name:"",group:"x"},cookieA)).status).toBe(400);
  const a=await call(prefix+"add",{name:"Nguyễn Đặng Thị Huyền",group:"Bạn bè"},cookieA);expect(a.status).toBe(201);const {id}=await a.json() as {id:string};
  expect((await call(prefix+"update",{id,invited:true},cookieA)).status).toBe(200);
  const list=await (await call(prefix+"list",{},cookieA)).json() as {guests:{name:string;invited:boolean}[]};
  expect(list.guests[0]).toMatchObject({name:"Nguyễn Đặng Thị Huyền",invited:true});
  expect((await call(prefix+"list",{},cookieB)).status).toBe(404);
  await publish(slug);expect(JSON.stringify(await publicInvite(env.DB!,slug))).not.toContain("Nguyễn Đặng Thị Huyền");
  expect((await call(prefix+"remove",{id},cookieA)).status).toBe(200);
  expect((await (await call(prefix+"list",{},cookieA)).json())).toEqual({guests:[]});
 });
 it("imports atomically, refuses malformed, duplicate, cross tenant and over-cap batches",async()=>{
  const slug=await create(),prefix="/api/studio/"+slug+"/guest-";
  expect((await call(prefix+"import",{},undefined)).status).toBe(401);
  const initialCalls=db.count;
  expect((await call(prefix+"import","x".repeat(17000),cookieA)).status).toBe(413);expect(db.count).toBe(initialCalls);
  env.WRITE_LIMIT={limit:async({key})=>({success:!key.startsWith("owner:")})};
  expect((await call(prefix+"import",{},cookieA)).status).toBe(429);expect(db.count).toBe(initialCalls);
  env.WRITE_LIMIT=allow();
  const one={name:"Nguyễn Văn An",group:"Bạn bè"},two={name:"Trần Mai",group:"Gia đình"};
  const batch=(guests:unknown[],cookie=cookieA)=>call(prefix+"import",{guests},cookie);
  expect((await batch([one],cookieB)).status).toBe(404);
  expect((await batch([one,{name:"",group:""}])).status).toBe(400);
  expect((await batch([one,one])).status).toBe(400);
  expect((await batch(Array.from({length:41},(_,i)=>({name:String(i),group:""})))).status).toBe(400);
  expect((await batch([one,two])).status).toBe(201);
  expect((await batch([one,{name:"Không được nhập",group:""}])).status).toBe(409);
  expect(db.sql.prepare("SELECT COUNT(*) AS n FROM invitation_guests WHERE slug=?").get(slug)?.n).toBe(2);
  for(let i=0;i<197;i++)db.sql.prepare("INSERT INTO invitation_guests(slug,id,name,group_name,created_at) VALUES(?,?,?,?,?)").run(slug,"fixture-"+i,"Fixture "+i,"",i);
  expect((await batch([{name:"A",group:""},{name:"B",group:""}])).status).toBe(409);
  expect(db.sql.prepare("SELECT COUNT(*) AS n FROM invitation_guests WHERE slug=?").get(slug)?.n).toBe(199);
  expect((await batch([{name:"A",group:""}])).status).toBe(201);
  expect((await batch([{name:"B",group:""}])).status).toBe(409);
  expect(db.sql.prepare("SELECT COUNT(*) AS n FROM invitation_guests WHERE slug=?").get(slug)?.n).toBe(200);
  const preview=previewGuestImport('Tên khách,Nhóm\n"Nguyễn, An","Bạn bè"\nTrần Mai,Gia đình',[two]);expect(preview.guests).toEqual([{name:"Nguyễn, An",group:"Bạn bè"}]);expect(preview.errors).toHaveLength(1);
 });
 it("personal links are published and scoped, guest RSVP is authoritative and counted once, removal revokes",async()=>{
  const slug=await create(),other=await create(cookieB),prefix="/api/studio/"+slug+"/guest-";
  const {id}=await (await call(prefix+"add",{name:"Nguyễn Văn An",group:"Nhóm riêng"},cookieA)).json() as {id:string};
  expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/);
  expect(await personalInvite(env.DB!,slug,id)).toBeNull();
  expect((await call("/api/rsvp/"+slug,rsvp({guestId:id}))).status).toBe(404);
  await publish(slug);await publish(other,1,cookieB);
  const personal=await personalInvite(env.DB!,slug,id);expect(personal).toMatchObject({guestName:"Nguyễn Văn An",responded:false});expect(JSON.stringify(personal)).not.toContain("Nhóm riêng");
  expect(await personalInvite(env.DB!,other,id)).toBeNull();
  expect((await call("/api/rsvp/"+other,rsvp({guestId:id}))).status).toBe(404);
  const response=rsvp({guestId:id,name:"Fake guest",guests:3});
  expect((await call("/api/rsvp/"+slug,response)).status).toBe(200);
  expect((await call("/api/rsvp/"+slug,response)).status).toBe(200);
  expect((await call("/api/rsvp/"+slug,rsvp({guestId:id}))).status).toBe(409);
  expect((await call("/api/rsvp/"+slug,rsvp({guestId:"invalid"}))).status).toBe(400);
  expect((await personalInvite(env.DB!,slug,id))?.responded).toBe(true);
  const list=await (await call(prefix+"list",{},cookieA)).json();expect(list).toMatchObject({guests:[{id,name:"Nguyễn Văn An",attendance:"yes",rsvpGuests:3}]});
  const results=await (await call("/api/studio/"+slug+"/responses",{},cookieA)).json();expect(results).toMatchObject({responses:[{name:"Nguyễn Văn An",attendance:"yes",guests:3}],total:1});
  expect((await call("/api/rsvp/"+slug,rsvp())).status).toBe(200);
  expect((await call(prefix+"remove",{id},cookieA)).status).toBe(200);
  expect(await personalInvite(env.DB!,slug,id)).toBeNull();
  expect((await call("/api/rsvp/"+slug,response)).status).toBe(404);
  expect((await (await call("/api/studio/"+slug+"/responses",{},cookieA)).json()).total).toBe(2);
 });
 it("validates extended wedding options and rejects unsafe album URLs",async()=>{
  const d=initialDraft();d.wedding.details!.groomParents="Ông Nguyễn Văn Đặng";d.wedding.details!.showMaps=true;
  const clean=parseDraft(d);expect(clean?.wedding.details?.groomParents).toBe("Ông Nguyễn Văn Đặng");expect(clean?.wedding.details?.showMaps).toBe(true);
  expect(parseDraft({...d,wedding:{...d.wedding,details:{...d.wedding.details,album:["https://evil.invalid/"]}}})).toBeNull();
  expect(parseDraft({...d,wedding:{...d.wedding,details:{...d.wedding.details,showMaps:"true"}}})).toBeNull();
 });
 it("validates login, uses secure production cookie and detects tampering or disabled owner",async()=>{
  const bad=await call("/api/auth/login",{code:"q".repeat(43)});expect(bad.status).toBe(401);
  const ok=await call("/api/auth/login",{code:codeA});expect(ok.status).toBe(200);expect(ok.headers.get("Set-Cookie")).toContain("HttpOnly");expect(ok.headers.get("Set-Cookie")).toContain("SameSite=Strict");
  const prod=await makeSession(new Request("https://wedding.test"),{...env,LOCAL_PILOT:"0"},idA);expect(prod).toContain("__Host-hy=");expect(prod).toContain("; Secure");
  const tamper=cookieA.replace(idA,idB);expect(await sessionOwner(request("/",{},tamper),env)).toBeNull();
  db.sql.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(idA);
  expect((await call("/api/studio/create",{},cookieA)).status).toBe(401);
 });
 it("owner cap is enforced by SQL, not the UI",async()=>{
  for(let i=0;i<20;i++)await create();
  expect((await call("/api/studio/create",{},cookieA)).status).toBe(409);
  expect((await call("/api/studio/create",{},cookieB)).status).toBe(201);
 });
 it("accepts RSVP only on published enabled snapshots; retries do not duplicate, private responses only",async()=>{
  const slug=await create();const path="/api/rsvp/"+slug;
  expect((await call(path,rsvp())).status).toBe(409);
  await publish(slug);
  const r=rsvp();expect((await call(path,r)).status).toBe(200);expect((await call(path,r)).status).toBe(200);
  expect((await call(path,rsvp({guests:99}))).status).toBe(400);
  expect((await call(path,rsvp({website:"spam"}))).status).toBe(400);
  const result=await call("/api/studio/"+slug+"/responses",{},cookieA);expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({responses:[expect.objectContaining({name:r.name,wish:r.wish,guests:2,wishConsent:false,wishApproved:false})],total:1,summary:{yes:1,no:0,headcount:2},page:1,hasMore:false});
  const off=initialDraft();off.rsvpEnabled=false;
  await call("/api/studio/"+slug+"/save",{revision:2,draft:off},cookieA);await publish(slug,3);
  expect((await call(path,rsvp())).status).toBe(409);
  expect((await call("/api/studio/"+slug+"/responses",{},cookieB)).status).toBe(404)
 });
 it("wishbook requires fresh explicit consent plus moderation, private old wishes stay private, correction is owner-only and versioned",async()=>{
  const slug=await create(),other=await create(cookieB),api="/api/studio/"+slug+"/",submit="/api/rsvp/"+slug;
  await publish(slug);await publish(other,1,cookieB);
  const old=rsvp({name:"Private",wish:"Keep private"}),consent=rsvp({name:"Guest name",wish:"Public wish",wishConsent:true});
  expect((await call(submit,old)).status).toBe(200);expect((await call(submit,{...old,wishConsent:true})).status).toBe(200);expect((await call(submit,consent)).status).toBe(200);
  expect((await call(submit,rsvp({wishConsent:"true"}))).status).toBe(400);
  expect((await call(submit,rsvp({wish:" ",wishConsent:true}))).status).toBe(400);
  expect(await publicWishes(env.DB!,slug)).toEqual([]);
  const approve=(requestId:string,revision=1,approved=true,cookie=cookieA)=>call(api+"response-moderate",{requestId,revision,approved},cookie);
  expect((await approve(old.requestId)).status).toBe(409);
  expect((await approve(consent.requestId,1,true,cookieB)).status).toBe(404);
  expect((await approve(consent.requestId)).status).toBe(200);
  expect(await publicWishes(env.DB!,slug)).toEqual([{name:"Guest name",wish:"Public wish"}]);
  expect(await publicWishes(env.DB!,other)).toEqual([]);
  const edit=(revision:number,attendance:string,guests:number,cookie=cookieA)=>call(api+"response-update",{requestId:consent.requestId,revision,attendance,guests},cookie);
  expect((await edit(2,"no",0,cookieB)).status).toBe(404);
  expect((await edit(2,"no",1)).status).toBe(400);expect((await edit(1,"no",0)).status).toBe(409);expect((await edit(2,"no",0)).status).toBe(200);
  const page=await (await call(api+"responses",{},cookieA)).json();expect(page).toMatchObject({total:2,summary:{yes:1,no:1,headcount:2},responses:expect.arrayContaining([expect.objectContaining({requestId:consent.requestId,attendance:"no",guests:0,revision:3,originalAttendance:"yes",originalGuests:2,wishConsent:true,wishApproved:true,wish:"Public wish"})])});
  expect((await edit(3,"yes",5)).status).toBe(200);expect((await approve(consent.requestId,3,false)).status).toBe(409);
  expect((await approve(consent.requestId,4,false)).status).toBe(200);expect(await publicWishes(env.DB!,slug)).toEqual([]);
  expect((await approve(consent.requestId,5,true)).status).toBe(200);
  expect((await call(api+"unpublish",{revision:2},cookieA)).status).toBe(200);expect(await publicWishes(env.DB!,slug)).toEqual([]);
 });
 it("full RSVP totals and stable bounded pages beyond 100; wishbook exposes only latest 20",async()=>{
  const slug=await create();await publish(slug);
  const insert=db.sql.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at,wish_consent,wish_approved) VALUES(?,?,?,?,?,?,?,?,?)");
  for(let i=0;i<127;i++)insert.run(slug,crypto.randomUUID(),"Guest "+i,i%2?"yes":"no",i%2?3:0,"Wish "+i,i,1,1);
  const path="/api/studio/"+slug+"/responses",one=await (await call(path,{page:1},cookieA)).json() as {total:number;summary:unknown;responses:{name:string}[];hasMore:boolean};
  expect(one.total).toBe(127);expect(one.summary).toEqual({yes:63,no:64,headcount:189});expect(one.responses).toHaveLength(25);expect(one.responses[0].name).toBe("Guest 126");expect(one.hasMore).toBe(true);
  const six=await (await call(path,{page:6},cookieA)).json() as typeof one;expect(six.responses.map(r=>r.name)).toEqual(["Guest 1","Guest 0"]);expect(six.hasMore).toBe(false);expect(six.summary).toEqual(one.summary);
  expect((await call(path,{page:21},cookieA)).status).toBe(400);expect((await call(path,{page:1},cookieB)).status).toBe(404);
  const wishes=await publicWishes(env.DB!,slug);expect(wishes).toHaveLength(20);expect(wishes[0]).toEqual({name:"Guest 126",wish:"Wish 126"});expect(Object.keys(wishes[0]).sort()).toEqual(["name","wish"]);
 });
 it("caps guest submissions with a durable counter",async()=>{
  const slug=await create();await publish(slug);
  const stmt=db.sql.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at) VALUES (?,?,?,?,?,?,?)");
  for(let i=0;i<500;i++)stmt.run(slug,String(i),"Fixture","yes",1,"",i);
  expect((await call("/api/rsvp/"+slug,rsvp())).status).toBe(409);
  expect(db.sql.prepare("SELECT response_count FROM invitations WHERE slug=?").get(slug)?.response_count).toBe(500)
 });
 it("rejects malformed fields, keeps display data as text and validates real calendar dates",async()=>{
  const bad=initialDraft();bad.wedding.date="2027-02-30";
  expect(parseDraft(bad)).toBeNull();expect(parseRsvp(rsvp({attendance:"no",guests:2}))).toBeNull();
  const d=initialDraft();d.wedding.groom="'; DROP TABLE invitations; --";const slug=await create();
  expect((await call("/api/studio/"+slug+"/save",{draft:d,revision:1},cookieA)).status).toBe(200);
  await publish(slug,2);expect((await publicInvite(env.DB!,slug))?.wedding.groom).toBe(d.wedding.groom)
 });
});
describe("quota and input boundary",()=>{
 it("rejects cross-origin and oversized or unsupported bodies before D1",async()=>{
  const start=db.count;
  expect((await call("/api/studio/create",{},cookieA,{Origin:"https://evil.test"})).status).toBe(403);
  expect((await call("/api/auth/login","x".repeat(17_000))).status).toBe(413);
  expect((await call("/api/auth/login",{code:codeA},undefined,{"Content-Length":"999999"})).status).toBe(413);
  expect((await call("/api/auth/login","{")).status).toBe(400);
  expect((await call("/api/auth/login",{code:codeA},undefined,{"Content-Type":"text/plain"})).status).toBe(415);
  expect(db.count).toBe(start);
 });
 it("rate limit precedes database and returns Retry-After; missing binding fails closed",async()=>{
  const start=db.count;env.LOGIN_LIMIT=deny();
  const r=await call("/api/auth/login",{code:codeA});expect(r.status).toBe(429);expect(r.headers.get("Retry-After")).toBe("60");expect(db.count).toBe(start);
  env.LOGIN_LIMIT=allow();env.GLOBAL_WRITE_LIMIT=deny();expect((await call("/api/studio/create",{},cookieA)).status).toBe(429);expect(db.count).toBe(start);
  env.GLOBAL_WRITE_LIMIT=undefined;expect((await call("/api/studio/create",{},cookieA)).status).toBe(503);expect(db.count).toBe(start);
 });
 it("challenge failure causes no D1 call; remote local bypass impossible",async()=>{
  const prod={...env,LOCAL_PILOT:"1",ALLOWED_HOST:"wedding.test",TURNSTILE_SECRET:"fixture",TURNSTILE_SITEKEY:"fixture"};
  expect(ready(new Request("https://other.test"),prod)).toBe(false);
  const req=request("/api/rsvp/"+"a".repeat(22),rsvp(),undefined,{},"https://wedding.test");
  const n=db.count;expect((await handleApi(req,prod,async()=>false)).status).toBe(403);expect(db.count).toBe(n);
  const mock=vi.fn(async()=>Response.json({success:true,hostname:"wedding.test",action:"rsvp",cdata:"a".repeat(22)}));
  expect(await verifyTurnstile(req,prod,"fake","a".repeat(22),mock)).toBe(true);
  expect(await verifyTurnstile(req,prod,"fake","b".repeat(22),mock)).toBe(false);
  const failFetch=async()=>Response.json({success:false});expect(await verifyTurnstile(req,prod,"fake","a".repeat(22),failFetch)).toBe(false);
 });
 it("session and API responses are not cached, security policy uses nonce",()=>{
  const r=secured(Response.json({ok:true}),"fixtureNonce");
  expect(r.headers.get("Cache-Control")).toBe("no-store");expect(r.headers.get("X-Frame-Options")).toBe("DENY");
  expect(r.headers.get("Content-Security-Policy")).toContain("'nonce-fixtureNonce'");expect(r.headers.get("Content-Security-Policy")).not.toContain("'unsafe-eval'");
 });
});
