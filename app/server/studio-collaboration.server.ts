import {COLLAB_ACCESS_MS,COLLAB_CLAIM_MS,COLLAB_MEMBER_MAX,type CollaborationGrant,type CollaboratorProject,type CollaborationIssue,type CollaborationEdit} from "../lib/studio-collaboration";
import {randomToken,digest} from "./security.server";
const ownerEntitlement="c.enabled=1 AND (c.role='admin' OR (c.paid_plan='studio' AND c.paid_until>?))";
const projectCols="i.slug,g.role,g.revision AS grantRevision,i.revision AS draftRevision,g.access_until AS accessUntil,json_extract(i.draft_json,'$.wedding.groom') AS groom,json_extract(i.draft_json,'$.wedding.bride') AS bride,json_extract(i.draft_json,'$.wedding.greeting') AS greeting";
const activeJoin=" FROM invitation_collaborations g JOIN invitations i ON i.slug=g.slug JOIN creators c ON c.id=i.owner_id JOIN creators m ON m.id=g.member_id WHERE g.member_id=? AND m.enabled=1 AND i.owner_id<>g.member_id AND i.archived_at IS NULL AND g.state='active' AND g.access_until>? AND "+ownerEntitlement;
export async function ownerCollaboration(db:D1Database,owner:string,slug:string):Promise<CollaborationGrant|null>{
 const r=await db.prepare("SELECT g.member_id AS memberId,g.role,g.state,g.claim_until AS claimUntil,g.access_until AS accessUntil,g.revision,m.enabled AS memberEnabled FROM invitation_collaborations g JOIN invitations i ON i.slug=g.slug JOIN creators c ON c.id=i.owner_id JOIN creators m ON m.id=g.member_id WHERE g.slug=? AND i.owner_id=? AND c.enabled=1").bind(slug,owner).first<Omit<CollaborationGrant,"memberEnabled">&{memberEnabled:number}>();
 return r?{...r,memberEnabled:r.memberEnabled===1}:null;
}
export async function issueCollaboration(db:D1Database,owner:string,slug:string,v:CollaborationIssue){
 if(owner===v.memberId)return null;
 const token=randomToken(),hash=await digest(token),now=Date.now(),claimUntil=now+COLLAB_CLAIM_MS;
 // Atomic entitlement, target enabled, one row per project, invitation revision, and member cap.
 // Rotating a grant revokes the old token and immediately ends earlier collaboration.
 const r=await db.prepare("INSERT INTO invitation_collaborations(slug,member_id,role,state,token_hash,claim_until,access_until,revision,updated_at) SELECT i.slug,m.id,?,'pending',?,?,0,1,? FROM invitations i JOIN creators c ON c.id=i.owner_id JOIN creators m ON m.id=? WHERE i.slug=? AND i.owner_id=? AND i.owner_id<>m.id AND i.archived_at IS NULL AND m.enabled=1 AND "+ownerEntitlement+" AND (SELECT COUNT(*) FROM invitation_collaborations e WHERE e.member_id=m.id AND e.slug<>i.slug AND ((e.state='pending' AND e.claim_until>?) OR (e.state='active' AND e.access_until>?)))<? AND (?=0 OR EXISTS(SELECT 1 FROM invitation_collaborations e WHERE e.slug=i.slug AND e.revision=?)) ON CONFLICT(slug) DO UPDATE SET member_id=excluded.member_id,role=excluded.role,state='pending',token_hash=excluded.token_hash,claim_until=excluded.claim_until,access_until=0,revision=invitation_collaborations.revision+1,updated_at=excluded.updated_at WHERE invitation_collaborations.revision=?").bind(v.role,hash,claimUntil,now,v.memberId,slug,owner,now,now,now,COLLAB_MEMBER_MAX,v.revision,v.revision,v.revision).run();
 return r.meta.changes===1?{token,claimUntil}:null;
}
export async function claimCollaboration(db:D1Database,member:string,token:string,accept:boolean){
 const now=Date.now(),hash=await digest(token);
 // No owner/profile/draft details from a pending token. Only the exact targeted active account can consume it.
 const r=await db.prepare("UPDATE invitation_collaborations SET state=?,token_hash=NULL,access_until=?,revision=revision+1,updated_at=? WHERE member_id=? AND token_hash=? AND state='pending' AND claim_until>? AND EXISTS(SELECT 1 FROM creators m WHERE m.id=invitation_collaborations.member_id AND m.enabled=1) AND EXISTS(SELECT 1 FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=invitation_collaborations.slug AND i.owner_id<>invitation_collaborations.member_id AND i.archived_at IS NULL AND "+ownerEntitlement+")").bind(accept?"active":"declined",accept?now+COLLAB_ACCESS_MS:0,now,member,hash,now,now).run();
 return r.meta.changes===1;
}
export async function revokeCollaboration(db:D1Database,actor:string,slug:string,revision:number,byOwner:boolean){
 // Revocation remains available after entitlement expiry; member may leave their active or pending grant.
 const guard=byOwner?"EXISTS(SELECT 1 FROM invitations i WHERE i.slug=invitation_collaborations.slug AND i.owner_id=?)":"member_id=?";
 const r=await db.prepare("UPDATE invitation_collaborations SET state='revoked',token_hash=NULL,access_until=0,revision=revision+1,updated_at=? WHERE slug=? AND revision=? AND state IN ('pending','active') AND "+guard+" AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)").bind(Date.now(),slug,revision,actor,actor).run();
 return r.meta.changes===1;
}
export async function collaboratorProjects(db:D1Database,member:string):Promise<CollaboratorProject[]>{
 const now=Date.now();
 const r=await db.prepare("SELECT "+projectCols+activeJoin+" ORDER BY g.updated_at DESC,g.slug LIMIT "+COLLAB_MEMBER_MAX).bind(member,now,now).all<CollaboratorProject>();return r.results;
}
export async function collaboratorProject(db:D1Database,member:string,slug:string):Promise<CollaboratorProject|null>{
 const now=Date.now();
 return db.prepare("SELECT "+projectCols+activeJoin+" AND i.slug=?").bind(member,now,now,slug).first<CollaboratorProject>();
}
export async function saveCollaboratorDraft(db:D1Database,member:string,slug:string,v:CollaborationEdit){
 // Never write a caller-provided draft. Only three approved strings in current draft JSON;
 // published snapshot, media, template policy, RSVP, schedule, gift and hidden metadata unchanged.
 const now=Date.now();
 const r=await db.prepare("UPDATE invitations SET draft_json=json_set(draft_json,'$.wedding.groom',?,'$.wedding.bride',?,'$.wedding.greeting',?),revision=revision+1,updated_at=? WHERE slug=? AND revision=? AND archived_at IS NULL AND owner_id<>? AND EXISTS(SELECT 1 FROM invitation_collaborations g JOIN creators c ON c.id=invitations.owner_id JOIN creators m ON m.id=g.member_id WHERE g.slug=invitations.slug AND g.member_id=? AND m.enabled=1 AND g.role='editor' AND g.state='active' AND g.revision=? AND g.access_until>? AND "+ownerEntitlement+")").bind(v.groom,v.bride,v.greeting,now,slug,v.draftRevision,member,member,v.grantRevision,now,now).run();
 return r.meta.changes===1;
}
