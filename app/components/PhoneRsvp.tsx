import {useState} from "react";
import type {PlannedGuest} from "../lib/lifecycle";
export type PhoneRsvpValues={attendance:"yes"|"no";guests:number;children:number|null;confirmed:true};
export function PhoneRsvp({guest,busy,onCancel,onSave}:{guest:PlannedGuest;busy:boolean;onCancel:()=>void;onSave:(value:PhoneRsvpValues)=>void}){
 const [attendance,setAttendance]=useState<"yes"|"no">("yes"),[guests,setGuests]=useState(1),[children,setChildren]=useState<number|null>(null),[confirmed,setConfirmed]=useState(false);
 return <div className="phone-rsvp"><p><strong>Ghi nhận trực tiếp · {guest.name}</strong></p><p className="help">Chỉ ghi khi người này đã trả lời qua điện thoại hoặc trực tiếp. Khi thiệp cá nhân được xuất bản và bật RSVP, khách sẽ thấy đã phản hồi. Nếu cần sửa, dùng mục hiệu chỉnh RSVP.</p>
 <label>Tham dự<select value={attendance} onChange={e=>setAttendance(e.target.value as "yes"|"no")}><option value="yes">Có tham dự</option><option value="no">Không tham dự</option></select></label>
 {attendance==="yes"&&<><label>Số người<select aria-label="Số người" value={guests} onChange={e=>{const n=Number(e.target.value);setGuests(n);setChildren(c=>c!==null&&c>n?null:c)}}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} người</option>)}</select></label><label>Trong đó, số trẻ em<select aria-label="Trong đó, số trẻ em" value={children??""} onChange={e=>setChildren(e.target.value===""?null:Number(e.target.value))}><option value="">Chưa rõ / bỏ qua</option>{Array.from({length:guests+1},(_,n)=><option key={n} value={n}>{n} trẻ em</option>)}</select></label></>}
 <label className="guest-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Tôi đã nhận xác nhận của khách</label>
 <div className="action-row"><button type="button" className="primary-button" disabled={busy||!confirmed} onClick={()=>onSave({attendance,guests:attendance==="yes"?guests:0,children:attendance==="yes"?children:0,confirmed:true})}>Lưu xác nhận trực tiếp</button><button type="button" className="outline-button" disabled={busy} onClick={onCancel}>Huỷ</button></div></div>
}
