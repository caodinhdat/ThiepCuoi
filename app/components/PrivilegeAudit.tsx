import type {PrivilegeAuditRow} from "../server/access.server";
import {PLAN_CATALOG} from "../lib/plans";

const date=(value:number)=>value?new Date(value).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"}):"Không có";
export function PrivilegeAudit({audit}:{audit:{total:number;rows:Omit<PrivilegeAuditRow,"total">[]}}){
 return <section aria-label="Lịch sử cấp quyền"><h3>Lịch sử cấp quyền thử nghiệm</h3>
  <p>Hiển thị tối đa 25 thay đổi gần nhất. Chỉ ghi thao tác cấp, đổi hoặc thu hồi quyền gói trong ứng dụng; không ghi nội dung thiệp hoặc phiên đăng nhập. Không phải lịch sử thanh toán.</p>
  <p>Đã ghi: {audit.total}/2.000 sự kiện.</p>
  {audit.total>=1800&&<p role="alert" className="form-error">Gần đầy nhật ký. Cần quản trị viên vận hành sao lưu và xử lý trước khi cấp thêm quyền. Không tự xóa lịch sử.</p>}
  {!audit.rows.length?<p className="help">Chưa có thay đổi nào được ghi nhận.</p>:<ul className="audit-list">{audit.rows.map(r=><li className="family-card" key={r.targetId+":"+r.revision}>
   <strong>{PLAN_CATALOG[r.oldPlan].name} → {PLAN_CATALOG[r.newPlan].name}</strong>
   <p>Admin {r.actorId.slice(0,8)} · Tài khoản {r.targetId.slice(0,8)} · Lần sửa #{r.revision}</p>
   <small>Hạn cũ: {date(r.oldUntil)} · Hạn mới: {date(r.newUntil)}</small><br/><small>Thay đổi lúc {date(r.changedAt)}</small>
  </li>)}</ul>}
 </section>
}
