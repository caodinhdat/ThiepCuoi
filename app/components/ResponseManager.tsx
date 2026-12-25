import {useState} from "react";
import {post} from "../lib/client-api";
import {type GuestResponse,type ResponsePage,RESPONSE_PAGE_SIZE} from "../lib/lifecycle";
import {canExportAll} from "../lib/access";
import {useViewer} from "./ViewerContext";
import {Link} from "react-router";
import {downloadCsv} from "./GuestPlanner";
type Correction={requestId:string;attendance:"yes"|"no";guests:number};
export function ResponseManager({slug,total:init}:{slug:string;total:number}){
 const viewer=useViewer();
 const [data,setData]=useState<ResponsePage|null>(null),[status,setStatus]=useState("all"),[query,setQuery]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[correction,setCorrection]=useState<Correction|null>(null);
 const path="/api/studio/"+slug+"/";
 async function get(page:number){const r=await post<ResponsePage>(path+"responses",{page});setData(r)}
 async function load(page=1){if(busy)return;setBusy(true);setError("");setNotice("");setCorrection(null);try{await get(page)}catch(e){setError(e instanceof Error?e.message:"Không tải được phản hồi.")}finally{setBusy(false)}}
 async function mutate(r:GuestResponse,kind:"response-moderate"|"response-update",fields:object){
  if(busy)return;setBusy(true);setError("");setNotice("");
  try{
   await post<{ok:true;revision:number}>(path+kind,{requestId:r.requestId,revision:r.revision,...fields});
   // Remove stale editable data before refresh so a failed refresh can't leave an outdated mutation available.
   setCorrection(null);setData(null);setNotice(kind==="response-moderate"?"Đã cập nhật hiển thị lời chúc.":"Đã hiệu chỉnh phản hồi của khách. Tải lại danh sách khách để xem trạng thái mới.");
   try{await get(data?.page??1)}catch{setError("Đã lưu thay đổi. Bấm Tải phản hồi mới nhất để cập nhật.")}
  }catch(e){setError(e instanceof Error?e.message:"Không thể thay đổi phản hồi.");setCorrection(null)}
  finally{setBusy(false)}
 }
 async function exportAll(){if(busy)return;setBusy(true);setError("");setNotice("");try{const {rows}=await post<{rows:{name:string;attendance:"yes"|"no";guests:number;wish:string;wishApproved:number}[]}>(path+"response-export",{});downloadCsv("phan-hoi-toan-bo.csv",[["Tên","Tham dự","Số người","Lời chúc","Công khai"],...rows.map(r=>[r.name,r.attendance==="yes"?"Có":"Không",r.guests,r.wish,r.wishApproved===1?"Có":"Không"])]);setNotice("Đã xuất "+rows.length+" phản hồi.")}catch(e){setError(e instanceof Error?e.message:"Không xuất được phản hồi.")}finally{setBusy(false)}}
 const filtered=data?.responses.filter(r=>(status==="all"||r.attendance===status)&&(r.name+" "+r.wish).toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi")))??[];
 return <section className="management-panel"><div className="section-heading"><div><p className="label">PHẢN HỒI</p><h2>RSVP & lời chúc</h2></div><span className="status">{data?.total??init} phản hồi</span></div><button className="outline-button" disabled={busy} onClick={()=>load(1)}>Tải phản hồi mới nhất</button>{canExportAll(viewer)?<button className="outline-button" disabled={busy||!(data?.total??init)} onClick={()=>void exportAll()}>Xuất CSV toàn bộ</button>:<p className="help">Xuất từng trang miễn phí. <Link to="/studio/billing">Xem quyền gói nâng cao</Link> để xuất toàn bộ.</p>}{data&&<>
 <div className="guest-stat"><span><b>{data.summary.yes}</b> xác nhận</span><span><b>{data.summary.headcount}</b> người đến</span><span><b>{data.summary.no}</b> vắng</span></div><p>Thống kê toàn bộ {data.total} phản hồi. Mỗi trang hiển thị tối đa {RESPONSE_PAGE_SIZE}; tìm kiếm và xuất CSV chỉ áp dụng trên trang hiện tại.</p>
 <div className="field-grid"><label>Tìm khách trong trang<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên hoặc lời chúc"/></label><label>Trạng thái trong trang<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tất cả</option><option value="yes">Tham dự</option><option value="no">Không tham dự</option></select></label></div>
 <div className="table-wrap"><table><thead><tr><th>Khách mời</th><th>Tham dự</th><th>Số người</th><th>Lời chúc</th><th>Thao tác</th></tr></thead><tbody>{filtered.map(r=><tr key={r.requestId}><td>{r.name}{r.correctedAt!==null&&<small><br/>Đã hiệu chỉnh (ban đầu: {r.originalAttendance==="yes"?(r.originalGuests??0)+" người":"Không dự"})</small>}</td><td>{r.attendance==="yes"?"Có":"Không"}</td><td>{r.guests}</td><td style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>{r.wish||"—"}{r.wish&&<><br/><small>{!r.wishConsent?"Riêng tư · chưa đồng ý":r.wishApproved?"Đã công khai":"Đã đồng ý · chờ duyệt / đang ẩn"}</small></>}</td><td><div className="action-row">{r.wishConsent&&!!r.wish.trim()&&<button type="button" className="outline-button" disabled={busy} onClick={()=>mutate(r,"response-moderate",{approved:!r.wishApproved})}>{r.wishApproved?"Ẩn lời chúc":"Duyệt công khai"}</button>}<button type="button" className="outline-button" disabled={busy} onClick={()=>setCorrection({requestId:r.requestId,attendance:r.attendance,guests:r.guests})}>Hiệu chỉnh RSVP</button></div>
 {correction?.requestId===r.requestId&&<div><p>Chỉ sửa khi khách đã yêu cầu thay đổi. Tên và lời chúc không đổi; lưu lại trạng thái ban đầu.</p><label>Tham dự<select value={correction.attendance} onChange={e=>setCorrection({...correction,attendance:e.target.value as "yes"|"no",guests:e.target.value==="yes"?(correction.guests||1):0})}><option value="yes">Có</option><option value="no">Không</option></select></label>{correction.attendance==="yes"&&<label>Số người<select value={correction.guests} onChange={e=>setCorrection({...correction,guests:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}<div className="action-row"><button className="primary-button" disabled={busy} onClick={()=>mutate(r,"response-update",{attendance:correction.attendance,guests:correction.guests})}>Lưu hiệu chỉnh</button><button className="outline-button" disabled={busy} onClick={()=>setCorrection(null)}>Huỷ</button></div></div>}</td></tr>)}</tbody></table></div>
 {!filtered.length&&<p>Không có phản hồi phù hợp trong trang.</p>}<div className="action-row"><button className="outline-button" disabled={busy||data.page===1} onClick={()=>load(data.page-1)}>Trang trước</button><span>Trang {data.page} / {Math.max(1,Math.ceil(data.total/RESPONSE_PAGE_SIZE))}</span><button className="outline-button" disabled={busy||!data.hasMore} onClick={()=>load(data.page+1)}>Trang sau</button></div>
 <button className="outline-button" disabled={!data.responses.length} onClick={()=>downloadCsv("phan-hoi-trang-"+data.page+".csv",[["Tên","Tham dự","Số người","Lời chúc","Công khai"],...data.responses.map(r=>[r.name,r.attendance==="yes"?"Có":"Không",r.guests,r.wish,r.wishApproved?"Có":"Không"])])}>Xuất CSV trang {data.page}</button>
 </>}{notice&&<p className="form-notice" role="status">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}</section>
}
