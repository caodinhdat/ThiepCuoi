// Optional story photo: only bundled art IDs or a ready image belonging to the
// same invitation. The server independently enforces ownership on draft save.
export const storyPhotoSamples=["couple","lotus","giay-hoa","dong-co","ban-in"] as const;
export const storyPhotoFrames=[
 {id:"polaroid",label:"Ảnh lưu niệm",description:"Viền giấy ngà như ảnh in"},
 {id:"arch",label:"Khung vòm",description:"Mềm mại, bo vòm cổ điển"},
 {id:"film",label:"Ảnh phim",description:"Viền tối kiểu khung hình điện ảnh"},
] as const;
export type StoryPhotoFrame=typeof storyPhotoFrames[number]["id"];
export type StoryPhoto={kind:"sample"|"uploaded";id:string;frame:StoryPhotoFrame;caption:string};
export const STORY_CAPTION_MAX=100;
const idOk=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{22}$/.test(v);
export function parseStoryPhoto(raw:unknown):StoryPhoto|undefined|null{
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const p=raw as Record<string,unknown>;
 if(Object.keys(p).length!==4||typeof p.id!=="string"||!(p.kind==="sample"?storyPhotoSamples.some(id=>id===p.id):p.kind==="uploaded"&&idOk(p.id))||!storyPhotoFrames.some(f=>f.id===p.frame)||typeof p.caption!=="string"||p.caption.length>STORY_CAPTION_MAX||/[\u0000-\u001f\u007f]/.test(p.caption))return null;
 return {kind:p.kind as StoryPhoto["kind"],id:p.id,frame:p.frame as StoryPhotoFrame,caption:p.caption.trim()};
}
export function storyPhotoRefs(milestones:readonly {photo?:StoryPhoto}[]|undefined){return [...new Set((milestones??[]).flatMap(m=>m.photo?.kind==="uploaded"?[m.photo.id]:[]))]}
