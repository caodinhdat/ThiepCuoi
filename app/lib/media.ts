export const MEDIA_MAX_BYTES=300*1024,MEDIA_MAX_DIM=1600,MEDIA_PER_INVITE=12,MEDIA_PER_OWNER=40,MEDIA_SELECTED_MAX=8;
export type MediaAsset={id:string;bytes:number;width:number;height:number;createdAt:number;url?:string};
export type Profile={displayName:string;workspaceName:string;workspaceType:"couple"|"studio"};
export const defaultProfile=():Profile=>({displayName:"",workspaceName:"Không gian của tôi",workspaceType:"couple"});
export function parseProfile(value:unknown):Profile|null{if(!value||typeof value!=="object")return null;const v=value as Record<string,unknown>;const safe=(x:unknown,l:number)=>typeof x==="string"&&x.length<=l&&!/[\u0000-\u001f\u007f]/.test(x);if(!safe(v.displayName,80)||!safe(v.workspaceName,100)||!(v.workspaceName as string).trim()||(v.workspaceType!=="couple"&&v.workspaceType!=="studio"))return null;return {displayName:(v.displayName as string).trim(),workspaceName:(v.workspaceName as string).trim(),workspaceType:v.workspaceType as Profile["workspaceType"]}}
/** Check bounded JPEG marker structure/dimensions. Browser upload gets re-encoded; no arbitrary SVG/HTML or EXIF. */
export function jpegDimensions(b:Uint8Array):{width:number;height:number}|null{
 if(b.length<16||b.length>MEDIA_MAX_BYTES||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)return null;
 let p=2,dimensions:{width:number;height:number}|null=null;
 while(p+3<b.length){
  if(b[p++]!==255)return null;while(b[p]===255)p++;const marker=b[p++];
  if(marker===0xda)return dimensions; // start of scan; encoded bytes are not decoded on the edge
  if(marker===0xd9||marker===0xd8||marker===0x00||marker===0x01||(marker>=0xd0&&marker<=0xd7))return null;
  const n=(b[p]<<8)|b[p+1];if(n<2||p+n>b.length-2)return null;
  if(marker===0xe1||marker===0xed||marker===0xfe)return null; // EXIF/XMP, IPTC, comments
  if(marker===0xc0||marker===0xc2){if(n<11||dimensions||b[p+2]!==8)return null;const height=(b[p+3]<<8)|b[p+4],width=(b[p+5]<<8)|b[p+6];if(!width||!height||width>MEDIA_MAX_DIM||height>MEDIA_MAX_DIM)return null;dimensions={width,height}}
  p+=n;
 }
 return null;
}
export type MediaUsage={count:number;bytes:number;attempts:number;maxCount:number;maxAttempts:number};
