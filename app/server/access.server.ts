import {guestViewer,viewerFor,type Viewer,type ViewerRow,type AdminAccount,type ProductSettings,type AccessChange} from "../lib/access";
import {ready,sessionOwner,type PilotEnv} from "./security.server";
export async function readViewer(db:D1Database,id:string):Promise<Viewer>{
 const row=await db.prepare("SELECT role,paid_plan AS paidPlan,paid_until AS paidUntil FROM creators WHERE id=? AND enabled=1").bind(id).first<ViewerRow>();
 return viewerFor(row);
}
export async function requestViewer(request:Request,env:PilotEnv):Promise<Viewer>{
 // Anonymous and demo requests never read D1. Do not attach account state to public invitations.
 if(!ready(request,env)||/^\/i\//.test(new URL(request.url).pathname)||!request.headers.has("Cookie"))return guestViewer;
 const id=await sessionOwner(request,env);return id?readViewer(env.DB!,id):guestViewer;
}
export async function productSettings(db:D1Database):Promise<ProductSettings>{
 const row=await db.prepare("SELECT couple_price AS couplePrice,studio_price AS studioPrice,accept_interest AS acceptInterest,revision,updated_at AS updatedAt FROM product_settings WHERE id=1").first<Omit<ProductSettings,"acceptInterest">&{acceptInterest:number}>();
 if(!row)throw Error("Missing product settings");
 return {...row,acceptInterest:row.acceptInterest===1};
}
const adminGuard="EXISTS(SELECT 1 FROM creators actor WHERE actor.id=? AND actor.role='admin' AND actor.enabled=1)";
export async function adminAccounts(db:D1Database,actor:string):Promise<AdminAccount[]>{
 const rows=await db.prepare("SELECT c.id,c.enabled,c.role,c.paid_plan AS paidPlan,c.paid_until AS paidUntil,c.access_revision AS revision,c.access_updated_at AS accessUpdatedAt,p.workspace_name AS workspaceName,p.display_name AS displayName,q.plan AS interest,q.quantity FROM creators c LEFT JOIN creator_profiles p ON p.owner_id=c.id LEFT JOIN creator_plan_interest q ON q.owner_id=c.id WHERE "+adminGuard+" ORDER BY c.id LIMIT 20").bind(actor).all<AdminAccount>();
 return rows.results;
}
export async function saveProductSettings(db:D1Database,actor:string,v:Omit<ProductSettings,"updatedAt">){
 const r=await db.prepare("UPDATE product_settings SET couple_price=?,studio_price=?,accept_interest=?,revision=revision+1,updated_at=?,updated_by=? WHERE id=1 AND revision=? AND "+adminGuard).bind(v.couplePrice,v.studioPrice,v.acceptInterest?1:0,Date.now(),actor,v.revision,actor).run();
 return r.meta.changes===1;
}
export async function updateAccess(db:D1Database,actor:string,v:AccessChange){
 const until=v.days===0?0:Date.now()+v.days*86400000;
 // Admin rights are operator-provisioned. No HTTP action grants admin or modifies admins.
 const r=await db.prepare("UPDATE creators SET paid_plan=?,paid_until=?,access_revision=access_revision+1,access_updated_at=?,access_updated_by=? WHERE id=? AND enabled=1 AND role='user' AND access_revision=? AND "+adminGuard+" RETURNING id").bind(v.plan,until,Date.now(),actor,v.id,v.revision,actor).first<{id:string}>();
 // RETURNING counts the updated creator rather than trigger side-effects in D1 metadata.
 return r?.id===v.id;
}
export type ExportRow={name:string;attendance:"yes"|"no";guests:number;wish:string;wishApproved:number};
export async function exportResponses(db:D1Database,owner:string,slug:string){
 // Recheck active entitlement within the same bounded query; admin is only an owner of their own invitations.
 const r=await db.prepare("SELECT r.name,r.attendance,r.guests,r.wish,r.wish_approved AS wishApproved FROM responses r JOIN invitations i ON i.slug=r.slug JOIN creators c ON c.id=i.owner_id WHERE i.slug=? AND i.owner_id=? AND c.enabled=1 AND (c.role='admin' OR (c.paid_plan IN ('couple','studio') AND c.paid_until>?)) ORDER BY r.created_at DESC,r.request_id LIMIT 500").bind(slug,owner,Date.now()).all<ExportRow>();
 return r.results;
}

export type PrivilegeAuditRow={actorId:string;targetId:string;revision:number;oldPlan:"free"|"couple"|"studio";newPlan:"free"|"couple"|"studio";oldUntil:number;newUntil:number;changedAt:number;total:number};
export async function privilegeAudit(db:D1Database,actor:string){
 const r=await db.prepare("SELECT actor_id AS actorId,target_id AS targetId,revision,old_plan AS oldPlan,new_plan AS newPlan,old_until AS oldUntil,new_until AS newUntil,changed_at AS changedAt,COUNT(*) OVER() AS total FROM privilege_audit WHERE "+adminGuard+" ORDER BY id DESC LIMIT 25").bind(actor).all<PrivilegeAuditRow>();
 return {total:r.results[0]?.total??0,rows:r.results.map(({total,...row})=>row)};
}
