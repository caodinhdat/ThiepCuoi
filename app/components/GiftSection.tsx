import {useState,useEffect} from "react";
import type {GiftDetails} from "../lib/invitation-media";
import {photoSrc} from "../lib/client-api";
export function GiftSection({gift,slug,preview=false}:{gift:GiftDetails;slug?:string;preview?:boolean}){
 const [notice,setNotice]=useState(""),[failed,setFailed]=useState(false);
 const src=gift.qrPhoto&&slug?photoSrc(slug,gift.qrPhoto):"";
 useEffect(()=>{setFailed(false);setNotice("")},[src,gift.accountNumber]);
 if(!gift.enabled)return null;
 async function copy(){try{await navigator.clipboard.writeText(gift.accountNumber);setNotice("Đã sao chép số tài khoản.")}catch{setNotice("Bạn có thể chọn số tài khoản để sao chép thủ công.")}}
 return <section id="gift" className="invite-section gift-section" aria-label="Mừng cưới">
 <p className="invite-overline">GỬI LỜI THƯƠNG YÊU</p><h2>Hộp mừng cưới</h2><p>Sự hiện diện của bạn là món quà quý nhất. Nếu muốn gửi chút yêu thương, bạn có thể dùng thông tin do cặp đôi cung cấp.</p>
 {preview&&<p className="gift-warning">Bản xem trước: không chuyển tiền.</p>}
 <div className="gift-card"><span className="gift-icon" aria-hidden="true">囍</span>{src&&!failed&&<img src={src} alt="Mã QR mừng cưới do chủ thiệp cung cấp" className="gift-qr" onError={()=>setFailed(true)} loading="lazy"/>}{gift.qrPhoto&&(!src||failed)&&<p className="gift-warning">Ảnh QR chưa khả dụng. Hãy kiểm tra thông tin bên dưới.</p>}
 <dl><dt>Ngân hàng</dt><dd>{gift.bank||"Chưa nhập"}</dd><dt>Chủ tài khoản</dt><dd>{gift.accountName||"Chưa nhập"}</dd><dt>Số tài khoản</dt><dd className="gift-account">{gift.accountNumber||"Chưa nhập"}</dd></dl>
 <button type="button" className="outline-button" disabled={!gift.accountNumber} onClick={copy}>Sao chép số tài khoản</button>{notice&&<p role="status">{notice}</p>}</div><p className="gift-disclaimer">Vui lòng đối chiếu tên người nhận và số tài khoản trong ứng dụng ngân hàng trước khi chuyển. Hỷ Studio không xử lý giao dịch hoặc xác minh tài khoản.</p>
 </section>
}
