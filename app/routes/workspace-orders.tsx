import {useRef,useState} from "react";
import {Link,redirect,useLoaderData,useRevalidator} from "react-router";
import type {Route} from "./+types/workspace-orders";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {readViewer,productSettings} from "../server/access.server";
import {ownerOrders} from "../server/orders.server";
import {readPlan} from "../server/plans.server";
import {ORDER_CAP,type OrderPlan,type OrderRequest} from "../lib/orders";
import {estimatePlan,vnd,PLAN_CATALOG} from "../lib/plans";
import {post} from "../lib/client-api";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {OrderSummary} from "../components/OrderSummary";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner)return redirect("/studio");
 const viewer=await readViewer(env.DB!,owner);if(viewer.kind==="admin")return redirect("/admin/orders");
 if(viewer.kind!=="free"&&viewer.kind!=="paid")throw new Response("Không có quyền",{status:403});
 return {orders:await ownerOrders(env.DB!,owner),settings:await productSettings(env.DB!),choice:await readPlan(env.DB!,owner)};
}
export function meta(){return [{title:"Yêu cầu gói thử nghiệm | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function Orders(){
 const {orders,settings,choice}=useLoaderData<typeof loader>();
 const [plan,setPlan]=useState<OrderPlan>(choice.plan==="studio"?"studio":"couple"),[quantity,setQuantity]=useState(choice.quantity),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const intent=useRef<OrderRequest|null>(null),revalidator=useRevalidator();
 const pending=orders.find(o=>o.status==="pending"),estimate=estimatePlan({plan,quantity},settings),allowed=settings.acceptInterest&&!pending&&orders.length<ORDER_CAP;
 const working=busy||revalidator.state!=="idle";
 const reset=()=>{intent.current=null;setConfirmed(false);setNotice("");setError("")};
 async function requestOrder(e:React.FormEvent){
  e.preventDefault();if(!allowed||working||!confirmed)return;
  setBusy(true);setError("");setNotice("");
  const previous=intent.current;
  // Preserve id across an ambiguous retry of precisely the same intent.
  const payload=previous&&previous.plan===plan&&previous.quantity===quantity&&previous.settingsRevision===settings.revision?previous:{id:crypto.randomUUID(),plan,quantity,settingsRevision:settings.revision,confirmed:true as const};
  intent.current=payload;
  try{await post("/api/studio/order-request",payload);setConfirmed(false);intent.current=null;setNotice("Đã gửi yêu cầu mô phỏng. Bạn không phải thanh toán.");await revalidator.revalidate()}catch(e){setError(e instanceof Error?e.message:"Không gửi được yêu cầu.");await revalidator.revalidate()}finally{setBusy(false)}
 }
 async function cancel(id:string){if(working||!window.confirm("Hủy yêu cầu mô phỏng này?"))return;setBusy(true);setNotice("");setError("");try{await post("/api/studio/order-cancel",{id});setNotice("Đã hủy yêu cầu.");await revalidator.revalidate()}catch(e){setError(e instanceof Error?e.message:"Không hủy được yêu cầu.");await revalidator.revalidate()}finally{setBusy(false)}}
 return <WorkspaceFrame title="Yêu cầu gói thử nghiệm" subtitle="Mô phỏng quy trình đặt gói · Không phải đơn thanh toán">
 <section className="management-panel"><p className="label">PILOT · KHÔNG THU TIỀN</p><h2>Gửi yêu cầu để kiểm thử</h2><p>Đây là bước thử quy trình quản lý gói. Giá là dự toán, không phải báo giá. Quản trị duyệt yêu cầu không đồng nghĩa đã thanh toán, không tự nâng quyền và không làm phát sinh phí định kỳ.</p>
 {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
 {!allowed?<p className="help">{pending?"Bạn đang có một yêu cầu chờ duyệt. Có thể hủy yêu cầu đó trước khi gửi yêu cầu mới.":!settings.acceptInterest?"Đang tạm dừng nhận nhu cầu gói mới.":"Bạn đã đạt giới hạn 30 yêu cầu thử nghiệm."}</p>:<form onSubmit={requestOrder}>
 <div className="field-grid"><label>Gói dự kiến<select value={plan} disabled={working} onChange={e=>{reset();setPlan(e.target.value as OrderPlan)}}><option value="couple">Cặp đôi</option><option value="studio">Studio</option></select></label><label>{plan==="studio"?"Số thiệp dự kiến mỗi tháng":"Số thiệp dự kiến"}<select value={quantity} disabled={working} onChange={e=>{reset();setQuantity(Number(e.target.value))}}>{Array.from({length:20},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label></div>
 <p><b>{vnd(estimate.total)}</b> {estimate.period} · {estimate.packages} {plan==="studio"?"nhóm 5 thiệp":"thiệp"} · {PLAN_CATALOG[plan].name}</p>
 <label className="admin-check"><input type="checkbox" checked={confirmed} disabled={working} onChange={e=>setConfirmed(e.target.checked)}/> Tôi hiểu đây chỉ là yêu cầu mô phỏng, không thanh toán và không có quyền gói mới.</label>
 <button className="primary-button" disabled={!confirmed||working}>{working?"Đang gửi…":"Gửi yêu cầu thử nghiệm"}</button></form>}
 <p className="help">Tối đa một yêu cầu đang chờ và {ORDER_CAP} yêu cầu trong pilot.</p><Link className="outline-button" to="/studio/billing">Về gói & giới hạn</Link></section>
 <section className="management-panel billing-future"><h2>Lịch sử yêu cầu của bạn</h2>{orders.length===0?<p>Chưa có yêu cầu nào.</p>:<div className="admin-accounts">{orders.map(order=><article key={order.id} className="admin-account"><OrderSummary order={order}/>{order.status==="pending"&&<div><button className="outline-button" disabled={working} onClick={()=>void cancel(order.id)}>Hủy yêu cầu</button></div>}</article>)}</div>}</section></WorkspaceFrame>
}
