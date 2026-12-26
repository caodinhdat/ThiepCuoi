import {PLAN_CATALOG,vnd} from "../lib/plans";
import {orderStatusLabel,type PilotOrder} from "../lib/orders";
const date=(v:number)=>new Date(v).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Ho_Chi_Minh"});
export function OrderSummary({order}: {order:PilotOrder}){
 return <div><span className={"status "+(order.status==="approved"?"published":"")}>{orderStatusLabel[order.status]}</span><h3>{PLAN_CATALOG[order.plan].name} · {order.quantity} thiệp dự kiến</h3><p>Mã yêu cầu <b>{order.id.slice(0,8)}</b> · {date(order.createdAt)}</p><dl className="settings-list"><div><dt>Giá tại thời điểm gửi</dt><dd>{vnd(order.unitPrice)} {PLAN_CATALOG[order.plan].unit}</dd></div><div><dt>Số {order.plan==="studio"?"nhóm 5 thiệp":"thiệp"}</dt><dd>{order.packages}</dd></div><div><dt>Dự toán {order.plan==="studio"?"mỗi tháng":"một lần"}</dt><dd>{vnd(order.total)}</dd></div>{order.resolvedAt!==null&&<div><dt>Đã xử lý lúc</dt><dd>{date(order.resolvedAt)}</dd></div>}</dl><p className="help">Không có giao dịch, hoá đơn, thu phí hoặc tự động cấp quyền.</p></div>
}
