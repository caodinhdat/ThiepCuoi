import type {PlanId} from "./plans";
export type Viewer={kind:"guest"|"free"|"paid"|"admin";plan:PlanId;until:number};
export const guestViewer:Viewer={kind:"guest",plan:"free",until:0};
export type ViewerRow={role:"user"|"admin";paidPlan:PlanId;paidUntil:number};
export function viewerFor(row:ViewerRow|null,now=Date.now()):Viewer{
 if(!row)return guestViewer;
 const paid=(row.paidPlan==="couple"||row.paidPlan==="studio")&&row.paidUntil>now;
 return {kind:row.role==="admin"?"admin":paid?"paid":"free",plan:paid?row.paidPlan:"free",until:paid?row.paidUntil:0};
}
export const canExportAll=(v:Viewer)=>v.kind==="paid"||v.kind==="admin";
export type ProductSettings={couplePrice:number;studioPrice:number;acceptInterest:boolean;revision:number;updatedAt:number};
export const defaultSettings:ProductSettings={couplePrice:149000,studioPrice:399000,acceptInterest:true,revision:1,updatedAt:0};
export type AdminAccount={id:string;workspaceName:string|null;displayName:string|null;enabled:number;role:"user"|"admin";paidPlan:PlanId;paidUntil:number;revision:number;accessUpdatedAt:number;interest:PlanId|null;quantity:number|null};
export type AccessChange={id:string;plan:PlanId;days:0|30|90;revision:number};
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const revision=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=1&&x<2147483647;
const price=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=1000&&x<=5000000;
export function parseSettingsSave(x:unknown):Omit<ProductSettings,"updatedAt">|null{
 if(!object(x)||Object.keys(x).some(k=>!["couplePrice","studioPrice","acceptInterest","revision"].includes(k))||!price(x.couplePrice)||!price(x.studioPrice)||typeof x.acceptInterest!=="boolean"||!revision(x.revision))return null;
 return {couplePrice:x.couplePrice,studioPrice:x.studioPrice,acceptInterest:x.acceptInterest,revision:x.revision};
}
export function parseAccessChange(x:unknown):AccessChange|null{
 if(!object(x)||Object.keys(x).some(k=>!["id","plan","days","revision"].includes(k))||typeof x.id!=="string"||!/^[A-Za-z0-9_-]{22}$/.test(x.id)||!revision(x.revision))return null;
 if(x.plan==="free"&&x.days===0)return {id:x.id,plan:"free",days:0,revision:x.revision};
 if((x.plan==="couple"||x.plan==="studio")&&(x.days===30||x.days===90))return {id:x.id,plan:x.plan,days:x.days,revision:x.revision};
 return null;
}
