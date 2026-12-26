import type {Viewer} from "./access";
export const canManagePortfolio=(viewer:Viewer)=>viewer.kind==="admin"||(viewer.kind==="paid"&&viewer.plan==="studio");
export const portfolioStatuses={new:"Mới tiếp nhận",reviewing:"Khách đang duyệt",ready:"Sẵn sàng bàn giao",delivered:"Đã bàn giao"} as const;
export type PortfolioStatus=keyof typeof portfolioStatuses;
export type PortfolioProject={slug:string;groom:string;bride:string;date:string;published:boolean;status:PortfolioStatus;privateNote:string;publicBrand:string;revision:number};
export type PortfolioWorkflowChange={revision:number;status:PortfolioStatus;privateNote:string};
export type PortfolioBrandChange={revision:number;publicBrand:string};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const revision=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<2147483646;
const text=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v);
export function parsePortfolioWorkflow(v:unknown):PortfolioWorkflowChange|null{
 if(!object(v)||Object.keys(v).some(k=>!["revision","status","privateNote"].includes(k))||!revision(v.revision)||typeof v.status!=="string"||!Object.hasOwn(portfolioStatuses,v.status)||!text(v.privateNote,500))return null;
 return {revision:v.revision,status:v.status as PortfolioStatus,privateNote:v.privateNote.trim()};
}
export function parsePortfolioBrand(v:unknown):PortfolioBrandChange|null{
 // Text-only credit. No URL, HTML or embedded media. Empty value explicitly hides the credit.
 if(!object(v)||Object.keys(v).some(k=>!["revision","publicBrand"].includes(k))||!revision(v.revision)||typeof v.publicBrand!=="string"||v.publicBrand.length>70)return null;
 const brand=v.publicBrand.trim().normalize("NFC");
 if(brand.length>70||(brand&&!/^[\p{L}\p{M}\p{N} &’'()\-]+$/u.test(brand))||(brand&&!/\p{L}/u.test(brand)))return null;
 return {revision:v.revision,publicBrand:brand};
}
export function portfolioSearch(value:string){return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d").trim()}
