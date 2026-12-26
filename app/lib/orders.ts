import {parsePlanChoice,type PlanId} from "./plans";
export type OrderStatus="pending"|"approved"|"rejected"|"cancelled";
export type OrderPlan=Exclude<PlanId,"free">;
export type PilotOrder={id:string;plan:OrderPlan;quantity:number;packages:number;unitPrice:number;total:number;settingsRevision:number;status:OrderStatus;createdAt:number;resolvedAt:number|null};
export type AdminPilotOrder=PilotOrder&{ownerId:string;resolvedBy:string|null};
export type OrderRequest={id:string;plan:OrderPlan;quantity:number;settingsRevision:number;confirmed:true};
export const ORDER_CAP=30;
export const ADMIN_ORDER_PAGE=20;
export const orderStatusLabel:Record<OrderStatus,string>={pending:"Chờ quản trị duyệt",approved:"Đã duyệt thử nghiệm",rejected:"Không duyệt",cancelled:"Đã hủy"};
export const validOrderId=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
export function parseOrderRequest(v:unknown):OrderRequest|null{
 if(!plain(v)||!exact(v,["id","plan","quantity","settingsRevision","confirmed"])||!validOrderId(v.id)||v.confirmed!==true||typeof v.settingsRevision!=="number"||!Number.isSafeInteger(v.settingsRevision)||v.settingsRevision<1||v.settingsRevision>2147483647)return null;
 const choice=parsePlanChoice(v);if(!choice||choice.plan==="free")return null;
 return {id:v.id,plan:choice.plan,quantity:choice.quantity,settingsRevision:v.settingsRevision,confirmed:true};
}
export function parseOrderCancel(v:unknown):{id:string}|null{
 return plain(v)&&exact(v,["id"])&&validOrderId(v.id)?{id:v.id}:null;
}
export function parseOrderResolve(v:unknown):{id:string;ownerId:string;status:"approved"|"rejected";confirmed:true}|null{
 if(!plain(v)||!exact(v,["id","ownerId","status","confirmed"])||!validOrderId(v.id)||typeof v.ownerId!=="string"||! /^[A-Za-z0-9_-]{22}$/.test(v.ownerId)|| (v.status!=="approved"&&v.status!=="rejected")||v.confirmed!==true)return null;
 return {id:v.id,ownerId:v.ownerId,status:v.status,confirmed:true};
}
