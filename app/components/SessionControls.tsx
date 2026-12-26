import {useState} from "react";
import {post} from "../lib/client-api";

export function SessionControls(){
 const [confirm,setConfirm]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState("");
 async function signOut(all:boolean){
  if(pending)return;
  setPending(true);setError("");
  try{
   await post(all?"/api/auth/logout-all":"/api/auth/logout",all?{confirmed:true}:{});
   window.location.replace("/studio");
  }catch(e){setError(e instanceof Error?e.message:"Không thể thu hồi phiên. Vui lòng thử lại.");setPending(false)}
 }
 return <section aria-label="Quản lý phiên đăng nhập">
  <h3>Quản lý phiên đăng nhập</h3>
  <p>Phiên tự hết hạn sau 8 giờ. Nếu bạn từng đăng nhập trên máy lạ hoặc nghi ngờ bị lộ phiên, hãy đăng xuất tất cả thiết bị rồi đăng nhập lại.</p>
  {!confirm?<div className="action-row"><button className="outline-button" disabled={pending} onClick={()=>void signOut(false)}>Đăng xuất thiết bị này</button><button className="outline-button" disabled={pending} onClick={()=>{setError("");setConfirm(true)}}>Đăng xuất tất cả thiết bị</button></div>:
   <div className="family-card" role="group" aria-label="Xác nhận đăng xuất tất cả thiết bị"><p><strong>Tất cả phiên của tài khoản này sẽ mất hiệu lực, kể cả phiên hiện tại.</strong></p><p>Thiệp đã xuất bản và dữ liệu của bạn không bị xóa. Thao tác này không đăng xuất tài khoản Google trên thiết bị.</p><div className="action-row"><button className="primary-button" disabled={pending} onClick={()=>void signOut(true)}>{pending?"Đang thu hồi…":"Xác nhận đăng xuất tất cả"}</button><button className="outline-button" disabled={pending} onClick={()=>{setConfirm(false);setError("")}}>Hủy</button></div></div>}
  {error&&<p role="alert" className="form-error">{error}</p>}
 </section>
}
