import {type OwnerDataRecord,type DeletionRequest,type AdminDeletionRequest,parseArchiveChange,parseDeletionChange} from "../lib/owner-data";
import {parseDraft} from "../lib/lifecycle";
import {defaultGift} from "../lib/invitation-media";
import {type PilotEnv,ready,sameOrigin,clientIp,checkLimit,sessionOwner,readJson,HttpError,fail,json} from "./security.server";
import {activeOwner} from "./repository.server";

const activeGuard="EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)";
export async function ownerDataRecords(db:D1Database,owner:string):Promise<OwnerDataRecord[]>{
 const {results}=await db.prepare("SELECT slug,json_extract(draft_json,'$.wedding.groom') AS groom,json_extract(draft_json,'$.wedding.bride') AS bride,json_extract(draft_json,'$.wedding.date') AS date,archived_at AS archivedAt,published_json IS NOT NULL AS published,revision,response_count AS responseCount FROM invitations WHERE owner_id=? AND "+activeGuard+" ORDER BY archived_at IS NOT NULL,updated_at DESC,slug LIMIT 20").bind(owner,owner).all<Omit<OwnerDataRecord,"published">&{published:number}>();
 return results.map(r=>({...r,published:r.published===1}));
}
export async function setArchived(db:D1Database,owner:string,slug:string,revision:number,archive:boolean){
 const now=Date.now();
 // Same-row check, revision and publication are updated atomically; cannot race with publish or revive an old review.
 const sql=archive
  ?"UPDATE invitations SET archived_at=?,published_json=NULL,previous_schedule_json=NULL,schedule_changed_at=NULL,revision=revision+1,updated_at=? WHERE slug=? AND owner_id=? AND revision=? AND archived_at IS NULL AND "+activeGuard
  :"UPDATE invitations SET archived_at=NULL,revision=revision+1,updated_at=? WHERE slug=? AND owner_id=? AND revision=? AND archived_at IS NOT NULL AND "+activeGuard;
 const result=await db.prepare(sql+" RETURNING slug").bind(...(archive?[now]:[]),now,slug,owner,revision,owner).first<{slug:string}>();
 return result?.slug===slug;
}
export async function adminDeletionRequests(db:D1Database,actor:string):Promise<AdminDeletionRequest[]>{
 const {results}=await db.prepare("SELECT owner_id AS ownerId,revision,requested_at AS requestedAt FROM account_deletion_requests WHERE state='requested' AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1 AND role='admin') ORDER BY requested_at ASC,owner_id LIMIT 20").bind(actor).all<AdminDeletionRequest>();
 return results;
}
export async function readDeletionRequest(db:D1Database,owner:string):Promise<DeletionRequest>{
 return db.prepare("SELECT state,revision,updated_at AS updatedAt,requested_at AS requestedAt FROM account_deletion_requests WHERE owner_id=? AND "+activeGuard).bind(owner,owner).first<NonNullable<DeletionRequest>>();
}
export async function saveDeletionRequest(db:D1Database,owner:string,revision:number,request:boolean){
 const now=Date.now();
 const r=request&&revision===0
  ?await db.prepare("INSERT INTO account_deletion_requests(owner_id,state,revision,updated_at,requested_at) SELECT id,'requested',1,?,? FROM creators WHERE id=? AND enabled=1 ON CONFLICT(owner_id) DO NOTHING").bind(now,now,owner).run()
  :await db.prepare("UPDATE account_deletion_requests SET state=?,revision=revision+1,updated_at=?,requested_at=CASE WHEN ?=1 THEN ? ELSE requested_at END WHERE owner_id=? AND revision=? AND state=? AND "+activeGuard).bind(request?"requested":"cancelled",now,request?1:0,now,owner,revision,request?"cancelled":"requested",owner).run();
 return r.meta.changes===1;
}

export async function invitationTextExport(db:D1Database,owner:string,slug:string){
 // Explicit column allowlists, never return technical identifiers, photo references, ownership credentials or tokens.
 const available=await db.prepare("SELECT draft_json AS draftJson,archived_at AS archivedAt FROM invitations WHERE slug=? AND owner_id=? AND "+activeGuard).bind(slug,owner,owner).first<{draftJson:string;archivedAt:number|null}>();
 if(!available)return null;
 const draft=parseDraft(JSON.parse(available.draftJson));if(!draft)return null;
 if(draft.wedding.details){draft.wedding.details={...draft.wedding.details,photos:[],coverPhoto:null,gift:defaultGift(),...(draft.wedding.details.loveStory?{loveStory:draft.wedding.details.loveStory.map(({photo,...text})=>({...text,...(photo?.caption?{photoCaption:photo.caption}:{})}))}:{})};}
 const guests=await db.prepare("SELECT g.name,g.group_name AS 'group',g.invited FROM invitation_guests g JOIN invitations i ON i.slug=g.slug WHERE i.slug=? AND i.owner_id=? AND "+activeGuard+" ORDER BY g.created_at,g.id LIMIT 200").bind(slug,owner,owner).all<{name:string;group:string;invited:number}>();
 const responses=await db.prepare("SELECT r.name,r.attendance,r.guests,r.children,r.wish,r.created_at AS createdAt,r.wish_consent AS wishConsent,r.wish_approved AS wishApproved,r.source FROM responses r JOIN invitations i ON i.slug=r.slug WHERE i.slug=? AND i.owner_id=? AND "+activeGuard+" ORDER BY r.created_at,r.request_id LIMIT 500").bind(slug,owner,owner).all<{name:string;attendance:"yes"|"no";guests:number;children:number|null;wish:string;createdAt:number;wishConsent:number;wishApproved:number;source:"online"|"phone"}>();
 if(!await activeOwner(db,owner))return null;
 return {format:"hy-studio-invitation-text-v1",exportedAt:Date.now(),archived:available.archivedAt!==null,draft,guests:guests.results.map(r=>({...r,invited:r.invited===1})),responses:responses.results.map(r=>({...r,wishConsent:r.wishConsent===1,wishApproved:r.wishApproved===1}))};
}
export async function handleOwnerDataApi(req:Request,env:PilotEnv):Promise<Response>{
 try{
  if(!ready(req,env))return fail(503,"Pilot chưa được cấu hình.");
  if(req.method!=="POST")return fail(405,"Phương thức không hỗ trợ.");
  if(!sameOrigin(req))return fail(403,"Nguồn yêu cầu không hợp lệ.");
  const path=new URL(req.url).pathname,invite=/^\/api\/data\/([A-Za-z0-9_-]{22})\/(archive|restore|export)$/.exec(path),account=/^\/api\/data\/account\/(request|cancel)$/.exec(path);
  if(!invite&&!account)return fail(404,"Không tìm thấy.");
  const ip=clientIp(req,env),db=env.DB!;
  await checkLimit(env.GLOBAL_WRITE_LIMIT,"all-writes");await checkLimit(env.WRITE_LIMIT,ip);
  const body=await readJson(req);
  const owner=await sessionOwner(req,env,id=>checkLimit(env.WRITE_LIMIT,"owner:"+id));if(!owner)return fail(401,"Vui lòng đăng nhập lại.");
  if(!await activeOwner(db,owner))return fail(401,"Vui lòng đăng nhập lại.");
  if(invite){
   const [,slug,action]=invite;
   if(action==="export"){
    // Owner portability format, not a paid CSV tool or a restore/archive backup.
    if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).join(",")!=="confirmed"||(body as Record<string,unknown>).confirmed!==true)return fail(400,"Xác nhận tải dữ liệu riêng tư.");
    const data=await invitationTextExport(db,owner,slug);
    return data?json({data}):fail(404,"Không tìm thấy thiệp.");
   }
   const input=parseArchiveChange(body);if(!input)return fail(400,"Cần xác nhận và phiên bản hiện tại.");
   if(!await db.prepare("SELECT slug FROM invitations WHERE slug=? AND owner_id=?").bind(slug,owner).first())return fail(404,"Không tìm thấy thiệp.");
   if(!await setArchived(db,owner,slug,input.revision,action==="archive"))return fail(409,"Trạng thái thiệp đã thay đổi. Tải lại.");
   return json({records:await ownerDataRecords(db,owner)});
  }
  const input=parseDeletionChange(body);if(!input)return fail(400,"Cần xác nhận và phiên bản hiện tại.");
  if(!await saveDeletionRequest(db,owner,input.revision,account![1]==="request"))return fail(409,"Yêu cầu đã thay đổi. Tải lại.");
  return json({deletion:await readDeletionRequest(db,owner)});
 }catch(e){return e instanceof HttpError?fail(e.status,e.message):fail(503,"Dữ liệu tạm không khả dụng. Thử lại sau.")}
}
