// V33: bounded, declarative text entrance animations. No user-supplied CSS or JS.
export const textMotionSections=[
 ["opening","Phong bì mở đầu"],["cover","Bìa chính"],["welcome","Lời mời & gia đình"],["song","Bài hát yêu thích"],
 ["couple","Lời nhắn hai bạn"],["countdown","Lịch & đếm ngược"],["story","Câu chuyện tình yêu"],
 ["events","Thời gian & địa điểm"],["album","Album ảnh"],["timeline","Lịch trình"],
 ["dress","Trang phục"],["rsvp","Xác nhận tham dự"],["wishbook","Sổ lời chúc"],
 ["gift","Mừng cưới"],["footer","Lời cảm ơn"]
] as const;
export type MotionSection=typeof textMotionSections[number][0];
export const motionGroups=[["title","Tiêu đề / tên cặp đôi"],["body","Nội dung chữ"]] as const;
export type MotionGroup=typeof motionGroups[number][0];
export type MotionKey=`${MotionSection}:${MotionGroup}`;
export const motionEffects=[
 ["fade","Mờ dần hiện ra"],["rise","Trượt nhẹ từ dưới"],["left","Trượt từ trái"],
 ["right","Trượt từ phải"],["zoom","Phóng nhẹ"],["reveal","Mở màn chữ"]
] as const;
export type MotionEffect=typeof motionEffects[number][0];
export type TextMotionRule={effect:MotionEffect;duration:number;delay:number};
export type TextMotion=Partial<Record<MotionKey,TextMotionRule>>;
export const motionKeys:MotionKey[]=textMotionSections.flatMap(([s])=>motionGroups.filter(([g])=>s!=="rsvp"||g==="title").map(([g])=>`${s}:${g}` as MotionKey));
const record=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const bounded=(n:unknown,min:number,max:number):n is number=>typeof n==="number"&&Number.isInteger(n)&&n>=min&&n<=max&&n%100===0;
export function parseTextMotion(raw:unknown):TextMotion|null{
 if(raw===undefined)return {};
 if(!record(raw)||Object.keys(raw).length>motionKeys.length)return null;
 const parsed:TextMotion={};
 // Stable canonical order; unknown keys including prototype names are rejected.
 if(Object.keys(raw).some(k=>!motionKeys.includes(k as MotionKey)))return null;
 for(const key of motionKeys){
  if(!Object.prototype.hasOwnProperty.call(raw,key))continue;
  const r=raw[key];
  if(!record(r)||Object.keys(r).length!==3||!motionEffects.some(([effect])=>r.effect===effect)||!bounded(r.duration,300,1400)||!bounded(r.delay,0,600))return null;
  parsed[key]={effect:r.effect as MotionEffect,duration:r.duration,delay:r.delay};
 }
 return parsed;
}
export const defaultMotionRule:TextMotionRule={effect:"rise",duration:700,delay:0};
export function gentleTextMotion():TextMotion{
 const motion:TextMotion={};
 for(const k of motionKeys)motion[k]=k.endsWith(":title")?{effect:"rise",duration:700,delay:0}:{effect:"fade",duration:800,delay:100};
 return motion;
}

/** Default for new invitations and template demos only; existing snapshots keep
 * their saved custom configuration or intentionally static state. */
export function weddingEntranceMotion():TextMotion{
 return {"opening:title":{effect:"rise",duration:1200,delay:100},"opening:body":{effect:"fade",duration:1000,delay:100},"cover:title":{effect:"rise",duration:1300,delay:100},"cover:body":{effect:"fade",duration:1100,delay:200},"welcome:title":{effect:"rise",duration:1100,delay:0},"story:title":{effect:"rise",duration:1100,delay:0},"events:title":{effect:"rise",duration:1100,delay:0},"album:title":{effect:"rise",duration:1100,delay:0},"footer:title":{effect:"rise",duration:1100,delay:0}};
}
