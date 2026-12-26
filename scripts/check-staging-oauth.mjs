// Compiled Worker + workerd + real local D1 + isolated provider stubs.
// No requests to Google, Cloudflare cloud, or any other network.
import {Miniflare,convertV4MiniflareOptions} from "miniflare";
import {readFileSync,readdirSync} from "node:fs";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";
const origin="https://staging.example.test",host=new URL(origin).hostname;
const limits=(n,id)=>({namespace_id:String(id),simple:{limit:n,period:60}});
const stub=`let count=0; export default {async fetch(request) {
  const url=new URL(request.url);
  if(url.pathname==="/__count")return Response.json({count});
  count++;
  if(url.href==="https://oauth2.googleapis.com/token"){
   const f=new URLSearchParams(await request.text());if(!["code-A","code-B"].includes(f.get("code"))||f.get("redirect_uri")!=="https://staging.example.test/auth/google/callback"||f.get("client_secret")!=="fixture-secret-never-remote"||!f.get("code_verifier"))return new Response("bad request",{status:400});
   return Response.json({access_token:"fake-"+f.get("code"),token_type:"Bearer"});
  }
  if(url.href==="https://openidconnect.googleapis.com/v1/userinfo"){
   const which=request.headers.get("authorization")?.endsWith("-A")?"a":"b";
   return Response.json({sub:"test-subject-"+which,email:"tester-"+which+"@gmail.com",email_verified:true});
  }
  if(url.href==="https://challenges.cloudflare.com/turnstile/v0/siteverify"){
   const data=await request.json();return Response.json({success:true,hostname:"staging.example.test",action:"rsvp",cdata:data.response});
  }
  return new Response("Unexpected outbound test request",{status:403});
}}`;
const mf=new Miniflare(convertV4MiniflareOptions({
 host:"127.0.0.1",port:0,workers:[{name:"staging-auth-test",
 modules:["index.js",...readdirSync("build/server/assets").filter(n=>n.endsWith(".js")).map(n=>"assets/"+n)].map(path=>({type:"ESModule",path:"build/server/"+path})),modulesRoot:"build/server",compatibilityDate:"2026-12-17",
 bindings:{PILOT_ENABLED:"1",LOCAL_PILOT:"0",MEDIA_ENABLED:"0",ALLOWED_HOST:host,SESSION_SECRET:randomBytes(32).toString("base64url"),GOOGLE_OAUTH_ENABLED:"1",GOOGLE_CLIENT_ID:"12345-fixture.apps.googleusercontent.com",GOOGLE_CLIENT_SECRET:"fixture-secret-never-remote",GOOGLE_TEST_EMAILS:"tester-a@gmail.com,tester-b@gmail.com",TURNSTILE_SECRET:"fixture-turnstile",TURNSTILE_SITEKEY:"fixture-sitekey"},
 d1Databases:{DB:"thiepcuoi-local-v10-staging"},
 ratelimits:{READ_LIMIT:limits(120,732201),LOGIN_LIMIT:limits(40,732202),WRITE_LIMIT:limits(50,732203),RSVP_LIMIT:limits(8,732204),GLOBAL_WRITE_LIMIT:limits(180,732205),MEDIA_LIMIT:limits(6,732206),MEDIA_READ_LIMIT:limits(90,732207)},
 outboundService:"provider-stub"
},{name:"provider-stub",compatibilityDate:"2026-12-17",modules:true,script:stub}]}));

try{
 const db=await mf.getD1Database("DB","staging-auth-test");
 const stubWorker=await mf.getWorker("provider-stub");const providerRequests=async()=> (await (await stubWorker.fetch("http://stub/__count")).json()).count;
 for(const name of readdirSync("migrations").filter(n=>n.endsWith(".sql")).sort()){
  const sql=readFileSync("migrations/"+name,"utf8").replace(/^--.*$/gm,"");
  const triggers=sql.match(/^CREATE TRIGGER[\s\S]*?^END;/gm)??[];
  const statements=[...sql.replace(/^CREATE TRIGGER[\s\S]*?^END;/gm,"").split(";"),...triggers];
  await db.batch(statements.map(x=>x.trim()).filter(Boolean).map(x=>db.prepare(x)));
 }
 const get=(p,cookie)=>mf.dispatchFetch(origin+p,{redirect:"manual",headers:cookie?{cookie}:{}});
 const post=(p,b,cookie)=>mf.dispatchFetch(origin+p,{method:"POST",redirect:"manual",headers:{origin,"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(b)});
 assert.match(await (await get("/studio")).text(),/Đăng nhập với Google/);
 async function login(which){
  const start=await get("/auth/google/start");assert.equal(start.status,303,await start.clone().text());
  const location=new URL(start.headers.get("location"));assert.equal(location.origin,"https://accounts.google.com");
  const state=location.searchParams.get("state"),cookie=start.headers.get("set-cookie").split(";")[0];
  const callback="/auth/google/callback?code=code-"+which+"&state="+state;
  const result=await get(callback,cookie);assert.equal(result.status,303,await result.clone().text());if(!result.headers.get("location")?.includes("oauth=success"))console.error("OAuth test callback diagnostic",{providerRequests:await providerRequests(),usedStates:await db.prepare("SELECT COUNT(*) AS n FROM oauth_state_used").first("n"),creators:await db.prepare("SELECT COUNT(*) AS n FROM creators").first("n")});assert.match(result.headers.get("location"),/\/studio\?oauth=success/);
  const headers=result.headers.getSetCookie();const session=headers.find(h=>h.startsWith("__Host-hy="));assert.ok(session,"Separate owner Set-Cookie must survive Worker security wrapper");assert.match(session,/SameSite=Strict/);
  const ownerCookie=session.split(";")[0];
  const before=await providerRequests();assert.equal((await get(callback,cookie)).status,303);assert.equal(await providerRequests(),before,"replay never calls outbound provider");
  return ownerCookie;
 }
 const a=await login("A"),b=await login("B");
 const created=await post("/api/studio/create",{},a);assert.equal(created.status,201,await created.clone().text());const {slug}=await created.json();
 assert.equal((await get("/studio/"+slug,b)).status,404);
 assert.equal((await post("/api/studio/"+slug+"/responses",{},b)).status,404);
 assert.equal((await get("/i/"+slug)).status,404);
 assert.equal((await post("/api/studio/"+slug+"/publish",{revision:1},a)).status,200);
 // Independent guest browser has NO app session, submits valid Turnstile test result.
 assert.equal((await get("/i/"+slug)).status,200);
 assert.equal((await post("/api/rsvp/"+slug,{name:"Khách kiểm thử V10",attendance:"yes",guests:2,wish:"Chúc mừng",requestId:crypto.randomUUID(),turnstileToken:slug})).status,200);
 const responses=await (await post("/api/studio/"+slug+"/responses",{},a)).json();assert.equal(responses.total,1);assert.equal(responses.responses[0].guests,2);
 const loggedAgain=await login("A");assert.match(await (await get("/studio",loggedAgain)).text(),/Minh Quân/);
 assert.equal((await post("/api/studio/"+slug+"/unpublish",{revision:2},loggedAgain)).status,200);assert.equal((await get("/i/"+slug)).status,404);
 assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM creators").first("n"),2);
 const logout=await post("/api/auth/logout",{},loggedAgain);assert.match(logout.headers.get("set-cookie"),/Max-Age=0/);
 assert.equal((await post("/api/studio/profile-get",{},loggedAgain)).status,401);
 assert.equal((await post("/api/studio/profile-get",{},a)).status,200);
 assert.equal((await post("/api/auth/logout-all",{confirmed:true},a)).status,200);
 assert.equal((await post("/api/studio/profile-get",{},a)).status,401);
 assert.equal((await post("/api/studio/profile-get",{},b)).status,200);
 console.log("PASS V10 compiled Workerd + local D1 + isolated Google/Turnstile stubs: two independent owners, provider callback and replay, data persists on re-login, cross-owner denial, anonymous guest RSVP and owner readback, unpublish and logout.");
}finally{await mf.dispose()}
