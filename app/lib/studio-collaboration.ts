import {validSlug} from "./lifecycle";
export const COLLAB_CLAIM_MS=48*60*60*1000;
export const COLLAB_ACCESS_MS=30*24*60*60*1000;
export const COLLAB_MEMBER_MAX=20;
export const collaboratorRoles={viewer:"Chỉ xem nội dung",editor:"Chỉnh tên và lời mời"} as const;
export type CollaboratorRole=keyof typeof collaboratorRoles;
export type CollaborationState="pending"|"active"|"revoked"|"declined";
export type CollaborationGrant={memberId:string;role:CollaboratorRole;state:CollaborationState;claimUntil:number;accessUntil:number;revision:number;memberEnabled:boolean};
export type CollaboratorFields={groom:string;bride:string;greeting:string};
export type CollaboratorProject=CollaboratorFields&{slug:string;role:CollaboratorRole;grantRevision:number;draftRevision:number;accessUntil:number};
export type CollaborationIssue={memberId:string;role:CollaboratorRole;revision:number};
export type CollaborationEdit=CollaboratorFields&{grantRevision:number;draftRevision:number};
const object=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const rev=(x:unknown,allowZero=false):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=(allowZero?0:1)&&x<2147483646;
const fields=(x:Record<string,unknown>,keys:string[])=>Object.keys(x).every(k=>keys.includes(k));
const boundedText=(x:unknown,max:number):x is string=>typeof x==="string"&&x.length<=max&&x.trim().length>0&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(x);
export function parseCollaborationIssue(x:unknown):CollaborationIssue|null{
 if(!object(x)||!fields(x,["memberId","role","revision"])||!validSlug(x.memberId)||(x.role!=="viewer"&&x.role!=="editor")||!rev(x.revision,true))return null;
 return {memberId:x.memberId,role:x.role,revision:x.revision};
}
export const validClaimToken=(x:unknown):x is string=>typeof x==="string"&&/^[A-Za-z0-9_-]{43}$/.test(x);
export function parseCollaborationClaim(x:unknown):string|null{return object(x)&&fields(x,["token"])&&validClaimToken(x.token)?x.token:null}
export function parseCollaborationRevision(x:unknown):number|null{return object(x)&&fields(x,["revision"])&&rev(x.revision)?x.revision:null}
export function parseCollaborationEdit(x:unknown):CollaborationEdit|null{
 if(!object(x)||!fields(x,["groom","bride","greeting","grantRevision","draftRevision"])||!rev(x.grantRevision)||!rev(x.draftRevision)||!boundedText(x.groom,60)||!boundedText(x.bride,60)||!boundedText(x.greeting,300))return null;
 return {groom:x.groom.trim(),bride:x.bride.trim(),greeting:x.greeting.trim(),grantRevision:x.grantRevision,draftRevision:x.draftRevision};
}
