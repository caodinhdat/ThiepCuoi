import {guestViewer,viewerFor,defaultSettings,type AdminAccount,type ProductSettings,type Viewer} from "../lib/access";
import {initialDraft,parseDraft,type StudioRecord,type GuestResponse,type PlannedGuest} from "../lib/lifecycle";
import {defaultPolicies,type TemplatePolicy} from "../lib/template-policy";
import {defaultProfile,type Profile,type MediaAsset} from "../lib/media";
import {emptyPlan,type SavedPlan} from "../lib/plans";
import type {AdminPilotOrder} from "../lib/orders";
import {publicDetails,publicMediaReferences} from "../lib/invitation-media";
import type {OwnerDataRecord,DeletionRequest} from "../lib/owner-data";
import {canManagePortfolio,type PortfolioProject} from "../lib/studio-portfolio";
import type {FamilyPair,ReviewSummary} from "../lib/family";
import {weddingForGuest} from "../lib/wedding";
export const STORE_KEY="hy-studio-review-v36-fictional";
export const ROLE_KEY=STORE_KEY+":role";
export type Role="visitor"|"free"|"paid"|"admin"|"guest";
export type OwnerRole=Exclude<Role,"visitor"|"guest">;
export const roles: {id:Role;label:string;hint:string}[]=[
 {id:"visitor",label:"Khách xem dịch vụ",hint:"Trang chủ · chọn mẫu · xem giá"},
 {id:"free",label:"Chủ thiệp dùng thử",hint:"Tạo thiệp · chỉnh sửa · gửi khách"},
 {id:"paid",label:"Chủ thiệp nâng cao",hint:"Mẫu nâng cao · xuất RSVP"},
 {id:"guest",label:"Khách mời",hint:"Mở thiệp đã xuất bản · RSVP"},
 {id:"admin",label:"Quản trị",hint:"Cấu hình mẫu · quyền · gói"},
];
export const ids={free:"F".repeat(22),paid:"P".repeat(22),admin:"A".repeat(22)};
type StoredResponse=GuestResponse&{guestId?:string};
type RecordEntry={owner:OwnerRole;record:StudioRecord;guests:PlannedGuest[];responses:StoredResponse[];assets:MediaAsset[];reviews?:Array<ReviewSummary&{token:string}>;portfolio?:Pick<PortfolioProject,"status"|"privateNote"|"publicBrand"|"revision">};
export type ReviewStore={version:36;entries:Record<string,RecordEntry>;accounts:Record<OwnerRole,AdminAccount>;profiles:Record<OwnerRole,Profile>;choices:Record<OwnerRole,SavedPlan>;policies:TemplatePolicy[];settings:ProductSettings;orders:AdminPilotOrder[];lastPublished:string|null;deletions?:Partial<Record<OwnerRole,NonNullable<DeletionRequest>>>;pairs?:FamilyPair[]};
let memory:ReviewStore|undefined;let persistent=true;
export const clone=<T,>(v:T):T=>structuredClone(v);
const days=(n:number)=>Date.now()+n*86400000;
function account(role:OwnerRole,workspaceName:string,displayName:string,plan:AdminAccount["paidPlan"]="free"):AdminAccount{return {id:ids[role],workspaceName,displayName,enabled:1,role:role==="admin"?"admin":"user",paidPlan:plan,paidUntil:plan==="free"?0:days(90),revision:1,accessUpdatedAt:0,interest:null,quantity:null}}
function seedEntry(slug:string,owner:OwnerRole,published:boolean):RecordEntry{
 const draft=initialDraft();draft.template=owner==="paid"?"lua-son":"chuyen-minh";
 // Deliberately fictional preview with an immediately visible story image and
 // opt-in animation. No external song or real guest data is seeded.
 draft.wedding.details!.openingArt=owner==="paid"?"ivory-folds":"olive-paper";
 draft.wedding.details!.loveStory![0].photo={kind:"sample",id:"couple",frame:"arch",caption:"Những chuyến đi cùng nhau (minh hoạ)"};
 // Default entrance effects are provided by initialDraft; do not replace them.
 const parsed=parseDraft(draft)!;
 return {owner,record:{slug,draft:parsed,published,revision:1,responseCount:0,updatedAt:Date.now(),publishedDraft:published?clone(parsed):null,archivedAt:null},guests:published?[{id:"G".repeat(22),name:"Bạn An Nhiên (minh hoạ)",group:"Bạn bè",invited:true,attendance:null}]:[],responses:[],assets:[]};
}
export function seedStore():ReviewStore{
 const freeSlug="D".repeat(22),paidSlug="E".repeat(22);
 return {version:36,entries:{[freeSlug]:seedEntry(freeSlug,"free",true),[paidSlug]:seedEntry(paidSlug,"paid",false)},accounts:{free:account("free","Cặp đôi minh hoạ","Chủ thiệp A"),paid:account("paid","Studio minh hoạ","Chủ thiệp B","studio"),admin:account("admin","Hỷ Studio · Quản trị demo","Quản trị minh hoạ")},profiles:{free:{...defaultProfile(),workspaceName:"Cặp đôi minh hoạ",displayName:"Chủ thiệp A"},paid:{displayName:"Chủ thiệp B",workspaceName:"Studio minh hoạ",workspaceType:"studio"},admin:{...defaultProfile(),workspaceName:"Hỷ Studio · Quản trị demo",displayName:"Quản trị minh hoạ"}},choices:{free:emptyPlan(),paid:emptyPlan(),admin:emptyPlan()},policies:defaultPolicies().map(p=>({...p,tier:["lua-son","da-tiec","bao-hy"].includes(p.id)?"paid":"free"})),settings:{...defaultSettings},orders:[],lastPublished:freeSlug,deletions:{}};
}
function storage(){try{if(typeof localStorage==="undefined")return null;return localStorage}catch{return null}}
export function readStore():ReviewStore{
 const s=storage();if(s&&persistent){try{const raw=s.getItem(STORE_KEY);if(raw){const parsed=JSON.parse(raw) as ReviewStore;if(parsed.version===36&&parsed.entries&&parsed.accounts&&parsed.policies&&parsed.profiles&&parsed.choices&&parsed.settings&&parsed.orders){const missing=defaultPolicies().filter(p=>!parsed.policies.some(old=>old.id===p.id));if(missing.length){parsed.policies.push(...missing);try{s.setItem(STORE_KEY,JSON.stringify(parsed))}catch{/* keep new policies in memory for this visit */}}memory=parsed;return clone(parsed)}}else{const initial=seedStore();s.setItem(STORE_KEY,JSON.stringify(initial));memory=initial;return clone(initial)}}catch{persistent=false}}
 memory??=seedStore();return clone(memory);
}
export function writeStore(next:ReviewStore){
 const s=storage();
 if(s&&persistent){try{s.setItem(STORE_KEY,JSON.stringify(next))}catch{throw Error("Kho dữ liệu thử trên trình duyệt đã đầy. Hãy xóa ảnh minh hoạ hoặc đặt lại bản review.")}}
 memory=clone(next);
}
let memoryRole:Role="visitor";
export function getRole():Role{try{const value=sessionStorage.getItem(ROLE_KEY);if(roles.some(r=>r.id===value))return value as Role}catch{}return memoryRole}
export function setRole(role:Role){memoryRole=role;try{sessionStorage.setItem(ROLE_KEY,role)}catch{}if(typeof window!=="undefined")window.dispatchEvent(new Event("hy-review-role"))}
export function resetReview(){try{localStorage.removeItem(STORE_KEY);sessionStorage.removeItem(ROLE_KEY);sessionStorage.removeItem("hy-studio-review-v36-editor-transfer");sessionStorage.removeItem("hy-studio-review-v36-google-selection")}catch{}memory=undefined;persistent=true;memoryRole="visitor";setRole("visitor");readStore()}
export function ownerRole():OwnerRole|null{const r=getRole();return r==="free"||r==="paid"||r==="admin"?r:null}
export function getViewer(store=readStore()):Viewer{const role=ownerRole();return role?viewerFor(store.accounts[role]):guestViewer}
export function ownerEntry(store:ReviewStore,slug:string){const owner=ownerRole(),entry=store.entries[slug];return owner&&entry?.owner===owner?entry:null}
export function requireOwner(){const role=ownerRole();if(!role)throw Error("Chọn vai trò chủ thiệp để thao tác trong bản review.");return role}
export function requireEntry(store:ReviewStore,slug:string){const entry=ownerEntry(store,slug);if(!entry||entry.record.archivedAt)throw Error("Thiệp này không thuộc vai trò đang chọn hoặc đã lưu trữ.");return entry}
export function ownedRecords(store=readStore()){const role=ownerRole();return Object.values(store.entries).filter(e=>e.owner===role).map(e=>e.record).sort((a,b)=>b.updatedAt-a.updatedAt)}
export function newId(){const bytes=crypto.getRandomValues(new Uint8Array(16));return btoa(String.fromCharCode(...bytes)).replaceAll("/","_").replaceAll("+","-").replace(/=+$/,"")}
export function currentGuestPath(store=readStore()){const entry=store.lastPublished&&store.entries[store.lastPublished]?.record.published?store.entries[store.lastPublished]:Object.values(store.entries).find(e=>e.record.published&&!e.record.archivedAt);return entry?"/i/"+entry.record.slug:"/demo?template=chuyen-minh"}
export function guestData(slug:string,guestId?:string,store=readStore()){
 const entry=store.entries[slug];if(!entry?.record.published||!entry.record.publishedDraft||entry.record.archivedAt)return null;
 const guest=guestId?entry.guests.find(g=>g.id===guestId):undefined;if(guestId&&!guest)return null;
 const source=clone(entry.record.publishedDraft),draft={...source,wedding:weddingForGuest({...source.wedding,details:publicDetails(source.wedding.details)}),scheduleChangedAt:entry.record.scheduleChange?.changedAt??null};
 return {draft,guest,studioBrand:canManagePortfolio(viewerFor(store.accounts[entry.owner]))?entry.portfolio?.publicBrand??null:null,responded:!!guestId&&entry.responses.some(r=>r.guestId===guestId),wishes:entry.responses.filter(r=>r.wishConsent&&r.wishApproved&&r.wish.trim()).slice(0,20).map(r=>({name:r.name,wish:r.wish}))};
}
export function photoVisible(entry:RecordEntry,id:string){return entry.owner===ownerRole()||!!entry.record.publishedDraft&&entry.record.published&&publicMediaReferences(entry.record.publishedDraft.wedding.details).includes(id)}

export function reviewDataRecords(store=readStore()):OwnerDataRecord[]{return ownedRecords(store).map(r=>({slug:r.slug,groom:r.draft.wedding.groom,bride:r.draft.wedding.bride,date:r.draft.wedding.date,published:r.published,revision:r.revision,archivedAt:r.archivedAt??null,responseCount:r.responseCount})).sort((a,b)=>Number(!!a.archivedAt)-Number(!!b.archivedAt))}
export function reviewPortfolioProject(entry:RecordEntry):PortfolioProject{const r=entry.record;return {slug:r.slug,groom:r.draft.wedding.groom,bride:r.draft.wedding.bride,date:r.draft.wedding.date,published:r.published,...(entry.portfolio??{status:"new",privateNote:"",publicBrand:"",revision:0})}}
export function reviewPortfolio(store=readStore()){return ownedRecords(store).filter(r=>!r.archivedAt).map(r=>reviewPortfolioProject(store.entries[r.slug]))}

export function reviewFamilyPair(store:ReviewStore,slug:string){return store.pairs?.find(p=>p.groomSlug===slug||p.brideSlug===slug)??null}
export function reviewFamilySummaries(entry:RecordEntry):ReviewSummary[]{return (entry.reviews??[]).map(({token,...r})=>r)}
