import type {InvitationDraft} from "./lifecycle";
import {defaultGift} from "./invitation-media";
export type OwnerDataRecord={slug:string;groom:string;bride:string;date:string;archivedAt:number|null;published:boolean;revision:number;responseCount:number};
export type AdminDeletionRequest={ownerId:string;revision:number;requestedAt:number};
export type DeletionRequest={state:"requested"|"cancelled";revision:number;updatedAt:number;requestedAt:number}|null;
export type ArchiveChange={revision:number;confirmed:true};
export function parseArchiveChange(value:unknown):ArchiveChange|null {
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(Object.keys(v).sort().join(",")!=="confirmed,revision"||v.confirmed!==true||typeof v.revision!=="number"||!Number.isSafeInteger(v.revision)||v.revision<1||v.revision>=2147483647)return null;
 return {revision:v.revision,confirmed:true};
}
export function parseDeletionChange(value:unknown):ArchiveChange|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(v.revision===0&&v.confirmed===true&&Object.keys(v).sort().join(",")==="confirmed,revision")return {revision:0,confirmed:true};
 return parseArchiveChange(value);
}

// Owner export is text-only; remove private image identifiers and payment data.
export function cleanTextExportDraft(source:InvitationDraft){
 const draft=structuredClone(source);
 if(draft.wedding.details){const d=draft.wedding.details;draft.wedding.details={...d,photos:[],coverPhoto:null,gift:defaultGift(),...(d.loveStory?{loveStory:d.loveStory.map(({photo,...text})=>({...text,...(photo?.caption?{photoCaption:photo.caption}:{})}))}:{})};}
 return draft;
}
