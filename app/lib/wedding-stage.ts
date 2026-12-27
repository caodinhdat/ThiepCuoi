import {albumArt,formatDate,weddingForGuest,type Wedding} from "./wedding";
export const stageThemes=[
 {id:"starlight",name:"Ánh Sao",description:"Trời đêm xanh đen, ánh sao vàng dịu."},
 {id:"red-silk",name:"Hỷ Son",description:"Đỏ rượu với họa tiết ánh kim."},
 {id:"ivory",name:"Lụa Ngà",description:"Champagne ấm, khung thanh lịch."},
 {id:"jade",name:"Ngọc Lam",description:"Xanh sâu, vòng ánh sáng mềm."},
] as const;
export type StageTheme=typeof stageThemes[number]["id"];
export const stageRatios=[["16:9",16/9],["21:9",21/9],["4:3",4/3],["9:16",9/16]] as const;
export type StageRatio=typeof stageRatios[number][0];
export type StageMode="welcome"|"album";
export type StageScene={kind:"title"|"family"|"thanks"|"photo";heading:string;subheading:string;date?:string;image?:string};
export function stageFields(wedding:Wedding){const w=weddingForGuest(wedding);return {groom:w.groom,bride:w.bride,date:w.date,groomParents:w.details?.groomParents??"",brideParents:w.details?.brideParents??"",title:w.details?.invitedSide==="bride"?"LỄ VU QUY":w.details?.invitedSide==="groom"?"LỄ TÂN HÔN":"LỄ THÀNH HÔN",thanks:"Cảm ơn quý khách đã đến chung vui cùng gia đình."}}
export function stagePhotos(wedding:Wedding,slug?:string,src?:(slug:string,id:string)=>string,allowSamples=false){
 const d=wedding.details;if(!d?.showAlbum)return [];
 if(slug&&src&&d.photos.length)return d.photos.slice(0,8).map(id=>({id,src:src(slug,id)}));
 return allowSamples?d.album.map(id=>albumArt.find(a=>a.id===id)).filter(a=>!!a).map(a=>({id:a!.id,src:a!.src})):[];
}
export function stageScenes(fields:ReturnType<typeof stageFields>,photos:{src:string}[],mode:StageMode,showFamily:boolean,showThanks:boolean):StageScene[]{
 const scenes:StageScene[]=[{kind:"title",heading:fields.groom+" & "+fields.bride,subheading:fields.title,date:formatDate(fields.date)}];
 if(showFamily&&(fields.groomParents.trim()||fields.brideParents.trim()))scenes.push({kind:"family",heading:[fields.groomParents,fields.brideParents].filter(Boolean).join("  ·  "),subheading:"TRÂN TRỌNG CHÀO ĐÓN HAI GIA ĐÌNH"});
 if(mode==="album")for(const photo of photos)scenes.push({kind:"photo",heading:fields.groom+" & "+fields.bride,subheading:"NHỮNG KHOẢNH KHẮC CỦA CHÚNG MÌNH",image:photo.src});
 if(showThanks)scenes.push({kind:"thanks",heading:fields.thanks,subheading:"HÂN HẠNH ĐÓN TIẾP"});
 return scenes;
}
