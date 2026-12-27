import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {migrations,statements,migrateSqlite} from "./migrations.mjs";
test("every migration is ordered and every parsed statement applies in SQLite",()=>{
 const a=new DatabaseSync(":memory:"),b=new DatabaseSync(":memory:");
 try{
  migrateSqlite(a);
  for(const {sql} of migrations())for(const stmt of statements(sql))b.exec(stmt);
  const schema=db=>db.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").all();
  assert.deepEqual(schema(b).map(x=>[x.type,x.name]),schema(a).map(x=>[x.type,x.name]));
 }finally{a.close();b.close()}
});
test("parser handles comments, quoted separators and multiple trigger statements",()=>{
 const input="-- note;\nCREATE TABLE t(value TEXT); INSERT INTO t VALUES ('x;''y'); /* ; */\nCREATE TRIGGER p AFTER INSERT ON t BEGIN\n UPDATE t SET value='a;b';\nEND;\nCREATE TRIGGER q AFTER DELETE ON t BEGIN\n UPDATE t SET value='c;d';\nEND;";
 assert.equal(statements(input).length,4);
 assert.throws(()=>statements("SELECT 'bad;"));
 assert.throws(()=>statements("CREATE TRIGGER x AFTER INSERT ON t BEGIN UPDATE t SET value='a';"));
});
test("V31 adds three templates while exactly retaining old metadata and policies",()=>{
 const db=new DatabaseSync(":memory:");
 try{
  const all=migrations(),before=all.filter(m=>Number(m.name.slice(0,4))<19);
  for(const {sql} of before)db.exec(sql);
  db.exec("UPDATE template_settings SET visible=0,tier='paid',featured=0,sort_order=77,revision=8,updated_at=12345,updated_by='fictional-admin',display_name='Tên mẫu thử',display_description='Mô tả thử',category='modern' WHERE template_id='lua-son'");
  const old=db.prepare("SELECT * FROM template_settings ORDER BY template_id").all();
  db.exec(all.find(m=>m.name.startsWith("0019_")).sql);
  const now=db.prepare("SELECT * FROM template_settings ORDER BY template_id").all();
  assert.equal(now.length,12);
  assert.deepEqual(now.filter(row=>old.some(o=>o.template_id===row.template_id)),old);
  assert.deepEqual(now.filter(row=>!old.some(o=>o.template_id===row.template_id)).map(row=>row.template_id),["bao-hy","buu-thiep","chuyen-minh"]);
  assert.throws(()=>db.exec("INSERT INTO template_settings(template_id,visible,tier,featured,sort_order) VALUES ('evil',1,'free',0,99)"));
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
 }finally{db.close()}
});

test("V41 appends 18 designs preserving all twelve policies and metadata",()=>{
 const db=new DatabaseSync(":memory:");
 try{
 const all=migrations();for(const {sql} of all.filter(m=>Number(m.name.slice(0,4))<20))db.exec(sql);
 db.exec("UPDATE template_settings SET visible=0, tier='paid', featured=1, revision=9, display_name='Mẫu cũ' WHERE template_id='bao-hy'");
 const old=db.prepare("SELECT * FROM template_settings ORDER BY template_id").all();
 db.exec(all.find(m=>m.name.startsWith("0020_")).sql);
 const now=db.prepare("SELECT * FROM template_settings ORDER BY template_id").all();assert.equal(now.length,30);
 assert.deepEqual(now.filter(row=>old.some(o=>o.template_id===row.template_id)),old);
 assert.equal(now.filter(row=>!old.some(o=>o.template_id===row.template_id)&&row.visible===1&&row.tier==="free").length,18);
 assert.throws(()=>db.exec("INSERT INTO template_settings(template_id,visible,tier,featured,sort_order) VALUES ('unknown',1,'free',0,99)"));
 assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
 }finally{db.close()}
});
