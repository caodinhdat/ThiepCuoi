import {useState} from "react";
import {downloadInvitationQr,invitationUrl} from "../lib/invitation-share";
export function InvitationQrButton({slug,guestId,isDemo=false,disabled=false}:{slug:string;guestId?:string;isDemo?:boolean;disabled?:boolean}){
 const [pending,setPending]=useState(false),[status,setStatus]=useState(""),[failed,setFailed]=useState(false);
 async function download(){
  if(pending||disabled)return;setPending(true);setStatus("");setFailed(false);
  try{await downloadInvitationQr(invitationUrl(location.href,slug,guestId,isDemo));setStatus("Đã tạo ảnh QR. Kiểm tra thư mục tải xuống.")}
  catch{setFailed(true);setStatus("Không tải được mã QR. Vui lòng dùng link thiệp để chia sẻ.")}
  finally{setPending(false)}
 }
 return <><button type="button" className="outline-button" disabled={pending||disabled} onClick={download}>{pending?"Đang tạo QR…":guestId?"Tải QR cá nhân":"Tải mã QR (PNG)"}</button>{status&&<small role={failed?"alert":"status"}>{status}</small>}</>
}
