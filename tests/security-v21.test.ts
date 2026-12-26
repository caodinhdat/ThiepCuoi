import {beforeEach,afterEach,describe,it,expect,vi} from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {createHmac} from "node:crypto";
import {handleApi} from "../app/server/api.server";
import {digest,makeSession,sessionOwner,type PilotEnv} from "../app/server/security.server";
import {privilegeAudit} from "../app/server/access.server";
const domain="http://localhost:5173",owner="A".repeat(22),other="B".repeat(22),admin="C".repeat(22),code="a".repeat(43);
let sqlite:DatabaseSync,env:PilotEnv,db:D1Database,reads:number,cookie:string,otherCookie:string,adminCookie:string;
const allow={limit:async()=>({success:true})};
const request=(path:string,body:unknown={},cookie?:string,headers:Record<string,string>={})=>new Request(domain+path,{method:"POST",headers:{Origin:domain,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{}),...headers},body:typeof body==="string"?body:JSON.stringify(body)});
const post=(path:string,body:unknown={},cookie?:string,headers:Record<string,string>={})=>handleApi(request(path,body,cookie,headers),env);
async function login(){
 const r=await post("/api/auth/login",{code});expect(r.status).toBe(200);
 return r.headers.get("Set-Cookie")!.split(";")[0];
}
const current=(c:string)=>sessionOwner(request("/",{},c),env);
beforeEach(async()=>{
 sqlite=new DatabaseSync(":memory:");
 for(const f of readdirSync(new URL("../migrations/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sqlite.exec(readFileSync(new URL("../migrations/"+f,import.meta.url),"utf8"));
 reads=0;db={prepare(query:string){reads++;const s=sqlite.prepare(query);const bind=(...args:unknown[])=>({first:async()=>s.get(...args as never[])??null,all:async()=>({results:s.all(...args as never[])}),run:async()=>({meta:{changes:Number(s.run(...args as never[]).changes)}})});return {bind,...bind()}}} as unknown as D1Database;
 for(const [id,hash,role] of [[owner,await digest(code),"user"],[other,"fixture-other","user"],[admin,"fixture-admin","admin"]])sqlite.prepare("INSERT INTO creators(id,access_hash,role) VALUES (?,?,?)").run(id,hash,role);
 env={DB:db,PILOT_ENABLED:"1",LOCAL_PILOT:"1",SESSION_SECRET:"fixture-secret-".repeat(4),READ_LIMIT:allow,LOGIN_LIMIT:allow,WRITE_LIMIT:allow,RSVP_LIMIT:allow,GLOBAL_WRITE_LIMIT:allow};
 cookie=await login();otherCookie=(await makeSession(request("/"),env,other)).split(";")[0];adminCookie=(await makeSession(request("/"),env,admin)).split(";")[0];
});
afterEach(()=>{vi.restoreAllMocks();sqlite.close()});
describe("V21 revocable sessions",()=>{
 it("binds signed cookie to origin/version and a hashed registered nonce; invalid cookies never read D1",async()=>{
  const [,expiry,nonce]=cookie.split(".");
  expect(await current(cookie)).toBe(owner);
  const stored=sqlite.prepare("SELECT * FROM creator_sessions WHERE owner_id=?").get(owner);
  expect(stored).toMatchObject({owner_id:owner,nonce_hash:await digest(nonce),expires_at:Number(expiry)});
  expect(JSON.stringify(stored)).not.toContain(nonce);
  const legacy=owner+"."+expiry+"."+nonce,legacySig=createHmac("sha256",env.SESSION_SECRET!).update(legacy).digest("base64url");
  const count=reads;
  for(const forged of [cookie.replace(owner,other),cookie+"; "+cookie,"hy_local="+legacy+"."+legacySig,cookie.slice(0,-4)+"xxx"])expect(await current(forged)).toBeNull();
  expect(await sessionOwner(new Request("http://127.0.0.1:5173/",{headers:{Cookie:cookie}}),env)).toBeNull();
  expect(reads).toBe(count);
 });
 it("revokes exact current cookie and rejects replays; only confirmed owner can revoke all",async()=>{
  const sameOwner=await login(),third=await login();
  const n=reads;
  expect((await post("/api/auth/logout",{},cookie,{Origin:"https://evil.test"})).status).toBe(403);
  expect((await post("/api/auth/logout","x".repeat(17000),cookie)).status).toBe(413);
  env.WRITE_LIMIT={limit:async()=>({success:false})};expect((await post("/api/auth/logout",{},cookie)).status).toBe(429);env.WRITE_LIMIT=allow;
  expect(reads).toBe(n);
  const signedOut=await post("/api/auth/logout",{},cookie);expect(signedOut.status).toBe(200);expect(signedOut.headers.get("Set-Cookie")).toContain("Max-Age=0");
  expect(await current(cookie)).toBeNull();expect((await post("/api/studio/create",{},cookie)).status).toBe(401);
  expect(await current(sameOwner)).toBe(owner);expect(await current(third)).toBe(owner);expect(await current(otherCookie)).toBe(other);
  expect((await post("/api/auth/logout-all",{confirmed:true},cookie)).status).toBe(401);
  expect((await post("/api/auth/logout-all",{confirmed:false},sameOwner)).status).toBe(400);
  expect((await post("/api/auth/logout-all",{confirmed:true,owner:other},sameOwner)).status).toBe(400);
  const all=await post("/api/auth/logout-all",{confirmed:true},sameOwner);expect(all.status).toBe(200);expect(all.headers.get("Set-Cookie")).toContain("Max-Age=0");
  expect(await current(sameOwner)).toBeNull();expect(await current(third)).toBeNull();expect(await current(otherCookie)).toBe(other);expect(await current(adminCookie)).toBe(admin);
  expect(await current(await login())).toBe(owner);
 });
 it("keeps newest ten sessions atomically, cleans expired and invalidates disabled accounts permanently",async()=>{
  const sessions=[cookie];for(let i=0;i<11;i++)sessions.push(await login());
  expect(sqlite.prepare("SELECT count(*) AS n FROM creator_sessions WHERE owner_id=?").get(owner)).toMatchObject({n:10});
  expect(await current(sessions[0])).toBeNull();expect(await current(sessions[1])).toBeNull();expect(await current(sessions[11])).toBe(owner);
  const now=Date.now();vi.spyOn(Date,"now").mockReturnValue(now+8*3600000+1000);
  const n=reads;expect(await current(sessions[11])).toBeNull();expect(reads).toBe(n);
  const fresh=await login();expect(sqlite.prepare("SELECT count(*) AS n FROM creator_sessions WHERE owner_id=?").get(owner)).toMatchObject({n:1});
  expect(await current(fresh)).toBe(owner);
  sqlite.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(owner);
  expect(await current(fresh)).toBeNull();
  sqlite.prepare("UPDATE creators SET enabled=1 WHERE id=?").run(owner);
  expect(await current(fresh)).toBeNull();expect(await current(await login())).toBe(owner);
 });
 it("does not accept cookies or claim successful revocation on registry failure",async()=>{
  sqlite.exec("DROP TABLE creator_sessions");
  expect((await post("/api/studio/create",{},cookie)).status).toBe(503);
  expect((await post("/api/auth/login",{code})).status).toBe(503);
  const res=await post("/api/auth/logout",{},cookie);expect(res.status).toBe(503);expect(res.headers.has("Set-Cookie")).toBe(false);
 });
});
describe("V21 privilege audit",()=>{
 it("records grants and revocations atomically only for admin and excludes sensitive values",async()=>{
  const change={id:owner,plan:"couple",days:30,revision:1},path="/api/admin/access-save";
  expect((await post(path,change,cookie)).status).toBe(403);
  expect((await post(path,change,adminCookie)).status).toBe(200);
  expect((await post(path,change,adminCookie)).status).toBe(409);
  expect((await post(path,{...change,plan:"free",days:0,revision:2},adminCookie)).status).toBe(200);
  const log=await privilegeAudit(db,admin);expect(log.total).toBe(2);
  expect(log.rows[0]).toMatchObject({actorId:admin,targetId:owner,oldPlan:"couple",newPlan:"free",newUntil:0,revision:3});
  expect(log.rows[1]).toMatchObject({actorId:admin,targetId:owner,oldPlan:"free",newPlan:"couple",revision:2});
  expect(JSON.stringify(log)).not.toContain(cookie);expect(await privilegeAudit(db,owner)).toEqual({total:0,rows:[]});
 });
 it("rejects a grant at full audit capacity rather than silently losing accountability",async()=>{
  const stmt=sqlite.prepare("INSERT INTO privilege_audit(actor_id,target_id,revision,old_plan,new_plan,old_until,new_until,changed_at) VALUES (?,?,?,'free','couple',0,1,1)");
  for(let i=1;i<=2000;i++)stmt.run(admin,other,i);
  const log=await privilegeAudit(db,admin);expect(log.total).toBe(2000);expect(log.rows).toHaveLength(25);
  const response=await post("/api/admin/access-save",{id:owner,plan:"couple",days:30,revision:1},adminCookie);
  expect(response.status).toBe(503);
  expect(sqlite.prepare("SELECT paid_plan, access_revision FROM creators WHERE id=?").get(owner)).toMatchObject({paid_plan:"free",access_revision:1});
  expect((await privilegeAudit(db,admin)).total).toBe(2000);
 });
});
