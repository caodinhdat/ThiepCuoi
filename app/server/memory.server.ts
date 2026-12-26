import {MEMORY_PHOTOS_PER_INVITE,MEMORY_PHOTOS_PER_OWNER,safeGuestJpeg,parseMemorySettings,type MemorySettings,type MemoryPhoto,type PublicMemory} from "../lib/memory";
import {validSlug} from "../lib/lifecycle";
import {type PilotEnv,ready,checkLimit,clientIp,sameOrigin,sessionOwner,randomToken,HttpError,fail,json,readJson,verifyTurnstile} from "./security.server";
import {mediaReady,readJpeg} from "./media.server";
import {activeOwner,ownerInvite} from "./repository.server";
import {PAST_WEDDING_SQL,ACTIVE_MEMORY_SQL} from "./memory-policy.server";
const key=(slug:string,id:string)=>"memories/"+slug+"/"+id+".jpg";
const object=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
export async function publicMemory(db:D1Database,slug:string,available:boolean):Promise<(PublicMemory&{mediaAvailable:boolean})|null>{
 const setting=await db.prepare("SELECT m.allow_upload AS allowUpload,c.enabled AS ownerEnabled FROM invitations i JOIN creators c ON c.id=i.owner_id JOIN invitation_memory m ON m.slug=i.slug WHERE i.slug=? AND m.enabled=1 AND "+PAST_WEDDING_SQL("i")).bind(slug).first<{allowUpload:number;ownerEnabled:number}>();
 if(!setting)return null;
 const canMedia=available&&setting.ownerEnabled===1;
 const photos=canMedia?(await db.prepare("SELECT id,width,height FROM memory_photos WHERE slug=? AND state='approved' ORDER BY created_at DESC,id LIMIT 12").bind(slug).all<PublicMemory["photos"][number]>()).results:[];
 return {active:true,mediaAvailable:canMedia,allowUpload:canMedia&&setting.allowUpload===1,photos};
}
export async function ownerMemory(db:D1Database,owner:string,slug:string,available:boolean):Promise<MemorySettings>{
 const s=await db.prepare("SELECT COALESCE(m.enabled,0) AS enabled,COALESCE(m.allow_upload,0) AS allowUpload,COALESCE(m.revision,0) AS revision,CASE WHEN "+PAST_WEDDING_SQL("i")+" THEN 1 ELSE 0 END AS eligible FROM invitations i LEFT JOIN invitation_memory m ON m.slug=i.slug WHERE i.slug=? AND i.owner_id=?").bind(slug,owner).first<{enabled:number;allowUpload:number;revision:number;eligible:number}>();
 const photos=available?(await db.prepare("SELECT id,bytes,width,height,state,created_at AS createdAt FROM memory_photos WHERE slug=? AND owner_id=? ORDER BY created_at DESC,id LIMIT 12").bind(slug,owner).all<MemoryPhoto>()).results:[];
 return {enabled:s?.enabled===1,allowUpload:s?.allowUpload===1,revision:s?.revision??0,eligible:s?.eligible===1,available,photos};
}
async function upload(req:Request,env:PilotEnv,slug:string,verify:typeof verifyTurnstile){
 if(!mediaReady(req,env))return fail(503,"Kho ảnh kỷ niệm chưa được bật.");
 const db=env.DB!,ip=clientIp(req,env);
 await checkLimit(env.MEDIA_LIMIT,"ip:"+ip);await checkLimit(env.MEDIA_LIMIT,"memory:"+slug);await checkLimit(env.RSVP_LIMIT,ip);
 if(req.headers.get("X-Photo-Consent")!=="1")return fail(400,"Bạn cần đồng ý cho cặp đôi lưu và duyệt ảnh.");
 const state=await db.prepare("SELECT i.owner_id AS owner FROM invitations i JOIN creators c ON c.id=i.owner_id JOIN invitation_memory m ON m.slug=i.slug WHERE i.slug=? AND c.enabled=1 AND m.enabled=1 AND m.allow_upload=1 AND "+PAST_WEDDING_SQL("i")).bind(slug).first<{owner:string}>();
 if(!state)return fail(404,"Không nhận thêm ảnh kỷ niệm.");
 await checkLimit(env.MEDIA_LIMIT,"owner:"+state.owner);
 // Verification is scoped to this slug and action, never a reusable invite token.
 if(!await verify(req,env,req.headers.get("X-Turnstile-Token"),slug,fetch,"memory_upload"))return fail(403,"Không xác minh được. Vui lòng thử lại.");
 const {bytes,dims}=await readJpeg(req);if(!safeGuestJpeg(bytes))return fail(400,"Ảnh chứa dữ liệu không hỗ trợ. Vui lòng thử ảnh khác.");
 const now=Date.now(),day=new Date(now).toISOString().slice(0,10),id=randomToken(16);
 const reservation=await db.prepare("INSERT INTO memory_photos(slug,id,owner_id,bytes,width,height,state,created_at) SELECT i.slug,?,i.owner_id,?,?,?,'uploading',? FROM invitations i JOIN creators c ON c.id=i.owner_id JOIN invitation_memory m ON m.slug=i.slug WHERE i.slug=? AND c.enabled=1 AND m.enabled=1 AND m.allow_upload=1 AND "+PAST_WEDDING_SQL("i")+" AND (SELECT COUNT(*) FROM memory_photos WHERE slug=i.slug)<? AND (SELECT COUNT(*) FROM memory_photos WHERE owner_id=i.owner_id)<? AND COALESCE((SELECT attempts FROM media_daily WHERE owner_id=i.owner_id AND day=?),0)<20 AND COALESCE((SELECT SUM(attempts) FROM media_daily WHERE day=?),0)<300 RETURNING id").bind(id,bytes.length,dims.width,dims.height,now,slug,MEMORY_PHOTOS_PER_INVITE,MEMORY_PHOTOS_PER_OWNER,day,day).first<{id:string}>();
 if(!reservation)return fail(409,"Album đã đạt giới hạn ảnh hoặc lượt tải trong ngày.");
 try{
  await env.PHOTOS!.put(key(slug,id),bytes,{httpMetadata:{contentType:"image/jpeg"}});
  const saved=await db.prepare("UPDATE memory_photos SET state='pending' WHERE slug=? AND id=? AND state='uploading'").bind(slug,id).run();
  if(saved.meta.changes!==1)throw Error("reservation lost");
  return json({ok:true},201);
 }catch{
  try{await env.PHOTOS!.delete(key(slug,id));await db.prepare("DELETE FROM memory_photos WHERE slug=? AND id=? AND state='uploading'").bind(slug,id).run()}catch{/* keep reservation for operator reconciliation */}
  return fail(503,"Không lưu được ảnh. Thử lại sau.");
 }
}
export async function handleMemoryApi(req:Request,env:PilotEnv,slug:string,action:string,verify=verifyTurnstile):Promise<Response>{
 try{
  if(!ready(req,env))return fail(503,"Pilot chưa được cấu hình.");
  if(req.method!=="POST")return fail(405,"Phương thức không hỗ trợ.");
  if(!sameOrigin(req))return fail(403,"Nguồn yêu cầu không hợp lệ.");
  if(!validSlug(slug))return fail(404,"Không tìm thấy.");
  const db=env.DB!,ip=clientIp(req,env);
  await checkLimit(env.GLOBAL_WRITE_LIMIT,"all-writes");
  if(action==="upload")return await upload(req,env,slug,verify);
  await checkLimit(env.WRITE_LIMIT,ip);
  const owner=await sessionOwner(req,env);if(!owner)return fail(401,"Vui lòng đăng nhập.");
  await checkLimit(env.WRITE_LIMIT,"owner:"+owner);
  if(!await activeOwner(db,owner))return fail(401,"Vui lòng đăng nhập.");
  const b=object(await readJson(req));
  const invitation=await ownerInvite(db,owner,slug);if(!invitation)return fail(404,"Không tìm thấy thiệp.");
  if(invitation.archivedAt)return fail(409,"Thiệp đã lưu trữ. Khôi phục trước khi quản lý.");
  const available=mediaReady(req,env);
  if(action==="settings"){
   const s=parseMemorySettings(b);if(!s||s.allowUpload&&!available)return fail(400,"Cài đặt không hợp lệ hoặc kho ảnh chưa bật.");
   const result=await db.prepare("INSERT INTO invitation_memory(slug,enabled,allow_upload,revision) SELECT i.slug,?,?,1 FROM invitations i WHERE i.slug=? AND i.owner_id=? AND i.revision=? AND (?=0 OR "+PAST_WEDDING_SQL("i")+") AND COALESCE((SELECT revision FROM invitation_memory WHERE slug=i.slug),0)=? ON CONFLICT(slug) DO UPDATE SET enabled=excluded.enabled,allow_upload=excluded.allow_upload,revision=invitation_memory.revision+1 WHERE invitation_memory.revision=?").bind(s.enabled?1:0,s.allowUpload?1:0,slug,owner,s.inviteRevision,s.enabled?1:0,s.revision,s.revision).run();
   return result.meta.changes===1?json({settings:await ownerMemory(db,owner,slug,available)}):fail(409,"Thiệp phải đã xuất bản và qua tất cả ngày lễ hoặc cài đặt đã đổi. Tải lại để kiểm tra.");
  }
  if(!available)return fail(503,"Kho ảnh chưa bật.");
  if(!validSlug(b.id))return fail(400,"Ảnh không hợp lệ.");
  if(action==="moderate"){
   if(typeof b.approved!=="boolean")return fail(400,"Trạng thái không hợp lệ.");
   const result=await db.prepare("UPDATE memory_photos SET state=? WHERE slug=? AND id=? AND owner_id=? AND state IN('pending','approved') AND EXISTS(SELECT 1 FROM invitations WHERE slug=? AND owner_id=?)").bind(b.approved?"approved":"pending",slug,b.id,owner,slug,owner).run();
   return result.meta.changes===1?json({ok:true}):fail(404,"Không tìm thấy ảnh.");
  }
  if(action==="remove"){
   const result=await db.prepare("UPDATE memory_photos SET state='deleting' WHERE slug=? AND id=? AND owner_id=? AND state IN('pending','approved','deleting') AND EXISTS(SELECT 1 FROM invitations WHERE slug=? AND owner_id=?)").bind(slug,b.id,owner,slug,owner).run();
   if(result.meta.changes!==1)return fail(404,"Không tìm thấy ảnh.");
   try{await env.PHOTOS!.delete(key(slug,b.id));await db.prepare("DELETE FROM memory_photos WHERE slug=? AND id=? AND owner_id=? AND state='deleting'").bind(slug,b.id,owner).run();return json({ok:true})}catch{return fail(503,"Ảnh đã được ẩn, chưa xoá được khỏi kho. Thử lại sau.")}
  }
  return fail(404,"Không tìm thấy.");
 }catch(e){return e instanceof HttpError?fail(e.status,e.message):fail(503,"Album kỷ niệm tạm bận.")}
}
export async function handleMemoryPhoto(req:Request,env:PilotEnv,slug:string,id:string){
 try{
  if(!mediaReady(req,env))return fail(404,"Ảnh không khả dụng.");
  if(!["GET","HEAD"].includes(req.method))return fail(405,"Phương thức không hỗ trợ.");
  if(req.headers.has("Range"))return fail(416,"Không hỗ trợ tải một phần.");
  await checkLimit(env.MEDIA_READ_LIMIT,"ip:"+clientIp(req,env));await checkLimit(env.READ_LIMIT,clientIp(req,env));
  const owner=await sessionOwner(req,env),download=new URL(req.url).searchParams.get("download")==="1";
  const allowed=await env.DB!.prepare("SELECT p.bytes FROM memory_photos p JOIN invitations i ON i.slug=p.slug AND i.owner_id=p.owner_id JOIN creators c ON c.id=i.owner_id WHERE p.slug=? AND p.id=? AND c.enabled=1 AND p.state IN('pending','approved') AND (i.owner_id=? OR (?=0 AND p.state='approved' AND "+ACTIVE_MEMORY_SQL("i")+"))").bind(slug,id,owner??"",download?1:0).first<{bytes:number}>();
  if(!allowed)return fail(404,"Ảnh không khả dụng.");
  const obj=await env.PHOTOS!.get(key(slug,id));if(!obj||obj.size!==allowed.bytes)return fail(404,"Ảnh không khả dụng.");
  if(req.method==="HEAD")await obj.body.cancel();
  return new Response(req.method==="HEAD"?null:obj.body,{headers:{"Content-Type":"image/jpeg","Content-Length":String(allowed.bytes),"Cache-Control":"private, no-store","Content-Disposition":download?'attachment; filename="ky-niem-'+id+'.jpg"':"inline","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
 }catch(e){return e instanceof HttpError?fail(e.status,e.message):fail(503,"Ảnh tạm không khả dụng.")}
}
