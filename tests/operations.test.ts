import {describe,it,expect} from "vitest";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {operationCounts} from "../app/server/operations.server";
describe("admin operations aggregate only",()=>{
 it("checks admin within query and never returns private fields",async()=>{
 const sql=new DatabaseSync(":memory:");
 try{
  for(const f of readdirSync(new URL("../migrations/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(new URL("../migrations/"+f,import.meta.url),"utf8"));
  sql.exec("INSERT INTO creators(id,access_hash,role) VALUES ('a','hashA','admin'),('b','hashB','user'); INSERT INTO invitations(slug,owner_id,draft_json,published_json,updated_at) VALUES ('s','b','private-data','snapshot-data',0); INSERT INTO media_daily(owner_id,day,attempts) VALUES ('b','2026-12-26',12),('b','2026-12-25',50);");
  const db={prepare(query:string){return {bind(...args:never[]){return {first:async()=>sql.prepare(query).get(...args)??null}}}}} as unknown as D1Database;
  const now=Date.UTC(2026,11,26);
  expect(await operationCounts(db,"b",now)).toBeNull();
  const r=await operationCounts(db,"a",now);expect(r).toMatchObject({creators:2,enabled:2,invitations:1,published:1,todayUploads:12,photos:0,responses:0});
  expect(JSON.stringify(r)).not.toMatch(/private-data|snapshot-data|hashA|hashB/);
  sql.exec("UPDATE creators SET enabled=0 WHERE id='a'");
  expect(await operationCounts(db,"a",now)).toBeNull();
 }finally{sql.close()}
 });
});
