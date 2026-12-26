import {useState} from "react";
import {post} from "../lib/client-api";
import {memoryPhotoSrc,MEMORY_PHOTOS_PER_INVITE,MEMORY_PHOTOS_PER_OWNER,type MemorySettings} from "../lib/memory";
import type {StudioRecord} from "../lib/lifecycle";
export function MemoryManager({record,initial}:{record:StudioRecord;initial:MemorySettings}){
 const [settings,setSettings]=useState(initial),[enabled,setEnabled]=useState(initial.enabled),[allowUpload,setAllowUpload]=useState(initial.allowUpload),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const path="/api/memory/"+record.slug+"/";
 async function save(){if(busy)return;setBusy(true);setError("");setNotice("");try{
  const result=await post<{settings:MemorySettings}>(path+"settings",{enabled,allowUpload:enabled&&allowUpload&&initial.available,revision:settings.revision,inviteRevision:record.revision});
  setSettings(result.settings);setEnabled(result.settings.enabled);setAllowUpload(result.settings.allowUpload);setNotice(enabled?"Đã bật trang kỷ niệm trên link thiệp cũ.":"Đã tắt trang kỷ niệm; dữ liệu ảnh vẫn được giữ.");
 }catch(e){setError(e instanceof Error?e.message:"Không lưu được cài đặt.")}finally{setBusy(false)}}
 async function moderate(id:string,approved:boolean){if(busy)return;setBusy(true);setError("");setNotice("");try{await post(path+"moderate",{id,approved});setSettings(s=>({...s,photos:s.photos.map(p=>p.id===id?{...p,state:approved?"approved":"pending"}:p)}));setNotice(approved?"Đã duyệt công khai ảnh.":"Đã ẩn ảnh, chỉ bạn có thể xem.");}catch(e){setError(e instanceof Error?e.message:"Không đổi được trạng thái ảnh.")}finally{setBusy(false)}}
 async function remove(id:string){if(busy||!confirm("Xoá vĩnh viễn ảnh này khỏi kho kỷ niệm?"))return;setBusy(true);setError("");setNotice("");try{await post(path+"remove",{id});setSettings(s=>({...s,photos:s.photos.filter(p=>p.id!==id)}));setNotice("Đã xoá ảnh.");}catch(e){setError(e instanceof Error?e.message:"Không xoá được ảnh. Tải lại để kiểm tra trạng thái.")}finally{setBusy(false)}}
 const changed=enabled!==settings.enabled||allowUpload!==settings.allowUpload;
 const pending=settings.photos.filter(p=>p.state==="pending").length;
 return <section className="management-panel memory-manager"><div className="section-heading"><div><p className="label">SAU NGÀY CƯỚI</p><h2>Trang kỷ niệm</h2></div><span className="status">{settings.enabled&&settings.eligible?"Đang bật":"Chưa bật"}</span></div>
  <p>Giữ nguyên link thiệp đã gửi, chuyển sang lời cảm ơn và các khoảnh khắc đẹp. Khi bật, khách không thấy RSVP hay hộp mừng cưới. Bạn có thể tắt để trở lại thiệp.</p>
  {!settings.eligible&&<p className="help">Chỉ có thể bật sau ngày cưới và tất cả ngày lễ ghi trên bản đã xuất bản, theo giờ Việt Nam.</p>}
  <label className="toggle-setting"><input type="checkbox" checked={enabled} disabled={busy||!enabled&&!settings.eligible} onChange={e=>{setEnabled(e.target.checked);if(!e.target.checked)setAllowUpload(false)}}/> Bật trang kỷ niệm trên link hiện tại</label>
  <label className="toggle-setting"><input type="checkbox" checked={allowUpload} disabled={busy||!enabled||!initial.available} onChange={e=>setAllowUpload(e.target.checked)}/> Cho khách gửi ảnh sau cưới (phải duyệt trước khi công khai)</label>
  {!initial.available&&<p className="help">Kho ảnh khách chưa được bật trên máy chủ. Bạn vẫn có thể tạo trang cảm ơn và sổ lời chúc.</p>}
  <div className="memory-actions"><button className="primary-button" disabled={busy||!changed||enabled&&!settings.eligible} onClick={save}>Lưu cài đặt kỷ niệm</button>{record.published&&<a className="outline-button" href={"/i/"+record.slug} target="_blank" rel="noreferrer">Xem link khách</a>}</div>
  {initial.available&&<><div className="section-heading"><h3>Ảnh khách gửi</h3><span className="status">{settings.photos.length}/{MEMORY_PHOTOS_PER_INVITE} ảnh · {pending} chờ duyệt</span></div>
  <p className="help">Giới hạn pilot: {MEMORY_PHOTOS_PER_INVITE} ảnh/thiệp, {MEMORY_PHOTOS_PER_OWNER} ảnh góp/tài khoản; chung giới hạn tải 20 lần/ngày/tài khoản. Chỉ lưu JPEG đã nén tối đa 300 KB. Không cam kết lưu trữ vĩnh viễn. Tải từng ảnh về để giữ riêng.</p>
  {!settings.photos.length&&<p className="empty-state">Chưa có ảnh được gửi. Bật nhận ảnh và gửi link thiệp cho người thân.</p>}
  <div className="memory-admin-grid">{settings.photos.map((p,i)=><article className="memory-admin-card" key={p.id}>
   {["pending","approved"].includes(p.state)&&<img src={memoryPhotoSrc(record.slug,p.id)} loading="lazy" width={p.width} height={p.height} alt={"Ảnh khách gửi "+(i+1)}/>}
   <strong>{p.state==="approved"?"Đã duyệt":p.state==="pending"?"Chờ duyệt":p.state==="deleting"?"Chờ xoá":"Đang lưu"}</strong><small>{Math.ceil(p.bytes/1024)} KB</small>
   {["pending","approved"].includes(p.state)&&<><button type="button" className="outline-button" disabled={busy} onClick={()=>moderate(p.id,p.state==="pending")}>{p.state==="pending"?"Duyệt công khai":"Ẩn ảnh"}</button><a href={memoryPhotoSrc(record.slug,p.id)+"?download=1"} className="outline-button" download>Tải JPEG</a></>}
   {p.state!=="uploading"&&<button type="button" className="reset" disabled={busy} onClick={()=>remove(p.id)}>Xoá ảnh</button>}
  </article>)}</div></>}
  {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
 </section>
}
