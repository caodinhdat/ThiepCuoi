// Illustrative pricing scenario for product validation, never a checkout or entitlement.
export type PlanId="free"|"couple"|"studio";
export const PLAN_CATALOG={
 free:{name:"Dùng thử",price:0,unit:"không thu phí",capacity:1,description:"Khám phá và chỉnh thử trước khi quyết định.",features:["Xem toàn bộ mẫu thiệp","Chỉnh nội dung và xem trước","Không cần thanh toán"]},
 couple:{name:"Cặp đôi",price:149000,unit:"/ thiệp",capacity:1,description:"Một đám cưới, một thiệp mang dấu ấn riêng.",features:["Link thiệp và QR chia sẻ","Nhạc, album, lịch cưới","Khách mời, RSVP và lời chúc"]},
 studio:{name:"Studio",price:399000,unit:"/ tháng · nhóm 5 thiệp",capacity:5,description:"Dự kiến dành cho studio và nhà in có nhiều khách hàng.",features:["Tất cả tính năng Cặp đôi","Không gian quản lý nhiều thiệp","Tiến độ bàn giao & ghi chú nội bộ (pilot)","Tên studio trên thiệp khách (pilot)"]},
} as const;
export const PLAN_IDS=["free","couple","studio"] as const;
export type PlanChoice={plan:PlanId;quantity:number};
export type SavedPlan=PlanChoice&{revision:number;updatedAt:number|null};
export const emptyPlan=():SavedPlan=>({plan:"free",quantity:1,revision:0,updatedAt:null});
export function parsePlanChoice(value:unknown):PlanChoice|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const d=value as Record<string,unknown>;
 if(!PLAN_IDS.includes(d.plan as PlanId)||typeof d.quantity!=="number"||!Number.isSafeInteger(d.quantity)||d.quantity<1||d.quantity>20||(d.plan==="free"&&d.quantity!==1))return null;
 return {plan:d.plan as PlanId,quantity:d.quantity};
}
export function parsePlanSave(value:unknown):(PlanChoice&{revision:number})|null{
 const choice=parsePlanChoice(value);if(!choice)return null;
 const d=value as Record<string,unknown>;
 if(Object.keys(d).some(k=>!["plan","quantity","revision"].includes(k))||typeof d.revision!=="number"||!Number.isSafeInteger(d.revision)||d.revision<0||d.revision>=2147483647)return null;
 return {...choice,revision:d.revision};
}
export type PlanPrices={couplePrice:number;studioPrice:number};
export function estimatePlan(choice:PlanChoice,prices?:PlanPrices){const p=PLAN_CATALOG[choice.plan];const packages=Math.ceil(choice.quantity/p.capacity);return {packages,total:packages*(choice.plan==="couple"?prices?.couplePrice??p.price:choice.plan==="studio"?prices?.studioPrice??p.price:p.price),period:choice.plan==="studio"?"mỗi tháng":choice.plan==="couple"?"một lần":"thử nghiệm"}}
export const vnd=(amount:number)=>new Intl.NumberFormat("vi-VN").format(amount)+" ₫";
