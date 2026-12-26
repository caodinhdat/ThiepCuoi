import {useState} from "react";
import {albumArt} from "../lib/wedding";
import {photoSrc} from "../lib/client-api";
import {parseStoryPhoto,type StoryPhoto as Photo} from "../lib/story-photo";
import "./story-photo-v35.css";
export function storyPhotoSrc(photo:Photo,slug?:string){
 const parsed=parseStoryPhoto(photo);if(!parsed)return "";
 return parsed.kind==="sample"?(albumArt.find(a=>a.id===parsed.id)?.src??""):slug?photoSrc(slug,parsed.id):"";
}
function Picture({src,alt}:{src:string;alt:string}){
 const [failed,setFailed]=useState(false);
 return src&&!failed?<img src={src} width={640} height={480} loading="lazy" decoding="async" alt={alt} onError={()=>setFailed(true)}/>:<div className="story-photo-fallback" role="img" aria-label="Ảnh kỷ niệm chưa khả dụng"><span aria-hidden="true">◇</span><small>Ảnh chưa khả dụng</small></div>;
}
export function StoryPhoto({photo,slug,editor=false}:{photo:Photo;slug?:string;editor?:boolean}){
 const src=storyPhotoSrc(photo,slug),alt=photo.kind==="sample"?"Ảnh minh hoạ kỷ niệm":photo.caption||"Ảnh kỷ niệm của hai bạn";
 return <figure className={"story-photo"+(editor?" story-photo-editor-preview":"")} data-story-frame={photo.frame}>
 <div className="story-photo-image"><Picture key={src} src={src} alt={alt}/></div>{photo.caption&&<figcaption>{photo.caption}</figcaption>}{photo.kind==="sample"&&<small className="story-photo-sample">Ảnh minh hoạ</small>}</figure>
}
