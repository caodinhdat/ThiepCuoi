import {test,expect} from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readdirSync,readFileSync} from "node:fs";
import {handleApi} from "../app/server/api.server";
import {digest,type PilotEnv} from "../app/server/security.server";
import {requestPolicies,templatePolicies} from "../app/server/template-policy.server";
import {publicInvite} from "../app/server/repository.server";
import {defaultPolicies,categoryMatches,catalogMatches,catalogDetails} from "../app/lib/template-policy";
import {initialDraft} from "../app/lib/lifecycle";

test("V26 admin-only bounded catalog overrides, hidden metadata redacted and published snapshot untouched",async()=>{
 const sql=new DatabaseSync(":memory:");
 try{
  for(const file of readdirSync(new URL("../migrations/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(new URL("../migrations/"+file,import.meta.url),"utf8"));
  let calls=0;
  const DB={prepare(query:string){calls++;const stmt=sql.prepare(query);const bind=(...args:never[])=>({first:async(col?:string)=>{const row=stmt.get(...args);return col?row?.[col]??null:row??null},all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})});return {bind,...bind()}}};
  const idA="A".repeat(22),idB="B".repeat(22),codeA="a".repeat(43),codeB="b".repeat(43);
  sql.prepare("INSERT INTO creators(id,access_hash,role) VALUES (?,?,'admin')").run(idA,await digest(codeA));
  sql.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").run(idB,await digest(codeB));
  const limit={limit:async()=>({success:true})},origin="http://localhost:5173";
  const env:PilotEnv={DB:DB as unknown as D1Database,PILOT_ENABLED:"1",LOCAL_PILOT:"1",SESSION_SECRET:"s".repeat(64),READ_LIMIT:limit,WRITE_LIMIT:limit,LOGIN_LIMIT:limit,RSVP_LIMIT:limit,GLOBAL_WRITE_LIMIT:limit};
  const call=(path:string,value:unknown,cookie="",otherOrigin=origin)=>handleApi(new Request(origin+path,{method:"POST",headers:{Origin:otherOrigin,"Content-Type":"application/json",Cookie:cookie},body:JSON.stringify(value)}),env);
  const login=async(code:string)=>{const r=await call("/api/auth/login",{code});expect(r.status).toBe(200);return r.headers.get("set-cookie")!.split(";")[0]};
  const a=await login(codeA),b=await login(codeB);
  const path="/api/admin/template-save",p=defaultPolicies().find(p=>p.id==="do-son")!;
  const r=await call("/api/studio/create",{draft:initialDraft()},b);expect(r.status).toBe(201);const {slug}=await r.json() as {slug:string};
  expect((await call("/api/studio/"+slug+"/publish",{revision:1},b)).status).toBe(200);
  const before=await publicInvite(env.DB!,slug);expect(before).not.toBeNull();
  const payload={...p,displayName:"Đỏ Ngà",displayDescription:"Lụa ngà, thanh lịch",category:"minimal"};
  expect((await call(path,payload)).status).toBe(401);
  expect((await call(path,payload,b)).status).toBe(403);
  expect((await call(path,payload,a,"https://bad.test")).status).toBe(403);
  expect((await call(path,{...payload,displayName:"<script>"},a)).status).toBe(400);
  expect((await call(path,{...payload,displayDescription:"x".repeat(17000)},a)).status).toBe(413);
  env.WRITE_LIMIT={limit:async()=>({success:false})};const n=calls;expect((await call(path,payload,a)).status).toBe(429);expect(calls).toBe(n);env.WRITE_LIMIT=limit;
  expect((await call(path,payload,a)).status).toBe(200);
  expect((await call(path,payload,a)).status).toBe(409);
  let policy=(await templatePolicies(env.DB!)).find(x=>x.id===p.id)!;
  expect(catalogDetails(p.id,policy).name).toBe("Đỏ Ngà");
  expect(categoryMatches(policy,"minimal")).toBe(true);expect(categoryMatches(policy,"traditional")).toBe(false);
  expect(catalogMatches(policy,"do nga")).toBe(true);
  expect(await publicInvite(env.DB!,slug)).toEqual(before);
  // Older clients updating only policy fields keep the saved metadata.
  expect((await call(path,{...p,visible:false,revision:2},a)).status).toBe(200);
  const hidden=(await templatePolicies(env.DB!,true)).find(x=>x.id===p.id)!;
  expect(hidden.displayName).toBe("Đỏ Ngà");
  policy=(await templatePolicies(env.DB!)).find(x=>x.id===p.id)!;expect(policy.displayName).toBeUndefined();
  expect(await publicInvite(env.DB!,slug)).toEqual(before);
  expect((await call("/api/studio/create",{draft:initialDraft()},b)).status).toBe(403);
  expect((await call(path,{...p,revision:3,displayName:"",displayDescription:"",category:""},a)).status).toBe(200);
  policy=(await templatePolicies(env.DB!)).find(x=>x.id===p.id)!;
  expect(catalogDetails(p.id,policy).name).toBe("Đỏ Son");expect(categoryMatches(policy,"traditional")).toBe(true);
  const locked=await requestPolicies(new Request(origin+"/templates"),{...env,PILOT_ENABLED:"0"});
  expect(locked).toEqual(defaultPolicies());
 }finally{sql.close()}
});
