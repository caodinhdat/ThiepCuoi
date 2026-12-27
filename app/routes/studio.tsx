import {useState,useEffect} from "react";
import {Link,useLoaderData,useSearchParams} from "react-router";
import type {Route} from "./+types/studio";
import {pilotContext} from "../server/context.server";
import {googleEnabled} from "../server/oauth.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner,listInvitations} from "../server/repository.server";
import {post} from "../lib/client-api";
import {templates,formatDate,isTemplate} from "../lib/wedding";
import {rememberGoogleSelection,consumeGoogleSelection} from "../lib/google-draft-selection";
import {bridgeDraftToReview} from "../lib/review-transfer";
import {transferredDraft,clearTransferredDraft} from "../lib/draft-transfer";
import {defaultPolicies,firstAllowedTemplate,canSelectTemplate,catalogDetails,normalizeSearch} from "../lib/template-policy";
import {templatePolicies} from "../server/template-policy.server";
import {initialDraft} from "../lib/lifecycle";
import {useViewer} from "../components/ViewerContext";
import {WorkspaceNav} from "../components/WorkspaceNav";
import {profile} from "../server/media.server";
import {defaultProfile} from "../lib/media";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))return {available:false,loggedIn:false,records:[],profile:defaultProfile(),googleAvailable:false,policies:defaultPolicies()};
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return {available:true,loggedIn:false,records:[],profile:defaultProfile(),googleAvailable:googleEnabled(request,env),policies:await templatePolicies(env.DB!)};
 return {available:true,loggedIn:true,records:await listInvitations(env.DB!,owner),profile:await profile(env.DB!,owner),googleAvailable:googleEnabled(request,env),policies:await templatePolicies(env.DB!)}
}
export function meta(){return [{title:"Không gian của bạn | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function Studio(){
 const viewer=useViewer();
 const {available,loggedIn,records,profile,googleAvailable,policies}=useLoaderData<typeof loader>();
 const [params]=useSearchParams(),selected=params.get("template"),hasTransfer=params.get("draft")==="1",oauthStatus=params.get("oauth");
 useEffect(()=>{if(!loggedIn||oauthStatus!=="success")return;try{const restored=consumeGoogleSelection(sessionStorage);if(restored)window.location.replace("/studio?template="+restored.template+(restored.draft?"&draft=1":""))}catch{}},[loggedIn,oauthStatus]);
 function prepareGoogleSelection(){try{if(isTemplate(selected)||!oauthStatus)rememberGoogleSelection(sessionStorage,selected,hasTransfer)}catch{}}
 const selectedPolicy=policies.find(p=>p.id===selected),fallback=canSelectTemplate(policies.find(p=>p.id==="do-son"),viewer)?"do-son":firstAllowedTemplate(policies,viewer),selectedAllowed=isTemplate(selected)?canSelectTemplate(selectedPolicy,viewer):!!fallback;
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("active");
 const filtered=records.filter(r=>(filter==="archived"?!!r.archivedAt:!r.archivedAt&&(filter==="active"||(filter==="published"?r.published:!r.published)))&&normalizeSearch(r.draft.wedding.groom+" "+r.draft.wedding.bride).includes(normalizeSearch(query)));
 const [code,setCode]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[canContinue,setCanContinue]=useState(false);
 useEffect(()=>{if(!available&&hasTransfer)setCanContinue(!!transferredDraft())},[available,hasTransfer]);
 function continueInReview(){try{const draft=bridgeDraftToReview();window.location.assign("/review-v40.html#/studio?template="+draft.template+"&draft=1")}catch(e){setError(e instanceof Error?e.message:"Không đọc được bản chỉnh thử.")}}
 async function run(action:"login"|"logout"|"create"){
  if(busy)return;setBusy(true);setError("");
  try{if(action==="create"){if(!selectedAllowed||(!isTemplate(selected)&&!fallback))throw Error("Mẫu đã ẩn hoặc cần quyền gói nâng cao. Hãy chọn mẫu khác.");const draft=hasTransfer?transferredDraft():{...initialDraft(),template:isTemplate(selected)?selected:fallback!};if(!draft)throw Error("Bản chỉnh thử không còn trong tab này. Hãy quay lại trình chỉnh thiệp.");const {slug}=await post<{slug:string}>("/api/studio/create",{draft});if(hasTransfer)clearTransferredDraft();window.location.assign("/studio/"+slug)}
   else{await post("/api/auth/"+action,action==="login"?{code}:{});setCode("");window.location.assign("/studio"+(isTemplate(selected)?"?template="+selected+(hasTransfer?"&draft=1":""):""))}}
  catch(e){setError(e instanceof Error?e.message:"Không thể kết nối.");setBusy(false)}
 }
 return <div className="studio"><header className="studio-bar"><Link className="wordmark" to="/"><span>囍</span><div>HỶ <b>STUDIO</b><small>KHÔNG GIAN CỦA BẠN</small></div></Link>{loggedIn?<button className="outline-button" disabled={busy} onClick={()=>run("logout")}>Đăng xuất</button>:<Link className="outline-button" to="/templates">Xem mẫu</Link>}</header>{loggedIn&&<WorkspaceNav/>}
  <main className="dashboard">
   {!available?<section className="login-panel"><p className="label">PILOT</p><h1>Không gian của bạn</h1><p>Pilot chưa cấu hình máy chủ. Bạn vẫn có thể thử bộ mẫu và trình chỉnh sửa demo.</p><div className="action-row"><Link className="primary-button" to="/templates">Xem bộ sưu tập</Link>{canContinue?<button className="primary-button" type="button" onClick={continueInReview}>Tiếp tục bản thiệp vừa chỉnh trong review</button>:<a className="outline-button" href="/review-v40.html#/studio">Mở bản review đủ vai trò</a>}</div><p className="help">Bản review dùng dữ liệu giả lập riêng trong trình duyệt, không đăng nhập thật. {canContinue?"Bạn có thể tiếp tục bản chỉnh thử trong review này; không gửi dữ liệu lên máy chủ.":"Không nhập thông tin hoặc ảnh thật."}</p></section>:!loggedIn?<section className="login-panel"><p className="label">PILOT RIÊNG TƯ</p><h1>Chào mừng trở lại</h1>{googleAvailable&&params.get("oauth")==="success"&&<><p>Tiếp tục vào không gian của bạn để hoàn tất đăng nhập.</p><a className="primary-button" href="/studio?oauth=success">Tiếp tục vào Hỷ Studio</a></>}{googleAvailable&&<><p>Đăng nhập bằng tài khoản Google đã được cấp quyền thử nghiệm.</p><a className="primary-button" href="/auth/google/start" onClick={prepareGoogleSelection}>Đăng nhập với Google</a></>}{params.get("oauth")==="failed"&&<p className="form-error" role="alert">Đăng nhập Google không thành công. Kiểm tra tài khoản được cấp quyền hoặc thử lại.</p>}<p>Hoặc nhập mã truy cập riêng đã được cấp. Chưa mở đăng ký công khai.</p><form onSubmit={e=>{e.preventDefault();void run("login")}}><label>Mã truy cập<input autoComplete="current-password" type="password" required value={code} maxLength={43} onChange={e=>setCode(e.target.value)}/></label><button className="primary-button" disabled={busy}>Đăng nhập</button></form></section>:<>
    <div className="dashboard-heading"><div><p className="label">{profile.workspaceType==="studio"?"STUDIO / NHÀ IN":"KHÔNG GIAN SÁNG TẠO"} · {profile.workspaceName}</p><h1>Thiệp của bạn</h1><p>Lưu nháp, xuất bản và theo dõi phản hồi của khách mời.</p></div><button className="primary-button" disabled={busy||records.length>=20||!selectedAllowed} onClick={()=>run("create")}>+ Tạo thiệp mới</button></div>
    <div className="account-tier"><strong>{viewer.kind==="admin"?"Quản trị hệ thống":viewer.kind==="paid"?"Gói nâng cao đang hoạt động":"Tài khoản dùng thử"}</strong><span>{viewer.kind==="admin"?"Cấu hình hệ thống và cấp quyền thử nghiệm; dữ liệu thiệp vẫn tách biệt.":viewer.kind==="paid"?"Quyền thử nghiệm xuất toàn bộ RSVP · đến "+new Date(viewer.until).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"Tạo thiệp, quản lý khách và RSVP theo hạn pilot."}</span>{viewer.kind==="admin"?<Link className="outline-button" to="/admin/config">Cấu hình hệ thống</Link>:viewer.kind==="free"?<Link className="outline-button" to="/studio/billing">Xem các gói</Link>:<Link className="outline-button" to="/studio/billing">Xem quyền gói</Link>}</div><div className="dashboard-shortcuts"><Link to="/studio/albums">Quản lý album ảnh</Link><Link to="/studio/account">Cài đặt hồ sơ</Link><Link to="/studio/billing">Gói & giới hạn</Link><Link to="/studio/data">Lưu trữ & dữ liệu</Link></div><div className="dashboard-summary"><span><b>{records.length}</b> / 20 thiệp</span><span><b>{records.filter(r=>r.published).length}</b> đã xuất bản</span><span><b>{records.reduce((a,r)=>a+r.responseCount,0)}</b> phản hồi</span></div>
    {isTemplate(selected)&&!selectedAllowed&&<p className="template-policy-note">Mẫu này đã ẩn hoặc cần quyền gói nâng cao. <Link to="/templates">Chọn mẫu khác</Link> · <Link to="/studio/billing">Xem gói</Link></p>}{isTemplate(selected)&&selectedAllowed&&<p className="selected-template">Mẫu đã chọn: <strong>{catalogDetails(selected,policies.find(p=>p.id===selected)).name}</strong>. {hasTransfer?" Bấm Tạo thiệp mới để lưu nội dung vừa chỉnh.":" Bấm Tạo thiệp mới để sử dụng mẫu này."}</p>}<div className="dashboard-filters"><label>Tìm thiệp<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên cô dâu hoặc chú rể (có hoặc không dấu)" maxLength={120}/></label><label>Trạng thái<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="active">Đang quản lý</option><option value="archived">Đã lưu trữ</option><option value="draft">Bản nháp</option><option value="published">Đã xuất bản</option></select></label><Link className="outline-button" to="/templates">Đổi mẫu tạo mới</Link></div><div className="dashboard-grid">{filtered.map(r=><article className="dashboard-card" key={r.slug}><img src={templates.find(t=>t.id===r.draft.template)!.cover} alt="" loading="lazy"/><div><span className={r.published?"status published":"status"}>{r.archivedAt?"Đã lưu trữ":r.published?"Đã xuất bản":"Bản nháp"}</span><h2>{r.draft.wedding.groom} &amp; {r.draft.wedding.bride}</h2><p>{formatDate(r.draft.wedding.date)} · {r.responseCount} phản hồi</p><div className="dashboard-card-actions">{r.archivedAt?<Link to="/studio/data">Khôi phục hoặc tải dữ liệu</Link>:<><Link to={"/studio/"+r.slug}>Chỉnh thiệp</Link><Link to={"/studio/"+r.slug+"/album"}>Ảnh</Link><Link to={"/studio/"+r.slug+"/guests"}>Khách</Link><Link to={"/studio/"+r.slug+"/share"}>Chia sẻ</Link></>}</div></div></article>)}</div>
    {records.length>0&&filtered.length===0&&<div className="empty-state"><h2>Không có thiệp phù hợp</h2><p>Thử tên khác hoặc bỏ bộ lọc trạng thái.</p><button type="button" className="outline-button" onClick={()=>{setQuery("");setFilter("active")}}>Xoá bộ lọc</button></div>}{records.length===0&&<div className="empty-state"><span>囍</span><h2>Bắt đầu câu chuyện của bạn</h2><p>Thiệp bạn tạo sẽ xuất hiện ở đây.</p></div>}
   </>}
   {error&&<p className="form-error" role="alert">{error}</p>}
  </main>
 </div>
}
