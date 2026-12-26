import type {InvitationDraft} from "./lifecycle";
import {defaultDetails, weddingForGuest} from "./wedding";
export type FamilySide="groom"|"bride";
export const familyName=(side:FamilySide)=>side==="groom"?"Nhà trai":"Nhà gái";
export const otherSide=(side:FamilySide):FamilySide=>side==="groom"?"bride":"groom";
export const validFamilySide=(s:unknown):s is FamilySide=>s==="groom"||s==="bride";
export const REVIEW_LIFETIME_MS=48*60*60*1000;
export const validReviewToken=(s:unknown):s is string=>typeof s==="string"&&/^[A-Za-z0-9_-]{43}$/.test(s);
export const reviewSections=[{key:"names",label:"Tên cặp đôi & hai nhà"},{key:"greeting",label:"Lời mời"},{key:"schedule",label:"Ngày, giờ & địa điểm"}] as const;
export type ReviewSection=typeof reviewSections[number]["key"];
export type ReviewNotes=Record<ReviewSection,string>;
export type ReviewSubmission={decision:"approve"|"changes";notes:ReviewNotes};
export const emptyNotes=():ReviewNotes=>({names:"",greeting:"",schedule:""});
export function parseReviewSubmission(input:unknown):ReviewSubmission|null{
 if(!input||typeof input!=="object"||Array.isArray(input))return null;
 const {decision,notes}=input as Record<string,unknown>;
 if((decision!=="approve"&&decision!=="changes")||!notes||typeof notes!=="object"||Array.isArray(notes))return null;
 const n=notes as Record<string,unknown>;
 if(Object.keys(n).length!==3||!reviewSections.every(({key})=>typeof n[key]==="string"&&(n[key] as string).length<=300&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(n[key] as string)))return null;
 const cleaned=Object.fromEntries(reviewSections.map(({key})=>[key,(n[key] as string).trim()])) as ReviewNotes;
 if(decision==="changes"&&!Object.values(cleaned).some(Boolean))return null;
 return {decision,notes:cleaned};
}
export function reviewView(draft:InvitationDraft){const w=weddingForGuest(draft.wedding);return {groom:w.groom,bride:w.bride,groomParents:w.details?.groomParents??"",brideParents:w.details?.brideParents??"",date:w.date,greeting:w.greeting,ceremonies:w.ceremonies};}
export type ReviewView=ReturnType<typeof reviewView>;
export type ReviewSummary={side:FamilySide;revision:number;expiresAt:number;revoked:boolean;decision:ReviewSubmission["decision"]|null;notes:ReviewNotes;repliedAt:number|null};
export type FamilyPair={groomSlug:string;brideSlug:string};
export function copyFamilyDraft(draft:InvitationDraft,side:FamilySide):InvitationDraft{
 const w=draft.wedding;
 return {template:draft.template,rsvpEnabled:true,wedding:{bride:w.bride,groom:w.groom,date:w.ceremonies.find(c=>c.side===familyName(side))?.date??w.date,greeting:"Trân trọng kính mời Quý khách đến chung vui cùng gia đình chúng tôi.",story:"",ceremonies:structuredClone(w.ceremonies),details:{...defaultDetails(),invitedSide:side,groomParents:w.details?.groomParents??"",brideParents:w.details?.brideParents??""}}};
}
