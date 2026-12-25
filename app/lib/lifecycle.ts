import { demoWedding, isTemplate, albumArt, defaultDetails, sectionKeys, dressPalette, type SectionKey, type OpeningStyle, type AlbumId, type WeddingDetails, type Wedding, type Template } from "./wedding";
import {MEDIA_SELECTED_MAX} from "./media";
export type InvitationDraft = { wedding: Wedding; template: Template; rsvpEnabled: boolean };
export type StudioRecord = { slug: string; draft: InvitationDraft; published: boolean; revision: number; responseCount: number; updatedAt: number; publishedDraft?:InvitationDraft|null };
export type GuestResponse = { name: string; attendance: "yes" | "no"; guests: number; wish: string; createdAt: number };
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
    const photos=raw.photos??[];if(!Array.isArray(photos)||photos.length>MEDIA_SELECTED_MAX||new Set(photos).size!==photos.length||!photos.every(validSlug))return null;
    const opening=raw.opening??"template",sectionOrder=raw.sectionOrder??[...sectionKeys],showTimeline=raw.showTimeline??false,timeline=raw.timeline??[],showDress=raw.showDress??false,dressNote=raw.dressNote??"",dressColors=raw.dressColors??[],showCalendar=raw.showCalendar??false;
    if(!["template","card","direct"].includes(String(opening))||typeof opening!=="string"||!Array.isArray(sectionOrder)||sectionOrder.length!==sectionKeys.length||new Set(sectionOrder).size!==sectionKeys.length||!sectionOrder.every(k=>sectionKeys.includes(k as SectionKey))||typeof showTimeline!=="boolean"||typeof showDress!=="boolean"||typeof showCalendar!=="boolean"||!Array.isArray(timeline)||timeline.length>6||!timeline.every(t=>object(t)&&time(t.time)&&text(t.label,70,1))||!text(dressNote,160)||!Array.isArray(dressColors)||dressColors.length>4||new Set(dressColors).size!==dressColors.length||!dressColors.every(c=>dressPalette.some(([value])=>value===c)))return null;
    details={opening:opening as OpeningStyle,sectionOrder:sectionOrder as SectionKey[],showTimeline,timeline:timeline.map(t=>({time:t.time,label:t.label.trim()})),showDress,dressNote:dressNote.trim(),dressColors:dressColors as string[],showCalendar,photos:photos as string[],groomParents:raw.groomParents.trim(),brideParents:raw.brideParents.trim(),showStory:raw.showStory as boolean,showCountdown:raw.showCountdown as boolean,showMaps:raw.showMaps as boolean,showAlbum:raw.showAlbum as boolean,album:raw.album as AlbumId[]};
  }
  return {template:body.template,rsvpEnabled:body.rsvpEnabled,wedding:{bride:w.bride.trim(),groom:w.groom.trim(),date:w.date,greeting:w.greeting.trim(),story:w.story.trim(),ceremonies:[parsed[0],parsed[1]],details}};
}
export function parseRsvp(body: unknown) {
  if(!object(body)||!text(body.name,80,1)||!text(body.wish,240)||!["yes","no"].includes(String(body.attendance))||typeof body.attendance!=="string"||!Number.isInteger(body.guests)||typeof body.guests!=="number"||!Number.isSafeInteger(body.guests)||!text(body.requestId,36,36)||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId))return null;
  if(body.attendance==="yes"?(body.guests<1||body.guests>5):body.guests!==0)return null;
  return {name:body.name.trim(),wish:body.wish.trim(),attendance:body.attendance as "yes"|"no",guests:body.guests,requestId:body.requestId};
}
export type PlannedGuest={id:string;name:string;group:string;invited:boolean};
export function parsePlannedGuest(x:unknown){if(!object(x)||!text(x.name,80,1)||!text(x.group,60))return null;return {name:x.name.trim(),group:x.group.trim()}}
export function csvCell(value:unknown){const s=String(value??"");return '"'+(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s)?"'"+s:s).replaceAll('"','""')+'"'}
export function guestCsv(rows:(string|number)[][]){return "\ufeff"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")}
