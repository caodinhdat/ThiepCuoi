import {dayInVietnam,formatDate,templates,weddingForGuest} from "./wedding";
import {paperPalettes} from "./paper-palette";
import type {InvitationDraft} from "./lifecycle";
import {invitationQrPixels} from "./invitation-share";

export type PosterStyle="classic"|"editorial";
export type Salutation="formal"|"friendly"|"family";
export const salutations:{id:Salutation;label:string;text:string}[]=[
 {id:"formal",label:"Trang trọng",text:"Trân trọng kính mời"},
 {id:"friendly",label:"Thân mật",text:"Thân mời"},
 {id:"family",label:"Gia đình",text:"Kính mời"},
];
export function posterModel(draft:InvitationDraft,salutation:Salutation="formal"){
 const w=weddingForGuest(draft.wedding),t=templates.find(t=>t.id===draft.template)!,palette=paperPalettes.find(p=>p.id===w.details?.paperPalette&&p.id!=="template");
 return {groom:w.groom,bride:w.bride,date:formatDate(w.date),greeting:w.greeting,
  salutation:salutations.find(s=>s.id===salutation)?.text??salutations[0].text,
  side:w.details?.invitedSide==="bride"?"Nhà gái":w.details?.invitedSide==="groom"?"Nhà trai":"Hai gia đình",
  events:w.ceremonies.map(c=>({side:c.side,date:dayInVietnam(c.date)+" · "+formatDate(c.date),time:c.time,venue:c.venue,address:c.address})),
  paper:palette?.paper??t.tones[2],ink:palette?.ink??t.tones[0],accent:palette?.accent??t.tones[1]};
}
/** Break on words where possible, including long unbroken tokens without truncation. */
export function wrapPosterText(value:string,maxWidth:number,measure:(s:string)=>number):string[]{
 const result:string[]=[];let line="";
 for(const word of value.normalize("NFC").trim().split(/\s+/u).filter(Boolean)){
  const next=line?line+" "+word:word;
  if(measure(next)<=maxWidth){line=next;continue}
  if(line){result.push(line);line=""}
  for(const char of Array.from(word)){if(line&&measure(line+char)>maxWidth){result.push(line);line=""}line+=char}
 }
 if(line)result.push(line);return result;
}
/** Browser-local canvas. No network, arbitrary HTML, or private fields. Same canvas used for preview/download. */
export function drawInvitationPoster(canvas:HTMLCanvasElement,draft:InvitationDraft,style:PosterStyle,salutation:Salutation,demo:boolean,qrUrl?:string){
 const model=posterModel(draft,salutation),width=1080,content=840;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Trình duyệt không hỗ trợ ảnh thiệp.");
 type Line={text:string;size:number;weight:string;color:string;leading:number;gap:number};
 const lines:Line[]=[];
 const add=(text:string,size:number,color:string,weight="normal",gap=14)=>{
  ctx.font=weight+" "+size+"px Times New Roman, serif";
  const rows=wrapPosterText(text,content,s=>ctx.measureText(s).width);
  rows.forEach((row,i)=>lines.push({text:row,size,weight,color,leading:Math.ceil(size*1.27),gap:i===rows.length-1?gap:0}));
 };
 add("HỶ  ·  THIỆP MỜI",30,model.ink,"bold",38);
 add(model.salutation.toLocaleUpperCase("vi"),34,model.ink,"normal",12);
 add("đến chung vui cùng",34,model.ink,"normal",24);
 add(model.groom,78,model.ink,"bold",0);add("&",50,model.ink,"normal",0);add(model.bride,78,model.ink,"bold",26);
 add(model.side.toLocaleUpperCase("vi")+"  ·  "+model.date,35,model.ink,"bold",34);
 for(const e of model.events){add(e.side.toLocaleUpperCase("vi")+"  |  "+e.time,43,model.ink,"bold",4);add(e.date,32,model.ink,"normal",6);add(e.venue,36,model.ink,"bold",3);add(e.address,32,model.ink,"normal",30)}
 add(model.greeting,32,model.ink,"normal",24);
 const qr=!demo&&qrUrl?invitationQrPixels(qrUrl):undefined;
 if(demo)add("BẢN MẪU · KHÔNG GỬI KHÁCH",30,model.ink,"bold",0);
 else if(qr)add("Quét mã để mở thiệp online và chỉ đường",30,model.ink,"normal",5);
 const height=Math.max(1350,200+lines.reduce((n,l)=>n+l.leading+l.gap,0)+(qr?280:0));
 if(height>4800)throw Error("Nội dung quá dài để tạo ảnh. Vui lòng rút gọn lời mời.");
 canvas.width=width;canvas.height=height;
 ctx.fillStyle=model.paper;ctx.fillRect(0,0,width,height);
 ctx.strokeStyle=model.accent;ctx.lineWidth=3;ctx.strokeRect(40,40,width-80,height-80);
 ctx.strokeStyle=model.ink;ctx.lineWidth=style==="editorial"?10:2;ctx.strokeRect(58,58,width-116,height-116);
 if(style==="classic"){ctx.strokeStyle=model.accent;ctx.lineWidth=3;for(const x of [88,width-88])for(const y of [88,height-88]){ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke()}}
 else {ctx.fillStyle=model.ink;ctx.fillRect(90,84,width-180,12);ctx.fillRect(90,height-96,width-180,12)}
 ctx.textAlign="center";ctx.textBaseline="top";let y=Math.max(115,(height-lines.reduce((n,l)=>n+l.leading+l.gap,0)-(qr?280:0))/2);
 for(const l of lines){ctx.font=l.weight+" "+l.size+"px Times New Roman, serif";ctx.fillStyle=l.color;ctx.fillText(l.text,width/2,y);y+=l.leading+l.gap}
 if(qr){const q=document.createElement("canvas");q.width=q.height=qr.size;const qc=q.getContext("2d")!;const data=qc.createImageData(qr.size,qr.size);data.data.set(qr.pixels);qc.putImageData(data,0,0);const pixelsPerModule=8,modules=qr.size/pixelsPerModule,scale=Math.max(1,Math.floor(250/modules)),size=scale*modules;ctx.imageSmoothingEnabled=false;ctx.drawImage(q,(width-size)/2,y,size,size)}
}
