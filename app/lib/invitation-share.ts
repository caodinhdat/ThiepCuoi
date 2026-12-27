import {prettyInvitationPath} from "./invitation-link";
import type {Wedding} from "./wedding";
import qrcode from "qrcode-generator";
import {validSlug} from "./lifecycle";

/** Use only the origin and trusted app route. Never carry page query parameters or guest names into shared URL. */
export function invitationUrl(pageHref:string,slug:string,guestId?:string,isDemo=false){
 if(!validSlug(slug)||(guestId!==undefined&&!validSlug(guestId)))throw Error("Link thiệp không hợp lệ.");
 const page=new URL(pageHref);
 if(!["http:","https:"].includes(page.protocol))throw Error("Không thể tạo link thiệp từ trang này.");
 const path="/i/"+slug+(guestId?"?guest="+guestId:"");
 const url=new URL(isDemo?page.pathname:"/",page.origin);
 if(isDemo)url.hash=path;else return new URL(path,page.origin).href;
 return url.href;
}
export function prettyInvitationUrl(pageHref:string,slug:string,w:Wedding,guestId?:string){
 const page=new URL(pageHref);
 if(!["http:","https:"].includes(page.protocol))throw Error("Không thể tạo link thiệp từ trang này.");
 return new URL(prettyInvitationPath(slug,w,guestId),page.origin).href;
}
export function personalInvitationText(name:string,url:string,salutation:"formal"|"friendly"|"family"="formal"){
 const prefix=salutation==="friendly"?"Thân mời":salutation==="family"?"Kính mời":"Trân trọng kính mời";
 return prefix+" "+name+" đến chung vui cùng gia đình chúng mình. Mời bạn xem thiệp và xác nhận tham dự tại:\n"+url;
}
/** QR Model 2, ECC M, 4-module white quiet zone, 8 integer pixels/module. */
export function invitationQrPixels(url:string){
 if(!/^https?:\/\//.test(url)||url.length>1024||/[^\x20-\x7e]/.test(url))throw Error("Link không phù hợp để tạo mã QR.");
 const qr=qrcode(0,"M");qr.addData(url,"Byte");qr.make();
 const n=qr.getModuleCount(),scale=8,quiet=4,size=(n+quiet*2)*scale;
 const pixels=new Uint8ClampedArray(size*size*4).fill(255);
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c)){
  for(let y=0;y<scale;y++)for(let x=0;x<scale;x++){const i=((r+quiet)*scale+y)*size*4+((c+quiet)*scale+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0}
 }
 return {pixels,size};
}
export async function downloadInvitationQr(url:string){
 const {pixels,size}=invitationQrPixels(url),canvas=document.createElement("canvas");canvas.width=canvas.height=size;
 const context=canvas.getContext("2d");if(!context)throw Error("Trình duyệt không hỗ trợ tạo ảnh QR.");
 const image=context.createImageData(size,size);image.data.set(pixels);context.putImageData(image,0,0);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Không tạo được ảnh QR.")),"image/png"));
 const objectUrl=URL.createObjectURL(blob);
 const a=document.createElement("a");a.download="thiep-cuoi-qr.png";a.href=objectUrl;document.body.appendChild(a);
 try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),1000)}
}
export async function copyShareText(value:string){
 try{await navigator.clipboard.writeText(value);return true}catch{return false}
}
