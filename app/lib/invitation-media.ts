import {storyPhotoRefs} from "./story-photo";
import {publicGuestContact} from "./guest-contact";
import type {WeddingDetails} from "./wedding";
export type GiftDetails={enabled:boolean;bank:string;accountName:string;accountNumber:string;qrPhoto:string|null};
export const defaultGift=():GiftDetails=>({enabled:false,bank:"",accountName:"",accountNumber:"",qrPhoto:null});
const idOk=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{22}$/.test(v);
const text=(v:unknown,n:number):v is string=>typeof v==="string"&&v.length<=n&&!/[\u0000-\u001f\u007f]/.test(v);
export function parseGift(v:unknown):GiftDetails|null{
 if(v===undefined)return defaultGift();if(!v||typeof v!=="object"||Array.isArray(v))return null;
 const g=v as Record<string,unknown>;
 if(typeof g.enabled!=="boolean"||!text(g.bank,60)||!text(g.accountName,80)||!text(g.accountNumber,30)||!(g.qrPhoto===null||idOk(g.qrPhoto)))return null;
 const accountNumber=g.accountNumber.trim();
 if(accountNumber&&!/^\d{4,30}$/.test(accountNumber))return null;
 if(g.enabled&&(!g.bank.trim()||!g.accountName.trim()||!accountNumber))return null;
 return {enabled:g.enabled,bank:g.bank.trim(),accountName:g.accountName.trim(),accountNumber,qrPhoto:g.qrPhoto};
}
export function mediaReferences(d:WeddingDetails|undefined|null){return [...new Set([...(d?.photos??[]),...storyPhotoRefs(d?.loveStory),...(d?.coverPhoto?[d.coverPhoto]:[]),...(d?.gift?.qrPhoto?[d.gift.qrPhoto]:[])])]}
export function publicMediaReferences(d:WeddingDetails|undefined|null){return [...new Set([...(d?.showAlbum?d.photos:[]),...(d?.showStory?storyPhotoRefs(d.loveStory):[]),...(d?.coverPhoto?[d.coverPhoto]:(d?.showAlbum&&d.photos.length?[d.photos[0]]:[])),...(d?.gift?.enabled&&d.gift.qrPhoto?[d.gift.qrPhoto]:[])])]}
export function publicDetails(d:WeddingDetails|undefined){if(!d)return undefined;const phone=publicGuestContact(d);return {...d,...(!d.showStory?{loveStory:[]}:{}),gift:d.gift?.enabled?d.gift:defaultGift(),photos:d.showAlbum?d.photos:[],contactEnabled:!!phone,contactPhone:phone??""}}
