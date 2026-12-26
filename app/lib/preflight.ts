import {demoLoveStory} from "./love-story";
import {editorIssues,type EditorIssue} from "./editor-validation";
import {demoWedding,defaultDetails} from "./wedding";
import type {InvitationDraft} from "./lifecycle";
export type PreflightIssue=EditorIssue & {level:"error"|"warning"};
const sample=/\bminh\s*h[oọ][aạ](?=\W|$)|\bví\s*dụ\b|\bdemo\b|nhập (?:tên|địa chỉ|nội dung)|\[.*?\]/iu;
const normalized=(s:string)=>s.trim().normalize("NFC");
export function preflightIssues(draft:InvitationDraft):PreflightIssue[]{
 const issues:PreflightIssue[]=editorIssues(draft).map(x=>({...x,level:"error"}));
 const w=draft.wedding,d=w.details??defaultDetails();
 const warn=(step:number,field:string,message:string)=>issues.push({step,field,message,level:"warning"});
 if(normalized(w.groom)===demoWedding.groom)warn(1,"groom","Tên chú rể vẫn giống dữ liệu mẫu.");
 if(normalized(w.bride)===demoWedding.bride)warn(1,"bride","Tên cô dâu vẫn giống dữ liệu mẫu.");
 if(normalized(w.groom)===normalized(w.bride)&&normalized(w.groom))warn(1,"groom","Hai tên đang giống nhau; kiểm tra lại.");
 if(w.date===demoWedding.date)warn(1,"date","Ngày cưới giống dữ liệu mẫu. Xác nhận lại ngày.");
 if(w.greeting===demoWedding.greeting||sample.test(w.greeting))warn(1,"greeting","Lời mời còn giống dữ liệu mẫu hoặc có chỗ cần điền; kiểm tra lại.");
 for(const [i,c] of w.ceremonies.entries()){
  if(sample.test(c.address)||c.address===demoWedding.ceremonies[i]?.address)warn(2,"ceremony-address-"+i,c.side+": địa chỉ có nội dung minh hoạ.");
  else if(c.address.trim().length>0&&c.address.trim().length<12)warn(2,"ceremony-address-"+i,c.side+": địa chỉ khá ngắn, nên thêm thôn/xã hoặc mốc dễ tìm.");
 }
 if(d.showStory&&(d.loveStory??[]).some(m=>demoLoveStory.some(sample=>sample.title===m.title&&sample.description===m.description)))warn(1,"love-story-add","Chuyện tình còn mốc minh hoạ; hãy thay nội dung của hai bạn hoặc bỏ mốc.");
 if(d.showStory&&d.loveStory?.some(m=>m.photo?.kind==="sample"))warn(1,"love-story-add","Một số mốc đang dùng ảnh minh hoạ; đổi sang ảnh của hai bạn hoặc bỏ ảnh trước khi gửi.");
 if(d.showTimeline){
  for(let i=1;i<d.timeline.length;i++)if(d.timeline[i].time<d.timeline[i-1].time)warn(2,"timeline-time-"+i,"Lịch trình có mốc giờ đứng sau nhưng sớm hơn mốc trước (nếu qua nửa đêm, kiểm tra lại).");
 }
 for(const field of ["groom","bride"] as const)if(w[field].length>30||w[field].split(/\s+/).some(x=>x.length>18))warn(1,field,"Tên dài: cần mở xem trên màn hình nhỏ để kiểm tra ngắt dòng.");
 if(d.backgroundAudio)warn(4,"background-audio","Nghe thử nhạc nền từ link trước khi xuất bản; hãy kiểm tra quyền sử dụng và khả năng phát trên thiết bị khác.");
 if(d.musicLink)warn(4,"music-link","Mở thử liên kết bài hát công khai trên nền tảng chính thức, xác nhận đúng bài. Hỷ Studio chỉ kiểm tra định dạng URL.");
 if(d.gift.enabled)warn(6,"gift-account","Kiểm tra tên chủ tài khoản và mã QR trực tiếp trong ứng dụng ngân hàng; chưa xác minh ngân hàng.");
 return issues;
}
