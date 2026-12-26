import {weddingForGuest} from "../lib/wedding";
import {ACTIVE_MEMORY_SQL} from "./memory-policy.server";
import {TEMPLATE_ALLOWED_SQL} from "./template-policy.server";
import {mediaReferences,publicDetails} from "../lib/invitation-media";
import { type InvitationDraft, type StudioRecord, type GuestResponse, type PublicWish, type ResponsePage, RESPONSE_PAGE_SIZE, parseDraft } from "../lib/lifecycle";
import { randomToken } from "./security.server";
import type {Schedule} from "../lib/meal-plan";
interface RecordRow { slug:string; draft_json:string; published_json:string|null; revision:number; response_count:number; updated_at:number; archived_at?:number|null; previous_schedule_json?:string|null; schedule_changed_at?:number|null }
function record(row:RecordRow,includePublished=false):StudioRecord{
 const draft=parseDraft(JSON.parse(row.draft_json));if(!draft)throw Error("Invalid stored draft");
 return {slug:row.slug,draft,published:row.published_json!==null,revision:row.revision,responseCount:row.response_count,updatedAt:row.updated_at,archivedAt:row.archived_at??null,...(includePublished?{publishedDraft:row.published_json?parseDraft(JSON.parse(row.published_json)):null,scheduleChange:row.published_json&&row.previous_schedule_json&&row.schedule_changed_at?{before:JSON.parse(row.previous_schedule_json) as Schedule,changedAt:row.schedule_changed_at}:null}:{})};
}
export async function getCreator(db:D1Database,hash:string){return db.prepare("SELECT id FROM creators WHERE access_hash=? AND enabled=1").bind(hash).first<{id:string}>()}
export async function activeOwner(db:D1Database,id:string){return !!await db.prepare("SELECT id FROM creators WHERE id=? AND enabled=1").bind(id).first()}
export async function listInvitations(db:D1Database,owner:string){
 const rows=await db.prepare("SELECT slug,draft_json,published_json,revision,response_count,updated_at,archived_at FROM invitations WHERE owner_id=? ORDER BY updated_at DESC LIMIT 20").bind(owner).all<RecordRow>();return rows.results.map(row=>record(row))
}
export async function ownerInvite(db:D1Database,owner:string,slug:string){
 const row=await db.prepare("SELECT slug,draft_json,published_json,revision,response_count,updated_at,archived_at,previous_schedule_json,schedule_changed_at FROM invitations WHERE slug=? AND owner_id=?").bind(slug,owner).first<RecordRow>();return row?record(row,true):null
}
export async function createInvite(db:D1Database,owner:string,draft:InvitationDraft){
 if(mediaReferences(draft.wedding.details).length)return null;
 const slug=randomToken(16);
 const result=await db.prepare("INSERT INTO invitations(slug,owner_id,draft_json,updated_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM invitations WHERE owner_id=?)<20 AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1) AND "+TEMPLATE_ALLOWED_SQL).bind(slug,owner,JSON.stringify(draft),Date.now(),owner,owner,owner,draft.template,Date.now()).run();
 return result.meta.changes===1?slug:null
}
export async function mutateInvite(db:D1Database,owner:string,slug:string,revision:number,kind:"save"|"publish"|"unpublish",draft?:InvitationDraft){
 // Column expressions refer to OLD row values within one atomic update. Only a changed public
 // schedule records previous date and ceremony facts. Never retain an old full invitation.
 const side=(column:string)=>"COALESCE(json_extract("+column+",'$.wedding.details.invitedSide'),'both')";
 const beforeSide=side("published_json"),afterSide=side("draft_json");
 const differs=(path:string)=>"json_extract(published_json,'"+path+"') IS NOT json_extract(draft_json,'"+path+"')";
 const ceremonyChanged=(i:number)=>"("+["date","time","venue","address"].map(field=>differs("$.wedding.ceremonies["+i+"]."+field)).join(" OR ")+")";
 const changedSchedule="published_json IS NOT NULL AND ("+beforeSide+" IS NOT "+afterSide+" OR ("+afterSide+"='both' AND "+differs("$.wedding.date")+") OR ("+afterSide+" IN ('both','bride') AND "+ceremonyChanged(0)+") OR ("+afterSide+" IN ('both','groom') AND "+ceremonyChanged(1)+"))";
 const previousDate="CASE "+beforeSide+" WHEN 'bride' THEN json_extract(published_json,'$.wedding.ceremonies[0].date') WHEN 'groom' THEN json_extract(published_json,'$.wedding.ceremonies[1].date') ELSE json_extract(published_json,'$.wedding.date') END";
 const previousCeremonies="CASE "+beforeSide+" WHEN 'bride' THEN json_array(json_extract(published_json,'$.wedding.ceremonies[0]')) WHEN 'groom' THEN json_array(json_extract(published_json,'$.wedding.ceremonies[1]')) ELSE json_extract(published_json,'$.wedding.ceremonies') END";
 const previousPublic="json_object('date',"+previousDate+",'scope',"+beforeSide+",'ceremonies',json("+previousCeremonies+"))";
 const sql=kind==="save"?"draft_json=?":kind==="publish"?"published_json=draft_json,previous_schedule_json=CASE WHEN "+changedSchedule+" THEN "+previousPublic+" ELSE previous_schedule_json END,schedule_changed_at=CASE WHEN "+changedSchedule+" THEN ? ELSE schedule_changed_at END":"published_json=NULL,previous_schedule_json=NULL,schedule_changed_at=NULL";
 const args=kind==="save"?[JSON.stringify(draft)]:kind==="publish"?[Date.now()]:[];
 const ids=mediaReferences(draft?.wedding.details);
 const mediaGuard=kind==="save"?" AND (SELECT COUNT(*) FROM invitation_media m WHERE m.slug=? AND m.owner_id=? AND m.state='ready' AND m.id IN (SELECT value FROM json_each(?)))=?":"";
 const templateGuard=kind==="save"?" AND (json_extract(draft_json,'$.template')=? OR "+TEMPLATE_ALLOWED_SQL+")":"";
 const result=await db.prepare("UPDATE invitations SET "+sql+",revision=revision+1,updated_at=? WHERE slug=? AND owner_id=? AND revision=? AND archived_at IS NULL AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)"+mediaGuard+templateGuard).bind(...args,Date.now(),slug,owner,revision,owner,...(kind==="save"?[slug,owner,JSON.stringify(ids),ids.length,draft!.template,owner,draft!.template,Date.now()]:[])).run();
 return result.meta.changes===1
}
export async function publicInvite(db:D1Database,slug:string){
 const row=await db.prepare("SELECT published_json,schedule_changed_at FROM invitations WHERE slug=? AND published_json IS NOT NULL").bind(slug).first<{published_json:string;schedule_changed_at:number|null}>();const draft=row?parseDraft(JSON.parse(row.published_json)):null;return draft?{...draft,scheduleChangedAt:row!.schedule_changed_at,wedding:weddingForGuest({...draft.wedding,details:publicDetails(draft.wedding.details)})}:null
}
export async function responses(db:D1Database,owner:string,slug:string,page=1):Promise<ResponsePage>{
 const rows=await db.prepare("SELECT r.request_id AS requestId,r.name,r.attendance,r.guests,r.wish,r.created_at AS createdAt,r.wish_consent AS wishConsent,r.wish_approved AS wishApproved,r.revision,r.corrected_at AS correctedAt,r.original_attendance AS originalAttendance,r.original_guests AS originalGuests,r.source,r.children FROM responses r JOIN invitations i ON r.slug=i.slug WHERE r.slug=? AND i.owner_id=? ORDER BY r.created_at DESC,r.request_id LIMIT ? OFFSET ?").bind(slug,owner,RESPONSE_PAGE_SIZE+1,(page-1)*RESPONSE_PAGE_SIZE).all<Omit<GuestResponse,"wishConsent"|"wishApproved">&{wishConsent:number;wishApproved:number}>();
 const raw=await db.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(CASE WHEN r.attendance='yes' THEN 1 ELSE 0 END),0) AS yes,COALESCE(SUM(CASE WHEN r.attendance='no' THEN 1 ELSE 0 END),0) AS no,COALESCE(SUM(CASE WHEN r.attendance='yes' THEN r.guests ELSE 0 END),0) AS headcount FROM responses r JOIN invitations i ON r.slug=i.slug WHERE r.slug=? AND i.owner_id=?").bind(slug,owner).first<{total:number;yes:number;no:number;headcount:number}>();
 return {responses:rows.results.slice(0,RESPONSE_PAGE_SIZE).map(r=>({...r,wishConsent:r.wishConsent===1,wishApproved:r.wishApproved===1})),total:raw?.total??0,summary:{yes:raw?.yes??0,no:raw?.no??0,headcount:raw?.headcount??0},page,hasMore:rows.results.length>RESPONSE_PAGE_SIZE};
}
export async function publicWishes(db:D1Database,slug:string):Promise<PublicWish[]>{
 const rows=await db.prepare("SELECT r.name,r.wish FROM responses r JOIN invitations i ON r.slug=i.slug WHERE r.slug=? AND i.published_json IS NOT NULL AND r.wish_consent=1 AND r.wish_approved=1 AND length(trim(r.wish))>0 ORDER BY r.created_at DESC,r.request_id LIMIT 20").bind(slug).all<PublicWish>();return rows.results;
}
export async function moderateResponse(db:D1Database,owner:string,slug:string,requestId:string,revision:number,approved:boolean){
 const result=await db.prepare("UPDATE responses SET wish_approved=?,revision=revision+1 WHERE slug=? AND request_id=? AND revision=? AND wish_consent=1 AND length(trim(wish))>0 AND EXISTS(SELECT 1 FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=responses.slug AND i.owner_id=? AND c.enabled=1)").bind(approved?1:0,slug,requestId,revision,owner).run();
 return result.meta.changes===1;
}
export async function correctResponse(db:D1Database,owner:string,slug:string,requestId:string,revision:number,attendance:"yes"|"no",guests:number,children?:number|null){
 const result=await db.prepare("UPDATE responses SET original_attendance=COALESCE(original_attendance,attendance),original_guests=COALESCE(original_guests,guests),children=CASE WHEN ?=1 THEN ? WHEN attendance=? AND guests=? THEN children ELSE NULL END,attendance=?,guests=?,corrected_at=?,revision=revision+1 WHERE slug=? AND request_id=? AND revision=? AND EXISTS(SELECT 1 FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=responses.slug AND i.owner_id=? AND c.enabled=1)").bind(children!==undefined?1:0,children??null,attendance,guests,attendance,guests,Date.now(),slug,requestId,revision,owner).run();
 return result.meta.changes===1;
}
export async function personalInvite(db:D1Database,slug:string,id:string){
 const row=await db.prepare("SELECT i.published_json,i.schedule_changed_at,g.name,EXISTS(SELECT 1 FROM responses r WHERE r.slug=i.slug AND r.guest_id=g.id) AS responded FROM invitations i JOIN invitation_guests g ON g.slug=i.slug WHERE i.slug=? AND g.id=? AND i.published_json IS NOT NULL").bind(slug,id).first<{published_json:string;name:string;responded:number;schedule_changed_at:number|null}>();
 if(!row)return null;const draft=parseDraft(JSON.parse(row.published_json));return draft?{draft:{...draft,scheduleChangedAt:row.schedule_changed_at,wedding:weddingForGuest({...draft.wedding,details:publicDetails(draft.wedding.details)})},guestName:row.name,responded:row.responded===1}:null;
}
export async function addResponse(db:D1Database,slug:string,r:{requestId:string;name:string;attendance:"yes"|"no";guests:number;wish:string;guestId?:string;wishConsent:boolean;children?:number|null}){
 // The guest ID and published invitation must match within the same statement. Ignore submitted name for personal links.
 const res=r.guestId
 ?await db.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at,guest_id,wish_consent,children) SELECT i.slug,?,g.name,?,?,?,?,g.id,?,? FROM invitations i JOIN invitation_guests g ON g.slug=i.slug WHERE i.slug=? AND g.id=? AND i.published_json IS NOT NULL AND NOT "+ACTIVE_MEMORY_SQL("i")+" AND i.response_count<500 AND json_extract(i.published_json,'$.rsvpEnabled')=1 ON CONFLICT DO NOTHING").bind(r.requestId,r.attendance,r.guests,r.wish,Date.now(),r.wishConsent?1:0,r.children??null,slug,r.guestId).run()
 :await db.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at,wish_consent,children) SELECT slug,?,?,?,?,?,?,?,? FROM invitations WHERE slug=? AND published_json IS NOT NULL AND NOT "+ACTIVE_MEMORY_SQL("invitations")+" AND response_count<500 AND json_extract(published_json,'$.rsvpEnabled')=1 ON CONFLICT(slug,request_id) DO NOTHING").bind(r.requestId,r.name,r.attendance,r.guests,r.wish,Date.now(),r.wishConsent?1:0,r.children??null,slug).run();
 if(res.meta.changes===1)return "ok";
 if(r.guestId){
  const row=await db.prepare("SELECT r.request_id FROM invitation_guests g JOIN invitations i ON i.slug=g.slug LEFT JOIN responses r ON r.slug=g.slug AND r.guest_id=g.id WHERE g.slug=? AND g.id=? AND i.published_json IS NOT NULL").bind(slug,r.guestId).first<{request_id:string|null}>();
  if(!row)return "missing";
  return row.request_id===r.requestId?"ok":row.request_id?"duplicate":"closed";
 }
 return await db.prepare("SELECT 1 FROM responses WHERE slug=? AND request_id=? AND guest_id IS NULL").bind(slug,r.requestId).first()?"ok":"closed";
}
export async function plannedGuests(db:D1Database,owner:string,slug:string){
 const r=await db.prepare("SELECT g.id,g.name,g.group_name AS 'group',g.invited,r.attendance,r.guests AS rsvpGuests,r.source AS rsvpSource,r.children AS rsvpChildren FROM invitation_guests g JOIN invitations i ON g.slug=i.slug LEFT JOIN responses r ON r.slug=g.slug AND r.guest_id=g.id WHERE g.slug=? AND i.owner_id=? ORDER BY g.created_at DESC,g.id LIMIT 200").bind(slug,owner).all<{id:string;name:string;group:string;invited:number;attendance:"yes"|"no"|null;rsvpGuests:number|null;rsvpSource:"online"|"phone"|null;rsvpChildren:number|null}>();
 return r.results.map(g=>({...g,invited:g.invited===1}));
}
export async function importPlannedGuests(db:D1Database,owner:string,slug:string,guests:{name:string;group:string}[]){
 const incoming=guests.map(g=>({...g,id:randomToken(16)}));
 // Single atomic INSERT SELECT: no partial import on concurrency, duplicate, limit, or owner mismatch.
 const r=await db.prepare("WITH incoming AS (SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.name') AS name,json_extract(value,'$.group') AS grp FROM json_each(?)) INSERT INTO invitation_guests(slug,id,name,group_name,created_at) SELECT i.slug,n.id,n.name,n.grp,? FROM invitations i CROSS JOIN incoming n WHERE i.slug=? AND i.owner_id=? AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1) AND (SELECT COUNT(*) FROM invitation_guests WHERE slug=i.slug)+?<=200 AND NOT EXISTS(SELECT 1 FROM invitation_guests g JOIN incoming x ON g.name=x.name AND g.group_name=x.grp WHERE g.slug=i.slug)").bind(JSON.stringify(incoming),Date.now(),slug,owner,owner,incoming.length).run();
 return r.meta.changes===incoming.length?incoming.map(g=>({...g,invited:false,attendance:null,rsvpGuests:null})):null;
}
export async function addPlannedGuest(db:D1Database,owner:string,slug:string,g:{name:string;group:string}){
 const id=randomToken(16);
 const r=await db.prepare("INSERT INTO invitation_guests(slug,id,name,group_name,created_at) SELECT slug,?,?,?,? FROM invitations WHERE slug=? AND owner_id=? AND (SELECT COUNT(*) FROM invitation_guests WHERE slug=?)<200").bind(id,g.name,g.group,Date.now(),slug,owner,slug).run();return r.meta.changes===1?id:null;
}
export async function setPlannedGuest(db:D1Database,owner:string,slug:string,id:string,invited:boolean|null){
 const sql=invited===null?"DELETE FROM invitation_guests":"UPDATE invitation_guests SET invited=?";
 const r=await db.prepare(sql+" WHERE slug=? AND id=? AND EXISTS(SELECT 1 FROM invitations WHERE slug=? AND owner_id=?)").bind(...(invited===null?[]:[invited?1:0]),slug,id,slug,owner).run();return r.meta.changes===1;
}
