import type {InvitationDraft} from "./lifecycle";
import {defaultDetails,formatDate,dayInVietnam,weddingForGuest,visibleCeremonies,type Wedding} from "./wedding";
import {publicGuestContact} from "./guest-contact";

export function wantsLite(params:URLSearchParams){return params.getAll("view").length===1&&params.get("view")==="lite"}

/** Project only the fields needed for lite SSR, not hidden images, wishes, bank data or private notes.
 * Keep the safe greeting and template for share metadata. The guest route still validates the slug first.
 */
type GuestDraft=InvitationDraft & {scheduleChangedAt?:number|null};
export function liteDraft(draft:GuestDraft):GuestDraft{
 const w=weddingForGuest(draft.wedding),phone=publicGuestContact(w.details);
 return {scheduleChangedAt:draft.scheduleChangedAt,template:draft.template,rsvpEnabled:draft.rsvpEnabled,wedding:{bride:w.bride,groom:w.groom,date:w.date,greeting:w.greeting,story:"",ceremonies:w.ceremonies,details:{...defaultDetails(),showStory:false,showCountdown:false,showMaps:w.details?.showMaps===true,showAlbum:false,album:[],contactEnabled:!!phone,contactPhone:phone??"",invitedSide:w.details?.invitedSide??"both"}}};
}

export function guestViewPath(slug:string,guestId?:string,lite=false,label?:string){
 const params=new URLSearchParams();
 if(guestId&&!label)params.set("guest",guestId);
 if(lite)params.set("view","lite");
 const query=params.toString();return "/i/"+(label?label+"~":"")+slug+(label&&guestId?"/"+guestId:"")+(query?"?"+query:"");
}
export function demoViewPath(template:string,lite=false){return "/demo?template="+encodeURIComponent(template)+(lite?"&view=lite":"")}

/** Replace lone UTF-16 surrogates before passing user text to URI encoders. */
export const safeGuestText=(text:string)=>Array.from(text).map(c=>c.length===1&&/[\uD800-\uDFFF]/.test(c)?"�":c).join("");
type SummaryRow={value:string;bold?:boolean;size?:number;gap?:number}
export function summaryRows(wedding:Wedding):SummaryRow[]{
 const rows:SummaryRow[]=[
  {value:"THÔNG TIN TIỆC CƯỚI",bold:true,size:38,gap:20},
  {value:wedding.groom+" & "+wedding.bride,bold:true,size:50,gap:20},
  {value:"Ngày cưới: "+formatDate(wedding.date),size:34,gap:30},
 ];
 for(const ceremony of visibleCeremonies(wedding)){
  rows.push({value:ceremony.side,bold:true,size:40,gap:10},{value:ceremony.time+" · "+dayInVietnam(ceremony.date)+" · "+formatDate(ceremony.date),bold:true,size:36,gap:12},{value:ceremony.venue,size:36,gap:8},{value:ceremony.address,size:34,gap:32});
 }
 const phone=publicGuestContact(wedding.details);
 if(phone)rows.push({value:"Liên hệ: "+phone,bold:true,size:36,gap:24});
 rows.push({value:"Thông tin tại thời điểm tải. Hãy kiểm tra lại thiệp nếu có thay đổi.",size:28,gap:6});
 return rows.map(row=>({...row,value:safeGuestText(row.value)}));
}
export function summaryText(wedding:Wedding){return summaryRows(wedding).map(row=>row.value).join("\n\n")}

/** Unicode-aware word wrapping with a bounded fallback for one very long word. */
export function wrapSummary(value:string,width:number,measure:(line:string)=>number){
 const lines:string[]=[];
 for(const paragraph of value.normalize("NFC").split(/\r?\n/)){
  let line="";
  for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
   const candidate=line?line+" "+word:word;
   if(measure(candidate)<=width){line=candidate;continue}
   if(line){lines.push(line);line=""}
   if(measure(word)<=width){line=word;continue}
   for(const ch of Array.from(word)){
    if(line&&measure(line+ch)>width){lines.push(line);line=""}
    line+=ch;
   }
  }
  lines.push(line);
 }
 return lines;
}
export async function makeGuestSummaryPng(wedding:Wedding):Promise<Blob>{
 const canvas=document.createElement("canvas");
 canvas.width=960;
 let ctx=canvas.getContext("2d");
 if(!ctx)throw Error("Không tạo được ảnh.");
 const rows=summaryRows(wedding).map(row=>{
  const size=row.size??34,font=(row.bold?"bold ":"")+size+'px "Times New Roman", serif';
  ctx!.font=font;
  return {...row,font,lineHeight:Math.ceil(size*1.48),lines:wrapSummary(row.value,canvas.width-112,value=>ctx!.measureText(value).width)};
 });
 const height=120+rows.reduce((sum,row)=>sum+row.lines.length*row.lineHeight+(row.gap??12),0);
 if(height>4096)throw Error("Nội dung quá dài để tạo ảnh.");
 canvas.height=height;
 ctx=canvas.getContext("2d");
 if(!ctx)throw Error("Không tạo được ảnh.");
 ctx.fillStyle="#fffaf1";ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.strokeStyle="#8f2835";ctx.lineWidth=4;ctx.strokeRect(16,16,canvas.width-32,canvas.height-32);
 ctx.textBaseline="top";let y=55;
 for(const row of rows){
  ctx.font=row.font;ctx.fillStyle=row.bold?"#742b37":"#342a28";
  for(const line of row.lines){ctx.fillText(line,56,y);y+=row.lineHeight}
  y+=row.gap??12;
 }
 return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Không tạo được ảnh.")),"image/png"));
}
