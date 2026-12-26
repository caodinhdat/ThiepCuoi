import {beforeEach,afterEach,it,expect,describe} from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {handleApi} from "../app/server/api.server";
import {makeSession,type PilotEnv,type Limiter} from "../app/server/security.server";
import {initialDraft} from "../app/lib/lifecycle";
import {parseCollaborationIssue,parseCollaborationEdit,parseCollaborationClaim,COLLAB_MEMBER_MAX} from "../app/lib/studio-collaboration";
const a="A".repeat(22),b="B".repeat(22),c="C".repeat(22),d="D".repeat(22),origin="http://localhost:5173";
const allow=():Limiter=>({limit:async()=>({success:true})});
let sql:DatabaseSync,env:PilotEnv,db:D1Database,ownerCookie:string,memberCookie:string,wrongCookie:string,adminCookie:string,queries:number;
const request=(path:string,body:unknown={},cookie?:string,headers:Record<string,string>={})=>new Request(origin+path,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{}),...headers},body:typeof body==="string"?body:JSON.stringify(body)});
const call=(path:string,body:unknown={},cookie?:string,headers:Record<string,string>={})=>handleApi(request(path,body,cookie,headers),env);
const route=(slug:string,kind:string)=>"/api/collaboration/"+slug+"/"+kind;
const plan=(id:string,paidUntil=Date.now()+60000)=>sql.prepare("UPDATE creators SET paid_plan='studio',paid_until=? WHERE id=?").run(paidUntil,id);
const create=async(cookie=ownerCookie)=>{
 const draft=initialDraft();draft.wedding.story="Chuyện riêng không công khai";draft.wedding.details!.contactPhone="0901234567";draft.wedding.details!.contactEnabled=true;
 const r=await call("/api/studio/create",{draft},cookie);expect(r.status).toBe(201);return (await r.json() as {slug:string}).slug;
};
const issue=async(slug:string,role="editor",revision=0,memberId=b,cookie=ownerCookie)=>{
 const r=await call(route(slug,"issue"),{memberId,role,revision},cookie);expect(r.status).toBe(201);
 return await r.json() as {token:string;grant:{revision:number}};
};
const accept=(token:string,cookie=memberCookie)=>call("/api/collaboration/accept",{token},cookie);
const list=async(cookie=memberCookie)=>{
 const result=await call("/api/collaboration/list",{},cookie);expect(result.status).toBe(200);
 return await result.json() as {projects:{slug:string;role:string;grantRevision:number;draftRevision:number;groom:string;bride:string;greeting:string}[]};
};
beforeEach(async()=>{
 sql=new DatabaseSync(":memory:");sql.exec("PRAGMA foreign_keys=ON");
 for(const file of readdirSync(new URL("../migrations/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(new URL("../migrations/"+file,import.meta.url),"utf8"));
 queries=0;
 db={prepare(query:string){queries++;const statement=sql.prepare(query);const bind=(...args:unknown[])=>({first:async()=>statement.get(...args as never[])??null,all:async()=>({results:statement.all(...args as never[])}),run:async()=>({meta:{changes:Number(statement.run(...args as never[]).changes)}})});return {bind,...bind()}}} as unknown as D1Database;
 for(const [id,role] of [[a,"user"],[b,"user"],[c,"user"],[d,"admin"]])sql.prepare("INSERT INTO creators(id,access_hash,role) VALUES (?,?,?)").run(id,"fixture-"+id,role);
 env={DB:db,SESSION_SECRET:"synthetic-fixture-secret-".repeat(3),PILOT_ENABLED:"1",LOCAL_PILOT:"1",READ_LIMIT:allow(),LOGIN_LIMIT:allow(),WRITE_LIMIT:allow(),RSVP_LIMIT:allow(),GLOBAL_WRITE_LIMIT:allow()};
 const cookie=async(id:string)=>(await makeSession(request("/"),env,id)).split(";")[0];
 ownerCookie=await cookie(a);memberCookie=await cookie(b);wrongCookie=await cookie(c);adminCookie=await cookie(d);
});
afterEach(()=>sql.close());
describe("Studio collaboration",()=>{
 it("validates role, target, revision, fields and exactly one token",()=>{
  const valid={memberId:b,role:"editor",revision:0};
  expect(parseCollaborationIssue(valid)).toEqual(valid);expect(parseCollaborationIssue({...valid,role:"admin"})).toBeNull();expect(parseCollaborationIssue({...valid,owner:a})).toBeNull();expect(parseCollaborationIssue({...valid,revision:-1})).toBeNull();
  const edit={groom:" An ",bride:"Hoa",greeting:"Mời đến!",grantRevision:2,draftRevision:1};
  expect(parseCollaborationEdit(edit)?.groom).toBe("An");
  for(const invalid of [{...edit,bride:" "},{...edit,gift:{enabled:true}},{...edit,greeting:"x".repeat(301)},{...edit,groom:"\u202eAn"},{...edit,draftRevision:0}])expect(parseCollaborationEdit(invalid)).toBeNull();
  expect(parseCollaborationClaim({token:b.repeat(2)})).toBeNull();
  expect(parseCollaborationClaim({token:"a".repeat(43),memberId:b})).toBeNull();
 });
 it("targets exact authenticated creator, requires active Studio, rejects replay, wrong tenant and logs no raw token",async()=>{
  const slug=await create(),path=route(slug,"issue"),data={memberId:b,role:"editor",revision:0};
  expect((await call(path,data)).status).toBe(401);
  expect((await call(path,data,ownerCookie)).status).toBe(403);
  plan(a);plan(c);
  expect((await call(path,data,wrongCookie)).status).toBe(404);
  expect((await call(path,data,adminCookie)).status).toBe(404);
  expect((await call(path,{...data,memberId:a},ownerCookie)).status).toBe(400);
  expect((await call(path,{...data,memberId:"X".repeat(22)},ownerCookie)).status).toBe(409);
  const q=queries;
  expect((await call(path,data,ownerCookie,{Origin:"https://other.invalid"})).status).toBe(403);
  env.WRITE_LIMIT={limit:async()=>({success:false})};expect((await call(path,data,ownerCookie)).status).toBe(429);env.WRITE_LIMIT=allow();
  expect(queries).toBe(q);
  expect((await call(path,"x".repeat(17000),ownerCookie)).status).toBe(413);
  const {token,grant}=await issue(slug);
  expect(grant.revision).toBe(1);
  const stored=sql.prepare("SELECT * FROM invitation_collaborations").get();
  expect(stored?.token_hash).toMatch(/^[a-f0-9]{64}$/);expect(JSON.stringify(stored)).not.toContain(token);
  expect((await accept(token,wrongCookie)).status).toBe(409);
  expect((await accept(token,adminCookie)).status).toBe(409);
  expect(await list()).toEqual({projects:[]});
  expect((await accept(token)).status).toBe(200);
  expect((await accept(token)).status).toBe(409);
  expect(sql.prepare("SELECT token_hash FROM invitation_collaborations").get()?.token_hash).toBeNull();
  const view=await list();expect(view.projects).toHaveLength(1);expect(view.projects[0]).toMatchObject({slug,role:"editor",grantRevision:2,draftRevision:1});
  const safe=JSON.stringify(view);for(const forbidden of ["contactPhone","0901234567","Chuyện riêng","story","wedding","guest","access_hash","ownerId","privateNote","ceremonies","gift","token"])expect(safe).not.toContain(forbidden);
  expect(await list(wrongCookie)).toEqual({projects:[]});
  expect(await list(adminCookie)).toEqual({projects:[]});
 });
 it("editor can update only three draft strings atomically; owner published snapshot and other fields stay unchanged",async()=>{
  plan(a);const slug=await create();
  expect((await call("/api/studio/"+slug+"/publish",{revision:1},ownerCookie)).status).toBe(200);
  const {token}=await issue(slug);expect((await accept(token)).status).toBe(200);
  const p=(await list()).projects[0];
  const before=sql.prepare("SELECT draft_json,published_json FROM invitations WHERE slug=?").get(slug);
  const edit={groom:"Nguyễn Văn An",bride:"Lê Thị Hoa",greeting:"Mời hai bạn chung vui!",grantRevision:p.grantRevision,draftRevision:p.draftRevision};
  expect((await call(route(slug,"save"),{...edit,gift:{enabled:true}},memberCookie)).status).toBe(400);
  expect((await call(route(slug,"save"),edit,wrongCookie)).status).toBe(404);
  expect((await call(route(slug,"save"),edit,adminCookie)).status).toBe(404);
  for(const endpoint of ["save","publish","unpublish","guest-list","responses","media-list","family-get","review-issue"]){
   expect((await call("/api/studio/"+slug+"/"+endpoint,{revision:p.draftRevision},memberCookie)).status).toBe(404);
  }
  const result=await call(route(slug,"save"),edit,memberCookie);expect(result.status).toBe(200);
  const after=sql.prepare("SELECT draft_json,published_json,revision FROM invitations WHERE slug=?").get(slug);
  expect(after?.published_json).toBe(before?.published_json);
  const expected=JSON.parse(String(before?.draft_json));Object.assign(expected.wedding,{groom:edit.groom,bride:edit.bride,greeting:edit.greeting});
  expect(JSON.parse(String(after?.draft_json))).toEqual(expected);expect(after?.revision).toBe(p.draftRevision+1);
  expect((await call(route(slug,"save"),edit,memberCookie)).status).toBe(409);
  expect((await call("/api/studio/"+slug+"/publish",{revision:p.draftRevision},ownerCookie)).status).toBe(409);
  expect((await call("/api/studio/"+slug+"/publish",{revision:p.draftRevision+1},ownerCookie)).status).toBe(200);
 });
 it("view-only and declined invitations; token rotation, disable, expiry, leave and owner revoke",async()=>{
  plan(a);const slug=await create();
  const first=await issue(slug,"viewer");
  const rotated=await issue(slug,"viewer",first.grant.revision);
  expect((await accept(first.token)).status).toBe(409);
  expect((await call("/api/collaboration/decline",{token:rotated.token},memberCookie)).status).toBe(200);
  expect((await accept(rotated.token)).status).toBe(409);
  expect(await list()).toEqual({projects:[]});
  const pending=await issue(slug,"viewer",3);
  sql.prepare("UPDATE invitation_collaborations SET claim_until=? WHERE slug=?").run(Date.now()-1,slug);
  expect((await accept(pending.token)).status).toBe(409);
  const current=await issue(slug,"viewer",pending.grant.revision);
  sql.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(b);
  expect((await accept(current.token)).status).toBe(401);
  sql.prepare("UPDATE creators SET enabled=1 WHERE id=?").run(b);
  expect((await accept(current.token)).status).toBe(401); // V21 invalidates old sessions even after enable
  memberCookie=(await makeSession(request("/"),env,b)).split(";")[0];
  expect((await accept(current.token)).status).toBe(200);
  const view=(await list()).projects[0];
  expect((await call(route(slug,"save"),{groom:"A",bride:"B",greeting:"Xin mời",draftRevision:view.draftRevision,grantRevision:view.grantRevision},memberCookie)).status).toBe(403);
  sql.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(a);expect(await list()).toEqual({projects:[]});
  sql.prepare("UPDATE creators SET enabled=1 WHERE id=?").run(a);
  ownerCookie=(await makeSession(request("/"),env,a)).split(";")[0];
  plan(a,0);expect(await list()).toEqual({projects:[]});
  expect((await call(route(slug,"revoke"),{revision:view.grantRevision},wrongCookie)).status).toBe(404);
  expect((await call(route(slug,"revoke"),{revision:view.grantRevision},ownerCookie)).status).toBe(200);
  plan(a);expect(await list()).toEqual({projects:[]});
  const again=await issue(slug,"editor",view.grantRevision+1);expect((await accept(again.token)).status).toBe(200);
  const project=(await list()).projects[0];
  expect((await call(route(slug,"leave"),{revision:project.grantRevision},wrongCookie)).status).toBe(409);
  expect((await call(route(slug,"leave"),{revision:project.grantRevision},memberCookie)).status).toBe(200);
  expect(await list()).toEqual({projects:[]});
  const final=await issue(slug,"editor",project.grantRevision+1);expect((await accept(final.token)).status).toBe(200);
  sql.prepare("UPDATE invitation_collaborations SET access_until=? WHERE slug=?").run(Date.now()-1,slug);
  expect(await list()).toEqual({projects:[]});
 });
 it("archive revokes the grant atomically and restore does not restore access",async()=>{
  plan(a);const slug=await create();const {token,grant}=await issue(slug);expect((await accept(token)).status).toBe(200);
  sql.prepare("UPDATE invitations SET archived_at=?,revision=revision+1 WHERE slug=?").run(Date.now(),slug);
  expect(await list()).toEqual({projects:[]});expect(sql.prepare("SELECT state,token_hash FROM invitation_collaborations WHERE slug=?").get(slug)).toEqual({state:"revoked",token_hash:null});
  expect((await call(route(slug,"issue"),{memberId:b,role:"editor",revision:grant.revision+2},ownerCookie)).status).toBe(409);
  sql.prepare("UPDATE invitations SET archived_at=NULL,revision=revision+1 WHERE slug=?").run(slug);
  expect(await list()).toEqual({projects:[]});expect((await issue(slug,"editor",grant.revision+2)).grant.revision).toBe(4);
 });
 it("caps outstanding assignments per collaborator despite multiple owners",async()=>{
  plan(a);const slug=await create(),now=Date.now(),draft=JSON.stringify(initialDraft());
  for(let n=0;n<COLLAB_MEMBER_MAX;n++){
   const foreign=("Z"+n.toString().padStart(3,"0")).padEnd(22,"Z");
   sql.prepare("INSERT INTO invitations(slug,owner_id,draft_json,updated_at) VALUES(?,?,?,?)").run(foreign,c,draft,now);
   sql.prepare("INSERT INTO invitation_collaborations(slug,member_id,role,state,token_hash,claim_until,access_until,updated_at) VALUES(?,?,'viewer','active',NULL,?,?,?)").run(foreign,b,now+1000,now+1000,now);
  }
  expect((await call(route(slug,"issue"),{memberId:b,role:"editor",revision:0},ownerCookie)).status).toBe(409);
  sql.prepare("UPDATE invitation_collaborations SET access_until=?").run(now-1);
  expect((await issue(slug)).grant.revision).toBe(1);
 });
});
