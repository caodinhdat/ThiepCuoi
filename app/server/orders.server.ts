import {ADMIN_ORDER_PAGE,ORDER_CAP,type OrderRequest,type PilotOrder,type AdminPilotOrder} from "../lib/orders";
const fields="o.id,o.plan,o.quantity,o.packages,o.unit_price AS unitPrice,o.total,o.settings_revision AS settingsRevision,o.status,o.created_at AS createdAt,o.resolved_at AS resolvedAt";
const userGuard="EXISTS(SELECT 1 FROM creators c WHERE c.id=o.owner_id AND c.enabled=1 AND c.role='user')";
const adminGuard="EXISTS(SELECT 1 FROM creators a WHERE a.id=? AND a.enabled=1 AND a.role='admin')";
export async function ownerOrders(db:D1Database,owner:string):Promise<PilotOrder[]>{
 return (await db.prepare("SELECT "+fields+" FROM pilot_orders o WHERE o.owner_id=? AND "+userGuard+" ORDER BY o.created_at DESC,o.id LIMIT ?").bind(owner,ORDER_CAP).all<PilotOrder>()).results;
}
export async function requestOrder(db:D1Database,owner:string,v:OrderRequest):Promise<PilotOrder|null>{
 // Atomic settings snapshot, enabled owner, one pending and lifetime pilot cap. Amount is never supplied by client.
 const packages=v.plan==="studio"?Math.ceil(v.quantity/5):v.quantity;
 const price=v.plan==="studio"?"s.studio_price":"s.couple_price";
 await db.prepare(`INSERT INTO pilot_orders(id,owner_id,plan,quantity,unit_price,packages,total,settings_revision,created_at)
 SELECT ?,c.id,?,?,${price},?,${price}*?,s.revision,? FROM creators c JOIN product_settings s ON s.id=1
 WHERE c.id=? AND c.enabled=1 AND c.role='user' AND s.accept_interest=1 AND s.revision=?
 AND NOT EXISTS(SELECT 1 FROM pilot_orders o WHERE o.owner_id=c.id AND o.status='pending')
 AND (SELECT count(*) FROM pilot_orders o WHERE o.owner_id=c.id)<?
 ON CONFLICT DO NOTHING`).bind(v.id,v.plan,v.quantity,packages,packages,Date.now(),owner,v.settingsRevision,ORDER_CAP).run();
 // Same id and same exact intent returns the first result, even after price change/cancellation. Reused id with changed input is conflict.
 return db.prepare("SELECT "+fields+" FROM pilot_orders o WHERE o.owner_id=? AND o.id=? AND o.plan=? AND o.quantity=? AND o.settings_revision=? AND "+userGuard).bind(owner,v.id,v.plan,v.quantity,v.settingsRevision).first<PilotOrder>();
}
export async function cancelOrder(db:D1Database,owner:string,id:string):Promise<boolean>{
 const result=await db.prepare("UPDATE pilot_orders AS o SET status='cancelled',resolved_at=MAX(created_at,?),resolved_by=? WHERE owner_id=? AND id=? AND status='pending' AND "+userGuard).bind(Date.now(),owner,owner,id).run();
 // Idempotent retry; terminal resolution by anyone else cannot be undone.
 if(result.meta.changes===1)return true;
 return !!await db.prepare("SELECT 1 FROM pilot_orders o WHERE o.owner_id=? AND o.id=? AND o.status='cancelled' AND o.resolved_by=? AND "+userGuard).bind(owner,id,owner).first();
}
export async function adminOrders(db:D1Database,admin:string,pendingOnly:boolean,page:number){
 const where=(pendingOnly?"o.status='pending' AND ":"")+adminGuard;
 const rows=(await db.prepare("SELECT "+fields+",o.owner_id AS ownerId,o.resolved_by AS resolvedBy FROM pilot_orders o WHERE "+where+" ORDER BY o.created_at DESC,o.owner_id,o.id LIMIT ? OFFSET ?").bind(admin,ADMIN_ORDER_PAGE+1,(page-1)*ADMIN_ORDER_PAGE).all<AdminPilotOrder>()).results;
 return {orders:rows.slice(0,ADMIN_ORDER_PAGE),hasNext:rows.length>ADMIN_ORDER_PAGE};
}
export async function resolveOrder(db:D1Database,actor:string,v:{id:string;ownerId:string;status:"approved"|"rejected"}):Promise<boolean>{
 // Recheck both roles in the same statement. Approval is a pilot status only; it never touches access or payments.
 const r=await db.prepare("UPDATE pilot_orders AS o SET status=?,resolved_at=MAX(created_at,?),resolved_by=? WHERE owner_id=? AND id=? AND status='pending' AND "+userGuard+" AND "+adminGuard).bind(v.status,Date.now(),actor,v.ownerId,v.id,actor).run();
 if(r.meta.changes===1)return true;
 return !!await db.prepare("SELECT 1 FROM pilot_orders o WHERE o.owner_id=? AND o.id=? AND o.status=? AND o.resolved_by=? AND "+userGuard+" AND "+adminGuard).bind(v.ownerId,v.id,v.status,actor,actor).first();
}
