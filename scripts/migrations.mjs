// Local test helpers only: never contact or mutate a remote database.
// Keep migration order identical in all Node/Workerd fixtures.
import {readFileSync,readdirSync} from "node:fs";
const directory=new URL("../migrations/",import.meta.url);
export function migrations(){
 const files=readdirSync(directory).filter(n=>/^\d{4}_[a-z0-9_]+\.sql$/.test(n)).sort();
 for(let i=0;i<files.length;i++)if(Number(files[i].slice(0,4))!==i+1)throw Error("Missing or duplicate migration number: "+files[i]);
 return files.map(name=>({name,sql:readFileSync(new URL(name,directory),"utf8")}));
}
export function migrateSqlite(db){for(const {sql} of migrations())db.exec(sql);}
// D1 batch needs a single complete statement per prepared query. Handle
// semicolons in quoted strings/comments and CREATE TRIGGER ... END; bodies.
// Repository convention: a trigger's final END; starts on its own line.
export function statements(sql){
 const result=[];let buf="",quote="",lineComment=false,blockComment=false;
 for(let i=0;i<sql.length;i++){
  const ch=sql[i],next=sql[i+1];
  if(lineComment){if(ch==="\n"){lineComment=false;buf+="\n"}continue}
  if(blockComment){if(ch==="*"&&next==="/"){i++;blockComment=false;buf+=" "}continue}
  if(quote){buf+=ch;if(ch===quote){if(next===quote){buf+=next;i++}else quote=""}continue}
  if(ch==="-"&&next==="-"){lineComment=true;i++;continue}
  if(ch==="/"&&next==="*"){blockComment=true;i++;continue}
  if(ch==="'"||ch==='"'||ch==="`"||ch==="["){quote=ch==="["?"]":ch;buf+=ch;continue}
  if(ch===";"){
   const trigger=/^\s*CREATE\s+(?:TEMP(?:ORARY)?\s+)?TRIGGER\b/i.test(buf);
   if(trigger&&!/(?:^|\n)[ \t]*END[ \t]*$/i.test(buf)){buf+=ch;continue}
   if(buf.trim())result.push(buf.trim());buf="";continue;
  }
  buf+=ch;
 }
 if(quote||blockComment||buf.trim())throw Error("Unterminated SQL statement; require semicolon and standalone END; in triggers.");
 return result;
}
export async function migrateD1(db){for(const {sql} of migrations())await db.batch(statements(sql).map(s=>db.prepare(s)));}
