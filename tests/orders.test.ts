import {afterEach,beforeEach,describe,expect,it} from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {handleApi} from "../app/server/api.server";
import {digest,type PilotEnv,type Limiter} from "../app/server/security.server";
import {ORDER_CAP,parseOrderRequest,parseOrderCancel,parseOrderResolve} from "../app/lib/orders";
import {adminOrders,ownerOrders} from "../app/server/orders.server";
const directory=new URL("../migrations/",import.meta.url);
class Db {
 sql=new DatabaseSync(":memory:");
 count=0;
 constructor(){for(const name of readdirSync(directory).filter(n=>n.endsWith(".sql")).sort())this.sql.exec(readFileSync(new URL(name,directory),"utf8"))}
 prepare(query:string){this.count++;const st=this.sql.prepare(query);
  const wrap=(args:unknown[])=>({first:async()=>st.get(...args as never[])??null,all:async()=>({results:st.all(...args as never[])}),run:async()=>({meta:{changes:Number(st.run(...args as never[]).changes)}})});
  return {bind:(...args:unknown[])=>wrap(args),...wrap([])}
 }
}
const ids={a:"A".repeat(22),b:"B".repeat(22),admin:"C".repeat(22)},codes={a:"a".repeat(43),b:"b".repeat(43),admin:"c".repeat(43)};
const allow:Limiter={limit:async()=>({success:true})},deny:Limiter={limit:async()=>({success:false})};
const base="http://localhost:5173",create="/api/studio/order-request",cancel="/api/studio/order-cancel",resolve="/api/admin/order-resolve";
let db:Db,env:PilotEnv,cookies:Record<keyof typeof ids,string>;
const call=(path:string,data:unknown={},cookie?:string,headers:Record<string,string>={})=>handleApi(new Request(base+path,{method:"POST",headers:{Origin:base,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{}),...headers},body:JSON.stringify(data)}),env);
const intent=(extra={})=>({id:crypto.randomUUID(),plan:"studio",quantity:6,settingsRevision:1,confirmed:true,...extra});
beforeEach(async()=>{
 db=new Db();env={DB:db as unknown as D1Database,SESSION_SECRET:"test-fixture-".repeat(5),PILOT_ENABLED:"1",LOCAL_PILOT:"1",READ_LIMIT:allow,LOGIN_LIMIT:allow,WRITE_LIMIT:allow,RSVP_LIMIT:allow,GLOBAL_WRITE_LIMIT:allow};
 cookies={} as typeof cookies;
 for(const key of ["a","b","admin"] as const){
  db.sql.prepare("INSERT INTO creators(id,access_hash,role) VALUES(?,?,?)").run(ids[key],await digest(codes[key]),key==="admin"?"admin":"user");
  const r=await call("/api/auth/login",{code:codes[key]});expect(r.status).toBe(200);cookies[key]=r.headers.get("set-cookie")!.split(";")[0];
 }
});
afterEach(()=>db.sql.close());
describe("provider-independent pilot requests",()=>{
 it("validates intent, rejects injected payment and owner properties",()=>{
  const v=intent();expect(parseOrderRequest(v)).toEqual(v);
  for(const change of [{plan:"free"},{quantity:21},{settingsRevision:0},{confirmed:false},{ownerId:ids.a},{total:1},{paid:true},{id:"bad"}])expect(parseOrderRequest({...v,...change})).toBeNull();
  expect(parseOrderCancel({id:v.id})).toEqual({id:v.id});expect(parseOrderCancel({id:v.id,ownerId:ids.b})).toBeNull();
  expect(parseOrderResolve({id:v.id,ownerId:ids.a,status:"approved",confirmed:true})?.status).toBe("approved");
  expect(parseOrderResolve({id:v.id,ownerId:ids.a,status:"paid",confirmed:true})).toBeNull();
 });
 it("snapshots server price, bounds pending and retries, isolates owner history and rejects stale prices",async()=>{
  const v=intent(),a=await call(create,v,cookies.a);expect(a.status).toBe(201);
  expect((await a.json()).order).toMatchObject({total:798000,unitPrice:399000,packages:2,status:"pending"});
  expect((await call(create,v,cookies.a)).status).toBe(201);
  expect((await call(create,{...v,quantity:5},cookies.a)).status).toBe(409);
  expect((await call(create,intent(),cookies.a)).status).toBe(409);
  expect((await ownerOrders(env.DB!,ids.a)).length).toBe(1);expect(await ownerOrders(env.DB!,ids.b)).toEqual([]);
  expect((await call(cancel,{id:v.id},cookies.b)).status).toBe(409);
  expect((await call("/api/admin/settings-save",{couplePrice:199000,studioPrice:499000,acceptInterest:true,revision:1},cookies.admin)).status).toBe(200);
  expect((await call(create,v,cookies.a)).status).toBe(201);
  expect((await ownerOrders(env.DB!,ids.a))[0].total).toBe(798000);
  expect((await call(create,intent(),cookies.b)).status).toBe(409);
  const b=await call(create,intent({settingsRevision:2}),cookies.b);expect(b.status).toBe(201);expect((await b.json()).order.total).toBe(998000);
  expect((await call(cancel,{id:v.id},cookies.a)).status).toBe(200);
  expect((await call(cancel,{id:v.id},cookies.a)).status).toBe(200);
 });
 it("requires admin, terminal event cannot change or grant entitlement, owner cancellation wins race",async()=>{
  const v=intent();expect((await call(create,v,cookies.a)).status).toBe(201);
  const body={id:v.id,ownerId:ids.a,status:"approved",confirmed:true};
  expect((await call(resolve,body,cookies.b)).status).toBe(403);
  expect((await adminOrders(env.DB!,ids.b,false,1)).orders).toEqual([]);
  expect((await call(resolve,{...body,ownerId:ids.b},cookies.admin)).status).toBe(409);
  expect((await call(resolve,body,cookies.admin)).status).toBe(200);
  expect((await call(resolve,body,cookies.admin)).status).toBe(200);
  expect((await call(resolve,{...body,status:"rejected"},cookies.admin)).status).toBe(409);
  expect((await call(cancel,{id:v.id},cookies.a)).status).toBe(409);
  const orders=(await adminOrders(env.DB!,ids.admin,false,1)).orders;
  expect(orders[0]).toMatchObject({status:"approved",resolvedBy:ids.admin,ownerId:ids.a});expect(orders[0].resolvedAt).not.toBeNull();
  expect((await ownerOrders(env.DB!,ids.a))[0]).not.toHaveProperty("resolvedBy");
  expect(db.sql.prepare("SELECT paid_plan,paid_until,access_revision FROM creators WHERE id=?").get(ids.a)).toEqual({paid_plan:"free",paid_until:0,access_revision:1});
  expect(()=>db.sql.prepare("UPDATE pilot_orders SET total=1000 WHERE id=?").run(v.id)).toThrow();
  const next=intent();expect((await call(create,next,cookies.a)).status).toBe(201);expect((await call(cancel,{id:next.id},cookies.a)).status).toBe(200);
  expect((await call(resolve,{...body,id:next.id},cookies.admin)).status).toBe(409);
 });
 it("honors paused settings, roles, origin, cap, size and rate before D1",async()=>{
  const v=intent();expect((await call(create,v)).status).toBe(401);expect((await call(create,v,cookies.admin)).status).toBe(409);
  expect((await call(create,v,cookies.a,{Origin:"https://other.test"})).status).toBe(403);
  expect((await call(create,{...v,padding:"x".repeat(20000)},cookies.a)).status).toBe(413);
  env.WRITE_LIMIT=deny;const n=db.count;expect((await call(create,v,cookies.a)).status).toBe(429);expect(db.count).toBe(n);env.WRITE_LIMIT=allow;
  expect((await call("/api/admin/settings-save",{couplePrice:149000,studioPrice:399000,acceptInterest:false,revision:1},cookies.admin)).status).toBe(200);
  expect((await call(create,intent({settingsRevision:2}),cookies.a)).status).toBe(409);
  expect((await call("/api/admin/settings-save",{couplePrice:149000,studioPrice:399000,acceptInterest:true,revision:2},cookies.admin)).status).toBe(200);
  for(let i=0;i<ORDER_CAP;i++){const x=intent({settingsRevision:3});expect((await call(create,x,cookies.a)).status).toBe(201);expect((await call(cancel,{id:x.id},cookies.a)).status).toBe(200)}
  expect((await call(create,intent({settingsRevision:3}),cookies.a)).status).toBe(409);expect((await ownerOrders(env.DB!,ids.a)).length).toBe(ORDER_CAP);
  expect((await adminOrders(env.DB!,ids.admin,false,1)).hasNext).toBe(true);
  db.sql.prepare("UPDATE creators SET enabled=0 WHERE id=?").run(ids.a);
  expect((await call(create,v,cookies.a)).status).toBe(401);expect(await ownerOrders(env.DB!,ids.a)).toEqual([]);
 });
});
