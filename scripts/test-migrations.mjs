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
