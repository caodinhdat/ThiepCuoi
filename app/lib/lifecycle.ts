import {storyPhotoRefs} from "./story-photo";
import {parseBackgroundAudio} from "./background-audio";
import {parseSongLink} from "./music-link";
import {parseTextMotion} from "./text-motion";
import {isOpeningArt} from "./opening-art";
import {isGalleryLayout} from "./gallery-layout";
import {parseCoupleNotes} from "./couple-notes";
import {parseLoveStory} from "./love-story";
import {isPaperPalette} from "./paper-palette";
import {parseGuestContact} from "./guest-contact";
import type {ScheduleChange} from "./meal-plan";
import {parseGift} from "./invitation-media";
import {isMusicId} from "./music";
import { demoWedding, isTemplate, albumArt, defaultDetails, sectionKeys, dressPalette, type SectionKey, type OpeningStyle, type AlbumId, type WeddingDetails, type Wedding, type Template, type InvitedSide } from "./wedding";
import {MEDIA_SELECTED_MAX} from "./media";
export type InvitationDraft = { wedding: Wedding; template: Template; rsvpEnabled: boolean };
export type StudioRecord = { slug: string; draft: InvitationDraft; published: boolean; revision: number; responseCount: number; updatedAt: number; archivedAt?: number|null; publishedDraft?:InvitationDraft|null; scheduleChange?:ScheduleChange|null };
export type GuestResponse = { requestId:string; name:string; attendance:"yes"|"no"; guests:number; wish:string; createdAt:number; wishConsent:boolean; wishApproved:boolean; revision:number; correctedAt:number|null; originalAttendance:"yes"|"no"|null; originalGuests:number|null; source?:"online"|"phone"; children?:number|null };
export type PublicWish=Pick<GuestResponse,"name"|"wish">;
export type ResponsePage={responses:GuestResponse[];total:number;summary:{yes:number;no:number;headcount:number};page:number;hasMore:boolean};
export const RESPONSE_PAGE_SIZE=25;
export function validResponseId(value:unknown):value is string{return typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)}
export function validResponseEdit<T>(value:T):value is T & {requestId:string;revision:number}{return object(value)&&validResponseId(value.requestId)&&typeof value.revision==="number"&&Number.isSafeInteger(value.revision)&&value.revision>=1&&value.revision<2147483647}
export function validAttendance<T>(value:T):value is T & {attendance:"yes"|"no";guests:number}{return object(value)&&typeof value.guests==="number"&&Number.isInteger(value.guests)&&(value.attendance==="yes"?value.guests>=1&&value.guests<=5:value.attendance==="no"&&value.guests===0)}

export const initialDraft = (): InvitationDraft => ({wedding: structuredClone(demoWedding), template:"do-son",rsvpEnabled:true});
export const validSlug = (s: unknown): s is string => typeof s==="string" && /^[A-Za-z0-9_-]{22}$/.test(s);
const object = (x: unknown): x is Record<string,unknown> => x!==null && typeof x==="object" && !Array.isArray(x);
const text = (x: unknown, max: number, min=0): x is string => typeof x==="string" && x.trim().length>=min && x.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x);
const date = (x: unknown): x is string => {
  if(typeof x!=="string" || !/^20\d{2}-\d{2}-\d{2}$/.test(x))return false;
  const d=new Date(x+"T00:00:00Z");return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10)===x;
};
const time = (x:unknown): x is string => typeof x==="string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x);
export function parseDraft(body: unknown): InvitationDraft | null {
  if(!object(body)||typeof body.template!=="string"||!isTemplate(body.template)||typeof body.rsvpEnabled!=="boolean")return null;
  const w=body.wedding;
  if(!object(w)||!text(w.bride,60,1)||!text(w.groom,60,1)||!date(w.date)||!text(w.greeting,300,1)||!text(w.story,500))return null;
  if(!Array.isArray(w.ceremonies)||w.ceremonies.length!==2)return null;
  const parsed=w.ceremonies.map((c:unknown,i:number)=>{
    if(!object(c)||!date(c.date)||!time(c.time)||!text(c.venue,100,1)||!text(c.address,200,1))return null;
    return {side:i===0?"Nhà gái":"Nhà trai",date:c.date,time:c.time,venue:c.venue.trim(),address:c.address.trim()};
  });
  if(!parsed[0]||!parsed[1])return null;
  const raw=w.details;let details:WeddingDetails=defaultDetails();
  if(raw!==undefined){
    if(!object(raw)||!text(raw.groomParents,120)||!text(raw.brideParents,120)||!["showStory","showCountdown","showMaps","showAlbum"].every(k=>typeof raw[k]==="boolean")||!Array.isArray(raw.album)||raw.album.length>5||new Set(raw.album).size!==raw.album.length||!raw.album.every(id=>albumArt.some(a=>a.id===id)))return null;
    const musicLink=parseSongLink(raw.musicLink),backgroundAudio=parseBackgroundAudio(raw.backgroundAudio);if(musicLink===null||backgroundAudio===null)return null;
    const textMotion=parseTextMotion(raw.textMotion);if(!textMotion)return null;
    const loveStory=parseLoveStory(raw.loveStory);if(!loveStory)return null;
    const openingArt=raw.openingArt===undefined?"template":raw.openingArt;if(!isOpeningArt(openingArt))return null;
    const albumLayout=raw.albumLayout===undefined?"template":raw.albumLayout;if(!isGalleryLayout(albumLayout))return null;
    const coupleNotes=parseCoupleNotes(raw.coupleNotes);if(!coupleNotes)return null;
    const palette=raw.paperPalette??"template";if(!isPaperPalette(palette))return null;
    const invitedSide=raw.invitedSide??"both";if(invitedSide!=="both"&&invitedSide!=="groom"&&invitedSide!=="bride")return null;
    const photos=raw.photos??[];if(!Array.isArray(photos)||photos.length>MEDIA_SELECTED_MAX||new Set(photos).size!==photos.length||!photos.every(validSlug))return null;
    const contact=parseGuestContact(raw.contactEnabled,raw.contactPhone);if(!contact)return null;
    const coverPhoto=raw.coverPhoto===undefined?null:raw.coverPhoto,gift=parseGift(raw.gift);if(!(coverPhoto===null||validSlug(coverPhoto))||!gift||(gift.qrPhoto!==null&&(photos.includes(gift.qrPhoto)||coverPhoto===gift.qrPhoto||storyPhotoRefs(loveStory).includes(gift.qrPhoto))))return null;
    const opening=raw.opening??"template",sectionOrder=raw.sectionOrder??[...sectionKeys],showTimeline=raw.showTimeline??false,timeline=raw.timeline??[],showDress=raw.showDress??false,dressNote=raw.dressNote??"",dressColors=raw.dressColors??[],showCalendar=raw.showCalendar??false,music=raw.music===undefined?"none":raw.music;
    if(!isMusicId(music)||!["template","card","direct"].includes(String(opening))||typeof opening!=="string"||!Array.isArray(sectionOrder)||sectionOrder.length!==sectionKeys.length||new Set(sectionOrder).size!==sectionKeys.length||!sectionOrder.every(k=>sectionKeys.includes(k as SectionKey))||typeof showTimeline!=="boolean"||typeof showDress!=="boolean"||typeof showCalendar!=="boolean"||!Array.isArray(timeline)||timeline.length>6||!timeline.every(t=>object(t)&&time(t.time)&&text(t.label,70,1))||!text(dressNote,160)||!Array.isArray(dressColors)||dressColors.length>4||new Set(dressColors).size!==dressColors.length||!dressColors.every(c=>dressPalette.some(([value])=>value===c)))return null;
    details={...contact,...(backgroundAudio?{backgroundAudio}:{}),...(musicLink?{musicLink}:{}),...(Object.keys(textMotion).length?{textMotion}:{}),...(openingArt!=="template"?{openingArt}:{}),...(albumLayout!=="template"?{albumLayout}:{}),...(Object.values(coupleNotes).some(Boolean)?{coupleNotes}:{}),...(loveStory.length?{loveStory}:{}),...(palette!=="template"?{paperPalette:palette}:{}),invitedSide:invitedSide as InvitedSide,coverPhoto,gift,music:backgroundAudio?"none":music,opening:opening as OpeningStyle,sectionOrder:sectionOrder as SectionKey[],showTimeline,timeline:timeline.map(t=>({time:t.time,label:t.label.trim()})),showDress,dressNote:dressNote.trim(),dressColors:dressColors as string[],showCalendar,photos:photos as string[],groomParents:raw.groomParents.trim(),brideParents:raw.brideParents.trim(),showStory:raw.showStory as boolean,showCountdown:raw.showCountdown as boolean,showMaps:raw.showMaps as boolean,showAlbum:raw.showAlbum as boolean,album:raw.album as AlbumId[]};
  }
  return {template:body.template,rsvpEnabled:body.rsvpEnabled,wedding:{bride:w.bride.trim(),groom:w.groom.trim(),date:w.date,greeting:w.greeting.trim(),story:w.story.trim(),ceremonies:[parsed[0],parsed[1]],details}};
}
export function parseRsvp(body: unknown) {
  if(!object(body)||(body.guestId!==undefined&&!validSlug(body.guestId))||!text(body.name,80,1)||!text(body.wish,240)||!["yes","no"].includes(String(body.attendance))||typeof body.attendance!=="string"||!Number.isInteger(body.guests)||typeof body.guests!=="number"||!Number.isSafeInteger(body.guests)||!text(body.requestId,36,36)||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId))return null;
  if(!validAttendance(body)||!validChildren(body.children,body.guests)||(body.wishConsent!==undefined&&typeof body.wishConsent!=="boolean")||(body.wishConsent===true&&!body.wish.trim()))return null;
  return {name:body.name.trim(),wish:body.wish.trim(),attendance:body.attendance as "yes"|"no",guests:body.guests,children:typeof body.children==="number"?body.children:null,requestId:body.requestId,wishConsent:body.wishConsent===true,...(validSlug(body.guestId)?{guestId:body.guestId}:{})};
}
export function validChildren(children:unknown,guests:number){return children===undefined||children===null||(typeof children==="number"&&Number.isInteger(children)&&children>=0&&children<=guests)}
export type PlannedGuest={id:string;name:string;group:string;invited:boolean;attendance?:"yes"|"no"|null;rsvpGuests?:number|null;rsvpSource?:"online"|"phone"|null;rsvpChildren?:number|null};
export function parsePlannedGuest(x:unknown){if(!object(x)||!text(x.name,80,1)||!text(x.group,60)||/[\r\n\t]/.test(x.name+x.group))return null;const name=x.name.trim().normalize("NFC"),group=x.group.trim().normalize("NFC");return text(name,80,1)&&text(group,60)?{name,group}:null}
export function csvCell(value:unknown){const s=String(value??"");return '"'+(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s)?"'"+s:s).replaceAll('"','""')+'"'}
export function guestCsv(rows:(string|number)[][]){return "\ufeff"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")}

export const GUEST_IMPORT_MAX=40;
export function parseGuestImport(x:unknown){
 if(!object(x)||!Array.isArray(x.guests)||x.guests.length<1||x.guests.length>GUEST_IMPORT_MAX)return null;
 const seen=new Set<string>(),guests:{name:string;group:string}[]=[];
 for(const raw of x.guests){const g=parsePlannedGuest(raw);if(!g)return null;const key=JSON.stringify([g.name,g.group]);if(seen.has(key))return null;seen.add(key);guests.push(g)}
 return guests;
}
// Paste one name per line, or simple two-column CSV. Quoted fields and doubled quotes work.
// Reject embedded newlines and malformed quoting explicitly, before any network request.
export function previewGuestImport(input:string,existing:Pick<PlannedGuest,"name"|"group">[]){
 const guests:{name:string;group:string}[]=[],errors:string[]=[],seen=new Set(existing.map(g=>JSON.stringify([g.name.normalize("NFC"),g.group.normalize("NFC")])));
 if(new TextEncoder().encode(input).length>15000)return {guests,errors:["Dữ liệu dán quá dài."]};
 const lines=input.replace(/^\uFEFF/,"").split(/\r?\n/);
 for(let i=0;i<lines.length;i++){
  const raw=lines[i];if(!raw.trim())continue;
  const delimiter=raw.includes("\t")?"\t":",";const cells:string[]=[];let field="",quoted=false,closed=false,bad=false;
  for(let j=0;j<raw.length;j++){const c=raw[j];if(quoted){if(c==='"'){if(raw[j+1]==='"'){field+='"';j++}else{quoted=false;closed=true}}else field+=c}
   else if(c===delimiter){cells.push(field);field="";closed=false}
   else if(c==='"'){if(field.trim()||closed){bad=true;break}field="";quoted=true}
   else if(closed){if(c!==" "){bad=true;break}}else field+=c}
  cells.push(field);
  if(quoted||bad||cells.length>2){errors.push("Dòng "+(i+1)+": CSV không hợp lệ.");continue}
  if(i===0&&cells[0].trim()==="Tên khách"&&cells[1]?.trim()==="Nhóm")continue;
  const guest=parsePlannedGuest({name:cells[0],group:cells[1]??""});
  if(!guest){errors.push("Dòng "+(i+1)+": tên hoặc nhóm không hợp lệ.");continue}
  const key=JSON.stringify([guest.name,guest.group]);if(seen.has(key)){errors.push("Dòng "+(i+1)+": trùng tên và nhóm.");continue}
  seen.add(key);guests.push(guest);
 }
 if(!guests.length)errors.push("Chưa có khách hợp lệ.");
 if(guests.length>GUEST_IMPORT_MAX)errors.push("Tối đa 40 khách mỗi lần nhập.");
 if(existing.length+guests.length>200)errors.push("Danh sách tối đa 200 khách.");
 if(new TextEncoder().encode(JSON.stringify({guests})).length>16384)errors.push("Dữ liệu nhập quá lớn. Hãy tách thành nhiều lượt.");
 return {guests,errors};
}
