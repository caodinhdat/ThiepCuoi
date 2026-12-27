// This module replaces client-api ONLY in the isolated static review bundle.
// Never fetch an API, send an email, use real login/Cloudflare, or access production data.
import {parseDraft,parseRsvp,parsePlannedGuest,parseGuestImport,validAttendance,validChildren,validResponseEdit,validSlug,RESPONSE_PAGE_SIZE,type GuestResponse,type PlannedGuest} from "../lib/lifecycle";
import {parseAccessChange,parseSettingsSave,canExportAll} from "../lib/access";
import {canSelectTemplate,parseTemplatePolicy} from "../lib/template-policy";
import {parsePlanSave,estimatePlan} from "../lib/plans";
import {parseOrderRequest,parseOrderCancel,parseOrderResolve,ORDER_CAP} from "../lib/orders";
import {mediaReferences} from "../lib/invitation-media";
import {parseProfile,jpegDimensions,MEDIA_MAX_BYTES,MEDIA_PER_OWNER} from "../lib/media";
import {readStore,writeStore,getViewer,requireOwner,requireEntry,newId,setRole,ownerRole,ids,photoVisible,ownerEntry,reviewDataRecords,reviewPortfolioProject,type ReviewStore} from "./review-store";
import {parseArchiveChange,parseDeletionChange,cleanTextExportDraft} from "../lib/owner-data";
import {canManagePortfolio,parsePortfolioBrand,parsePortfolioWorkflow} from "../lib/studio-portfolio";
import {copyFamilyDraft,validFamilySide,validReviewToken,parseReviewSubmission,emptyNotes,reviewView,REVIEW_LIFETIME_MS} from "../lib/family";
import {reviewFamilyPair,reviewFamilySummaries} from "./review-store";
import {scheduleDifference,weddingSchedule} from "../lib/meal-plan";
const fail=(message:string):never=>{throw Error(message)};
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
export async function post<T>(path:string,input:unknown):Promise<T>{
 if(!object(input))return fail("Dữ liệu thử chưa hợp lệ.");
 const b=input,d=readStore();
 const save=(value:unknown):T=>{writeStore(d);return value as T};
 const returnData=(value:unknown):T=>value as T;
 if(path==="/api/auth/logout"){setRole("visitor");return returnData({ok:true})}
 if(path==="/api/auth/login")return fail("Chỉ chọn vai trò trên thanh Review, không nhập mã đăng nhập thật.");
 const rsvp=/^\/api\/rsvp\/([A-Za-z0-9_-]{22})$/.exec(path);
 if(rsvp){
  const entry=d.entries[rsvp[1]],r=parseRsvp(b);if(!r||!entry?.record.published||!entry.record.publishedDraft?.rsvpEnabled||entry.record.archivedAt||b.website)return fail("Thiệp thử không khả dụng hoặc phản hồi chưa hợp lệ.");
  const g=r.guestId?entry.guests.find(x=>x.id===r.guestId):undefined;if(r.guestId&&!g)return fail("Link khách thử đã thu hồi.");
  if(entry.responses.some(x=>x.requestId===r.requestId))return returnData({ok:true});
  if(g&&entry.responses.some(x=>x.guestId===g.id))return fail("Khách này đã phản hồi.");
  if(entry.responses.length>=500)return fail("Đã đạt giới hạn phản hồi.");
  const response={...r,name:g?.name??r.name,createdAt:Date.now(),wishApproved:false,revision:1,correctedAt:null,originalAttendance:null,originalGuests:null,source:"online" as const};
  entry.responses.unshift(response);entry.record.responseCount=entry.responses.length;
  if(g)Object.assign(g,{attendance:r.attendance,rsvpGuests:r.guests,rsvpChildren:r.children,rsvpSource:"online"});return save({ok:true});
 }
 if(path==="/api/review/read"||path==="/api/review/submit"){
  if(!validReviewToken(b.token))return fail("Link duyệt không hợp lệ.");
  const entry=Object.values(d.entries).find(e=>e.reviews?.some(r=>r.token===b.token)),r=entry?.reviews?.find(r=>r.token===b.token);
  if(!entry||!r||r.revoked||r.expiresAt<=Date.now()||r.revision!==entry.record.revision||entry.record.archivedAt)return fail("Link duyệt đã hết hiệu lực. Hãy nhờ chủ thiệp tạo link mới.");
  if(path.endsWith("/read"))return returnData({side:r.side,revision:r.revision,expiresAt:r.expiresAt,decision:r.decision,content:reviewView(entry.record.draft)});
  const submission=parseReviewSubmission(b);if(!submission||r.decision)return fail("Góp ý chưa hợp lệ hoặc link đã phản hồi.");
  Object.assign(r,submission,{repliedAt:Date.now()});return save({ok:true});
 }
 const owner=requireOwner();
 if(path.startsWith("/api/admin/")){
  if(owner!=="admin")return fail("Vai trò hiện tại không có quyền quản trị.");
  if(path.endsWith("settings-save")){const x=parseSettingsSave(b);if(!x||x.revision!==d.settings.revision)return fail("Cấu hình đã thay đổi hoặc không hợp lệ.");d.settings={...x,revision:x.revision+1,updatedAt:Date.now()};return save({settings:d.settings})}
  if(path.endsWith("template-save")){const x=parseTemplatePolicy(b),i=d.policies.findIndex(p=>p.id===x?.id);if(!x||i<0||d.policies[i].revision!==x.revision)return fail("Cấu hình mẫu chưa hợp lệ.");const next=d.policies.map((p,j)=>i===j?{...x,revision:x.revision+1}:p);if(!next.some(p=>p.visible&&p.tier==="free"))return fail("Cần giữ ít nhất một mẫu miễn phí.");d.policies=next;return save({ok:true})}
  if(path.endsWith("access-save")){const x=parseAccessChange(b),account=Object.values(d.accounts).find(a=>a.id===x?.id);if(!x||!account||account.role!=="user"||account.revision!==x.revision)return fail("Không thể đổi quyền thử nghiệm.");Object.assign(account,{paidPlan:x.plan,paidUntil:x.days?Date.now()+x.days*86400000:0,revision:account.revision+1,accessUpdatedAt:Date.now()});return save({ok:true})}
  if(path.endsWith("order-resolve")){const x=parseOrderResolve(b),o=d.orders.find(o=>o.id===x?.id&&o.ownerId===x.ownerId&&o.status==="pending");if(!x||!o)return fail("Yêu cầu thử nghiệm đã thay đổi.");Object.assign(o,{status:x.status,resolvedAt:Date.now(),resolvedBy:ids.admin});return save({ok:true})}
  return fail("Tác vụ quản trị này chưa có trong review. Không gửi yêu cầu lên máy chủ.");
 }
 if(path.startsWith("/api/data/")){
  const invite=/^\/api\/data\/([A-Za-z0-9_-]{22})\/(archive|restore|export)$/.exec(path),account=/^\/api\/data\/account\/(request|cancel)$/.exec(path);
  if(invite){const [,slug,action]=invite,entry=ownerEntry(d,slug);if(!entry)return fail("Không tìm thấy thiệp của vai trò hiện tại.");const rec=entry.record;
   if(action==="export"){
    if(Object.keys(b).join(",")!=="confirmed"||b.confirmed!==true)return fail("Cần xác nhận tải dữ liệu riêng tư.");
    return returnData({data:{format:"hy-studio-invitation-text-v1",exportedAt:Date.now(),archived:!!rec.archivedAt,draft:cleanTextExportDraft(rec.draft),guests:entry.guests.map(({name,group,invited})=>({name,group,invited})),responses:entry.responses.map(({name,attendance,guests,children,wish,createdAt,wishConsent,wishApproved,source})=>({name,attendance,guests,children,wish,createdAt,wishConsent,wishApproved,source}))}});
   }
   const x=parseArchiveChange(b);if(!x||x.revision!==rec.revision||!!rec.archivedAt===(action==="archive"))return fail("Trạng thái thiệp đã thay đổi. Tải lại.");
   rec.archivedAt=action==="archive"?Date.now():null;rec.published=false;rec.publishedDraft=null;rec.scheduleChange=null;rec.revision++;rec.updatedAt=Date.now();if(d.lastPublished===slug)d.lastPublished=null;
   return save({records:reviewDataRecords(d)});
  }
  if(account){const x=parseDeletionChange(b),prev=d.deletions?.[owner],request=account[1]==="request";
   if(!x||x.revision!==(prev?.revision??0)||request===(prev?.state==="requested"))return fail("Yêu cầu đã thay đổi. Tải lại.");
   const now=Date.now(),deletion={state:request?"requested" as const:"cancelled" as const,revision:(prev?.revision??0)+1,updatedAt:now,requestedAt:request?now:prev!.requestedAt};
   d.deletions??={};d.deletions[owner]=deletion;return save({deletion});
  }
  return fail("Tác vụ dữ liệu thử không hợp lệ.");
 }
 if(path.startsWith("/api/portfolio/")){
  if(!canManagePortfolio(getViewer(d)))return fail("Cần quyền Studio nâng cao.");
  const m=/^\/api\/portfolio\/([A-Za-z0-9_-]{22})\/(workflow|brand)$/.exec(path);if(!m)return fail("Tác vụ dự án không hợp lệ.");
  const entry=requireEntry(d,m[1]),cur=reviewPortfolioProject(entry);
  if(m[2]==="workflow"){const x=parsePortfolioWorkflow(b);if(!x||x.revision!==cur.revision||x.status==="delivered"&&!cur.published&&cur.status!=="delivered")return fail("Tiến độ hoặc phiên bản chưa hợp lệ.");entry.portfolio={status:x.status,privateNote:x.privateNote,publicBrand:cur.publicBrand,revision:cur.revision+1}}
  else {const x=parsePortfolioBrand(b);if(!x||x.revision!==cur.revision||x.publicBrand&&!cur.published)return fail("Thương hiệu hoặc phiên bản chưa hợp lệ.");entry.portfolio={status:cur.status,privateNote:cur.privateNote,publicBrand:x.publicBrand,revision:cur.revision+1}}
  return save({project:reviewPortfolioProject(entry)});
 }
 if(path==="/api/studio/create"){
  const draft=parseDraft(b.draft);if(!draft||mediaReferences(draft.wedding.details).length||!canSelectTemplate(d.policies.find(p=>p.id===draft.template),getViewer(d)))return fail("Mẫu hoặc nội dung thiệp chưa hợp lệ cho vai trò hiện tại.");
  if(Object.values(d.entries).filter(e=>e.owner===owner).length>=20)return fail("Đã đạt giới hạn 20 thiệp thử.");
  const slug=newId();d.entries[slug]={owner,record:{slug,draft,revision:1,published:false,publishedDraft:null,responseCount:0,updatedAt:Date.now(),archivedAt:null},guests:[],responses:[],assets:[]};return save({slug});
 }
 if(path==="/api/studio/profile-save"){const p=parseProfile(b);if(!p)return fail("Hồ sơ chưa hợp lệ.");d.profiles[owner]=p;Object.assign(d.accounts[owner],{workspaceName:p.workspaceName,displayName:p.displayName});return save({profile:p})}
 if(path==="/api/studio/profile-get")return returnData({profile:d.profiles[owner]});
 if(path==="/api/studio/plan-get")return returnData({choice:d.choices[owner]});
 if(path==="/api/studio/plan-save"){const x=parsePlanSave(b);if(!x||x.revision!==d.choices[owner].revision||!d.settings.acceptInterest)return fail("Lựa chọn gói đã thay đổi.");d.choices[owner]={...x,revision:x.revision+1,updatedAt:Date.now()};return save({choice:d.choices[owner]})}
 if(path==="/api/studio/order-request"){const x=parseOrderRequest(b);if(!x||owner==="admin"||!d.settings.acceptInterest||x.settingsRevision!==d.settings.revision)return fail("Yêu cầu chưa hợp lệ.");const orders=d.orders.filter(o=>o.ownerId===ids[owner]);if(orders.some(o=>o.id===x.id))return returnData({ok:true});if(orders.some(o=>o.status==="pending")||orders.length>=ORDER_CAP)return fail("Đang có yêu cầu chờ duyệt hoặc đã đạt giới hạn.");const e=estimatePlan(x,d.settings);d.orders.unshift({id:x.id,plan:x.plan,quantity:x.quantity,packages:e.packages,unitPrice:x.plan==="couple"?d.settings.couplePrice:d.settings.studioPrice,total:e.total,settingsRevision:x.settingsRevision,status:"pending",createdAt:Date.now(),resolvedAt:null,ownerId:ids[owner],resolvedBy:null});return save({ok:true})}
 if(path==="/api/studio/order-cancel"){const x=parseOrderCancel(b),o=d.orders.find(o=>o.id===x?.id&&o.ownerId===ids[owner]&&o.status==="pending");if(!o)return fail("Yêu cầu đã đổi trạng thái.");Object.assign(o,{status:"cancelled",resolvedAt:Date.now()});return save({ok:true})}
 const match=/^\/api\/studio\/([A-Za-z0-9_-]{22})\/([a-z-]+)$/.exec(path);
 if(!match)return fail("Tác vụ này chưa có trong bản review; không gửi yêu cầu lên máy chủ.");
 const [,slug,action]=match,entry=requireEntry(d,slug),rec=entry.record;
 if(action==="family-get")return returnData({pair:reviewFamilyPair(d,slug),reviews:reviewFamilySummaries(entry)});
 if(action==="family-copy"){
  if(!validFamilySide(b.side)||b.revision!==rec.revision)return fail("Bản nháp đã thay đổi.");
  const draft=parseDraft(copyFamilyDraft(rec.draft,b.side));if(!draft||!canSelectTemplate(d.policies.find(p=>p.id===draft.template),getViewer(d))||Object.values(d.entries).filter(e=>e.owner===owner).length>=20)return fail("Không thể tạo thiệp thứ hai với quyền hoặc hạn mức hiện tại.");
  const id=newId();d.entries[id]={owner,record:{slug:id,draft,revision:1,published:false,publishedDraft:null,responseCount:0,updatedAt:Date.now(),archivedAt:null},guests:[],responses:[],assets:[]};return save({slug:id});
 }
 if(action==="family-link"||action==="family-unlink"){
  const {groomSlug,brideSlug}=b;if(!validSlug(groomSlug)||!validSlug(brideSlug)||groomSlug===brideSlug||![groomSlug,brideSlug].includes(slug))return fail("Chọn hai thiệp khác nhau.");
  if(action==="family-link"){
   requireEntry(d,groomSlug);requireEntry(d,brideSlug);if(reviewFamilyPair(d,groomSlug)||reviewFamilyPair(d,brideSlug))return fail("Một thiệp đã được ghép.");
   d.pairs??=[];d.pairs.push({groomSlug,brideSlug});
  }else{const pair=reviewFamilyPair(d,slug);if(!pair||pair.groomSlug!==groomSlug||pair.brideSlug!==brideSlug)return fail("Liên kết đã thay đổi.");d.pairs=d.pairs?.filter(p=>p!==pair)}
  return save({ok:true});
 }
 if(action==="review-issue"||action==="review-revoke"){
  if(!validFamilySide(b.side))return fail("Chọn nhà trai hoặc nhà gái.");entry.reviews??=[];
  if(action==="review-revoke"){const previous=entry.reviews.find(r=>r.side===b.side&&!r.revoked);if(!previous)return fail("Link đã thay đổi.");previous.revoked=true;return save({ok:true})}
  if(b.revision!==rec.revision)return fail("Bản nháp đã thay đổi.");
  const token=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll("/","_").replaceAll("+","-").replace(/=+$/,""),expiresAt=Date.now()+REVIEW_LIFETIME_MS;
  entry.reviews=entry.reviews.filter(r=>r.side!==b.side);entry.reviews.push({token,side:b.side,revision:rec.revision,expiresAt,revoked:false,decision:null,notes:emptyNotes(),repliedAt:null});return save({token,expiresAt});
 }
 if(action==="save"||action==="publish"||action==="unpublish"){
  if(b.revision!==rec.revision)return fail("Bản nháp đã thay đổi. Tải lại trước khi lưu.");
  if(action==="save"){const next=parseDraft(b.draft);if(!next||mediaReferences(next.wedding.details).some(id=>!entry.assets.some(a=>a.id===id))||(next.template!==rec.draft.template&&!canSelectTemplate(d.policies.find(p=>p.id===next.template),getViewer(d))))return fail("Nội dung hoặc ảnh thử chưa hợp lệ.");rec.draft=next}
  else if(action==="publish"){if(rec.publishedDraft&&scheduleDifference(weddingSchedule(rec.publishedDraft.wedding),weddingSchedule(rec.draft.wedding)).length)rec.scheduleChange={before:weddingSchedule(rec.publishedDraft.wedding),changedAt:Date.now()};rec.published=true;rec.publishedDraft=structuredClone(rec.draft);d.lastPublished=slug}
  else {rec.published=false;rec.publishedDraft=null;rec.scheduleChange=null}
  rec.revision++;rec.updatedAt=Date.now();return save({revision:rec.revision,published:rec.published});
 }
 if(action==="media-list")return returnData({assets:entry.assets});
 if(action==="media-remove"){if(!validSlug(b.id)||mediaReferences(rec.draft.wedding.details).includes(b.id)||mediaReferences(rec.publishedDraft?.wedding.details).includes(b.id))return fail("Ảnh còn được dùng trên thiệp.");entry.assets=entry.assets.filter(a=>a.id!==b.id);return save({ok:true})}
 if(action==="guest-list")return returnData({guests:entry.guests});
 const newGuest=(g:{name:string;group:string}):PlannedGuest=>({...g,id:newId(),invited:false,attendance:null});
 if(action==="guest-add"||action==="guest-import"){
  const one=action==="guest-add"?parsePlannedGuest(b):null,guests=action==="guest-add"?(one?[one]:null):parseGuestImport(b);if(!guests||entry.guests.length+guests.length>200||guests.some(g=>entry.guests.some(o=>o.name===g.name&&o.group===g.group)))return fail("Danh sách khách chưa hợp lệ, bị trùng hoặc vượt giới hạn.");
  const added=guests.map(newGuest);entry.guests.unshift(...added);return save(action==="guest-add"?{id:added[0].id}:{guests:added});
 }
 if(action==="guest-update"||action==="guest-remove"){
  const g=entry.guests.find(x=>x.id===b.id);if(!g)return fail("Không tìm thấy khách.");if(action==="guest-update"&&typeof b.invited==="boolean")g.invited=b.invited;else if(action==="guest-remove")entry.guests=entry.guests.filter(x=>x!==g);else return fail("Trạng thái khách chưa hợp lệ.");return save({ok:true});
 }
 if(action==="responses"){
  const page=Math.max(1,Number.isInteger(b.page)?Number(b.page):1),all=entry.responses,yes=all.filter(r=>r.attendance==="yes"),no=all.length-yes.length;
  return returnData({responses:all.slice((page-1)*RESPONSE_PAGE_SIZE,page*RESPONSE_PAGE_SIZE),total:all.length,summary:{yes:yes.length,no,headcount:yes.reduce((n,r)=>n+r.guests,0)},page,hasMore:all.length>page*RESPONSE_PAGE_SIZE});
 }
 if(action==="response-export"){if(!canExportAll(getViewer(d)))return fail("Cần vai trò nâng cao.");return returnData({rows:entry.responses.map(r=>({...r,wishApproved:r.wishApproved?1:0}))})}
 if(action==="response-moderate"||action==="response-update"){
  const r=entry.responses.find(x=>x.requestId===b.requestId);if(!r||!validResponseEdit(b)||r.revision!==b.revision)return fail("Phản hồi đã thay đổi.");
  if(action==="response-moderate"){if(!r.wishConsent||!r.wish||typeof b.approved!=="boolean")return fail("Khách chưa đồng ý công khai.");r.wishApproved=b.approved}
  else {if(!validAttendance(b)||!validChildren(b.children,b.guests))return fail("Phản hồi chưa hợp lệ.");r.originalAttendance??=r.attendance;r.originalGuests??=r.guests;r.attendance=b.attendance;r.guests=b.guests;r.children=typeof b.children==="number"?b.children:null;r.correctedAt=Date.now();const g=entry.guests.find(g=>g.id===r.guestId);if(g)Object.assign(g,{attendance:r.attendance,rsvpGuests:r.guests,rsvpChildren:r.children})}r.revision++;return save({ok:true,revision:r.revision});
 }
 if(action==="guest-phone-rsvp"){const g=entry.guests.find(g=>g.id===b.id);if(!g||!validAttendance(b)||!validChildren(b.children,b.guests)||entry.responses.some(r=>r.guestId===g.id)||entry.responses.length>=500)return fail("Khách đã phản hồi hoặc nội dung không hợp lệ.");const r:GuestResponse&{guestId:string}={requestId:crypto.randomUUID(),guestId:g.id,name:g.name,attendance:b.attendance,guests:b.guests,children:typeof b.children==="number"?b.children:null,wish:"",wishConsent:false,wishApproved:false,createdAt:Date.now(),revision:1,correctedAt:null,originalAttendance:null,originalGuests:null,source:"phone"};entry.responses.unshift(r);rec.responseCount=entry.responses.length;Object.assign(g,{attendance:r.attendance,rsvpGuests:r.guests,rsvpChildren:r.children,rsvpSource:"phone"});return save({ok:true})}
 return fail("Tác vụ này chưa có trong bản review; không gửi yêu cầu lên máy chủ.");
}
export async function uploadPhoto(slug:string,blob:Blob){
 const d=readStore(),entry=requireEntry(d,slug);if(entry.assets.length>=8||Object.values(d.entries).filter(e=>e.owner===ownerRole()).reduce((n,e)=>n+e.assets.length,0)>=MEDIA_PER_OWNER||blob.size>MEDIA_MAX_BYTES||blob.type!=="image/jpeg")return fail("Ảnh thử đã vượt giới hạn.");
 const dims=jpegDimensions(new Uint8Array(await blob.arrayBuffer()));if(!dims)return fail("Ảnh JPEG thử chưa hợp lệ.");
 const url=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error("Không đọc được ảnh thử."));r.readAsDataURL(blob)});
 // Re-read after decoding: a different review tab may have changed the collection.
 const current=readStore(),target=requireEntry(current,slug);if(target.assets.length>=8)return fail("Thư viện ảnh thử đã đầy.");
 const asset={id:newId(),bytes:blob.size,...dims,createdAt:Date.now(),url};target.assets.unshift(asset);writeStore(current);return asset;
}
export function photoSrc(slug:string,id:string){const entry=readStore().entries[slug],asset=entry?.assets.find(a=>a.id===id);return entry&&asset&&photoVisible(entry,id)&&asset.url?.startsWith("data:image/jpeg;base64,")?asset.url:"data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27120%27%20height=%2790%27%3E%3Crect%20width=%27120%27%20height=%2790%27%20fill=%27%23f3ebe0%27/%3E%3C/svg%3E"}
