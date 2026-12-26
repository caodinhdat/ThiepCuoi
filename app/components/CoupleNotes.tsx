import {blankCoupleNotes,maxCoupleNote,type CoupleNotes} from "../lib/couple-notes";
import type {Wedding} from "../lib/wedding";
import "./couple-notes.css";
export function CoupleNotesEditor({notes,onChange,invalidField}:{notes?:CoupleNotes;onChange:(notes:CoupleNotes)=>void;invalidField:(name:string)=>boolean}){
 const values=notes??blankCoupleNotes();
 return <fieldset className="couple-notes-editor"><legend>Lời nhắn của hai bạn · tuỳ chọn</legend><p className="editor-hint">Viết lời giới thiệu hoặc lời tâm sự của từng người và lời cảm ơn dành cho khách. Để trống phần nào không muốn hiển thị. Khi xuất bản, nội dung này sẽ công khai với người có link.</p>{([["groom","Lời nhắn của chú rể"],["bride","Lời nhắn của cô dâu"],["thanks","Lời cảm ơn cuối thiệp"]] as const).map(([key,label])=><label key={key}>{label}<textarea id={"field-couple-"+key} aria-invalid={invalidField("couple-"+key)} rows={3} maxLength={maxCoupleNote} value={values[key]} onChange={e=>onChange({...values,[key]:e.target.value})} placeholder="Viết bằng lời của chính bạn…"/></label>)}</fieldset>;
}
export function CoupleNotesSection({wedding}:{wedding:Wedding}){
 const n=wedding.details?.coupleNotes;if(!n?.groom.trim()&&!n?.bride.trim())return null;
 return <section className="invite-section couple-notes-section"><p className="invite-overline">HAI NGƯỜI · MỘT TÌNH YÊU</p><h2>Đôi lời từ chúng mình</h2><div className="couple-note-grid">
 {n.groom.trim()&&<div className="couple-note-card"><span className="couple-note-initial" aria-hidden="true">{wedding.groom.trim().charAt(0)}</span><p className="couple-note-label">Chú rể</p><h3>{wedding.groom}</h3><p className="couple-note-quote">{n.groom}</p></div>}
 {n.bride.trim()&&<div className="couple-note-card"><span className="couple-note-initial" aria-hidden="true">{wedding.bride.trim().charAt(0)}</span><p className="couple-note-label">Cô dâu</p><h3>{wedding.bride}</h3><p className="couple-note-quote">{n.bride}</p></div>}
 </div></section>;
}
