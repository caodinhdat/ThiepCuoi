import {formatDate,templates,weddingForGuest,type Template,type Wedding} from "./wedding";
import {validSlug} from "./lifecycle";
export const shareCardDescription="Trân trọng kính mời bạn đến chung vui trong ngày trọng đại.";
export const shareCardImage=(template:Template)=>"/art/share/"+(templates.some(t=>t.id===template)?template:"do-son")+".jpg";
export function shareCard(wedding:Wedding,template:Template){
 wedding=weddingForGuest(wedding);
 return {title:`${wedding.groom} & ${wedding.bride} | ${formatDate(wedding.date)}`,description:shareCardDescription,image:shareCardImage(template)};
}
/** Origin is obtained from the validated Worker request after ready(); never pass a guest token or client query into OG tags. */
export function publicShareCard(wedding:Wedding,template:Template,origin:string,slug:string){
 if(!validSlug(slug))throw new Error("Invalid invite slug");
 const url=new URL(origin);
 if(url.protocol!=="https:"&&!(url.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(url.hostname)))throw new Error("Untrusted share origin");
 const card=shareCard(wedding,template);
 return {...card,image:new URL(card.image,url.origin).href,url:new URL("/i/"+slug,url.origin).href};
}
