import { type InvitationDraft, type StudioRecord, type GuestResponse, parseDraft } from "../lib/lifecycle";
import { randomToken } from "./security.server";
interface RecordRow { slug:string; draft_json:string; published_json:string|null; revision:number; response_count:number; updated_at:number }
function record(row:RecordRow):StudioRecord{
 const draft=parseDraft(JSON.parse(row.draft_json));if(!draft)throw Error("Invalid stored draft");
 return {slug:row.slug,draft,published:row.published_json!==null,revision:row.revision,responseCount:row.response_count,updatedAt:row.updated_at};
}
export async function getCreator(db:D1Database,hash:string){return db.prepare("SELECT id FROM creators WHERE access_hash=? AND enabled=1").bind(hash).first<{id:string}>()}
export async function activeOwner(db:D1Database,id:string){return !!await db.prepare("SELECT id FROM creators WHERE id=? AND enabled=1").bind(id).first()}
export async function listInvitations(db:D1Database,owner:string){
 const rows=await db.prepare("SELECT slug,draft_json,published_json,revision,response_count,updated_at FROM invitations WHERE owner_id=? ORDER BY updated_at DESC LIMIT 20").bind(owner).all<RecordRow>();return rows.results.map(record)
}
export async function ownerInvite(db:D1Database,owner:string,slug:string){
 const row=await db.prepare("SELECT slug,draft_json,published_json,revision,response_count,updated_at FROM invitations WHERE slug=? AND owner_id=?").bind(slug,owner).first<RecordRow>();return row?record(row):null
}
export async function createInvite(db:D1Database,owner:string,draft:InvitationDraft){
 const slug=randomToken(16);
 const result=await db.prepare("INSERT INTO invitations(slug,owner_id,draft_json,updated_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM invitations WHERE owner_id=?)<20 AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)").bind(slug,owner,JSON.stringify(draft),Date.now(),owner,owner).run();
 return result.meta.changes===1?slug:null
}
export async function mutateInvite(db:D1Database,owner:string,slug:string,revision:number,kind:"save"|"publish"|"unpublish",draft?:InvitationDraft){
 const sql=kind==="save"?"draft_json=?":kind==="publish"?"published_json=draft_json":"published_json=NULL";
 const args=kind==="save"?[JSON.stringify(draft)]:[];
 const result=await db.prepare("UPDATE invitations SET "+sql+",revision=revision+1,updated_at=? WHERE slug=? AND owner_id=? AND revision=? AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)").bind(...args,Date.now(),slug,owner,revision,owner).run();
 return result.meta.changes===1
}
export async function publicInvite(db:D1Database,slug:string){
 const row=await db.prepare("SELECT published_json FROM invitations WHERE slug=? AND published_json IS NOT NULL").bind(slug).first<{published_json:string}>();return row?parseDraft(JSON.parse(row.published_json)):null
}
export async function responses(db:D1Database,owner:string,slug:string){
 const rows=await db.prepare("SELECT r.name,r.attendance,r.guests,r.wish,r.created_at AS createdAt FROM responses r JOIN invitations i ON r.slug=i.slug WHERE r.slug=? AND i.owner_id=? ORDER BY r.created_at DESC,r.request_id LIMIT 100").bind(slug,owner).all<GuestResponse>();return rows.results
}
export async function addResponse(db:D1Database,slug:string,r:{requestId:string;name:string;attendance:"yes"|"no";guests:number;wish:string}){
 // One atomic INSERT, trigger increments count only on actual insert. Snapshot state and quota evaluated inside SQL.
 const res=await db.prepare("INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at) SELECT slug,?,?,?,?,?,? FROM invitations WHERE slug=? AND published_json IS NOT NULL AND response_count<500 AND json_extract(published_json,'$.rsvpEnabled')=1 ON CONFLICT(slug,request_id) DO NOTHING").bind(r.requestId,r.name,r.attendance,r.guests,r.wish,Date.now(),slug).run();
 if(res.meta.changes===1)return true;
 return !!await db.prepare("SELECT 1 FROM responses WHERE slug=? AND request_id=?").bind(slug,r.requestId).first()
}
