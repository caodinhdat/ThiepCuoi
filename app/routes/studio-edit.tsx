import { useState } from "react";
import { redirect,useLoaderData } from "react-router";
import type {Route} from "./+types/studio-edit";
import {WeddingEditor} from "./home";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner,ownerInvite} from "../server/repository.server";
import {parseDraft,validSlug,type InvitationDraft,type GuestResponse} from "../lib/lifecycle";
import {GuestPlanner,downloadCsv} from "../components/GuestPlanner";
import {post} from "../lib/client-api";
export async function loader({request,params,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 if(!validSlug(params.slug))throw new Response("Không tìm thấy",{status:404});
 const record=await ownerInvite(env.DB!,owner,params.slug);if(!record)throw new Response("Không tìm thấy",{status:404});
 return {record};
}
export function meta(){return [{title:"Chỉnh sửa thiệp | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function StudioEdit(){
 const {record}=useLoaderData<typeof loader>();
 const [saved,setSaved]=useState(record.draft),[rev,setRev]=useState(record.revision),[published,setPublished]=useState(record.published);
 const [search,setSearch]=useState(""),[filter,setFilter]=useState("all");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[responseList,setResponseList]=useState<GuestResponse[]|null>(null),[total,setTotal]=useState(record.responseCount);
 const pathname="/i/"+record.slug;
 async function change(kind:"save"|"publish"|"unpublish",draft:InvitationDraft){
  if(busy)return;setBusy(true);setError("");setNotice("");
  try{
   const result=await post<{revision:number;published:boolean}>("/api/studio/"+record.slug+"/"+kind,{revision:rev,...(kind==="save"?{draft}:{})});
   setRev(result.revision);setPublished(result.published);
   if(kind==="save")setSaved(draft);
   setNotice(kind==="save"?"Đã lưu bản nháp.":kind==="publish"?"Đã xuất bản nội dung đã lưu.":"Đã dừng hiển thị thiệp.");
  }catch(e){setError(e instanceof Error?e.message:"Không thể kết nối.")}
  finally{setBusy(false)}
 }
 async function readResponses(){
  if(busy)return;setBusy(true);setError("");
  try{const r=await post<{responses:GuestResponse[];total:number}>("/api/studio/"+record.slug+"/responses",{});setResponseList(r.responses);setTotal(r.total)}
  catch(e){setError(e instanceof Error?e.message:"Không thể tải phản hồi.")}finally{setBusy(false)}
 }
 return <WeddingEditor projectSlug={record.slug} initial={record.draft} savedDraft={saved} publicPath={published?pathname:undefined} renderControls={draft=>{
  const canonical=parseDraft(draft);const dirty=!canonical||JSON.stringify(canonical)!==JSON.stringify(parseDraft(saved));
  return <div className="lifecycle-controls">
   <div className="lifecycle-heading"><p className="label">05 / XUẤT BẢN</p><span className={published?"status published":"status"}>{published?"Đang hiển thị":"Bản nháp"}</span></div>
   {draft.wedding.ceremonies.some(c=>c.address.includes("(minh hoạ)"))&&<p className="editor-example-warning">Địa chỉ vẫn là dữ liệu minh hoạ. Hãy kiểm tra lịch lễ trước khi gửi khách thật.</p>}<p>{dirty?"Có thay đổi chưa lưu. Bấm Lưu bản nháp trước khi xuất bản.":published?"Bản nháp đã lưu. Bản công khai chỉ đổi khi bạn bấm xuất bản.":"Bản nháp đã lưu, khách chưa thể xem."}</p>
   <div className="action-row"><button className={dirty?"primary-button":"outline-button"} disabled={busy||!dirty} onClick={()=>change("save",draft)}>Lưu bản nháp</button><button className={dirty?"outline-button":"primary-button"} disabled={busy||dirty} onClick={()=>change("publish",draft)}>{published?"Xuất bản bản cập nhật":"Xuất bản thiệp"}</button></div>
   {published&&<div className="share-panel"><span className="label">LINK DÀNH CHO KHÁCH MỜI</span><a href={pathname} target="_blank" rel="noopener noreferrer">{pathname}</a><button className="outline-button" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(pathname,location.origin).href);setNotice("Đã sao chép link.")}catch{setNotice("Hãy mở link và sao chép địa chỉ trên trình duyệt.")}}}>Sao chép link</button><button className="reset" disabled={busy} onClick={()=>{if(confirm("Dừng hiển thị thiệp cho khách?"))void change("unpublish",draft)}}>Dừng xuất bản</button></div>}
   <GuestPlanner slug={record.slug} published={published}/><div className="responses-panel"><h3>Phản hồi khách mời <span>({total})</span></h3><button className="outline-button" disabled={busy} onClick={readResponses}>Tải phản hồi mới nhất</button>
    {responseList!==null&&<><p>Hiển thị tối đa 100 phản hồi mới nhất; chỉ người quản lý xem được.</p><div className="guest-stat"><span><b>{responseList.filter(r=>r.attendance==="yes").length}</b> xác nhận</span><span><b>{responseList.filter(r=>r.attendance==="yes").reduce((n,r)=>n+r.guests,0)}</b> người đến</span><span><b>{responseList.filter(r=>r.attendance==="no").length}</b> vắng</span></div><label>Tìm phản hồi<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tên khách"/></label><label>Trạng thái<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tất cả</option><option value="yes">Tham dự</option><option value="no">Không tham dự</option></select></label><button className="outline-button" disabled={responseList.length===0} onClick={()=>downloadCsv("phan-hoi-khach.csv",[["Tên","Tham dự","Số người","Lời chúc"],...responseList.map(r=>[r.name,r.attendance==="yes"?"Có":"Không",r.guests,r.wish])])}>Xuất CSV (100 mới nhất)</button>{responseList.length===0?<p>Chưa có phản hồi.</p>:<ul>{responseList.filter(r=>(filter==="all"||r.attendance===filter)&&r.name.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))).map((r,i)=><li key={i}><strong>{r.name}</strong><span>{r.attendance==="yes"?r.guests+" người sẽ đến":"Không tham dự"}</span>{r.wish&&<p>{r.wish}</p>}</li>)}</ul>}</>}
   </div>
   {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
  </div>
 }}/>;
}
