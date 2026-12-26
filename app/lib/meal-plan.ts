import {formatDate,weddingForGuest,type Wedding,type Ceremony,type InvitedSide} from "./wedding";
export type MealStats={yes:number;no:number;headcount:number;knownAdults:number;knownChildren:number;unknownAges:number;unanswered:number;notInvited:number;unmatchedYes:number;phone:number};
export type MealAssumptions={seats:number;buffer:number;price:number;partySize:number;low:number;base:number;high:number};
export const defaultMealAssumptions:MealAssumptions={seats:6,buffer:1,price:0,partySize:2,low:30,base:60,high:90};
export function validMealAssumptions(a:MealAssumptions){
 const int=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max;
 return int(a.seats,1,20)&&int(a.buffer,0,30)&&int(a.price,0,10000000)&&int(a.partySize,1,5)&&int(a.low,0,100)&&int(a.base,a.low,100)&&int(a.high,a.base,100);
}
export function mealScenarios(stats:MealStats,a:MealAssumptions){
 if(!validMealAssumptions(a))return null;
 return (["low","base","high"] as const).map(key=>{
  const extra=Math.ceil(stats.unanswered*a.partySize*a[key]/100),people=stats.headcount+extra;
  const tables=Math.ceil(people/a.seats)+a.buffer;
  return {key,percent:a[key],extra,people,tables,cost:tables*a.price};
 });
}
const scenarioNames={low:"Ít khách",base:"Dự kiến",high:"Nhiều khách"};
export function mealSummary(stats:MealStats,a:MealAssumptions){
 const scenarios=mealScenarios(stats,a);if(!scenarios)return "";
 return ["TỔNG HỢP DỰ TRÙ MÂM CỖ","Số khách đã xác nhận: "+stats.headcount+" người ("+stats.yes+" lượt đồng ý), "+stats.no+" lượt từ chối.",
 "Đã mời chưa phản hồi: "+stats.unanswered+" khách/nhóm. Chưa mời (chưa tính): "+stats.notInvited+". Lượt đồng ý chưa gắn danh sách: "+stats.unmatchedYes+".",
 "Đã biết độ tuổi: "+stats.knownAdults+" người lớn, "+stats.knownChildren+" trẻ em; "+stats.unknownAges+" người chưa phân độ tuổi.",
 "Giả định: "+a.partySize+" người/khách hoặc nhóm chưa phản hồi, "+a.seats+" ghế/mâm, "+a.buffer+" mâm dự phòng, "+(a.price>0?a.price.toLocaleString("vi-VN")+" đ/mâm":"chưa nhập đơn giá")+".",
 ...scenarios.map(s=>scenarioNames[s.key]+" ("+s.percent+"%): "+s.people+" người, "+s.tables+" mâm, dự toán "+(a.price>0?s.cost.toLocaleString("vi-VN")+" đ":"chưa nhập đơn giá")+"."),
 "Chỉ là dự trù, không phải số bàn đã đặt. Trẻ em vẫn tính một ghế; kiểm tra khách chưa phản hồi và số lượt RSVP không gắn danh sách (có thể trùng) trước khi chốt."].join("\n");
}

export type Schedule={date:string;ceremonies:Ceremony[];scope?:InvitedSide};
export type ScheduleChange={before:Schedule;changedAt:number};
export function weddingSchedule(w:Wedding):Schedule{w=weddingForGuest(w);return {date:w.date,scope:w.details?.invitedSide??"both",ceremonies:w.ceremonies.map(c=>({side:c.side,date:c.date,time:c.time,venue:c.venue,address:c.address}))}}
export function visiblePreviousSchedule(before:Schedule,after:Schedule):Schedule{const ceremonies=before.scope?before.ceremonies.filter(c=>after.ceremonies.some(n=>n.side===c.side)):[];return {date:after.ceremonies.length===1?ceremonies[0]?.date??after.date:before.scope?before.date:after.date,ceremonies,scope:before.scope}}
export function scheduleDifference(before:Schedule,after:Schedule){
 const entries:{label:string;before:string;after:string}[]=[];
 const add=(label:string,old:string,next:string)=>{if(old!==next)entries.push({label,before:old,after:next})};
 add("Ngày cưới",formatDate(before.date),formatDate(after.date));
 after.ceremonies.forEach((c,i)=>{const old=before.ceremonies.find(x=>x.side===c.side);if(!old){add(c.side,"Chưa có lịch công khai",formatDate(c.date)+" · "+c.time+" · "+c.venue+" · "+c.address);return;}
  add(c.side+" · Ngày",formatDate(old.date),formatDate(c.date));add(c.side+" · Giờ",old.time,c.time);
  add(c.side+" · Nơi tổ chức",old.venue,c.venue);add(c.side+" · Địa chỉ",old.address,c.address);
 });
 if(before.scope&&after.scope&&before.scope!==after.scope)add("Phạm vi lời mời",before.scope==="both"?"Cả hai nhà":before.scope==="groom"?"Nhà trai":"Nhà gái",after.scope==="both"?"Cả hai nhà":after.scope==="groom"?"Nhà trai":"Nhà gái");
 return entries;
}
export function scheduleUpdateMessage(before:Schedule,after:Schedule,url:string,name?:string){
 const differences=scheduleDifference(before,after);if(!differences.length)return "";
 return ["Xin gửi "+(name??"quý khách")+" thông tin cập nhật về lễ cưới của chúng mình:",
 ...differences.map(d=>d.label+": "+d.before+" → "+d.after),
 "Mời bạn xem thông tin mới trên link thiệp cũ và báo lại nếu cần thay đổi số người tham dự:",url,
 "Trân trọng cảm ơn!"].join("\n");
}
