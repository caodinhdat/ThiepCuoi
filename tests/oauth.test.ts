import {beforeEach,afterEach,it,expect,describe,vi} from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {handleGoogleOAuth,googleEnabled} from "../app/server/oauth.server";
import {sessionOwner,randomToken,type PilotEnv} from "../app/server/security.server";
import {handleApi} from "../app/server/api.server";
class TestDb {
 sql=new DatabaseSync(":memory:");reads=0;
 constructor(){for(const f of ["0001_pilot.sql","0002_guest_planner.sql","0003_media_profile.sql","0004_personal_guest.sql","0005_google_oidc.sql","0006_wishbook.sql","0007_plan_interest.sql","0008_admin_access.sql","0009_template_settings.sql","0010_family_reviews.sql","0011_meal_planning_updates.sql","0012_memory_album.sql","0013_studio_portfolio.sql","0018_template_metadata.sql"])this.sql.exec(readFileSync(new URL("../migrations/"+f,import.meta.url),"utf8"))}
 prepare(query:string){this.reads++;const stmt=this.sql.prepare(query);const wrap=(args:unknown[])=>({first:async()=>stmt.get(...args as never[])??null,all:async()=>({results:stmt.all(...args as never[])}),run:async()=>({meta:{changes:Number(stmt.run(...args as never[]).changes)}})});return {...wrap([]),bind:(...args:unknown[])=>wrap(args)}}
}
const base="https://staging.example.test",startPath="/auth/google/start",callback="/auth/google/callback";
let db:TestDb,env:PilotEnv;
const allow={limit:async()=>({success:true})};
const request=(path:string,cookie?:string,headers:Record<string,string>={})=>new Request(base+path,{headers:{...(cookie?{Cookie:cookie}:{}),...headers}});
const call=(path:string,cookie?:string,fetcher?:typeof fetch)=>handleGoogleOAuth(request(path,cookie),env,fetcher);
function cookies(response:Response){return response.headers.getSetCookie().map(x=>x.split(";")[0])}
async function start(){
 const res=await call(startPath);expect(res.status).toBe(303);
 const location=new URL(res.headers.get("Location")!);expect(location.origin).toBe("https://accounts.google.com");
 const cookie=cookies(res)[0],state=location.searchParams.get("state")!,challenge=location.searchParams.get("code_challenge")!;
 expect(res.headers.get("Set-Cookie")).toContain("HttpOnly");expect(res.headers.get("Set-Cookie")).toContain("Secure");expect(res.headers.get("Set-Cookie")).toContain("SameSite=Lax");expect(res.headers.get("Set-Cookie")).toContain("Max-Age=600");
 expect(location.searchParams.get("redirect_uri")).toBe(base+callback);expect(location.searchParams.get("code_challenge_method")).toBe("S256");
 expect(location.searchParams.get("scope")).toBe("openid email");expect(location.searchParams.get("access_type")).toBe("online");
 return {cookie,state,challenge,path:callback+"?code=test-code&state="+state};
}
const info=(overrides:Record<string,unknown>={})=>({sub:"google-subject-A",email:"test.user@gmail.com",email_verified:true,...overrides});
function provider(data:Record<string,unknown>=info(),token:Record<string,unknown>={access_token:"fake-token",token_type:"Bearer"}){
 return vi.fn(async (url:RequestInfo|URL,init?:RequestInit)=>{
  expect(init?.redirect).toBe("manual");expect(init?.signal).toBeTruthy();
  if(String(url)==="https://oauth2.googleapis.com/token")return Response.json(token);
  expect(String(url)).toBe("https://openidconnect.googleapis.com/v1/userinfo");expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer fake-token");return Response.json(data)
 });
}
const asFetch=(f:ReturnType<typeof provider>)=>f as unknown as typeof fetch;
beforeEach(()=>{
 db=new TestDb();
 env={DB:db as unknown as D1Database,PILOT_ENABLED:"1",LOCAL_PILOT:"0",ALLOWED_HOST:"staging.example.test",SESSION_SECRET:randomToken(48),TURNSTILE_SECRET:"fake",TURNSTILE_SITEKEY:"fake",READ_LIMIT:allow,LOGIN_LIMIT:allow,WRITE_LIMIT:allow,RSVP_LIMIT:allow,GLOBAL_WRITE_LIMIT:allow,
 GOOGLE_OAUTH_ENABLED:"1",GOOGLE_CLIENT_ID:"1234567890-fixture.apps.googleusercontent.com",GOOGLE_CLIENT_SECRET:"test-private-credential-only",GOOGLE_TEST_EMAILS:"test.user@gmail.com,workspace@example.test"};
});
afterEach(()=>db.sql.close());
describe("private Google OIDC",()=>{
 it("off by default; exact HTTPS origin, allowlist, all limits before provider and D1",async()=>{
  const initial=db.reads;const f=provider();
  expect(googleEnabled(request(startPath),{...env,GOOGLE_OAUTH_ENABLED:undefined})).toBe(false);
  expect(googleEnabled(new Request("https://staging.example.test:444"+startPath),env)).toBe(false);
  expect(googleEnabled(new Request("http://localhost"+startPath),{...env,LOCAL_PILOT:"1"})).toBe(false);
  expect(googleEnabled(request(startPath),{...env,GOOGLE_TEST_EMAILS:""})).toBe(false);
  expect((await handleGoogleOAuth(request(startPath),{...env,GOOGLE_OAUTH_ENABLED:"0"},asFetch(f))).status).toBe(404);
  for(const k of ["READ_LIMIT","LOGIN_LIMIT","GLOBAL_WRITE_LIMIT"] as const){const denied={...env,[k]:{limit:async()=>({success:false})}};expect((await handleGoogleOAuth(request(startPath),denied,asFetch(f))).status).toBe(429)}
  expect((await handleGoogleOAuth(request(startPath,undefined,{"Sec-Fetch-Site":"cross-site"}),env,asFetch(f))).status).toBe(403);
  expect(db.reads).toBe(initial);expect(f).not.toHaveBeenCalled();
 });
 it("validates PKCE, calls only fixed HTTPS endpoints, provisions stable subject and sets owner session",async()=>{
  const s=await start(),f=provider(),r=await call(s.path,s.cookie,asFetch(f));
  expect(r.status).toBe(303);expect(r.headers.get("Location")).toBe(base+"/studio?oauth=success");
  expect(f).toHaveBeenCalledTimes(2);
  const body=f.mock.calls[0][1]?.body as URLSearchParams;expect(body.get("redirect_uri")).toBe(base+callback);expect(body.get("grant_type")).toBe("authorization_code");expect(body.get("client_id")).toBe(env.GOOGLE_CLIENT_ID);
  expect(body.get("client_secret")).toBe(env.GOOGLE_CLIENT_SECRET);expect(body.get("code")).toBe("test-code");
  const derived=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body.get("code_verifier")!))).toString("base64url");expect(derived).toBe(s.challenge);
  const cs=cookies(r);expect(cs[0]).toBe("__Host-hy_oauth=");const session=cs.find(c=>c.startsWith("__Host-hy="))!;expect(session).toBeTruthy();
  const owner=await sessionOwner(request("/studio",session),env);expect(owner).toBeTruthy();
  const creator=db.sql.prepare("SELECT * FROM creators").get();expect(creator).toMatchObject({id:owner,google_sub:"google-subject-A",enabled:1});
  expect(JSON.stringify(creator)).not.toContain("test.user");expect(JSON.stringify(creator)).not.toContain("fake-token");
  const create=await handleApi(new Request(base+"/api/studio/create",{method:"POST",headers:{Origin:base,"Content-Type":"application/json",Cookie:session},body:"{}"}),env);
  expect(create.status).toBe(201);
  const again=await start(),r2=await call(again.path,again.cookie,asFetch(provider()));expect(await sessionOwner(request("/studio",cookies(r2).find(c=>c.startsWith("__Host-hy="))),env)).toBe(owner);
  const other=await start(),otherRes=await call(other.path,other.cookie,asFetch(provider(info({sub:"google-subject-B"}))));
  const otherSession=cookies(otherRes).find(c=>c.startsWith("__Host-hy="));expect(await sessionOwner(request("/studio",otherSession),env)).not.toBe(owner);
  const {slug}=await create.json() as {slug:string};
  const denied=await handleApi(new Request(base+"/api/studio/"+slug+"/guest-list",{method:"POST",headers:{Origin:base,"Content-Type":"application/json",Cookie:otherSession!},body:"{}"}),env);expect(denied.status).toBe(404);
  const logout=await handleApi(new Request(base+"/api/auth/logout",{method:"POST",headers:{Origin:base,"Content-Type":"application/json",Cookie:session},body:"{}"}),env);expect(logout.headers.get("Set-Cookie")).toContain("Max-Age=0");
 });
 it("rejects absent, mismatched, tampered, duplicate and expired state before provider; consumes denial and successful replay",async()=>{
  const s=await start(),f=provider(),bad=asFetch(f),n=db.reads;
  for(const [path,cookie] of [[s.path,undefined],[callback+"?code=x&state="+randomToken(),s.cookie],[s.path+"&state="+s.state,s.cookie],[s.path,s.cookie.slice(0,-4)+"xxxx"],[s.path,s.cookie+"; "+s.cookie]] as const){
   expect((await call(path,cookie,bad)).headers.get("Location")).toBe(base+"/studio?oauth=failed");
  }
  expect(db.reads).toBe(n);expect(f).not.toHaveBeenCalled();
  const now=Date.now(),clock=vi.spyOn(Date,"now").mockReturnValue(now+601_000);try{expect((await call(s.path,s.cookie,bad)).headers.get("Location")).toBe(base+"/studio?oauth=failed");expect(db.reads).toBe(n)}finally{clock.mockRestore()}
  const denied=await call(callback+"?error=access_denied&state="+s.state,s.cookie,bad);expect(denied.headers.get("Location")).toBe(base+"/studio?oauth=failed");
  expect((await call(s.path,s.cookie,bad)).headers.get("Location")).toBe(base+"/studio?oauth=failed");expect(f).not.toHaveBeenCalled();
  const next=await start();expect((await call(next.path,next.cookie,bad)).headers.get("Location")).toBe(base+"/studio?oauth=success");
  expect((await call(next.path,next.cookie,bad)).headers.get("Location")).toBe(base+"/studio?oauth=failed");expect(f).toHaveBeenCalledTimes(2);
 });
 it("requires allowed authoritative verified email and nonempty subject; does not provision invalid identities",async()=>{
  for(const sample of [info({email_verified:false}),info({email_verified:"true"}),info({email:"not-allowed@gmail.com"}),info({email:"workspace@example.test"}),info({sub:""}),info({sub:"bad subject"})]){
   const s=await start();expect((await call(s.path,s.cookie,asFetch(provider(sample)))).headers.get("Location")).toBe(base+"/studio?oauth=failed");
  }
  expect(db.sql.prepare("SELECT COUNT(*) AS n FROM creators").get()?.n).toBe(0);
  const ok=await start();expect((await call(ok.path,ok.cookie,asFetch(provider(info({email:"workspace@example.test",hd:"example.test"}))))).headers.get("Location")).toBe(base+"/studio?oauth=success");
 });
 it("caps creators atomically, disabled Google subject cannot return, retains legacy creators",async()=>{
  const legacy=randomToken(16);
  db.sql.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").run(legacy,"legacy-hash");
  const s=await start();await call(s.path,s.cookie,asFetch(provider()));
  for(let i=0;i<18;i++)db.sql.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").run(randomToken(16),"hash-"+i);
  const same=await start();expect((await call(same.path,same.cookie,asFetch(provider()))).headers.get("Location")).toBe(base+"/studio?oauth=success");
  const novel=await start();expect((await call(novel.path,novel.cookie,asFetch(provider(info({sub:"new-sub"}))))).headers.get("Location")).toBe(base+"/studio?oauth=failed");
  expect(db.sql.prepare("SELECT COUNT(*) AS n FROM creators").get()?.n).toBe(20);
  expect(db.sql.prepare("SELECT google_sub FROM creators WHERE id=?").get(legacy)?.google_sub).toBeNull();
  db.sql.prepare("UPDATE creators SET enabled=0 WHERE google_sub=?").run("google-subject-A");
  const blocked=await start();expect((await call(blocked.path,blocked.cookie,asFetch(provider()))).headers.get("Location")).toBe(base+"/studio?oauth=failed");
 });
 it("rejects provider redirects without forwarding credentials",async()=>{
  const s=await start();const f=vi.fn(async(_url:RequestInfo|URL,init?:RequestInit)=>{expect(init?.redirect).toBe("manual");return new Response(null,{status:302,headers:{Location:"https://untrusted.example.test"}})});
  const r=await call(s.path,s.cookie,f as unknown as typeof fetch);expect(r.headers.get("Location")).toBe(base+"/studio?oauth=failed");expect(f).toHaveBeenCalledTimes(1);expect(db.sql.prepare("SELECT COUNT(*) AS n FROM creators").get()?.n).toBe(0);
 });
 it("rejects bad token or provider failure without exposing body or provisioning",async()=>{
  const s=await start(),f=provider(info(),{access_token:"",token_type:"Bearer"});expect((await call(s.path,s.cookie,asFetch(f))).headers.get("Location")).toBe(base+"/studio?oauth=failed");expect(f).toHaveBeenCalledTimes(1);
  const next=await start(),fail=vi.fn(async()=>{throw Error("sensitive provider message")}),r=await call(next.path,next.cookie,fail as unknown as typeof fetch);
  expect(r.headers.get("Location")).toBe(base+"/studio?oauth=failed");expect(await r.text()).not.toContain("sensitive");
  expect(db.sql.prepare("SELECT COUNT(*) AS n FROM creators").get()?.n).toBe(0);
 });
});
