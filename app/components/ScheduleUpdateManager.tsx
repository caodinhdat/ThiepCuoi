import {useState} from "react";
import {type InvitationDraft,type PlannedGuest} from "../lib/lifecycle";
import {weddingSchedule,scheduleDifference,scheduleUpdateMessage,visiblePreviousSchedule,type ScheduleChange} from "../lib/meal-plan";
import {copyShareText,invitationUrl} from "../lib/invitation-share";
import {post} from "../lib/client-api";

export function ScheduleUpdateManager({slug,publishedDraft,draft,change}:{slug:string;publishedDraft:InvitationDraft;draft:InvitationDraft;change:ScheduleChange|null}){
 const [guests,setGuests]=useState<PlannedGuest[]|null>(null),[busy,setBusy]=useState(false),[query,setQuery]=useState(""),[notice,setNotice]=useState(""),[error,setError]=useState(""),[copy,setCopy]=useState("");
 const published=weddingSchedule(publishedDraft.wedding),pending=scheduleDifference(published,weddingSchedule(draft.wedding)),before=change?visiblePreviousSchedule(change.before,published):null,differences=before?scheduleDifference(before,published):[];
 async function load(){if(busy)return;setBusy(true);setError("");try{const r=await post<{guests:PlannedGuest[]}>("/api/studio/"+slug+"/guest-list",{});setGuests(r.guests)}catch(e){setGuests(null);setError(e instanceof Error?e.message:"Không tải được danh sách.")}finally{setBusy(false)}}
 async function copyMessage(guest?:PlannedGuest){if(!before)return;setCopy("");setError("");try{const text=scheduleUpdateMessage(before,published,invitationUrl(location.href,slug,guest?.id),guest?.name);if(!text)return;const ok=await copyShareText(text);setCopy(ok?"":text);setNotice(ok?"Đã sao chép thông báo. Bạn tự gửi qua Zalo hoặc tin nhắn.":"Chọn nội dung dưới đây để sao chép thủ công.")}catch{setError("Không tạo được nội dung cập nhật.")}}
 const impacted=guests?.filter(g=>g.invited||!!g.attendance)??[];
 return <section className="management-panel schedule-update"><p className="label">SAU KHI ĐÃ GỬI THIỆP</p><h2>Cập nhật ngày giờ & địa điểm</h2>
 {pending.length>0&&<p className="editor-example-warning">Bản nháp có {pending.length} mục lịch thay đổi. Khách vẫn xem lịch cũ cho đến khi bạn xuất bản bản cập nhật.</p>}
 {!differences.length?<p>Chưa ghi nhận thay đổi lịch sau lần xuất bản. Nếu cập nhật ngày giờ hoặc nơi tổ chức, link giữ nguyên và khách sẽ thấy thông báo.</p>:<>
 <p className="help">Thay đổi gần nhất trên thiệp đã xuất bản. Hãy rà soát khách đã nhận lịch cũ; hệ thống không tự gửi thông báo, không xác định đã đọc và không lưu lịch sử mọi phiên bản.</p>
 <dl className="schedule-diffs">{differences.map(d=><div key={d.label}><dt>{d.label}</dt><dd><span>Trước: {d.before}</span><strong>Mới: {d.after}</strong></dd></div>)}</dl>
 <button className="primary-button" onClick={()=>void copyMessage()}>Sao chép thông báo chung</button><button className="outline-button" disabled={busy} onClick={()=>void load()}>{guests?"Làm mới khách cần rà soát":"Xem khách cần rà soát"}</button>
 {guests&&<><p>{impacted.length} khách đã được đánh dấu mời hoặc đã có phản hồi. Có thể còn khách dùng link chung ngoài danh sách; bạn cần nhắc riêng.</p><label>Tìm khách<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên hoặc nhóm"/></label><ul className="schedule-recipients">{impacted.filter(g=>(g.name+" "+g.group).toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi"))).map(g=><li key={g.id}><div><strong>{g.name}</strong><small>{g.group||"Chưa phân nhóm"}</small></div><button className="outline-button" onClick={()=>void copyMessage(g)}>Sao chép lời nhắc</button></li>)}</ul></>}
 {copy&&<label>Nội dung để sao chép thủ công<textarea readOnly value={copy} rows={6} onFocus={e=>e.target.select()}/></label>}
 </>}{notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}</section>
}
