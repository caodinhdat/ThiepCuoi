import {useState} from "react";
import {Link,useNavigate} from "react-router";
import {PLAN_CATALOG,PLAN_IDS,estimatePlan,vnd,emptyPlan,type SavedPlan,type PlanId,type PlanChoice} from "../lib/plans";
import {defaultSettings,type ProductSettings} from "../lib/access";
import {post} from "../lib/client-api";

export function PlanChooser({initial=emptyPlan(),suggested,settings=defaultSettings,owner=false,isDemo=false}:{initial?:SavedPlan;suggested?:PlanChoice;settings?:ProductSettings;owner?:boolean;isDemo?:boolean}){
 const navigate=useNavigate();
 const [saved,setSaved]=useState(initial),[plan,setPlan]=useState<PlanId>(suggested?.plan??initial.plan),[quantity,setQuantity]=useState(suggested?.quantity??initial.quantity),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const choice={plan,quantity},estimate=estimatePlan(choice,settings),changed=plan!==saved.plan||quantity!==saved.quantity;
 function choose(id:PlanId){setPlan(id);setQuantity(1);setNotice("");setError("")}
 async function save(){
  if(busy||!changed||!settings.acceptInterest)return;
  setBusy(true);setError("");setNotice("");
  try{
   // Static review is explicitly simulated, never sends an order or pretends to have persisted server-side.
   const next=isDemo?{...choice,revision:saved.revision+1,updatedAt:Date.now()}:(await post<{choice:SavedPlan}>("/api/studio/plan-save",{...choice,revision:saved.revision})).choice;
   setSaved(next);if(suggested&&!isDemo)void navigate("/studio/billing",{replace:true});setNotice(isDemo?"Đã ghi nhận trong phiên demo. Không có đơn hàng.":"Đã lưu nhu cầu riêng tư. Không có đơn hàng hoặc khoản thu.");
  }catch(e){setError(e instanceof Error?e.message:"Không lưu được lựa chọn.")}
  finally{setBusy(false)}
 }
 return <section className="plan-section" aria-label="So sánh và dự toán gói">
  <div className="plan-disclaimer"><strong>Đang nghiên cứu giá</strong><span>Các mức dưới đây là giả thuyết để thử UX, không phải giá bán, ưu đãi hoặc cam kết tính năng. Chưa mở thanh toán.</span></div>
  <fieldset className="plan-cards" disabled={busy}><legend>Chọn nhu cầu của bạn</legend>{PLAN_IDS.map(id=>{const p=PLAN_CATALOG[id];return <label className={"plan-card "+(plan===id?"selected":"")} key={id}>
   <input type="radio" name="plan-choice" aria-label={p.name} checked={plan===id} onChange={()=>choose(id)}/><span className="plan-eyebrow">{id==="free"?"KHÁM PHÁ":id==="couple"?"CHO CẶP ĐÔI":"CHO NHÀ IN / STUDIO"}</span>
   <strong className="plan-name">{p.name}</strong><span className="plan-price">{vnd(id==="couple"?settings.couplePrice:id==="studio"?settings.studioPrice:p.price)}</span><small>{p.unit}</small><span>{p.description}</span>
   <ul>{p.features.map(f=><li key={f}>{f}</li>)}</ul>
  </label>})}</fieldset>
  <div className="plan-estimator management-panel"><div><p className="label">DỰ TOÁN THAM KHẢO</p><h2>{PLAN_CATALOG[plan].name}</h2>
  {plan!=="free"&&<label>{plan==="studio"?"Số thiệp dự kiến mỗi tháng":"Số thiệp dự kiến"}<select disabled={busy} value={quantity} onChange={e=>{setQuantity(Number(e.target.value));setNotice("");setError("")}}>{Array.from({length:20},(_,i)=><option key={i+1} value={i+1}>{i+1} thiệp</option>)}</select></label>}
  <p>{plan==="studio"?estimate.packages+" nhóm × 5 thiệp (giả định)":plan==="couple"?quantity+" thiệp · không tính phí định kỳ":"Trải nghiệm mẫu và trình chỉnh thử, không mất phí."}</p></div>
  <div><p className="plan-total" aria-live="polite">{vnd(estimate.total)} <small>{estimate.period}</small></p>
  {owner?<button className="primary-button" disabled={busy||!changed||!settings.acceptInterest} onClick={()=>void save()}>{busy?"Đang lưu…":"Lưu nhu cầu"}</button>:plan==="free"?<Link className="primary-button" to="/templates">Tạo thiệp thử</Link>:<Link className="primary-button" to={"/studio/billing?plan="+plan+"&quantity="+quantity}>Vào không gian quản lý</Link>}
  {owner&&!settings.acceptInterest&&<p className="help">Đang tạm dừng lưu nhu cầu gói.</p>}{owner&&<p className="help">{saved.updatedAt?"Lựa chọn đã lưu: "+PLAN_CATALOG[saved.plan].name+" · "+saved.quantity+" thiệp.":"Chưa lưu nhu cầu."} Không thay đổi quyền hiện tại.</p>}
  {!owner&&plan!=="free"&&<p className="help">Có thể lưu nhu cầu sau khi đăng nhập pilot. Không cần nhập thông tin thanh toán.</p>}
  {notice&&<p className="form-notice" role="status">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}</div></div>
 </section>
}
