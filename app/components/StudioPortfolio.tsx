import {useState} from "react";
import {Link} from "react-router";
import {portfolioStatuses,portfolioSearch,parsePortfolioBrand,type PortfolioProject,type PortfolioStatus} from "../lib/studio-portfolio";
import {post} from "../lib/client-api";
import {copyShareText,invitationUrl} from "../lib/invitation-share";
import {formatDate} from "../lib/wedding";
import "./studio-portfolio.css";

function PortfolioCard({project:p,onSaved,isDemo=false}:{project:PortfolioProject;onSaved:(p:PortfolioProject)=>void;isDemo?:boolean}){
 const [status,setStatus]=useState(p.status),[note,setNote]=useState(p.privateNote),[brand,setBrand]=useState(p.publicBrand);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState(""),[fallback,setFallback]=useState("");
 const path="/studio/"+p.slug;
 async function update(kind:"workflow"|"brand",publicBrand=brand){
  if(busy)return;
  setBusy(true);setNotice("");setError("");
  try{
   const {project}=await post<{project:PortfolioProject}>("/api/portfolio/"+p.slug+"/"+kind,kind==="workflow"?{revision:p.revision,status,privateNote:note}:{revision:p.revision,publicBrand});
   if(kind==="workflow"){setStatus(project.status);setNote(project.privateNote)}else setBrand(project.publicBrand);
   onSaved(project);setNotice(kind==="workflow"?"Đã lưu tiến độ riêng tư.":project.publicBrand?"Đã hiển thị tên studio trên thiệp khách.":"Đã ẩn tên studio trên thiệp khách.");
  }catch(e){setError(e instanceof Error?e.message:"Không lưu được dự án.")}
  finally{setBusy(false)}
 }
 async function copy(){
  setFallback("");setError("");setNotice("");
  try{const value=invitationUrl(location.href,p.slug,undefined,isDemo);if(await copyShareText(value))setNotice("Đã sao chép link công khai. Bạn tự gửi cho khách.");else setFallback(value)}
  catch{setError("Không tạo được link bàn giao.")}
 }
 const validBrand=parsePortfolioBrand({revision:p.revision,publicBrand:brand})!==null;
 return <article className="portfolio-card">
   <div className="portfolio-card-head"><div><span className={"status"+(p.published?" published":"")}>{p.published?"Đã xuất bản":"Bản nháp"}</span><h3>{p.groom} &amp; {p.bride}</h3><p>Bản nháp: {formatDate(p.date)}</p>{p.published&&<small className="help">Link khách mở bản đã xuất bản gần nhất.</small>}</div><span className={"portfolio-status portfolio-"+p.status}>{portfolioStatuses[p.status]}</span></div>
   <div className="portfolio-actions"><Link to={path}>Chỉnh thiệp</Link><Link to={path+"/share"}>Xuất bản &amp; chia sẻ</Link>{p.published&&<button className="outline-button" type="button" onClick={()=>void copy()}>Sao chép link bàn giao</button>}</div>
   {fallback&&<label>Link công khai để sao chép<input value={fallback} readOnly onFocus={e=>e.target.select()}/></label>}
   {notice&&<p className="form-notice" role="status">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
   <details className="portfolio-detail"><summary>Cập nhật tiến độ và ghi chú</summary>
    <form onSubmit={e=>{e.preventDefault();void update("workflow")}}><label>Trạng thái bàn giao<select value={status} onChange={e=>setStatus(e.target.value as PortfolioStatus)} disabled={busy}>{Object.entries(portfolioStatuses).map(([id,label])=><option key={id} value={id} disabled={id==="delivered"&&!p.published&&status!=="delivered"}>{label}</option>)}</select></label><p className="help">Bạn tự đánh dấu tiến độ; hệ thống không tự gửi thiệp hoặc xác nhận khách đã nhận. Chỉ đánh dấu bàn giao mới khi thiệp đã xuất bản.</p><label>Ghi chú nội bộ<textarea rows={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Ví dụ: Đợi khách chốt giờ lễ" disabled={busy}/></label><p className="help">Riêng tư, tối đa 500 ký tự. Không lưu CCCD, số tài khoản hay mật khẩu.</p><button className="primary-button" disabled={busy||(status===p.status&&note===p.privateNote)}>{busy?"Đang lưu…":"Lưu tiến độ"}</button></form>
   </details>
   <details className="portfolio-detail"><summary>Thương hiệu trên thiệp khách</summary>
    <p className="help">Tùy chọn cho từng thiệp. Chỉ tên studio được công khai ở cuối thiệp; không đính kèm địa chỉ web hay ảnh. Khi thu hồi thiệp hoặc hết quyền Studio, tên sẽ tạm ẩn; quyền được cấp lại sẽ khôi phục tên đã đặt.</p>
    <label>Tên studio công khai<input value={brand} onChange={e=>setBrand(e.target.value)} placeholder="Ví dụ: Mây Wedding" maxLength={70} disabled={busy}/></label>
    <p className="portfolio-brand-preview">{brand.trim()?<>Xem trước: Thiết kế bởi <strong>{brand.trim()}</strong></>:"Chưa đặt tên hiển thị"}</p>
    {!validBrand&&<p className="form-error">Dùng chữ, số, dấu cách, gạch nối, ngoặc hoặc &amp;; không dùng dấu đường dẫn, email hoặc HTML.</p>}
    <p className="help">Đang lưu: {p.publicBrand||"Ẩn tên studio"}. {!p.published&&"Bản nháp chưa công khai; hãy xuất bản trước khi bật tên."}</p>
    <div className="portfolio-actions"><button type="button" className="primary-button" disabled={busy||!p.published||!validBrand||!brand.trim()||brand.trim()===p.publicBrand} onClick={()=>void update("brand")}>Công khai tên studio</button>{p.publicBrand&&<button type="button" className="outline-button" disabled={busy} onClick={()=>void update("brand","")}>Ẩn tên studio</button>}</div>
   </details>
 </article>
}
export function StudioPortfolio({initial,isDemo=false}:{initial:PortfolioProject[];isDemo?:boolean}){
 const [projects,setProjects]=useState(initial),[query,setQuery]=useState(""),[filter,setFilter]=useState<PortfolioStatus|"all">("all");
 const matched=projects.filter(p=>(filter==="all"||p.status===filter)&&portfolioSearch(p.groom+" "+p.bride).includes(portfolioSearch(query)));
 const update=(next:PortfolioProject)=>setProjects(prev=>prev.map(p=>p.slug===next.slug?next:p));
 function reload(){window.location.reload()}
 return <section className="portfolio">
   <div className="portfolio-intro"><div><span className="label">STUDIO NÂNG CAO</span><h2>Bàn giao mỗi thiệp đúng hẹn</h2><p>Quản lý tối đa 20 thiệp của chính tài khoản này. Tiến độ không phải trạng thái thanh toán; tính năng chưa thu tiền hoặc cấp thêm quyền.</p></div><Link className="primary-button" to="/studio">Tạo &amp; quản lý thiệp</Link></div>
   <div className="portfolio-summary" aria-label="Tiến độ dự án">{(Object.entries(portfolioStatuses) as [PortfolioStatus,string][]).map(([key,label])=><button type="button" aria-pressed={filter===key} key={key} onClick={()=>setFilter(filter===key?"all":key)}><strong>{projects.filter(p=>p.status===key).length}</strong><span>{label}</span></button>)}</div>
   <div className="portfolio-filters"><label>Tìm cặp đôi<input value={query} maxLength={100} onChange={e=>setQuery(e.target.value)} placeholder="Tên cô dâu hoặc chú rể"/></label><label>Tiến độ<select value={filter} onChange={e=>setFilter(e.target.value as PortfolioStatus|"all")}><option value="all">Tất cả</option>{Object.entries(portfolioStatuses).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button type="button" className="outline-button" onClick={reload}>Tải lại dữ liệu</button></div>
   <p className="help">{matched.length} / {projects.length} dự án</p>
   <div className="portfolio-list">{matched.map(project=><PortfolioCard key={project.slug} project={project} onSaved={update} isDemo={isDemo}/>)}</div>
   {!matched.length&&<section className="empty-state"><h2>{projects.length?"Không tìm thấy dự án phù hợp":"Chưa có dự án khách hàng"}</h2><p>{projects.length?"Thử tên khác hoặc chọn tất cả trạng thái.":"Tạo thiệp đầu tiên từ trang tổng quan. Khi đã tạo, dự án sẽ xuất hiện tại đây."}</p>{!projects.length&&<Link className="primary-button" to="/studio">Về tổng quan</Link>}</section>}
 </section>
}
