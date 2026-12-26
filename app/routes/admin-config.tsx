import {useState} from "react";
import {Link,redirect,useLoaderData,useRevalidator} from "react-router";
import type {Route} from "./+types/admin-config";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {adminAccounts,productSettings,readViewer,privilegeAudit} from "../server/access.server";
import {type AdminAccount,type AccessChange,type ProductSettings,viewerFor} from "../lib/access";
import {PLAN_CATALOG,type PlanId,vnd} from "../lib/plans";
import {post} from "../lib/client-api";
import {templatePolicies} from "../server/template-policy.server";
import {AdminTemplateSettings} from "../components/AdminTemplateSettings";
import {adminDeletionRequests} from "../server/owner-data.server";
import {AdminDeletionRequests} from "../components/AdminDeletionRequests";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {PrivilegeAudit} from "../components/PrivilegeAudit";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))throw new Response("Không khả dụng",{status:404});
 const id=await sessionOwner(request,env);if(!id)return redirect("/studio");
 if((await readViewer(env.DB!,id)).kind!=="admin")throw new Response("Không có quyền",{status:403});
 return {deletionRequests:await adminDeletionRequests(env.DB!,id),audit:await privilegeAudit(env.DB!,id),policies:await templatePolicies(env.DB!,true),accounts:await adminAccounts(env.DB!,id),settings:await productSettings(env.DB!),media:env.MEDIA_ENABLED==="1"&&!!env.PHOTOS,google:env.GOOGLE_OAUTH_ENABLED==="1",now:Date.now()};
}
export function meta(){return [{title:"Cấu hình hệ thống | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
const labelFor=(a:AdminAccount,now:number)=>!a.enabled?"Đã khóa":a.role==="admin"?"Admin":viewerFor(a,now).kind==="paid"?"Nâng cao · quyền thử nghiệm":"Dùng thử";
function AccountRow({account:a,now,onSaved}:{account:AdminAccount;now:number;onSaved:()=>void}){
 const [plan,setPlan]=useState<PlanId>(a.paidPlan),[days,setDays]=useState<30|90>(30),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function save(){
  if(busy)return;setBusy(true);setError("");
  const change:AccessChange={id:a.id,plan,days:plan==="free"?0:days,revision:a.revision};
  try{await post("/api/admin/access-save",change);onSaved()}catch(e){setError(e instanceof Error?e.message:"Không lưu được quyền.")}finally{setBusy(false)}
 }
 return <article className="admin-account"><div><span className="status">{labelFor(a,now)}</span><h3>{a.workspaceName||a.displayName||"Tài khoản "+a.id.slice(0,6)}</h3><small>{a.displayName||"Chưa cập nhật hồ sơ"} · ID {a.id.slice(0,8)}</small>{a.accessUpdatedAt>0&&<small> · Cập nhật quyền {new Date(a.accessUpdatedAt).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small>}<p>Nhu cầu: {a.interest?PLAN_CATALOG[a.interest].name+" · "+a.quantity+" thiệp":"Chưa lưu"}</p>{a.paidUntil>now&&a.paidPlan!=="free"&&<p>Quyền {PLAN_CATALOG[a.paidPlan].name} đến {new Date(a.paidUntil).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</p>}</div>
 {a.role==="user"&&!!a.enabled?<div><label>Gói thử nghiệm<select value={plan} onChange={e=>setPlan(e.target.value as PlanId)} disabled={busy}><option value="free">Dùng thử / thu hồi quyền</option><option value="couple">Cặp đôi nâng cao</option><option value="studio">Studio nâng cao</option></select></label>{plan!=="free"&&<label>Thời hạn cấp lại từ hôm nay<select value={days} onChange={e=>setDays(Number(e.target.value) as 30|90)} disabled={busy}><option value={30}>30 ngày</option><option value={90}>90 ngày</option></select></label>}<button className="primary-button" disabled={busy} onClick={()=>void save()}>{busy?"Đang lưu…":"Lưu quyền gói"}</button>{error&&<p className="form-error" role="alert">{error}</p>}</div>:<p className="help">Không thay đổi quyền admin hoặc tài khoản đã khóa qua giao diện.</p>}</article>
}
function Settings({initial,onSaved}:{initial:ProductSettings;onSaved:()=>void}){
 const [saved,setSaved]=useState(initial),[couple,setCouple]=useState(String(initial.couplePrice)),[studio,setStudio]=useState(String(initial.studioPrice)),[accept,setAccept]=useState(initial.acceptInterest),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function save(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");setNotice("");try{const {settings}=await post<{settings:ProductSettings}>("/api/admin/settings-save",{couplePrice:Number(couple),studioPrice:Number(studio),acceptInterest:accept,revision:saved.revision});setSaved(settings);setNotice("Đã lưu cấu hình thử nghiệm.");onSaved()}catch(e){setError(e instanceof Error?e.message:"Không lưu được cấu hình.")}finally{setBusy(false)}}
 return <section className="management-panel"><p className="label">CẤU HÌNH GÓI</p><h2>Giá dự kiến và tiếp nhận nhu cầu</h2><p>Không áp dụng thu tiền. Giá thay đổi trong môi trường pilot được bảo vệ; trang demo công khai vẫn dùng giá mẫu mặc định.</p><p><Link className="outline-button" to="/admin/orders">Quản trị yêu cầu thử nghiệm</Link></p><form onSubmit={save}><div className="field-grid"><label>Giá Cặp đôi / thiệp (VNĐ)<input type="number" min={1000} max={5000000} step={1} required value={couple} onChange={e=>setCouple(e.target.value)}/></label><label>Giá Studio / nhóm 5 thiệp mỗi tháng (VNĐ)<input type="number" min={1000} max={5000000} step={1} required value={studio} onChange={e=>setStudio(e.target.value)}/></label></div><p className="help">Đang lưu: {vnd(saved.couplePrice)} / thiệp · {vnd(saved.studioPrice)} / nhóm/tháng.</p><label className="admin-check"><input type="checkbox" checked={accept} onChange={e=>setAccept(e.target.checked)}/> Cho phép người dùng lưu nhu cầu gói</label><button className="primary-button" disabled={busy||(Number(couple)===saved.couplePrice&&Number(studio)===saved.studioPrice&&accept===saved.acceptInterest)}>Lưu cấu hình</button></form>{notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}</section>
}
export default function AdminConfig(){
 const {accounts,settings,media,google,now,policies,audit,deletionRequests}=useLoaderData<typeof loader>(),[tab,setTab]=useState<"accounts"|"plans"|"templates"|"security">("accounts"),[notice,setNotice]=useState("");
 const revalidator=useRevalidator();const saved=()=>{setNotice("Đã cập nhật. Đang tải trạng thái mới nhất.");void revalidator.revalidate()};
 const active=accounts.filter(a=>a.enabled&&a.role==="user"),paid=active.filter(a=>viewerFor(a,now).kind==="paid");
 return <WorkspaceFrame title="Cấu hình hệ thống" subtitle="Chỉ quản trị hệ thống"><section className="admin-top"><div className="admin-intro"><span className="status published">QUẢN TRỊ</span><h2>Điều hành Hỷ Studio</h2><p>Quản lý quyền gói và cấu hình thử nghiệm. Không có quyền xem dữ liệu thiệp riêng tư của khách hàng qua màn quản trị này.</p></div><div className="admin-summary"><span><b>{accounts.length}</b>Tài khoản pilot</span><span><b>{active.length-paid.length}</b>Dùng thử</span><span><b>{paid.length}</b>Nâng cao</span></div></section><nav className="filter-chips admin-tabs" aria-label="Mục cấu hình">{([["accounts","Tài khoản & quyền"],["plans","Gói & giá"],["templates","Kho mẫu"],["security","Bảo mật & giới hạn"]] as const).map(([id,name])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setNotice("")}}>{name}</button>)}</nav>
 {notice&&<p className="form-notice" role="status">{notice}</p>}{tab==="accounts"?<section className="management-panel"><h2>Quản lý tài khoản</h2><p>Cấp quyền thử nghiệm có thời hạn hoặc thu hồi. Không xác nhận giao dịch, không tăng quota và không tự tạo tài khoản. Danh sách tối đa 20 tài khoản pilot.</p><AdminDeletionRequests requests={deletionRequests}/><div className="admin-accounts">{accounts.map(a=><AccountRow key={a.id+":"+a.revision} account={a} now={now} onSaved={saved}/>)}</div></section>:tab==="plans"?<Settings initial={settings} onSaved={()=>void revalidator.revalidate()}/>:tab==="templates"?<AdminTemplateSettings policies={policies} onSaved={saved}/>:<section className="management-panel"><h2>Bảo mật và hạn mức</h2><dl className="settings-list"><div><dt>Đăng nhập Google</dt><dd>{google?"Đã bật pilot":"Chưa bật"}</dd></div><div><dt>Album R2</dt><dd>{media?"Đã bật pilot":"Đang tắt"}</dd></div><div><dt>Thanh toán</dt><dd>Chưa tích hợp</dd></div><div><dt>Quota thiệp/owner</dt><dd>20</dd></div><div><dt>RSVP/thiệp</dt><dd>500</dd></div><div><dt>Admin</dt><dd>Chỉ cấp qua quy trình quản trị DB riêng</dd></div></dl><p>Giới hạn và bí mật triển khai không chỉnh qua UI. Cần bảo vệ Access/WAF và kiểm soát chi phí trước khi chạy thật.</p><PrivilegeAudit audit={audit}/><Link className="outline-button" to="/admin/operations">Vận hành &amp; hạn mức</Link> <Link className="outline-button" to="/studio">Về không gian quản lý</Link></section>}
 </WorkspaceFrame>
}
