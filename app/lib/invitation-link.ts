import {validSlug} from "./lifecycle";
import type {Wedding} from "./wedding";

const TOKEN="[A-Za-z0-9_-]{22}";
const LABEL="[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?";
const aliasPattern=new RegExp("^("+LABEL+")~("+TOKEN+")$");
const documentPattern=new RegExp("^/i/(?:"+TOKEN+"|"+LABEL+"~"+TOKEN+"(?:/"+TOKEN+")?)(?:\\.data)?$");

/** The human-readable part is cosmetic. Only opaque tokens identify invitations and guests. */
export function weddingLinkLabel(w:Wedding){
 const text=(w.groom+"-"+w.bride).toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 const side=w.details?.invitedSide==="groom"?"nha-trai":w.details?.invitedSide==="bride"?"nha-gai":"hai-nha";
 return (text.slice(0,48-side.length-1).replace(/-+$/g,"")||"thiep-cuoi")+"-"+side;
}
export function prettyInvitationPath(slug:string,w:Wedding,guestId?:string){
 if(!validSlug(slug)||(guestId!==undefined&&!validSlug(guestId)))throw Error("Link thiệp không hợp lệ.");
 return "/i/"+weddingLinkLabel(w)+"~"+slug+(guestId?"/"+guestId:"");
}
export function isInvitationDocumentPath(path:string){return documentPattern.test(path)}

type Locator={slug:string;guestId?:string;label?:string};
export function parseInvitationLocator(raw:string|undefined,pathGuest:string|undefined,query:URLSearchParams):Locator|null{
 if(!raw)return null;
 const tokens=query.getAll("guest");
 if(validSlug(raw)){
  if(pathGuest!==undefined||tokens.length>1||(tokens.length===1&&!validSlug(tokens[0])))return null;
  return {slug:raw,guestId:tokens[0]};
 }
 const alias=aliasPattern.exec(raw);
 if(!alias||tokens.length||(pathGuest!==undefined&&!validSlug(pathGuest)))return null;
 return {slug:alias[2],guestId:pathGuest,label:alias[1]};
}
