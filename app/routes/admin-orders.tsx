import {useState} from "react";
import {Link,redirect,useLoaderData,useRevalidator} from "react-router";
import type {Route} from "./+types/admin-orders";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {readViewer} from "../server/access.server";
import {adminOrders} from "../server/orders.server";
import {type AdminPilotOrder} from "../lib/orders";
import {post} from "../lib/client-api";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {OrderSummary} from "../components/OrderSummary";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))throw new Response("Không khả dụng",{status:404});
 const id=await sessionOwner(request,env);if(!id)return redirect("/studio");
 if((await readViewer(env.DB!,id)).kind!=="admin")throw new Response("Không có quyền",{status:403});
 const params=new URL(request.url).searchParams,filter=params.get("filter")==="all"?"all":"pending",rawPage=Number(params.get("page")??1),page=Number.isSafeInteger(rawPage)&&rawPage>=1&&rawPage<=30?rawPage:1;
 return {...await adminOrders(env.DB!,id,filter==="pending",page),filter,page};
}
export function meta(){return [{title:"Quản trị yêu cầu thử nghiệm | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
function AdminOrderRow({order,onSaved,busy}:{order:AdminPilotOrder;onSaved:()=>Promise<void>;busy:boolean}){
 const [working,setWorking]=useState(false),[confirmed,setConfirmed]=useState(false),[error,setError]=useState("");
 async function resolve(status:"approved"|"rejected"){
  if(working||busy||!confirmed)return;
  setWorking(true);setError("");
  try{await post("/api/admin/order-resolve",{id:order.id,ownerId:order.ownerId,status,confirmed:true});setConfirmed(false);await onSaved()}catch(e){setError(e instanceof Error?e.message:"Không lưu được kết quả.");await onSaved()}finally{setWorking(false)}
 }
 return <article className="admin-account"><div><OrderSummary order={order}/><p>Tài khoản ID {order.ownerId.slice(0,8)}{order.resolvedBy&&<> · Xử lý bởi ID {order.resolvedBy.slice(0,8)}</>}</p></div>
 {order.status==="pending"&&<div><label className="admin-check"><input type="checkbox" checked={confirmed} disabled={working||busy} onChange={e=>setConfirmed(e.target.checked)}/> Chỉ ghi nhận kết quả thử nghiệm, không xác nhận giao dịch.</label><div className="section-heading"><button className="primary-button" disabled={!confirmed||working||busy} onClick={()=>void resolve("approved")}>Duyệt mô phỏng</button><button className="outline-button" disabled={!confirmed||working||busy} onClick={()=>void resolve("rejected")}>Không duyệt</button></div>{error&&<p className="form-error" role="alert">{error}</p>}</div>}</article>
}
export default function AdminOrders(){
 const {orders,filter,page,hasNext}=useLoaderData<typeof loader>(),revalidator=useRevalidator();
 const [notice,setNotice]=useState("");
 return <WorkspaceFrame title="Quản trị yêu cầu thử nghiệm" subtitle="Chỉ quản trị hệ thống · Không kiểm tra tiền">
 <section className="management-panel"><p className="label">THỬ NGHIỆM</p><h2>Yêu cầu nâng cấp gói</h2><p>Duyệt hoặc từ chối yêu cầu đã chụp dự toán. Kết quả là trạng thái mô phỏng, không phải chứng từ hay giao dịch đã thanh toán. Cấp quyền thử nghiệm 30/90 ngày tại màn tài khoản và quyền nếu cần, không tự tăng giới hạn.</p><Link className="outline-button" to="/admin/config">Về cấu hình và cấp quyền gói</Link>
 <nav className="filter-chips" aria-label="Lọc yêu cầu"><Link aria-current={filter==="pending"?"page":undefined} className="outline-button" to="/admin/orders">Chờ duyệt</Link><Link aria-current={filter==="all"?"page":undefined} className="outline-button" to="/admin/orders?filter=all">Tất cả yêu cầu</Link></nav>
 {notice&&<p className="form-notice" role="status">{notice}</p>}
 {!orders.length?<p className="empty-state">Không có yêu cầu trong trang này.</p>:<div className="admin-accounts">{orders.map(order=><AdminOrderRow key={order.ownerId+":"+order.id+":"+order.status} order={order} busy={revalidator.state!=="idle"} onSaved={async()=>{setNotice("Đã tải kết quả thử nghiệm mới nhất.");await revalidator.revalidate()}}/>)}</div>}
 <nav className="filter-chips" aria-label="Phân trang">{page>1&&<Link className="outline-button" to={"/admin/orders?filter="+filter+"&page="+(page-1)}>Trang trước</Link>}<span>Trang {page}</span>{hasNext&&page<30&&<Link className="outline-button" to={"/admin/orders?filter="+filter+"&page="+(page+1)}>Trang tiếp</Link>}</nav></section></WorkspaceFrame>
}
