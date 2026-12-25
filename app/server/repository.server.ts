import { type InvitationDraft, type StudioRecord, type GuestResponse, parseDraft } from "../lib/lifecycle";
import { randomToken } from "./security.server";
interface RecordRow { slug:string; draft_json:string; published_json:string|null; revision:number; response_count:number; updated_at:number }
function record(row:RecordRow,includePublished=false):StudioRecord{
 const draft=parseDraft(JSON.parse(row.draft_json));if(!draft)throw Error("Invalid stored draft");
 return {slug:row.slug,draft,published:row.published_json!==null,revision:row.revision,responseCount:row.response_count,updatedAt:row.updated_at,...(includePublished?{publishedDraft:row.published_json?parseDraft(JSON.parse(row.published_json)):null}:{})};
}
export async function getCreator(db:D1Database,hash:string){return db.prepare("SELECT id FROM creators WHERE access_hash=? AND enabled=1").bind(hash).first<{id:string}>()}
export async function activeOwner(db:D1Database,id:string){return !!await db.prepare("SELECT id FROM creators WHERE id=? AND enabled=1").bind(id).first()}
export async function listInvitations(db:D1Database,owner:string){
 const rows=await db.prepare("SELECT slug,draft_json,published_json,revision,response_count,updated_at FROM invitations WHERE owner_id=? ORDER BY updated_at DESC LIMIT 20").bind(owner).all<RecordRow>();return rows.results.map(row=>record(row))
}
export async function ownerInvite(db:D1Database,owner:string,slug:string){
 const row=await db.prepare("SELECT slug,draft_json,published_json,revision,response_count,updated_at FROM invitations WHERE slug=? AND owner_id=?").bind(slug,owner).first<RecordRow>();return row?record(row,true):null
}
export async function createInvite(db:D1Database,owner:string,draft:InvitationDraft){
 if(draft.wedding.details?.photos?.length)return null;
 const slug=randomToken(16);
 const result=await db.prepare("INSERT INTO invitations(slug,owner_id,draft_json,updated_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM invitations WHERE owner_id=?)<20 AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)").bind(slug,owner,JSON.stringify(draft),Date.now(),owner,owner).run();
 return result.meta.changes===1?slug:null
}
export async function mutateInvite(db:D1Database,owner:string,slug:string,revision:number,kind:"save"|"publish"|"unpublish",draft?:InvitationDraft){
 const sql=kind==="save"?"draft_json=?":kind==="publish"?"published_json=draft_json":"published_json=NULL";
 const args=kind==="save"?[JSON.stringify(draft)]:[];
 const ids=draft?.wedding.details?.photos??[];
 const mediaGuard=kind==="save"?" AND (SELECT COUNT(*) FROM invitation_media m WHERE m.slug=? AND m.owner_id=? AND m.state='ready' AND m.id IN (SELECT value FROM json_each(?)))=?":"";
 const result=await db.prepare("UPDATE invitations SET "+sql+",revision=revision+1,updated_at=? WHERE slug=? AND owner_id=? AND revision=? AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)"+mediaGuard).bind(...args,Date.now(),slug,owner,revision,owner,...(kind==="save"?[slug,owner,JSON.stringify(ids),ids.length]:[])).run();
 return result.meta.changes===1
}
export async function publicInvite(db:D1Database,slug:string){
 const row=await db.prepare("SELECT published_json FROM invitations WHERE slug=? AND published_json IS NOT NULL").bind(slug).first<{published_json:string}>();return row?parseDraft(JSON.parse(row.published_json)):null
}
export async function responses(db:D1Database,owner:string,slug:string){
 const rows=await db.prepare("SELECT r.name,r.attendance,r.guests,r.wish,r.created_at AS createdAt FROM responses r JOIN invitations i ON r.slug=i.slug WHERE r.slug=? AND i.owner_id=? ORDER BY r.created_at DESC,r.request_id LIMIT 100").bind(slug,owner).all<GuestResponse>();return rows.results
}
export async function personalInvite(db:D1Database,slug:string,id:string){
 const row=await db.prepare("SELECT i.published_json,g.name,EXISTS(SELECT 1 FROM responses r WHERE r.slug=i.slug AND r.guest_id=g.id) AS responded FROM invitations i JOIN invitation_guests g ON g.slug=i.slug WHERE i.slug=? AND g.id=? AND i.published_json IS NOT NULL").bind(slug,id).first<{published_json:string;name:string;responded:number}>();
 if(!row)return null;const draft=parseDraft(JSON.parse(row.published_json));return draft?{draft,guestName:row.name,responded:row.responded===1}:null;
}
export async function addResponse(db:D1Database,slug:string,r:{requestId:string;name:string;attendance:"yes"|"no";guests:number;wish:string;guestId?:string}){
 // The guest ID and published invitation must match within the same statement. Ignore submitted name for personal links.
 const res=r.guestId
 ?await db.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at,guest_id) SELECT i.slug,?,g.name,?,?,?,?,g.id FROM invitations i JOIN invitation_guests g ON g.slug=i.slug WHERE i.slug=? AND g.id=? AND i.published_json IS NOT NULL AND i.response_count<500 AND json_extract(i.published_json,'$.rsvpEnabled')=1 ON CONFLICT DO NOTHING").bind(r.requestId,r.attendance,r.guests,r.wish,Date.now(),slug,r.guestId).run()
 :await db.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at) SELECT slug,?,?,?,?,?,? FROM invitations WHERE slug=? AND published_json IS NOT NULL AND response_count<500 AND json_extract(published_json,'$.rsvpEnabled')=1 ON CONFLICT(slug,request_id) DO NOTHING").bind(r.requestId,r.name,r.attendance,r.guests,r.wish,Date.now(),slug).run();
 if(res.meta.changes===1)return "ok";
 if(r.guestId){
  const row=await db.prepare("SELECT r.request_id FROM invitation_guests g JOIN invitations i ON i.slug=g.slug LEFT JOIN responses r ON r.slug=g.slug AND r.guest_id=g.id WHERE g.slug=? AND g.id=? AND i.published_json IS NOT NULL").bind(slug,r.guestId).first<{request_id:string|null}>();
  if(!row)return "missing";
  return row.request_id===r.requestId?"ok":row.request_id?"duplicate":"closed";
 }
 return await db.prepare("SELECT 1 FROM responses WHERE slug=? AND request_id=? AND guest_id IS NULL").bind(slug,r.requestId).first()?"ok":"closed";
}
export async function plannedGuests(db:D1Database,owner:string,slug:string){
 const r=await db.prepare("SELECT g.id,g.name,g.group_name AS 'group',g.invited,r.attendance,r.guests AS rsvpGuests FROM invitation_guests g JOIN invitations i ON g.slug=i.slug LEFT JOIN responses r ON r.slug=g.slug AND r.guest_id=g.id WHERE g.slug=? AND i.owner_id=? ORDER BY g.created_at DESC,g.id LIMIT 200").bind(slug,owner).all<{id:string;name:string;group:string;invited:number;attendance:"yes"|"no"|null;rsvpGuests:number|null}>();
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
