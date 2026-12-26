import {parseStoryPhoto,storyPhotoRefs} from "./story-photo";
import {parseBackgroundAudio} from "./background-audio";
import {parseSongLink} from "./music-link";
import {validCoupleNote} from "./couple-notes";
import {STORY_MAX,validStoryField,isStorySymbol} from "./love-story";
import {normalizeGuestContact} from "./guest-contact";
import {parseDraft,type InvitationDraft} from "./lifecycle";
import {defaultGift} from "./invitation-media";
import {formatDate,defaultDetails,templates} from "./wedding";
export type EditorIssue={step:number;field:string;message:string};
const goodText=(value:string,min:number,max:number)=>typeof value==="string"&&value.trim().length>=min&&value.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
const goodDate=(value:string)=>{if(!/^20\d{2}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+"T00:00:00Z");return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===value};
const goodTime=(value:string)=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function editorIssues(draft:InvitationDraft):EditorIssue[]{
 const out:EditorIssue[]=[],w=draft.wedding,d=w.details??defaultDetails();
 const add=(condition:boolean,step:number,field:string,message:string)=>{if(!condition)out.push({step,field,message})};
 add(templates.some(t=>t.id===draft.template),0,"template","Chọn một mẫu thiệp.");
 add(goodText(w.groom,1,60),1,"groom","Nhập tên chú rể (1–60 ký tự).");
 add(goodText(w.bride,1,60),1,"bride","Nhập tên cô dâu (1–60 ký tự).");
 add(goodDate(w.date),1,"date","Chọn ngày cưới hợp lệ.");
 add(goodText(w.greeting,1,300),1,"greeting","Nhập lời mời (1–300 ký tự).");
 add(goodText(w.story,0,500),1,"story","Câu chuyện tối đa 500 ký tự.");
 if(d.coupleNotes)for(const [key,label] of [["groom","Lời nhắn chú rể"],["bride","Lời nhắn cô dâu"],["thanks","Lời cảm ơn"]] as const)add(validCoupleNote(d.coupleNotes[key]),1,"couple-"+key,label+" tối đa 220 ký tự.");
 add((d.loveStory??[]).length<=STORY_MAX,1,"love-story-add","Tối đa "+STORY_MAX+" mốc chuyện tình.");
 for(const [i,m] of (d.loveStory??[]).entries()){
  add(validStoryField("period",m.period),1,"love-story-period-"+i,"Mốc "+(i+1)+": nhập ngày/mốc thời gian (1–30 ký tự).");
  add(validStoryField("title",m.title),1,"love-story-title-"+i,"Mốc "+(i+1)+": nhập tiêu đề (1–60 ký tự).");
  add(validStoryField("description",m.description),1,"love-story-description-"+i,"Mốc "+(i+1)+": nội dung tối đa 160 ký tự, trên một dòng.");
  add(isStorySymbol(m.symbol),1,"love-story-symbol-"+i,"Mốc "+(i+1)+": chọn biểu tượng.");
  add(parseStoryPhoto(m.photo)!==null,1,"love-story-photo-"+i,"Mốc "+(i+1)+": ảnh hoặc khung chưa hợp lệ.");
 }

 add(goodText(d.groomParents,0,120),1,"groomParents","Tên gia đình nhà trai tối đa 120 ký tự.");
 add(goodText(d.brideParents,0,120),1,"brideParents","Tên gia đình nhà gái tối đa 120 ký tự.");
 w.ceremonies.forEach((c,i)=>{const side=i===0?"Nhà gái":"Nhà trai";
  add(goodDate(c.date),2,"ceremony-date-"+i,side+": chọn ngày lễ hợp lệ.");
  add(goodTime(c.time),2,"ceremony-time-"+i,side+": chọn giờ lễ.");
  add(goodText(c.venue,1,100),2,"ceremony-venue-"+i,side+": nhập địa điểm.");
  add(goodText(c.address,1,200),2,"ceremony-address-"+i,side+": nhập địa chỉ.");
 });
 add(!d.contactEnabled||!!normalizeGuestContact(d.contactPhone),2,"contactPhone","Nhập số điện thoại liên hệ hợp lệ (0... hoặc +84...).");
 d.timeline.forEach((t,i)=>{add(goodTime(t.time),2,"timeline-time-"+i,"Mốc lịch trình "+(i+1)+": chọn giờ.");add(goodText(t.label,1,70),2,"timeline-label-"+i,"Mốc lịch trình "+(i+1)+": nhập nội dung.")});
 add(parseBackgroundAudio(d.backgroundAudio)!==null,4,"background-audio","Kiểm tra URL tệp nhạc nền và quyền sử dụng.");
 add(parseSongLink(d.musicLink)!==null,4,"music-link","Kiểm tra liên kết bài hát công khai.");
 add(goodText(d.dressNote,0,160),5,"dressNote","Gợi ý trang phục tối đa 160 ký tự.");
 const g=d.gift??defaultGift();
 add(!g.qrPhoto||!storyPhotoRefs(d.loveStory).includes(g.qrPhoto),1,"love-story-add","Ảnh QR mừng cưới không dùng làm ảnh kỷ niệm.");
 add(!g.enabled||goodText(g.bank,1,60),6,"gift-bank","Nhập ngân hàng nhận mừng cưới.");
 add(!g.enabled||goodText(g.accountName,1,80),6,"gift-owner","Nhập chủ tài khoản nhận mừng cưới.");
 add(!g.enabled&&!g.accountNumber||/^\d{4,30}$/.test(g.accountNumber),6,"gift-account","Nhập số tài khoản hợp lệ (4–30 chữ số).");
 if(!out.length&&!parseDraft(draft))out.push({step:5,field:"details",message:"Một tuỳ chọn chưa hợp lệ. Kiểm tra các phần thiệp trước khi lưu."});
 return out;
}
export function previewDateLabel(value:string){return goodDate(value)?formatDate(value):"Chưa chọn ngày"}
