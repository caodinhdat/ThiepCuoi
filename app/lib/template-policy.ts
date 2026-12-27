import {templates,isTemplate,type Template} from "./wedding";
import {atelierTemplates} from "./atelier-templates";
import type {Viewer} from "./access";
export const templateCategories=[
 {id:"traditional",label:"Truyền thống",templates:["do-son",...atelierTemplates.filter(t=>t.group==="traditional").map(t=>t.id)]},
 {id:"romantic",label:"Lãng mạn",templates:["giay-hoa","vuon-hoa","dong-co","buu-thiep","chuyen-minh",...atelierTemplates.filter(t=>t.group==="romantic").map(t=>t.id)]},
 {id:"minimal",label:"Tối giản",templates:["trang-moc","ban-in","suong-mai","bao-hy",...atelierTemplates.filter(t=>t.group==="minimal").map(t=>t.id)]},
 {id:"modern",label:"Hiện đại",templates:["lua-son","da-tiec","suong-mai","bao-hy",...atelierTemplates.filter(t=>t.group==="modern").map(t=>t.id)]},
 {id:"luxury",label:"Sang trọng",templates:["lua-son","da-tiec",...atelierTemplates.filter(t=>t.group==="luxury").map(t=>t.id)]},
 {id:"nature",label:"Thiên nhiên",templates:["dong-co","vuon-hoa",...atelierTemplates.filter(t=>t.group==="nature").map(t=>t.id)]},
 {id:"illustration",label:"Minh hoạ",templates:["chuyen-minh",...atelierTemplates.filter(t=>t.group==="illustration").map(t=>t.id)]},
] as const;
export type TemplateCategory=""|typeof templateCategories[number]["id"];
// Optional values keep V14 clients and old fixtures compatible. Empty string restores the original label(s).
export type TemplatePolicy={id:Template;visible:boolean;tier:"free"|"paid";featured:boolean;sortOrder:number;revision:number;displayName?:string;displayDescription?:string;category?:TemplateCategory};
export const defaultPolicies=():TemplatePolicy[]=>templates.map((t,i)=>({id:t.id,visible:true,tier:"free",featured:i<3,sortOrder:i,revision:1}));
export function orderedPolicies(policies:TemplatePolicy[]){return [...policies].sort((a,b)=>a.sortOrder-b.sortOrder||a.id.localeCompare(b.id))}
export function visiblePolicies(policies:TemplatePolicy[]){return orderedPolicies(policies).filter(p=>p.visible)}
export function heroPolicies(policies:TemplatePolicy[]){const visible=visiblePolicies(policies);return [...visible.filter(p=>p.featured),...visible.filter(p=>!p.featured)].slice(0,3)}
export function canSelectTemplate(policy:TemplatePolicy|undefined,viewer:Viewer){return !!policy?.visible&&(policy.tier==="free"||viewer.kind==="paid"||viewer.kind==="admin")}
export function firstAllowedTemplate(policies:TemplatePolicy[],viewer:Viewer){return orderedPolicies(policies).find(p=>canSelectTemplate(p,viewer))?.id}
export function catalogDetails(id:Template,policy?:TemplatePolicy){
 const original=templates.find(t=>t.id===id)!;
 // Never accept art paths, CSS, template IDs or renderer settings from admin metadata.
 return {...original,name:policy?.displayName||original.name,description:policy?.displayDescription||original.description};
}
export function categoryMatches(policy:TemplatePolicy,category:TemplateCategory){
 return !category||(policy.category?policy.category===category:templateCategories.some(group=>group.id===category&&(group.templates as readonly Template[]).includes(policy.id)));
}
export const normalizeSearch=(text:string)=>text.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").trim().replace(/\s+/g," ");
export function catalogMatches(policy:TemplatePolicy,query:string){
 const t=catalogDetails(policy.id,policy);
 const categories=templateCategories.filter(c=>categoryMatches(policy,c.id)).map(c=>c.label);
 return normalizeSearch([t.name,t.description,...categories].join(" ")).includes(normalizeSearch(query));
}
export function parseTemplatePolicy(value:unknown):TemplatePolicy|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const p=value as Record<string,unknown>;
 if(Object.keys(p).some(k=>!["id","visible","tier","featured","sortOrder","revision","displayName","displayDescription","category"].includes(k))||typeof p.id!=="string"||!isTemplate(p.id)||typeof p.visible!=="boolean"||typeof p.featured!=="boolean"||(p.tier!=="free"&&p.tier!=="paid")||typeof p.sortOrder!=="number"||!Number.isInteger(p.sortOrder)||p.sortOrder<0||p.sortOrder>100||typeof p.revision!=="number"||!Number.isSafeInteger(p.revision)||p.revision<1||p.revision>=2147483647)return null;
 // No controls, markup, misleading Unicode direction overrides or URLs. Accept Vietnamese marks and normal punctuation.
 const plain=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length<=max&&v.trim().normalize("NFC").length<=max&&!/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>]/u.test(v)&&!/(?:https?:\/\/|www\.)/i.test(v);
 if(("displayName" in p&&!plain(p.displayName,40))||("displayDescription" in p&&!plain(p.displayDescription,120))||("category" in p&&p.category!==""&&!templateCategories.some(c=>c.id===p.category)))return null;
 return {id:p.id,visible:p.visible,tier:p.tier,featured:p.featured,sortOrder:p.sortOrder,revision:p.revision,...(typeof p.displayName==="string"?{displayName:p.displayName.trim().normalize("NFC")}:{}),...(typeof p.displayDescription==="string"?{displayDescription:p.displayDescription.trim().normalize("NFC")}:{}),...("category" in p?{category:p.category as TemplateCategory}:{})};
}
