import {Link,redirect,useLoaderData,useRevalidator} from "react-router";
import type {Route} from "./+types/admin-operations";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {readViewer} from "../server/access.server";
import {operationCounts} from "../server/operations.server";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))throw new Response("Chưa cấu hình máy chủ",{status:404});
 const actor=await sessionOwner(request,env);if(!actor)return redirect("/studio");
 if((await readViewer(env.DB!,actor)).kind!=="admin")throw new Response("Không có quyền",{status:403});
 const now=Date.now(),counts=await operationCounts(env.DB!,actor,now);
 if(!counts)throw new Response("Không có quyền",{status:403});
 return {counts,now,media:env.MEDIA_ENABLED==="1"&&!!env.PHOTOS&&!!env.MEDIA_LIMIT&&!!env.MEDIA_READ_LIMIT,
  google:env.GOOGLE_OAUTH_ENABLED==="1"&&!!env.GOOGLE_CLIENT_ID&&!!env.GOOGLE_CLIENT_SECRET&&!!env.GOOGLE_TEST_EMAILS,turnstile:!!env.TURNSTILE_SITEKEY&&!!env.TURNSTILE_SECRET,
  local:env.LOCAL_PILOT==="1"};
}
export function meta(){return [{title:"Vận hành & hạn mức | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
const nf=new Intl.NumberFormat("vi-VN");
function Quota({name,value,max,detail}:{name:string;value:number;max:number;detail:string}){
 const pct=Math.round(value/max*100),warning=pct>=80;
 return <article className="management-panel ops-quota"><p className="label">{name}</p><h3>{nf.format(value)} / {nf.format(max)}</h3><progress aria-label={name} max={max} value={Math.min(value,max)}/><p className={warning?"form-error":"help"}>{warning?"Cần kiểm tra":pct>=50?"Theo dõi sát":"Trong ngưỡng pilot"} · {detail}</p></article>;
}
export default function AdminOperations(){
 const {counts:c,now,media,google,turnstile,local}=useLoaderData<typeof loader>(),refresh=useRevalidator();
 const overflow=c.creators>20||c.invitations>400||c.photos>1200||c.dailyOwnerRows>20;
 return <WorkspaceFrame title="Vận hành & hạn mức" subtitle="Tổng hợp dữ liệu pilot; không xem danh tính hoặc thông tin thiệp khách hàng.">
 <section className="management-panel"><div className="ops-header"><div><p className="label">TRẠNG THÁI HỆ THỐNG</p><h2>{local?"Môi trường thử nghiệm local":"Môi trường pilot"}</h2><p className="help">Lần xem: {new Date(now).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</p></div><button className="outline-button" disabled={refresh.state!=="idle"} onClick={()=>void refresh.revalidate()}>{refresh.state==="idle"?"Cập nhật số liệu":"Đang cập nhật…"}</button></div><dl className="settings-list"><div><dt>D1 và giới hạn request trong app</dt><dd>Đã kết nối</dd></div><div><dt>Google OAuth (kiểm tra cấu hình)</dt><dd>{google?"Có cấu hình":"Chưa bật"}</dd></div><div><dt>Turnstile (kiểm tra cấu hình)</dt><dd>{turnstile?"Có cấu hình":local?"Local mô phỏng":"Chưa bật"}</dd></div><div><dt>R2</dt><dd>{media?"Đã bật binding":"Đang tắt"}</dd></div><div><dt>Cloudflare Access/WAF</dt><dd>Cần operator kiểm tra riêng</dd></div></dl><p className="help">Có biến cấu hình không đồng nghĩa tích hợp Google, Turnstile, R2 hay bảo vệ Cloudflare đã được kiểm chứng.</p></section>
 {overflow&&<p className="form-error" role="alert">Có dữ liệu vượt mức pilot; các số liệu bị giới hạn. Kiểm tra trực tiếp database trước khi tiếp tục.</p>}
 <div className="ops-grid"><Quota name="Tài khoản" value={c.creators} max={20} detail={nf.format(c.enabled)+" đang hoạt động"}/><Quota name="Thiệp lưu" value={c.invitations} max={400} detail={nf.format(c.published)+" đang xuất bản; tối đa 20/tài khoản"}/><Quota name="Lượt tải ảnh hôm nay" value={c.todayUploads} max={300} detail="Tổng lượt thử tải, ngày UTC (reset 07:00 VN)"/><Quota name="Ảnh lưu / đang giữ chỗ" value={c.photos} max={1200} detail="Giới hạn tổng số bản ghi pilot"/></div>
 <section className="management-panel"><h2>Dữ liệu & xử lý sự cố</h2><dl className="settings-list"><div><dt>Tổng phản hồi RSVP</dt><dd>{nf.format(c.responses)}</dd></div><div><dt>Dung lượng theo metadata D1 (ước tính, không phải billing R2)</dt><dd>{(c.photoBytes/1024/1024).toFixed(2)} MiB</dd></div><div><dt>Ảnh đang xử lý hoặc xóa dở</dt><dd>{nf.format(c.pendingMedia)}</dd></div></dl><p>Ảnh chờ xử lý có thể do upload đang chạy hoặc lỗi cần đối soát. Không xóa thủ công object chỉ dựa vào thống kê.</p></section>
 <section className="management-panel"><h2>Quota và bảo vệ ở Cloudflare</h2><p>Workers requests, CPU, D1 reads/writes, R2 billable usage và Security Events không thể đọc từ binding ứng dụng. Trang này không thay dashboard Cloudflare và không phải cảnh báo tự động.</p><ol><li>Đối chiếu usage toàn tài khoản; kiểm tra ngưỡng nội bộ 50% và 80%.</li><li>Nếu tăng bất thường: xem Security Events, giữ rate-limit trước Worker và cân nhắc đóng route.</li><li>Không bật tài nguyên trả phí hoặc mở production chỉ vì số liệu local dưới ngưỡng.</li></ol><p><a className="outline-button" href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Mở Cloudflare Dashboard</a> <Link className="outline-button" to="/admin/config">Về cấu hình</Link></p></section>
 </WorkspaceFrame>;
}
