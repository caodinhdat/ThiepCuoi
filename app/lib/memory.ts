import {jpegDimensions} from "./media";
export const MEMORY_PHOTOS_PER_INVITE=12, MEMORY_PHOTOS_PER_OWNER=20;
export type MemoryPhoto={id:string;bytes:number;width:number;height:number;createdAt:number;state:"uploading"|"pending"|"approved"|"deleting"};
export type MemorySettings={enabled:boolean;allowUpload:boolean;revision:number;eligible:boolean;available:boolean;photos:MemoryPhoto[]};
export type PublicMemory={active:true;allowUpload:boolean;photos:Pick<MemoryPhoto,"id"|"width"|"height">[]};
export function parseMemorySettings(v:unknown){
 if(!v||typeof v!=="object")return null;
 const {enabled,allowUpload,revision,inviteRevision}=v as Record<string,unknown>;
 if(typeof enabled!=="boolean"||typeof allowUpload!=="boolean"||(!enabled&&allowUpload)||typeof revision!=="number"||!Number.isSafeInteger(revision)||revision<0||revision>2147483646||typeof inviteRevision!=="number"||!Number.isSafeInteger(inviteRevision)||inviteRevision<1)return null;
 return {enabled,allowUpload,revision,inviteRevision};
}
export const memoryPhotoSrc=(slug:string,id:string)=>"/memory-photo/"+slug+"/"+id;
// Guest contributions have a stricter marker policy than earlier owner uploads.
// Accept one baseline scan, JFIF without thumbnail, no application/metadata
// markers, no trailing payload. This is a bounded structural check, not decoding.
export function safeGuestJpeg(b:Uint8Array){
 const dim=jpegDimensions(b);if(!dim)return false;
 let p=2,frame=false;
 while(p+3<b.length){
  if(b[p++]!==255)return false;
  while(b[p]===255)p++;
  const m=b[p++],n=b[p]*256+b[p+1];
  if(!Number.isInteger(n)||n<2||p+n>b.length-2)return false;
  if(m===0xe0){if(n!==16||b[p+2]!==74||b[p+3]!==70||b[p+4]!==73||b[p+5]!==70||b[p+6]!==0||b[p+14]!==0||b[p+15]!==0)return false}
  else if(m===0xc0){if(frame)return false;frame=true}
  else if(m===0xda){
   if(!frame)return false;p+=n;
   for(;p<b.length-2;p++)if(b[p]===255){
    const next=b[++p];if(next===0||next>=0xd0&&next<=0xd7)continue;return false;
   }
   return p===b.length-2&&b[p]===255&&b[p+1]===217;
  }else if(![0xdb,0xc4,0xdd].includes(m))return false;
  p+=n;
 }
 return false;
}

// Canvas output may carry an ICC profile or other APP marker. Discard these
// client-side before upload; the server independently validates every marker.
export function stripGuestJpegMetadata(b:Uint8Array):Uint8Array|null{
 if(b.length<16||b[0]!==255||b[1]!==216)return null;
 const chunks:Uint8Array[]=[b.subarray(0,2)];let p=2;
 while(p+3<b.length){
  const start=p;if(b[p++]!==255)return null;while(b[p]===255)p++;const marker=b[p++],n=b[p]*256+b[p+1];
  if(!Number.isInteger(n)||n<2||p+n>b.length-2)return null;
  if(marker===0xda){chunks.push(b.subarray(start));const out=new Uint8Array(chunks.reduce((sum,c)=>sum+c.length,0));let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length}return safeGuestJpeg(out)?out:null}
  if(!(marker>=0xe0&&marker<=0xef)&&marker!==0xfe)chunks.push(b.subarray(start,p+n));
  p+=n;
 }
 return null;
}
