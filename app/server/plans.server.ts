import {emptyPlan,parsePlanChoice,type SavedPlan,type PlanChoice} from "../lib/plans";
export async function readPlan(db:D1Database,owner:string):Promise<SavedPlan>{
 const row=await db.prepare("SELECT plan,quantity,revision,updated_at AS updatedAt FROM creator_plan_interest WHERE owner_id=?").bind(owner).first<SavedPlan>();
 if(!row)return emptyPlan();
 if(!parsePlanChoice(row))throw Error("Invalid stored plan");
 return row;
}
export async function savePlan(db:D1Database,owner:string,input:PlanChoice&{revision:number}):Promise<SavedPlan|null>{
 const now=Date.now();
 // One row per enabled owner; optimistic revision avoids lost updates; no grant of privileges or payment record.
 return await db.prepare("INSERT INTO creator_plan_interest(owner_id,plan,quantity,revision,updated_at) SELECT id,?,?,1,? FROM creators WHERE id=? AND enabled=1 AND EXISTS(SELECT 1 FROM product_settings WHERE id=1 AND accept_interest=1) AND (?=0 OR EXISTS(SELECT 1 FROM creator_plan_interest WHERE owner_id=?)) ON CONFLICT(owner_id) DO UPDATE SET plan=excluded.plan,quantity=excluded.quantity,revision=creator_plan_interest.revision+1,updated_at=excluded.updated_at WHERE creator_plan_interest.revision=? RETURNING plan,quantity,revision,updated_at AS updatedAt").bind(input.plan,input.quantity,now,owner,input.revision,owner,input.revision).first<SavedPlan>();
}
