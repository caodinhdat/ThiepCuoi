import {useState} from "react";
import {post} from "../lib/client-api";
import {copyShareText} from "../lib/invitation-share";
import {defaultMealAssumptions,mealSummary,mealScenarios,type MealStats,type MealAssumptions} from "../lib/meal-plan";

const names={low:"Ít khách",base:"Dự kiến",high:"Nhiều khách"};
export function MealPlanner({slug}:{slug:string}){
 const [stats,setStats]=useState<MealStats|null>(null),[at,setAt]=useState(""),[settings,setSettings]=useState({...defaultMealAssumptions}),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[fallback,setFallback]=useState(false);
 const update=(key:keyof MealAssumptions,value:string)=>{setSettings(prev=>({...prev,[key]:value===""?-1:Number(value)}));setFallback(false);setNotice("")};
 async function load(){if(busy)return;setBusy(true);setError("");setNotice("");setFallback(false);try{
  const r=await post<{stats:MealStats}>("/api/studio/"+slug+"/meal-plan",{});setStats(r.stats);setAt(new Date().toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}));
 }catch(e){setStats(null);setError(e instanceof Error?e.message:"Không tải được thống kê.")}finally{setBusy(false)}}
 const scenarios=stats?mealScenarios(stats,settings):null,summary=stats?mealSummary(stats,settings):"";
 function save(){const url=URL.createObjectURL(new Blob(["\ufeff"+summary],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="du-tru-mam-co.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice("Đã chuẩn bị tệp tổng hợp để in hoặc gửi nhà hàng.")}
 return <section className="management-panel meal-plan"><div className="section-heading"><div><p className="label">DỰ TRÙ BÀN TIỆC</p><h2>Trợ lý chốt mâm cỗ</h2></div><button className="outline-button" onClick={()=>void load()} disabled={busy}>{stats?"Làm mới số liệu":"Tính số mâm"}</button></div>
 <p>Dùng phản hồi thật (online và đã xác nhận trực tiếp) để lên số mâm cho thiệp này. Không tự động đặt cỗ; bạn điều chỉnh giả định theo tình hình hai gia đình.</p>
 {stats&&<><p className="help">Số liệu lúc {at} (giờ Việt Nam). Làm mới sau khi thêm khách hoặc sửa phản hồi.</p>
 <div className="meal-metrics"><div><strong>{stats.headcount}</strong><span>người đã xác nhận</span><small>{stats.yes} lượt đồng ý · {stats.phone} phản hồi trực tiếp (cả có và không)</small></div><div><strong>{stats.unanswered}</strong><span>đã mời, chưa phản hồi</span></div><div><strong>{stats.no}</strong><span>lượt từ chối</span></div><div><strong>{stats.notInvited}</strong><span>chưa mời, chưa tính</span></div></div>
 <p>{stats.knownAdults} người lớn · {stats.knownChildren} trẻ em · {stats.unknownAges} người chưa phân độ tuổi. Mỗi người vẫn tính một ghế.</p>
 {stats.unmatchedYes>0&&<p className="editor-example-warning">{stats.unmatchedYes} lượt đồng ý chưa gắn với khách trong danh sách (link chung hoặc khách đã xoá). Kiểm tra khả năng trùng trước khi chốt, không tự ghép theo tên.</p>}
 <div className="meal-settings">{([["seats","Số ghế mỗi mâm",1,20],["buffer","Mâm dự phòng",0,30],["price","Giá mỗi mâm (đ)",0,10000000],["partySize","Người/khách chưa trả lời",1,5],["low","Tỷ lệ đến ít (%)",0,100],["base","Tỷ lệ đến dự kiến (%)",0,100],["high","Tỷ lệ đến nhiều (%)",0,100]] as const).map(([key,label,min,max])=><label key={key}>{label}<input type="number" inputMode="numeric" min={min} max={max} step="1" value={settings[key]===-1?"":settings[key]} onChange={e=>update(key,e.target.value)}/></label>)}</div>
 <p className="help">Tỷ lệ chỉ áp dụng cho nhóm đã mời chưa phản hồi; làm tròn lên. Số mâm = làm tròn lên (số người ÷ số ghế) + mâm dự phòng. Không phải dự đoán của hệ thống.</p>
 {scenarios?<><div className="meal-scenarios">{scenarios.map(s=><article key={s.key} className={s.key==="base"?"meal-scenario preferred":"meal-scenario"}><h3>{names[s.key]} · {s.percent}%</h3><strong>{s.tables} mâm</strong><span>{s.people} người (thêm {s.extra} dự kiến)</span><small>{settings.price>0?s.cost.toLocaleString("vi-VN")+" đ":"Chưa nhập đơn giá"}</small></article>)}</div>
 <div className="action-row"><button className="primary-button" onClick={async()=>{const ok=await copyShareText(summary);setFallback(!ok);setNotice(ok?"Đã sao chép tổng hợp (không kèm danh sách tên).":"Chọn nội dung dưới để sao chép thủ công.")}}>Sao chép tổng hợp</button><button className="outline-button" onClick={save}>Tải bản in (.txt)</button></div>{fallback&&<label>Tổng hợp để sao chép<textarea readOnly value={summary} rows={8} onFocus={e=>e.target.select()}/></label>}</>:<p role="alert" className="form-error">Kiểm tra các ô số nguyên, tỷ lệ ít ≤ dự kiến ≤ nhiều và giới hạn ghi bên ô.</p>}
 <p className="help">Bản tổng hợp chỉ có số lượng và giả định, không có tên khách, lời chúc, địa chỉ hay link thiệp cá nhân.</p></>}
 {notice&&<p role="status">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}</section>
}
