import type {AdminDeletionRequest} from "../lib/owner-data";
export function AdminDeletionRequests({requests}:{requests:AdminDeletionRequest[]}){
 return <section className="management-panel" aria-label="Yêu cầu xóa tài khoản đang chờ"><h3>Yêu cầu xóa tài khoản ({requests.length})</h3><p>Chỉ ghi nhận và xem hàng chờ. Xác minh chính chủ, phiên bản yêu cầu, sao lưu, dữ liệu D1 và R2 trước quy trình vận hành. Không tự khóa hoặc xóa tài khoản tại đây.</p>
 {!requests.length?<p className="help">Không có yêu cầu đang chờ.</p>:<div className="admin-accounts">{requests.map(r=><article className="admin-account" key={r.ownerId}><div><span className="status">Chờ xác minh</span><p>Mã tài khoản: <code style={{overflowWrap:"anywhere"}}>{r.ownerId}</code></p><p>Phiên bản {r.revision} · Gửi lúc {new Date(r.requestedAt).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</p></div></article>)}</div>}
 </section>
}
