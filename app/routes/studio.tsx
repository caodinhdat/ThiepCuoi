import {useState} from "react";
import {Link,useLoaderData} from "react-router";
import type {Route} from "./+types/studio";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner,listInvitations} from "../server/repository.server";
import {post} from "../lib/client-api";
import {templates,formatDate} from "../lib/wedding";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))return {available:false,loggedIn:false,records:[]};
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return {available:true,loggedIn:false,records:[]};
 return {available:true,loggedIn:true,records:await listInvitations(env.DB!,owner)}
}
export function meta(){return [{title:"Không gian của bạn | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function Studio(){
 const {available,loggedIn,records}=useLoaderData<typeof loader>();
 const [code,setCode]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function run(action:"login"|"logout"|"create"){
  if(busy)return;setBusy(true);setError("");
  try{if(action==="create"){const {slug}=await post<{slug:string}>("/api/studio/create",{});window.location.assign("/studio/"+slug)}
   else{await post("/api/auth/"+action,action==="login"?{code}:{});setCode("");window.location.assign("/studio")}}
  catch(e){setError(e instanceof Error?e.message:"Không thể kết nối.");setBusy(false)}
 }
 return <div className="studio"><header className="studio-bar"><Link className="wordmark" to="/"><span>囍</span><div>HỶ <b>STUDIO</b><small>KHÔNG GIAN CỦA BẠN</small></div></Link>{loggedIn?<button className="outline-button" disabled={busy} onClick={()=>run("logout")}>Đăng xuất</button>:<Link className="outline-button" to="/">Xem mẫu</Link>}</header>
  <main className="dashboard">
   {!available?<section className="login-panel"><p className="label">PILOT</p><h1>Không gian của bạn</h1><p>Pilot chưa cấu hình máy chủ. Bạn vẫn có thể thử bộ mẫu và trình chỉnh sửa demo.</p><Link className="primary-button" to="/">Xem bộ sưu tập</Link></section>:!loggedIn?<section className="login-panel"><p className="label">PILOT RIÊNG TƯ</p><h1>Chào mừng trở lại</h1><p>Nhập mã truy cập riêng đã được cấp. Chưa mở đăng ký công khai.</p><form onSubmit={e=>{e.preventDefault();void run("login")}}><label>Mã truy cập<input autoComplete="current-password" type="password" required value={code} maxLength={43} onChange={e=>setCode(e.target.value)}/></label><button className="primary-button" disabled={busy}>Đăng nhập</button></form></section>:<>
    <div className="dashboard-heading"><div><p className="label">KHÔNG GIAN SÁNG TẠO</p><h1>Thiệp của bạn</h1><p>Lưu nháp, xuất bản và theo dõi phản hồi của khách mời.</p></div><button className="primary-button" disabled={busy||records.length>=20} onClick={()=>run("create")}>+ Tạo thiệp mới</button></div>
    <div className="dashboard-summary"><span><b>{records.length}</b> / 20 thiệp</span><span><b>{records.filter(r=>r.published).length}</b> đã xuất bản</span><span><b>{records.reduce((a,r)=>a+r.responseCount,0)}</b> phản hồi</span></div>
    <div className="dashboard-grid">{records.map(r=><Link className="dashboard-card" key={r.slug} to={"/studio/"+r.slug}><img src={templates.find(t=>t.id===r.draft.template)!.cover} alt="" loading="lazy"/><div><span className={r.published?"status published":"status"}>{r.published?"Đã xuất bản":"Bản nháp"}</span><h2>{r.draft.wedding.groom} &amp; {r.draft.wedding.bride}</h2><p>{formatDate(r.draft.wedding.date)} · {r.responseCount} phản hồi</p><span className="text-link">Chỉnh sửa →</span></div></Link>)}</div>
    {records.length===0&&<div className="empty-state"><span>囍</span><h2>Bắt đầu câu chuyện của bạn</h2><p>Thiệp bạn tạo sẽ xuất hiện ở đây.</p></div>}
   </>}
   {error&&<p className="form-error" role="alert">{error}</p>}
  </main>
 </div>
}
