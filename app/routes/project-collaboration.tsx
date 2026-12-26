import {useState} from "react";
import {Link,redirect,useLoaderData} from "react-router";
import type {Route} from "./+types/project-collaboration";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner} from "../server/repository.server";
import {readViewer} from "../server/access.server";
import {canManagePortfolio} from "../lib/studio-portfolio";
import {ownerCollaboration} from "../server/studio-collaboration.server";
import {validSlug} from "../lib/lifecycle";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {collaboratorRoles,type CollaboratorRole,type CollaborationGrant} from "../lib/studio-collaboration";
import {copyShareText} from "../lib/invitation-share";
import {post} from "../lib/client-api";
import "../components/studio-collaboration.css";
export async function loader({request,params,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 if(!validSlug(params.slug))throw new Response("Không tìm thấy",{status:404});
 const record=await env.DB!.prepare("SELECT slug,json_extract(draft_json,'$.wedding.groom') AS groom,json_extract(draft_json,'$.wedding.bride') AS bride,archived_at AS archivedAt FROM invitations WHERE slug=? AND owner_id=?").bind(params.slug,owner).first<{slug:string;groom:string;bride:string;archivedAt:number|null}>();if(!record)throw new Response("Không tìm thấy",{status:404});
 return {slug:record.slug,title:record.groom+" & "+record.bride,archived:record.archivedAt!==null,canInvite:record.archivedAt===null&&canManagePortfolio(await readViewer(env.DB!,owner)),grant:await ownerCollaboration(env.DB!,owner,params.slug),now:Date.now()};
}
export function meta(){return [{title:"Quản lý cộng tác thiệp | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
function fmt(t:number){return new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"})}
export default function ProjectCollaboration(){const data=useLoaderData<typeof loader>();return <ProjectCollaborationPanel key={data.slug} data={data}/>}
function ProjectCollaborationPanel({data}:{data:Awaited<ReturnType<typeof loader>> extends infer U ? Exclude<U,Response> : never}){
 const [grant,setGrant]=useState(data.grant),[memberId,setMemberId]=useState(""),[role,setRole]=useState<CollaboratorRole>("editor"),[token,setToken]=useState(""),[now,setNow]=useState(data.now),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const base="/api/collaboration/"+data.slug+"/";
 const open=grant&&(grant.state==="pending"||grant.state==="active");
 async function issue(){
  if(busy||!data.canInvite||!validSlug(memberId.trim()))return;
  if(open&&!confirm("Mời lại sẽ thu hồi mã cũ và chấm dứt quyền cộng tác hiện tại. Tiếp tục?"))return;
  setBusy(true);setError("");setNotice("");
  try{const result=await post<{grant:CollaborationGrant;token:string}>(base+"issue",{memberId:memberId.trim(),role,revision:grant?.revision??0});setGrant(result.grant);setToken(result.token);setNow(Date.now());setNotice("Mã mời được tạo. Chỉ gửi mã riêng cho tài khoản đã chọn.")}
  catch(e){setError(e instanceof Error?e.message:"Không tạo được lời mời.")}finally{setBusy(false)}
 }
 async function revoke(){
  if(!grant||busy||!confirm("Thu hồi quyền cộng tác ngay lập tức? Các chỉnh sửa đã lưu vẫn giữ ở bản nháp."))return;setBusy(true);setError("");setNotice("");
  try{const r=await post<{grant:CollaborationGrant}>(base+"revoke",{revision:grant.revision});setGrant(r.grant);setToken("");setNow(Date.now());setNotice("Đã thu hồi quyền.")}
  catch(e){setError(e instanceof Error?e.message:"Không thu hồi được quyền.")}finally{setBusy(false)}
 }
 const state=!grant?"Chưa có cộng tác viên":grant.state==="revoked"?"Đã thu hồi":grant.state==="declined"?"Người nhận đã từ chối":!data.canInvite||!grant.memberEnabled?"Tạm ngừng":grant.state==="pending"?(grant.claimUntil>now?"Đang chờ nhận quyền":"Mã mời hết hạn"):(grant.accessUntil>now?"Đang cộng tác":"Quyền hết hạn");
 return <WorkspaceFrame slug={data.slug} title="Cộng tác từng thiệp" subtitle={data.title}>
 <div className="collab-layout"><section className="management-panel"><p className="label">01 · MỜI CỘNG TÁC</p><h2>Mời nhân viên hoặc cặp đôi</h2><p>Mỗi thiệp chỉ có một cộng tác viên. Họ phải đăng nhập tài khoản Hỷ Studio riêng. Chỉ chia sẻ 3 trường tên chú rể, cô dâu và lời mời; không chia sẻ lịch tiệc, ảnh, danh sách khách, RSVP, ghi chú nội bộ hoặc tài khoản mừng cưới.</p>
 {!data.canInvite?<p className="collab-note">{data.archived?"Thiệp đang lưu trữ. Khôi phục thiệp trước khi mời lại; quyền trước khi lưu trữ đã bị thu hồi.":"Cần quyền Studio đang hoạt động để mời. Bạn vẫn có thể thu hồi quyền cũ."} {!data.archived&&<Link to="/studio/billing">Xem gói</Link>}</p>:<form onSubmit={e=>{e.preventDefault();void issue()}}><p className="help">Yêu cầu người nhận mở mục Cộng tác được mời, sao chép mã tài khoản của họ và gửi riêng cho bạn.</p>
 <label>Mã tài khoản người nhận<input className="collab-code" required value={memberId} maxLength={22} disabled={busy} autoComplete="off" onChange={e=>setMemberId(e.target.value)}/></label>
 <label>Quyền cộng tác<select value={role} disabled={busy} onChange={e=>setRole(e.target.value as CollaboratorRole)}>{Object.entries(collaboratorRoles).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <p className="help">Chỉnh sửa chỉ tác động lên bản nháp. Bạn vẫn là người quyết định xuất bản. Lời mời dùng một lần trong 48 giờ; quyền hoạt động tối đa 30 ngày.</p>
 <button className="primary-button" disabled={busy||!validSlug(memberId.trim())}>{open?"Thay lời mời / quyền":"Tạo mã mời cộng tác"}</button></form>}
 {token&&<div className="collab-secret"><strong>Mã mời dùng một lần</strong><p>Chỉ hiện lần này. Gửi cho đúng người đã chọn; họ dán mã vào màn Cộng tác được mời. Hệ thống không gửi tin nhắn tự động.</p>
 <label>Mã mời riêng<input className="collab-code" value={token} readOnly onFocus={e=>e.target.select()}/></label><button className="outline-button" onClick={async()=>setNotice(await copyShareText(token)?"Đã sao chép mã mời.":"Chọn toàn bộ mã để sao chép.")}>Sao chép mã mời</button></div>}</section>
 <section className="management-panel"><p className="label">02 · KIỂM SOÁT</p><h2>Quyền hiện tại</h2><div className="collab-card"><span className="status">{state}</span>{grant&&<><p><b>{collaboratorRoles[grant.role]}</b></p><p className="help">Mã tài khoản người nhận:</p><p className="collab-code">{grant.memberId}</p>{grant.state==="pending"&&<p>Hạn nhận: {fmt(grant.claimUntil)}</p>}{grant.state==="active"&&<p>Hạn cộng tác: {fmt(grant.accessUntil)}</p>}{open&&<button className="outline-button" disabled={busy} onClick={()=>void revoke()}>Thu hồi quyền</button>}</>}</div>
 <p className="collab-note">Lưu trữ thiệp sẽ thu hồi quyền, kể cả khi khôi phục sau đó. Quyền cũng ngừng khi hết hạn, tài khoản bị khóa hoặc gói Studio không còn hoạt động. Nếu tài khoản/gói hoạt động lại trước hạn quyền, quyền có thể tiếp tục; hãy thu hồi để kết thúc vĩnh viễn.</p>
 <p className="help">Nội dung đã lưu có thể cần tải lại trong trình chỉnh thiệp. Các bản nháp cũ không ghi đè thay đổi mới.</p><Link className="outline-button" to={"/studio/"+data.slug}>Kiểm tra bản nháp</Link></section></div>
 {notice&&<p className="form-notice" role="status">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}
 </WorkspaceFrame>
}
