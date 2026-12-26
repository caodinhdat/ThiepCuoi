import {useState} from "react";
import {redirect,useLoaderData} from "react-router";
import type {Route} from "./+types/workspace-collaboration";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner} from "../server/repository.server";
import {collaboratorProjects} from "../server/studio-collaboration.server";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {collaboratorRoles,validClaimToken,parseCollaborationEdit,type CollaboratorProject} from "../lib/studio-collaboration";
import {post} from "../lib/client-api";
import {copyShareText} from "../lib/invitation-share";
import "../components/studio-collaboration.css";

export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))throw new Response("Không khả dụng",{status:404});
 const member=await sessionOwner(request,env);if(!member||!await activeOwner(env.DB!,member))return redirect("/studio");
 return {memberId:member,projects:await collaboratorProjects(env.DB!,member)};
}
export function meta(){return [{title:"Cộng tác được mời | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
const fmt=(t:number)=>new Date(t).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
function CollabProject({project,onChange,onLeave}:{project:CollaboratorProject;onChange:(p:CollaboratorProject)=>void;onLeave:()=>void}){
 const [groom,setGroom]=useState(project.groom),[bride,setBride]=useState(project.bride),[greeting,setGreeting]=useState(project.greeting);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const edit={groom,bride,greeting,grantRevision:project.grantRevision,draftRevision:project.draftRevision};
 const edited=groom!==project.groom||bride!==project.bride||greeting!==project.greeting;
 async function save(){
  if(busy||!parseCollaborationEdit(edit))return;setBusy(true);setError("");setNotice("");
  try{const {project:p}=await post<{project:CollaboratorProject}>("/api/collaboration/"+project.slug+"/save",edit);setGroom(p.groom);setBride(p.bride);setGreeting(p.greeting);onChange(p);setNotice("Đã lưu bản nháp. Chủ thiệp sẽ quyết định xuất bản.")}
  catch(e){setError(e instanceof Error?e.message:"Không lưu được.")}finally{setBusy(false)}
 }
 async function leave(){
  if(busy||!confirm("Ngừng cộng tác thiệp này? Bạn sẽ không còn quyền xem hoặc sửa."))return;setBusy(true);setError("");
  try{await post("/api/collaboration/"+project.slug+"/leave",{revision:project.grantRevision});onLeave()}
  catch(e){setError(e instanceof Error?e.message:"Không thể rời dự án.")}finally{setBusy(false)}
 }
 return <article className="collab-card"><span className="status published">{collaboratorRoles[project.role]}</span><h3>{project.groom} &amp; {project.bride}</h3><p className="help">Bản nháp {project.draftRevision} · Quyền đến {fmt(project.accessUntil)}, nếu chủ thiệp còn quyền Studio.</p>
 {project.role==="editor"?<form onSubmit={e=>{e.preventDefault();void save()}}>
 <label>Tên chú rể<input value={groom} onChange={e=>setGroom(e.target.value)} maxLength={60} required disabled={busy}/></label>
 <label>Tên cô dâu<input value={bride} onChange={e=>setBride(e.target.value)} maxLength={60} required disabled={busy}/></label>
 <label>Lời mời<textarea value={greeting} onChange={e=>setGreeting(e.target.value)} maxLength={300} rows={4} required disabled={busy}/></label>
 <button className="primary-button" disabled={busy||!edited||!parseCollaborationEdit(edit)}>Lưu tên và lời mời</button></form>:<p>{project.greeting}</p>}
 <p className="help">Không thể xem khách mời, ảnh, lịch tiệc, mừng cưới, cấu hình hoặc xuất bản.</p><button className="outline-button" disabled={busy} onClick={()=>void leave()}>Rời cộng tác</button>
 {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
 </article>
}
export default function WorkspaceCollaboration(){
 const initial=useLoaderData<typeof loader>();const [projects,setProjects]=useState(initial.projects),[token,setToken]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function refresh(){const next=await post<{projects:CollaboratorProject[]}>("/api/collaboration/list",{});setProjects(next.projects)}
 async function claim(kind:"accept"|"decline"){
  if(busy||!validClaimToken(token.trim()))return;setError("");setNotice("");setBusy(true);
  try{await post("/api/collaboration/"+kind,{token:token.trim()});setToken("");await refresh();setNotice(kind==="accept"?"Đã nhận quyền cộng tác.":"Đã từ chối lời mời.")}
  catch(e){setError(e instanceof Error?e.message:"Không thể xử lý lời mời.")}finally{setBusy(false)}
 }
 return <WorkspaceFrame title="Cộng tác được mời" subtitle="Dự án được chủ thiệp cấp quyền cho tài khoản này, không chuyển quyền sở hữu.">
 <div className="collab-layout">
 <section className="management-panel"><p className="label">01 · TÀI KHOẢN</p><h2>Mã tài khoản cộng tác</h2><p>Chỉ gửi mã dưới đây cho chủ thiệp bạn tin tưởng. Mã này không dùng để đăng nhập.</p>
 <label>Mã tài khoản của bạn<input className="collab-code" readOnly value={initial.memberId} onFocus={e=>e.target.select()}/></label><button className="outline-button" onClick={async()=>{setNotice(await copyShareText(initial.memberId)?"Đã sao chép mã tài khoản.":"Chọn toàn bộ mã để sao chép.")}}>Sao chép mã tài khoản</button></section>
 <section className="management-panel"><p className="label">02 · NHẬN QUYỀN</p><h2>Nhập mã mời riêng</h2><p>Chủ thiệp gửi mã dùng một lần (48 giờ) cho đúng tài khoản của bạn. Bạn có thể nhận quyền trong 30 ngày hoặc từ chối. Không cần mật khẩu của chủ thiệp.</p>
 <form onSubmit={e=>{e.preventDefault();void claim("accept")}}><label>Mã mời cộng tác<input className="collab-code" value={token} type="password" autoComplete="off" spellCheck={false} maxLength={43} required disabled={busy} onChange={e=>setToken(e.target.value)}/></label><div className="collab-actions"><button className="primary-button" disabled={busy||!validClaimToken(token.trim())}>Nhận quyền cộng tác</button><button type="button" className="outline-button" disabled={busy||!validClaimToken(token.trim())} onClick={()=>void claim("decline")}>Từ chối lời mời</button></div></form>
 </section></div>
 {notice&&<p className="form-notice" role="status">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}
 <section className="management-panel" style={{marginTop:"1rem"}}><div className="action-row"><h2>Dự án đang cộng tác ({projects.length})</h2><button className="outline-button" disabled={busy} onClick={async()=>{if(busy)return;setError("");setNotice("");setBusy(true);try{await refresh();setNotice("Đã tải lại nội dung và quyền.")}catch(e){setError(e instanceof Error?e.message:"Không tải được.")}finally{setBusy(false)}}}>Tải lại dự án</button></div><p className="help">Tải lại có thể bỏ nội dung chưa lưu. Bản đã xuất bản không thay đổi cho đến khi chủ thiệp xuất bản lại.</p>
 {!projects.length?<p className="empty-state">Bạn chưa có dự án cộng tác đang hoạt động.</p>:<div className="collab-projects">{projects.map(p=><CollabProject key={p.slug+":"+p.grantRevision+":"+p.draftRevision} project={p} onChange={next=>{setProjects(old=>old.map(x=>x.slug===next.slug?next:x));setNotice("Đã lưu bản nháp. Chủ thiệp sẽ quyết định xuất bản.")}} onLeave={()=>{setProjects(old=>old.filter(x=>x.slug!==p.slug));setNotice("Đã rời cộng tác.")}}/>)}</div>}
 </section></WorkspaceFrame>
}
