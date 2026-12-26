// Node-only local fixture adapter: same SQL migration and Worker handler; not a substitute for Cloudflare D1/rate limiter testing.
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHash,randomBytes} from "node:crypto";
export function localBindings({code=randomBytes(32).toString("base64url"),secret=randomBytes(32).toString("base64url"),limit=true,adminCode,adminPreview=false}={}){
 const sqlite=new DatabaseSync(":memory:");
 sqlite.exec(readFileSync(new URL("../migrations/0001_pilot.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0002_guest_planner.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0003_media_profile.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0004_personal_guest.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0005_google_oidc.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0006_wishbook.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0007_plan_interest.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0008_admin_access.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0009_template_settings.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0010_family_reviews.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0011_meal_planning_updates.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0012_memory_album.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0013_studio_portfolio.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0014_revocable_sessions_audit.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0015_pilot_orders.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0018_template_metadata.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0016_owner_data.sql",import.meta.url),"utf8"));
 sqlite.exec(readFileSync(new URL("../migrations/0017_studio_collaboration.sql",import.meta.url),"utf8"));
 const owner=randomBytes(16).toString("base64url");
 sqlite.prepare("INSERT INTO creators(id,access_hash) VALUES (?,?)").run(owner,createHash("sha256").update(code).digest("hex"));
 if(adminPreview&&!adminCode)adminCode=randomBytes(32).toString("base64url");
 if(adminCode){if(!/^[A-Za-z0-9_-]{43}$/.test(adminCode)||adminCode===code)throw Error("Invalid separate local admin code");sqlite.prepare("INSERT INTO creators(id,access_hash,role) VALUES (?,?,'admin')").run(randomBytes(16).toString("base64url"),createHash("sha256").update(adminCode).digest("hex"));}
 const DB={prepare(sql){const st=sqlite.prepare(sql);const bind=(...args)=>({first:async()=>st.get(...args)??null,all:async()=>({results:st.all(...args)}),run:async()=>({meta:{changes:Number(st.run(...args).changes)}})});return {bind,...bind()}}};
 const limiter=max=>{const counts=new Map();let minute=-1;return {async limit({key}){if(!limit)return {success:true};const now=Math.floor(Date.now()/60000);if(now!==minute){minute=now;counts.clear()}if(!counts.has(key)&&counts.size>=5000)return {success:false};const n=(counts.get(key)||0)+1;counts.set(key,n);return {success:n<=max}}}};
 const objects=new Map();const PHOTOS={async put(key,bytes){objects.set(key,new Uint8Array(bytes));return {}},async get(key){const data=objects.get(key);return data?{size:data.length,body:new Response(data).body}:null},async delete(key){objects.delete(key)}};
 const env={DB,PHOTOS,MEDIA_ENABLED:"1",MEDIA_LIMIT:limiter(6),MEDIA_READ_LIMIT:limiter(90),PILOT_ENABLED:"1",LOCAL_PILOT:"1",SESSION_SECRET:secret,READ_LIMIT:limiter(120),LOGIN_LIMIT:limiter(6),WRITE_LIMIT:limiter(20),RSVP_LIMIT:limiter(8),GLOBAL_WRITE_LIMIT:limiter(180)};
 return {env,code,sqlite,owner,adminCode}
}
