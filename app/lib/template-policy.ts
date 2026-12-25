import {templates,isTemplate,type Template} from "./wedding";
import type {Viewer} from "./access";
export type TemplatePolicy={id:Template;visible:boolean;tier:"free"|"paid";featured:boolean;sortOrder:number;revision:number};
export const defaultPolicies=():TemplatePolicy[]=>templates.map((t,i)=>({id:t.id,visible:true,tier:"free",featured:i<3,sortOrder:i,revision:1}));
export function orderedPolicies(policies:TemplatePolicy[]){return [...policies].sort((a,b)=>a.sortOrder-b.sortOrder||a.id.localeCompare(b.id))}
export function visiblePolicies(policies:TemplatePolicy[]){return orderedPolicies(policies).filter(p=>p.visible)}
export function heroPolicies(policies:TemplatePolicy[]){const visible=visiblePolicies(policies);return [...visible.filter(p=>p.featured),...visible.filter(p=>!p.featured)].slice(0,3)}
export function canSelectTemplate(policy:TemplatePolicy|undefined,viewer:Viewer){return !!policy?.visible&&(policy.tier==="free"||viewer.kind==="paid"||viewer.kind==="admin")}
export function firstAllowedTemplate(policies:TemplatePolicy[],viewer:Viewer){return orderedPolicies(policies).find(p=>canSelectTemplate(p,viewer))?.id}
export function parseTemplatePolicy(value:unknown):TemplatePolicy|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const p=value as Record<string,unknown>;
 if(Object.keys(p).some(k=>!["id","visible","tier","featured","sortOrder","revision"].includes(k))||typeof p.id!=="string"||!isTemplate(p.id)||typeof p.visible!=="boolean"||typeof p.featured!=="boolean"||(p.tier!=="free"&&p.tier!=="paid")||typeof p.sortOrder!=="number"||!Number.isInteger(p.sortOrder)||p.sortOrder<0||p.sortOrder>100||typeof p.revision!=="number"||!Number.isSafeInteger(p.revision)||p.revision<1||p.revision>=2147483647)return null;
 return {id:p.id,visible:p.visible,tier:p.tier,featured:p.featured,sortOrder:p.sortOrder,revision:p.revision};
}
