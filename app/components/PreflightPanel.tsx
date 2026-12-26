import {useState} from "react";
import type {InvitationDraft} from "../lib/lifecycle";
import {preflightIssues} from "../lib/preflight";
import {shareCard} from "../lib/share-card";
export function ShareCardPreview({draft,caption="Mô phỏng thẻ chia sẻ",published=false}:{draft:InvitationDraft;caption?:string;published?:boolean}){
 const card=shareCard(draft.wedding,draft.template);
 return <div className="share-card-preview"><p className="label">{caption}</p><div className="share-card-shell"><img src={card.image} width={1200} height={630} alt="Ảnh minh hoạ mẫu thiệp" loading="lazy"/><div><strong>{card.title}</strong><p>{card.description}</p><small>{published?"Ảnh chia sẻ công khai của bản đã xuất bản":"Bản xem trước, chưa công khai"}</small></div></div><p className="help">Ảnh minh hoạ an toàn, không kèm tên khách hay thông tin riêng. Zalo có thể cắt ảnh hoặc giữ bản xem trước cũ.</p></div>;
}
export function PreflightPanel({draft,onReview}:{draft:InvitationDraft;onReview?:()=>void}){
 const issues=preflightIssues(draft),errors=issues.filter(i=>i.level==="error"),warnings=issues.filter(i=>i.level==="warning");
 const [expanded,setExpanded]=useState(false);
 return <section className="preflight-panel" aria-label="Hỷ Check"><div className="preflight-head"><div><p className="label">HỶ CHECK</p><h3>Kiểm tra trước khi gửi</h3></div><span className={errors.length?"preflight-badge error":warnings.length?"preflight-badge warn":"preflight-badge ok"}>{errors.length?errors.length+" lỗi":warnings.length?warnings.length+" lưu ý":"Sẵn sàng kiểm tra"}</span></div>
 <p>{errors.length?"Cần sửa nội dung còn thiếu trước khi lưu.":warnings.length?"Có nội dung nên xác nhận lại. Bạn vẫn có thể tiếp tục nếu đã kiểm tra.":"Không phát hiện lỗi nội dung theo quy tắc hiện tại."}</p>
 {issues.length>0&&<><button type="button" className="outline-button preflight-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?"Thu gọn lưu ý":"Xem "+issues.length+" mục cần kiểm tra"}</button>{expanded&&<ul className="preflight-list">{issues.map((i,index)=><li key={i.field+index}><span className={i.level==="error"?"preflight-dot error":"preflight-dot"} aria-hidden="true"/><div><strong>{i.level==="error"?"Cần sửa":"Nên kiểm tra"}</strong><p>{i.message}</p></div></li>)}</ul>}</>}
 <details className="publish-checklist"><summary>Kiểm tra thủ công trước khi gửi</summary><ul><li>Đối chiếu ngày dương và ngày âm (nếu ghi thêm), tên và cách xưng hô với gia đình.</li><li>Mở thiệp thử bằng điện thoại chưa đăng nhập, kiểm tra đường đi và nhạc.</li><li>Kiểm tra thẻ xem trước trong Zalo; không gửi RSVP thử vào dữ liệu thật.</li></ul></details>
 {onReview&&<button className="outline-button" onClick={onReview}>Xem lại bản nháp</button>}
 </section>;
}
