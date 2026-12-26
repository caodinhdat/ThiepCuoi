import {ACTIVE_MEMORY_SQL} from "./memory-policy.server";
import {MEDIA_MAX_BYTES,MEDIA_PER_INVITE,MEDIA_PER_OWNER,jpegDimensions,defaultProfile,parseProfile,type MediaAsset,type Profile} from "../lib/media";
import {type PilotEnv,ready,checkLimit,clientIp,sameOrigin,sessionOwner,randomToken,HttpError,fail,json} from "./security.server";
import {activeOwner} from "./repository.server";
export const mediaReady=(req:Request,env:PilotEnv)=>ready(req,env)&&env.MEDIA_ENABLED==="1"&&!!env.PHOTOS&&!!env.MEDIA_LIMIT&&!!env.MEDIA_READ_LIMIT;
const key=(slug:string,id:string)=>"invites/"+slug+"/"+id+".jpg";
export async function profile(db:D1Database,owner:string):Promise<Profile>{const row=await db.prepare("SELECT display_name AS displayName,workspace_name AS workspaceName,workspace_type AS workspaceType FROM creator_profiles WHERE owner_id=?").bind(owner).first<Profile>();return parseProfile(row)??defaultProfile()}
export async function saveProfile(db:D1Database,owner:string,p:Profile){await db.prepare("INSERT INTO creator_profiles(owner_id,display_name,workspace_name,workspace_type) SELECT id,?,?,? FROM creators WHERE id=? AND enabled=1 ON CONFLICT(owner_id) DO UPDATE SET display_name=excluded.display_name,workspace_name=excluded.workspace_name,workspace_type=excluded.workspace_type").bind(p.displayName,p.workspaceName,p.workspaceType,owner).run()}
export async function listMedia(db:D1Database,owner:string,slug:string):Promise<MediaAsset[]>{const rows=await db.prepare("SELECT m.id,m.bytes,m.width,m.height,m.created_at AS createdAt FROM invitation_media m JOIN invitations i ON i.slug=m.slug WHERE m.slug=? AND m.owner_id=? AND i.owner_id=? AND m.state='ready' ORDER BY m.created_at DESC LIMIT 12").bind(slug,owner,owner).all<MediaAsset>();return rows.results}
export async function readJpeg(req:Request){
 if(req.headers.get("Content-Type")!=="image/jpeg"||req.headers.has("Content-Encoding"))throw new HttpError(415,"Chỉ nhận JPEG đã nén.");
 const length=req.headers.get("Content-Length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MEDIA_MAX_BYTES))throw new HttpError(413,"Ảnh vượt 300 KB.");
 if(!req.body)throw new HttpError(400,"Thiếu ảnh.");
 const buf=new Uint8Array(MEDIA_MAX_BYTES);let size=0;const reader=req.body.getReader();
 try{while(true){const {value,done}=await reader.read();if(done)break;if(size+value.length>buf.length){await reader.cancel();throw new HttpError(413,"Ảnh vượt 300 KB.")}buf.set(value,size);size+=value.length}}finally{reader.releaseLock()}
 const bytes=buf.slice(0,size),dims=jpegDimensions(bytes);if(!dims)throw new HttpError(400,"Ảnh JPEG không hợp lệ, quá kích thước hoặc chứa metadata.");
 return {bytes,dims};
}
export async function handleUpload(req:Request,env:PilotEnv,slug:string){
 try{
  if(!mediaReady(req,env))return fail(503,"Album ảnh chưa được bật.");if(req.method!=="POST")return fail(405,"Phương thức không hỗ trợ.");if(!sameOrigin(req))return fail(403,"Nguồn không hợp lệ.");
  const ip=clientIp(req,env),db=env.DB!;await checkLimit(env.GLOBAL_WRITE_LIMIT,"all-writes");await checkLimit(env.MEDIA_LIMIT,"ip:"+ip);
  const owner=await sessionOwner(req,env,id=>checkLimit(env.MEDIA_LIMIT,"owner:"+id));if(!owner)return fail(401,"Vui lòng đăng nhập.");if(!await activeOwner(db,owner))return fail(401,"Vui lòng đăng nhập.");
  // Validate ownership before consuming the input stream.
  if(!await db.prepare("SELECT slug FROM invitations WHERE slug=? AND owner_id=? AND archived_at IS NULL").bind(slug,owner).first())return fail(404,"Không tìm thấy thiệp.");
  const {bytes,dims}=await readJpeg(req),id=randomToken(16),now=Date.now(),day=new Date(now).toISOString().slice(0,10);
  // The reservation and daily-count trigger are atomic; pending/deleting objects count against quota until cleaned up.
  const reservation=await db.prepare("INSERT INTO invitation_media(slug,id,owner_id,bytes,width,height,state,created_at) SELECT slug,?,owner_id,?,?,?,'pending',? FROM invitations WHERE slug=? AND owner_id=? AND archived_at IS NULL AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1) AND (SELECT COUNT(*) FROM invitation_media WHERE slug=?)<? AND (SELECT COUNT(*) FROM invitation_media WHERE owner_id=?)<? AND COALESCE((SELECT attempts FROM media_daily WHERE owner_id=? AND day=?),0)<20 AND COALESCE((SELECT SUM(attempts) FROM media_daily WHERE day=?),0)<300 RETURNING id").bind(id,bytes.length,dims.width,dims.height,now,slug,owner,owner,slug,MEDIA_PER_INVITE,owner,MEDIA_PER_OWNER,owner,day,day).first<{id:string}>();
  if(!reservation||reservation.id!==id)return fail(409,"Album đã đạt giới hạn ảnh hoặc lượt tải trong ngày.");
  try{
   await env.PHOTOS!.put(key(slug,id),bytes,{httpMetadata:{contentType:"image/jpeg"}});
   const updated=await db.prepare("UPDATE invitation_media SET state='ready' WHERE slug=? AND id=? AND owner_id=? AND state='pending'").bind(slug,id,owner).run();
   if(updated.meta.changes!==1)throw Error("reservation lost");
   return json({asset:{id,bytes:bytes.length,...dims,createdAt:now}},201);
  }catch{
   try{await env.PHOTOS!.delete(key(slug,id));await db.prepare("DELETE FROM invitation_media WHERE slug=? AND id=? AND owner_id=? AND state='pending'").bind(slug,id,owner).run()}catch{/* keep reservation for operator reconciliation */}
   return fail(503,"Không lưu được ảnh. Hãy thử lại sau.");
  }
 }catch(e){return e instanceof HttpError?fail(e.status,e.message):fail(503,"Album tạm bận.")}
}
export async function deleteMedia(env:PilotEnv,owner:string,slug:string,id:string){
 const db=env.DB!;
 // Transition to deleting only if neither draft nor published snapshot refers to this image. Save validates ready state inside its own SQL statement.
 const r=await db.prepare("UPDATE invitation_media SET state='deleting' WHERE slug=? AND id=? AND owner_id=? AND state IN ('ready','deleting') AND EXISTS(SELECT 1 FROM invitations i WHERE i.slug=? AND i.owner_id=? AND NOT EXISTS(SELECT 1 FROM json_each(i.draft_json,'$.wedding.details.photos') WHERE value=?) AND NOT EXISTS(SELECT 1 FROM json_each(i.published_json,'$.wedding.details.photos') WHERE value=?) AND NOT EXISTS(SELECT 1 FROM json_each(i.draft_json,'$.wedding.details.loveStory') WHERE json_extract(value,'$.photo.kind')='uploaded' AND json_extract(value,'$.photo.id')=?) AND NOT EXISTS(SELECT 1 FROM json_each(i.published_json,'$.wedding.details.loveStory') WHERE json_extract(value,'$.photo.kind')='uploaded' AND json_extract(value,'$.photo.id')=?) AND COALESCE(json_extract(i.draft_json,'$.wedding.details.coverPhoto'),'')<>? AND COALESCE(json_extract(i.published_json,'$.wedding.details.coverPhoto'),'')<>? AND COALESCE(json_extract(i.draft_json,'$.wedding.details.gift.qrPhoto'),'')<>? AND COALESCE(json_extract(i.published_json,'$.wedding.details.gift.qrPhoto'),'')<>?)").bind(slug,id,owner,slug,owner,id,id,id,id,id,id,id,id).run();
 if(r.meta.changes!==1)return false;
 try{await env.PHOTOS!.delete(key(slug,id));await db.prepare("DELETE FROM invitation_media WHERE slug=? AND id=? AND owner_id=? AND state='deleting'").bind(slug,id,owner).run();return true}catch{return false}
}
export async function handlePhoto(req:Request,env:PilotEnv,slug:string,id:string){
 try{
  if(!mediaReady(req,env))return fail(404,"Ảnh không khả dụng.");if(!["GET","HEAD"].includes(req.method))return fail(405,"Phương thức không hỗ trợ.");
  if(req.headers.has("Range"))return fail(416,"Không hỗ trợ tải một phần.");
  await checkLimit(env.MEDIA_READ_LIMIT,"ip:"+clientIp(req,env));await checkLimit(env.READ_LIMIT,clientIp(req,env));
  const owner=await sessionOwner(req,env);
  // One bounded index lookup; public visibility requires exact published snapshot reference and the corresponding enabled section.
  const allowed=await env.DB!.prepare("SELECT m.bytes FROM invitation_media m JOIN invitations i ON i.slug=m.slug AND i.owner_id=m.owner_id JOIN creators c ON c.id=i.owner_id WHERE m.slug=? AND m.id=? AND m.state='ready' AND c.enabled=1 AND (i.owner_id=? OR (i.published_json IS NOT NULL AND ((json_extract(i.published_json,'$.wedding.details.showAlbum')=1 AND EXISTS(SELECT 1 FROM json_each(i.published_json,'$.wedding.details.photos') WHERE value=?)) OR json_extract(i.published_json,'$.wedding.details.coverPhoto')=? OR (NOT "+ACTIVE_MEMORY_SQL("i")+" AND json_extract(i.published_json,'$.wedding.details.showStory')=1 AND EXISTS(SELECT 1 FROM json_each(i.published_json,'$.wedding.details.loveStory') WHERE json_extract(value,'$.photo.kind')='uploaded' AND json_extract(value,'$.photo.id')=?)) OR (NOT "+ACTIVE_MEMORY_SQL("i")+" AND json_extract(i.published_json,'$.wedding.details.gift.enabled')=1 AND json_extract(i.published_json,'$.wedding.details.gift.qrPhoto')=?))))").bind(slug,id,owner??"",id,id,id,id).first<{bytes:number}>();
  if(!allowed)return fail(404,"Ảnh không khả dụng.");
  const obj=await env.PHOTOS!.get(key(slug,id));if(!obj||obj.size!==allowed.bytes)return fail(404,"Ảnh không khả dụng.");
  if(req.method==="HEAD")await obj.body.cancel();
  return new Response(req.method==="HEAD"?null:obj.body,{headers:{"Content-Type":"image/jpeg","Content-Length":String(allowed.bytes),"Cache-Control":"private, no-store","Content-Disposition":"inline","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
 }catch(e){return e instanceof HttpError?fail(e.status,e.message):fail(503,"Ảnh tạm không khả dụng.")}
}
export async function mediaUsage(db:D1Database,owner:string){
 const day=new Date().toISOString().slice(0,10);
 const row=await db.prepare("SELECT COUNT(*) AS count,COALESCE(SUM(bytes),0) AS bytes,COALESCE((SELECT attempts FROM media_daily WHERE owner_id=? AND day=?),0) AS attempts FROM invitation_media WHERE owner_id=?").bind(owner,day,owner).first<{count:number;bytes:number;attempts:number}>();
 return {...(row??{count:0,bytes:0,attempts:0}),maxCount:MEDIA_PER_OWNER,maxAttempts:20};
}
