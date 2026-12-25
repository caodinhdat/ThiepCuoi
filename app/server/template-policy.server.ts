import {defaultPolicies,parseTemplatePolicy,type TemplatePolicy} from "../lib/template-policy";
import type {Template} from "../lib/wedding";
import {ready,type PilotEnv} from "./security.server";
// Recheck current visible/tier and owner entitlement atomically in create/save statements.
// Parameter order: owner ID, template ID, current time in ms.
export const TEMPLATE_ALLOWED_SQL="EXISTS(SELECT 1 FROM template_settings t JOIN creators u ON u.id=? AND u.enabled=1 WHERE t.template_id=? AND t.visible=1 AND (t.tier='free' OR u.role='admin' OR (u.paid_plan IN ('couple','studio') AND u.paid_until>?)))";
export async function canOwnerSelectTemplate(db:D1Database,owner:string,id:Template){
 const r=await db.prepare("SELECT "+TEMPLATE_ALLOWED_SQL+" AS allowed").bind(owner,id,Date.now()).first<{allowed:number}>();return r?.allowed===1;
}
export async function templatePolicies(db:D1Database):Promise<TemplatePolicy[]>{
 const {results}=await db.prepare("SELECT template_id AS id,visible,tier,featured,sort_order AS sortOrder,revision FROM template_settings ORDER BY sort_order,template_id LIMIT 9").all<Omit<TemplatePolicy,"visible"|"featured">&{visible:number;featured:number}>();
 const parsed=results.map(p=>parseTemplatePolicy({...p,visible:p.visible===1,featured:p.featured===1}));
 if(parsed.length!==defaultPolicies().length||parsed.some(p=>!p))throw Error("Template policy data incomplete; apply migration 0009.");
 return parsed as TemplatePolicy[];
}
export async function requestPolicies(request:Request,env:PilotEnv){return ready(request,env)?templatePolicies(env.DB!):defaultPolicies()}
export async function saveTemplatePolicy(db:D1Database,actor:string,p:TemplatePolicy){
 // Atomic safeguard for at least one visible free template even under concurrent admin updates.
 const result=await db.prepare("UPDATE template_settings SET visible=?,tier=?,featured=?,sort_order=?,revision=revision+1,updated_at=?,updated_by=? WHERE template_id=? AND revision=? AND EXISTS(SELECT 1 FROM creators WHERE id=? AND role='admin' AND enabled=1) AND ((?=1 AND ?='free') OR EXISTS(SELECT 1 FROM template_settings other WHERE other.template_id<>? AND other.visible=1 AND other.tier='free'))").bind(p.visible?1:0,p.tier,p.featured?1:0,p.sortOrder,Date.now(),actor,p.id,p.revision,actor,p.visible?1:0,p.tier,p.id).run();
 return result.meta.changes===1;
}
