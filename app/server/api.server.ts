import {parseCollaborationIssue,parseCollaborationClaim,parseCollaborationRevision,parseCollaborationEdit} from "../lib/studio-collaboration";
import {ownerCollaboration,issueCollaboration,claimCollaboration,revokeCollaboration,collaboratorProjects,collaboratorProject,saveCollaboratorDraft} from "./studio-collaboration.server";
import {copyFamilyDraft,validFamilySide,validReviewToken,parseReviewSubmission} from "../lib/family";
import {familyPair,linkFamily,unlinkFamily,issueReview,revokeReview,readReview,submitReview,ownerReviews} from "./family.server";
import {mealStats,recordPhoneResponse} from "./meal-plan.server";
import {canManagePortfolio,parsePortfolioWorkflow,parsePortfolioBrand} from "../lib/studio-portfolio";
import {studioPortfolioProject,savePortfolioWorkflow,publishPortfolioBrand} from "./studio-portfolio.server";
import {mediaReferences} from "../lib/invitation-media";
import { initialDraft, parseDraft, parseRsvp, parsePlannedGuest, parseGuestImport, validSlug, validResponseEdit, validAttendance, validChildren } from "../lib/lifecycle";
import { activeOwner, addResponse, createInvite, getCreator, mutateInvite, ownerInvite, responses, plannedGuests, addPlannedGuest, setPlannedGuest, importPlannedGuests, moderateResponse, correctResponse } from "./repository.server";
import { type PilotEnv, ready, clientIp, checkLimit, sameOrigin, HttpError, readJson, digest, makeSession, clearSession, sessionOwner, revokeCurrentSession, revokeAllSessions, fail, json, verifyTurnstile } from "./security.server";
import {parseTemplatePolicy} from "../lib/template-policy";
import {canOwnerSelectTemplate,saveTemplatePolicy} from "./template-policy.server";
import {parseAccessChange,parseSettingsSave,canExportAll} from "../lib/access";
import {readViewer,productSettings,saveProductSettings,updateAccess,exportResponses} from "./access.server";
import {parseOrderRequest,parseOrderCancel,parseOrderResolve} from "../lib/orders";
import {requestOrder,cancelOrder,resolveOrder} from "./orders.server";
import {parsePlanSave} from "../lib/plans";
import {readPlan,savePlan} from "./plans.server";
import {parseProfile} from "../lib/media";
import {mediaReady,profile,saveProfile,listMedia,deleteMedia} from "./media.server";
const asObject=(x:unknown):Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
export async function handleApi(req:Request,env:PilotEnv,verify=verifyTurnstile):Promise<Response>{
 try{
  const path=new URL(req.url).pathname;
  if(!ready(req,env))return fail(503,"Pilot chưa được cấu hình.");
  if(req.method!=="POST")return fail(405,"Phương thức không hỗ trợ.");
  if(!sameOrigin(req))return fail(403,"Nguồn yêu cầu không hợp lệ.");
  const ip=clientIp(req,env),db=env.DB!;
  const guest=/^\/api\/rsvp\/([A-Za-z0-9_-]{22})$/.exec(path);
  const review=/^\/api\/review\/(read|submit)$/.exec(path);
  const edit=/^\/api\/studio\/([A-Za-z0-9_-]{22})\/(save|publish|unpublish|responses|response-moderate|response-update|response-export|guest-list|guest-add|guest-import|guest-update|guest-remove|guest-phone-rsvp|meal-plan|media-list|media-remove|family-get|family-link|family-unlink|family-copy|review-issue|review-revoke)$/.exec(path);
  const portfolio=/^\/api\/portfolio\/([A-Za-z0-9_-]{22})\/(workflow|brand)$/.exec(path);
  const collaboration=/^\/api\/collaboration\/([A-Za-z0-9_-]{22})\/(issue|revoke|leave|save)$/.exec(path);
  const collaborationAccount=["/api/collaboration/accept","/api/collaboration/decline","/api/collaboration/list"].includes(path);
  if(!guest&&!review&&!edit&&!portfolio&&!collaboration&&!collaborationAccount&&!["/api/auth/login","/api/auth/logout","/api/auth/logout-all","/api/studio/create","/api/studio/profile-get","/api/studio/profile-save","/api/studio/plan-save","/api/studio/plan-get","/api/admin/settings-save","/api/admin/access-save","/api/admin/template-save","/api/studio/order-request","/api/studio/order-cancel","/api/admin/order-resolve"].includes(path))return fail(404,"Không tìm thấy.");
  // All mutating traffic passes a coarse per-location ceiling and type-specific limit before reading body or D1.
  await checkLimit(env.GLOBAL_WRITE_LIMIT,"all-writes");
  await checkLimit(path==="/api/auth/login"?env.LOGIN_LIMIT:guest?env.RSVP_LIMIT:env.WRITE_LIMIT,ip);
  if(guest){await checkLimit(env.WRITE_LIMIT,"invite:"+guest[1]);}
  if(path==="/api/auth/logout"){
   const b=await readJson(req);if(!b||typeof b!=="object"||Array.isArray(b)||Object.keys(b).length!==0)return fail(400,"Yêu cầu đăng xuất không hợp lệ.");
   await revokeCurrentSession(req,env);
   return json({ok:true},200,{"Set-Cookie":clearSession(req,env)});
  }
  if(path==="/api/auth/login"){
   const b=asObject(await readJson(req));if(typeof b.code!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(b.code))return fail(401,"Mã truy cập không hợp lệ.");
   const owner=await getCreator(db,await digest(b.code));if(!owner)return fail(401,"Mã truy cập không hợp lệ.");
   return json({ok:true},200,{"Set-Cookie":await makeSession(req,env,owner.id)});
  }
  if(guest){
   const b=asObject(await readJson(req));if(typeof b.website!=="undefined"&&b.website!=="")return fail(400,"Phản hồi không hợp lệ.");
   const r=parseRsvp(b);if(!r)return fail(400,"Kiểm tra tên, số người và lời chúc.");
   if(!await verify(req,env,b.turnstileToken,guest[1]))return fail(403,"Không xác minh được. Vui lòng thử lại.");
   const result=await addResponse(db,guest[1],r);
   return result==="ok"?json({ok:true}):result==="missing"?fail(404,"Không tìm thấy thiệp cá nhân."):result==="duplicate"?fail(409,"Đã có phản hồi cho khách này. Vui lòng liên hệ cặp đôi nếu cần thay đổi."):fail(409,"Thiệp đã đóng phản hồi hoặc đạt giới hạn.");
  }
  if(review){
   const b=asObject(await readJson(req));if(!validReviewToken(b.token))return fail(404,"Link duyệt không khả dụng.");
   const hash=await digest(b.token);await checkLimit(env.RSVP_LIMIT,"review:"+hash);
   if(review[1]==="read"){const view=await readReview(db,hash);return view?json(view):fail(404,"Link duyệt đã hết hạn, bị thu hồi hoặc bản nháp đã thay đổi.")}
   const input=parseReviewSubmission(b);if(!input)return fail(400,"Kiểm tra góp ý (tối đa 300 ký tự mỗi mục).");
   return await submitReview(db,hash,input)?json({ok:true}):fail(409,"Link đã hết hiệu lực hoặc đã gửi phản hồi. Liên hệ chủ thiệp.");
  }
  // Reject oversized/unsupported payloads before the indexed session lookup.
  const b=asObject(await readJson(req));
  const owner=await sessionOwner(req,env,id=>checkLimit(env.WRITE_LIMIT,"owner:"+id));if(!owner)return fail(401,"Vui lòng đăng nhập lại.");
  if(!await activeOwner(db,owner))return fail(401,"Vui lòng đăng nhập lại.");
  if(path==="/api/auth/logout-all"){
   if(b.confirmed!==true||Object.keys(b).length!==1)return fail(400,"Hãy xác nhận đăng xuất tất cả thiết bị.");
   await revokeAllSessions(db,owner);
   return json({ok:true},200,{"Set-Cookie":clearSession(req,env)});
  }
  if(collaborationAccount){
   if(path==="/api/collaboration/list")return json({projects:await collaboratorProjects(db,owner)});
   const token=parseCollaborationClaim(b);if(!token)return fail(400,"Mã mời không hợp lệ.");
   const accepted=await claimCollaboration(db,owner,token,path.endsWith("/accept"));
   return accepted?json({ok:true}):fail(409,"Mã mời đã hết hạn, đã dùng hoặc không dành cho tài khoản này.");
  }
  if(collaboration){
   const [,slug,kind]=collaboration;
   if(kind==="issue"||kind==="revoke"){
    // System admins also must own the project; no cross-tenant rights.
    if(!await db.prepare("SELECT slug FROM invitations WHERE slug=? AND owner_id=?").bind(slug,owner).first())return fail(404,"Không tìm thấy thiệp.");
    if(kind==="issue"){
     if(!canManagePortfolio(await readViewer(db,owner)))return fail(403,"Cần quyền Studio đang hoạt động.");
     const input=parseCollaborationIssue(b);if(!input||input.memberId===owner)return fail(400,"Mã cộng tác hoặc quyền không hợp lệ.");
     const issued=await issueCollaboration(db,owner,slug,input);
     return issued?json({...issued,grant:await ownerCollaboration(db,owner,slug)},201):fail(409,"Không thể mời tài khoản này hoặc quyền đã thay đổi. Kiểm tra lại mã và tải lại.");
    }
    const revision=parseCollaborationRevision(b);if(revision===null)return fail(400,"Phiên bản quyền không hợp lệ.");
    return await revokeCollaboration(db,owner,slug,revision,true)?json({ok:true,grant:await ownerCollaboration(db,owner,slug)}):fail(409,"Quyền đã thay đổi. Tải lại.");
   }
   if(kind==="leave"){
    const revision=parseCollaborationRevision(b);if(revision===null)return fail(400,"Phiên bản quyền không hợp lệ.");
    return await revokeCollaboration(db,owner,slug,revision,false)?json({ok:true}):fail(409,"Quyền không còn hiệu lực hoặc đã thay đổi.");
   }
   const project=await collaboratorProject(db,owner,slug);if(!project)return fail(404,"Không tìm thấy dự án cộng tác.");
   if(project.role!=="editor")return fail(403,"Bạn chỉ có quyền xem.");
   const next=parseCollaborationEdit(b);if(!next)return fail(400,"Tên hoặc lời mời không hợp lệ.");
   if(!await saveCollaboratorDraft(db,owner,slug,next))return fail(409,"Nội dung hoặc quyền đã thay đổi. Tải lại trước khi chỉnh.");
   const updated=await collaboratorProject(db,owner,slug);
   return updated?json({project:updated}):fail(409,"Quyền đã thay đổi. Tải lại.");
  }
  if(portfolio){
   if(!canManagePortfolio(await readViewer(db,owner)))return fail(403,"Cần quyền gói Studio đang hoạt động.");
   const current=await studioPortfolioProject(db,owner,portfolio[1]);if(!current)return fail(404,"Không tìm thấy dự án.");
   const change=portfolio[2]==="workflow"?parsePortfolioWorkflow(b):parsePortfolioBrand(b);if(!change)return fail(400,"Thông tin dự án không hợp lệ.");
   const result="status" in change?await savePortfolioWorkflow(db,owner,portfolio[1],change):await publishPortfolioBrand(db,owner,portfolio[1],change);
   if(!result)return fail(409,"Thiệp chưa xuất bản, trạng thái đã thay đổi hoặc quyền gói hết hạn. Kiểm tra và tải lại.");
   const project=await studioPortfolioProject(db,owner,portfolio[1]);return project?json({project}):fail(403,"Quyền gói đã thay đổi.");
  }
  if(path.startsWith("/api/admin/")){
   if((await readViewer(db,owner)).kind!=="admin")return fail(403,"Chỉ quản trị hệ thống được phép.");
   if(path==="/api/admin/settings-save"){const next=parseSettingsSave(b);if(!next)return fail(400,"Cấu hình không hợp lệ.");return await saveProductSettings(db,owner,next)?json({settings:await productSettings(db)}):fail(409,"Cấu hình đã thay đổi. Tải lại.");}
   if(path==="/api/admin/template-save"){const next=parseTemplatePolicy(b);if(!next)return fail(400,"Cấu hình mẫu không hợp lệ.");return await saveTemplatePolicy(db,owner,next)?json({ok:true}):fail(409,"Mẫu đã thay đổi hoặc cần giữ ít nhất một mẫu miễn phí đang hiển thị. Tải lại.");}
   if(path==="/api/admin/order-resolve"){const next=parseOrderResolve(b);if(!next)return fail(400,"Xác nhận thao tác thử nghiệm không hợp lệ.");return await resolveOrder(db,owner,next)?json({ok:true}):fail(409,"Yêu cầu không khả dụng hoặc đã xử lý. Tải lại.");}
   const next=parseAccessChange(b);if(!next)return fail(400,"Quyền gói không hợp lệ.");return await updateAccess(db,owner,next)?json({ok:true}):fail(409,"Tài khoản không khả dụng hoặc đã thay đổi. Tải lại.");
  }
  if(path==="/api/studio/order-request"){const next=parseOrderRequest(b);if(!next)return fail(400,"Yêu cầu thử nghiệm không hợp lệ.");const order=await requestOrder(db,owner,next);return order?json({order},201):fail(409,"Giá hoặc trạng thái đã thay đổi, hoặc đã đạt giới hạn yêu cầu. Tải lại.");}
  if(path==="/api/studio/order-cancel"){const next=parseOrderCancel(b);if(!next)return fail(400,"Mã yêu cầu không hợp lệ.");return await cancelOrder(db,owner,next.id)?json({ok:true}):fail(409,"Yêu cầu không khả dụng hoặc đã xử lý. Tải lại.");}
  if(path==="/api/studio/plan-get")return json({choice:await readPlan(db,owner)});
  if(path==="/api/studio/plan-save"){const input=parsePlanSave(b);if(!input)return fail(400,"Lựa chọn gói không hợp lệ.");if(!(await productSettings(db)).acceptInterest)return fail(409,"Tạm dừng ghi nhận nhu cầu gói.");const choice=await savePlan(db,owner,input);return choice?json({choice}):fail(409,"Lựa chọn đã thay đổi. Tải lại trước khi lưu.")}
  if(path==="/api/studio/profile-get")return json({profile:await profile(db,owner)});
  if(path==="/api/studio/profile-save"){const p=parseProfile(b);if(!p)return fail(400,"Thông tin hồ sơ không hợp lệ.");await saveProfile(db,owner,p);return json({profile:p})}
  if(path==="/api/studio/create"){
    const draft=b.draft===undefined?initialDraft():parseDraft(b.draft);if(!draft||mediaReferences(draft.wedding.details).length)return fail(400,"Nội dung thiệp chưa hợp lệ hoặc ảnh chưa thuộc thiệp.");
    if(!await canOwnerSelectTemplate(db,owner,draft.template))return fail(403,"Mẫu đã ẩn hoặc cần quyền gói nâng cao. Chọn mẫu khác.");
    const slug=await createInvite(db,owner,draft);return slug?json({slug},201):fail(409,"Giới hạn thiệp hoặc quyền mẫu đã thay đổi. Tải lại.");
  }
  if(!edit||!validSlug(edit[1]))return fail(404,"Không tìm thấy.");
  const current=await ownerInvite(db,owner,edit[1]);if(!current)return fail(404,"Không tìm thấy.");
  if(current.archivedAt)return fail(409,"Thiệp đã lưu trữ. Khôi phục trước khi quản lý.");
  if(edit[2]==="family-get")return json({pair:await familyPair(db,owner,edit[1]),reviews:await ownerReviews(db,owner,edit[1])});
  if(edit[2]==="family-link"||edit[2]==="family-unlink"){
   if(!validSlug(b.groomSlug)||!validSlug(b.brideSlug)||b.groomSlug===b.brideSlug||![b.groomSlug,b.brideSlug].includes(edit[1]))return fail(400,"Chọn hai thiệp khác nhau.");
   const linked=edit[2]==="family-link"?await linkFamily(db,owner,b.groomSlug,b.brideSlug):await unlinkFamily(db,owner,edit[1],b.groomSlug,b.brideSlug);
   return linked?json({ok:true}):fail(409,"Thiệp không khả dụng hoặc liên kết đã thay đổi. Tải lại.");
  }
  if(edit[2]==="family-copy"){
   if(!validFamilySide(b.side)||b.revision!==current.revision)return fail(409,"Bản nháp đã thay đổi. Tải lại.");
   const draft=copyFamilyDraft(current.draft,b.side);if(!await canOwnerSelectTemplate(db,owner,draft.template))return fail(403,"Mẫu đã ẩn hoặc cần quyền gói nâng cao.");
   const slug=await createInvite(db,owner,draft);return slug?json({slug},201):fail(409,"Giới hạn thiệp hoặc quyền mẫu đã thay đổi.");
  }
  if(edit[2]==="review-issue"||edit[2]==="review-revoke"){
   if(!validFamilySide(b.side))return fail(400,"Chọn nhà trai hoặc nhà gái.");
   if(edit[2]==="review-revoke")return await revokeReview(db,owner,edit[1],b.side)?json({ok:true}):fail(409,"Link đã thay đổi. Tải lại.");
   if(b.revision!==current.revision)return fail(409,"Bản nháp đã thay đổi. Tải lại.");
   const issued=await issueReview(db,owner,edit[1],b.side,current.revision);return issued?json(issued,201):fail(409,"Bản nháp đã thay đổi. Tải lại.");
  }
  if(edit[2]==="media-list"||edit[2]==="media-remove"){
    if(!mediaReady(req,env))return fail(503,"Album ảnh chưa được bật.");
    if(edit[2]==="media-list")return json({assets:await listMedia(db,owner,edit[1])});
    if(!validSlug(b.id))return fail(400,"Ảnh không hợp lệ.");
    return await deleteMedia(env,owner,edit[1],b.id)?json({ok:true}):fail(409,"Ảnh đang dùng trong bản nháp/đã xuất bản hoặc không thể xoá.");
  }
  if(edit[2]==="response-export"){if(!canExportAll(await readViewer(db,owner)))return fail(403,"Cần quyền gói nâng cao.");return json({rows:await exportResponses(db,owner,edit[1])})}
  if(edit[2]==="responses"){const page=b.page??1;if(typeof page!=="number"||!Number.isInteger(page)||page<1||page>20)return fail(400,"Trang phản hồi không hợp lệ.");return json(await responses(db,owner,edit[1],page))}
  if(edit[2]==="response-moderate"){
   if(!validResponseEdit(b)||typeof b.approved!=="boolean")return fail(400,"Dữ liệu kiểm duyệt chưa hợp lệ.");
   return await moderateResponse(db,owner,edit[1],b.requestId,b.revision,b.approved)?json({ok:true,revision:b.revision+1}):fail(409,"Lời chúc chưa đồng ý công khai hoặc đã thay đổi. Tải lại danh sách.");
  }
  if(edit[2]==="meal-plan"){const stats=await mealStats(db,owner,edit[1]);return stats?json({stats}):fail(404,"Không tìm thấy thiệp.");}
  if(edit[2]==="guest-phone-rsvp"){
   if(!validSlug(b.id)||!validAttendance(b)||!validChildren(b.children,b.guests)||b.confirmed!==true)return fail(400,"Chỉ ghi nhận khi khách đã xác nhận trực tiếp. Kiểm tra số người.");
   return await recordPhoneResponse(db,owner,edit[1],b.id,b.attendance,b.guests,typeof b.children==="number"?b.children:null)?json({ok:true},201):fail(409,"Khách không còn trong danh sách, đã phản hồi hoặc đã đạt giới hạn. Tải lại danh sách để kiểm tra.");
  }
  if(edit[2]==="response-update"){
   if(!validResponseEdit(b)||!validAttendance(b)||!validChildren(b.children,b.guests))return fail(400,"Phản hồi hoặc số người chưa hợp lệ.");
   return await correctResponse(db,owner,edit[1],b.requestId,b.revision,b.attendance,b.guests,b.children as number|null|undefined)?json({ok:true,revision:b.revision+1}):fail(409,"Phản hồi đã thay đổi hoặc không còn tồn tại. Tải lại danh sách.");
  }
  if(edit[2]==="guest-list")return json({guests:await plannedGuests(db,owner,edit[1])});
  if(edit[2]==="guest-import"){
   const guests=parseGuestImport(b);if(!guests)return fail(400,"Dữ liệu nhập không hợp lệ (tối đa 40 khách, không trùng tên và nhóm).");
   const added=await importPlannedGuests(db,owner,edit[1],guests);return added?json({guests:added},201):fail(409,"Có khách trùng hoặc danh sách vượt 200 khách. Tải lại để kiểm tra.");
  }
  if(edit[2]==="guest-add"){
    const g=parsePlannedGuest(b);if(!g)return fail(400,"Tên khách hoặc nhóm không hợp lệ.");
    const id=await addPlannedGuest(db,owner,edit[1],g);return id?json({id},201):fail(409,"Đã đủ 200 khách trong pilot.");
  }
  if(edit[2]==="guest-update"||edit[2]==="guest-remove"){
    if(!validSlug(b.id)||(edit[2]==="guest-update"&&typeof b.invited!=="boolean"))return fail(400,"Khách mời không hợp lệ.");
    const ok=await setPlannedGuest(db,owner,edit[1],b.id,edit[2]==="guest-remove"?null:b.invited as boolean);
    return ok?json({ok:true}):fail(404,"Không tìm thấy khách.");
  }
  if(!Number.isSafeInteger(b.revision)||b.revision!==current.revision)return fail(409,"Thiệp đã thay đổi. Tải lại trước khi lưu.");
  const kind=edit[2] as "save"|"publish"|"unpublish";
  const draft=kind==="save"?parseDraft(b.draft):null;if(kind==="save"&&(!draft||(mediaReferences(draft.wedding.details).length&&!mediaReady(req,env))))return fail(400,"Nội dung chưa hợp lệ hoặc album chưa được bật.");
  if(draft&&draft.template!==current.draft.template&&!await canOwnerSelectTemplate(db,owner,draft.template))return fail(403,"Mẫu đã ẩn hoặc cần quyền gói nâng cao. Chọn mẫu khác.");
  if(!await mutateInvite(db,owner,edit[1],current.revision,kind,draft||undefined))return fail(409,"Thiệp đã thay đổi. Tải lại trước khi lưu.");
  return json({revision:current.revision+1,published:kind==="publish"?true:kind==="unpublish"?false:current.published});
 }catch(e){if(e instanceof HttpError)return fail(e.status,e.message);return fail(503,"Hệ thống tạm bận. Thử lại sau.")}
}
