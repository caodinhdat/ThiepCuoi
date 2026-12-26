import {useState,isValidElement,cloneElement,type ReactElement,type ReactNode} from "react";
import {ScheduleChangeNotice} from "./ScheduleChangeNotice";
import {dayInVietnam,formatDate,visibleCeremonies,type Wedding} from "../lib/wedding";
import {publicGuestContact} from "../lib/guest-contact";
import {makeGuestSummaryPng,summaryText,safeGuestText} from "../lib/guest-lite";

export function LiteViewLink({href}:{href:string}){
 return <div className="guest-lite-toggle"><a href={href}>Xem thông tin tiệc <span>Chữ lớn, tải nhanh</span></a></div>;
}
export function LiteInvitation({wedding,guestName,fullHref,demo=false,responded=false,rsvpForm,changedAt,studioBrand}:{wedding:Wedding;guestName?:string;fullHref:string;demo?:boolean;responded?:boolean;rsvpForm?:ReactNode;changedAt?:number|null;studioBrand?:string|null}){
 const [showRsvp,setShowRsvp]=useState(false),[openedRsvp,setOpenedRsvp]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const phone=publicGuestContact(wedding.details);
 const text=summaryText(wedding);
 async function download(){
  if(busy)return;
  setBusy(true);setNotice("");
  try{
   const blob=await makeGuestSummaryPng(wedding),url=URL.createObjectURL(blob),a=document.createElement("a");
   a.href=url;a.download="thong-tin-tiec-cuoi.png";document.body.appendChild(a);
   try{a.click();setNotice("Ảnh thông tin tiệc đã được tạo. Kiểm tra mục tải xuống của điện thoại.")}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  }catch{setNotice("Không tạo được ảnh trên trình duyệt này. Hãy tải bản chữ hoặc chụp màn hình.")}
  finally{setBusy(false)}
 }
 return <main className="guest-lite" aria-label="Thiệp cưới dễ đọc">
  <header className="guest-lite-header">
   <p className="guest-lite-kicker">HỶ STUDIO · BẢN DỄ ĐỌC</p>
   {demo&&<p className="guest-lite-note">Thiệp mẫu · dữ liệu minh hoạ</p>}
   <h1>{wedding.groom} <span>&amp;</span> {wedding.bride}</h1>
   <p className="guest-lite-date">Ngày cưới: {dayInVietnam(wedding.date)} · <strong>{formatDate(wedding.date)}</strong></p>
   {guestName&&<p>Trân trọng kính mời <strong>{guestName}</strong></p>}
   <p className="guest-lite-note">Thông tin tiệc, không ảnh lớn, không nhạc.</p>
  </header>
  <div className="guest-lite-body"><ScheduleChangeNotice changedAt={changedAt}/>
   <h2>Thời gian và địa điểm</h2>
   {visibleCeremonies(wedding).map((c,i)=><section className="guest-lite-ceremony" key={i} aria-label={c.side}>
    <h3>{c.side}</h3>
    <p className="guest-lite-time">{c.time}</p>
    <p className="guest-lite-day">{dayInVietnam(c.date)} · {formatDate(c.date)}</p>
    <p className="guest-lite-venue">{c.venue}</p><p>{c.address}</p>
    {wedding.details?.showMaps&&<a className="guest-lite-action" href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(safeGuestText(c.venue+" "+c.address))} target="_blank" rel="noopener noreferrer">Chỉ đường {c.side.toLowerCase()} ↗</a>}
   </section>)}
   {phone&&<section className="guest-lite-contact"><h2>Liên hệ gia đình</h2><a className="guest-lite-action" href={"tel:"+phone}>Gọi {phone}</a><p className="guest-lite-note">Số do chủ thiệp cung cấp.</p></section>}
   <section className="guest-lite-save"><h2>Lưu lại để xem khi mất mạng</h2>
    <button type="button" className="guest-lite-action primary" disabled={busy} onClick={download}>{busy?"Đang tạo ảnh…":"Tải ảnh thông tin tiệc"}</button>
    <a className="guest-lite-action" download="thong-tin-tiec-cuoi.txt" href={"data:text/plain;charset=utf-8,"+encodeURIComponent(text)}>Tải bản chữ</a>
    <p className="guest-lite-note">Ảnh và bản chữ không chứa tên khách hay link cá nhân. Nếu gia đình đổi giờ hoặc địa điểm, hãy mở lại thiệp để kiểm tra.</p>
    {notice&&<p role="status">{notice}</p>}
   </section>
   {responded&&<p role="status" className="guest-lite-note">Đã ghi nhận phản hồi của bạn.</p>}
   {!responded&&rsvpForm&&<section className="guest-lite-response">
    <button type="button" className="guest-lite-action" aria-expanded={showRsvp} aria-controls="guest-lite-rsvp" onClick={()=>{setOpenedRsvp(true);setShowRsvp(v=>!v)}}>{showRsvp?"Ẩn xác nhận tham dự":"Xác nhận tham dự"}</button>
    <div id="guest-lite-rsvp" hidden={!showRsvp}>{openedRsvp&&(isValidElement(rsvpForm)?cloneElement(rsvpForm as ReactElement<{active?:boolean}>,{active:showRsvp}):rsvpForm)}</div>
   </section>}
   <a href={fullHref} className="guest-lite-action">Xem thiệp đầy đủ</a>
  </div>
  <footer className="guest-lite-footer">Hẹn gặp bạn trong ngày vui.{studioBrand&&<p>Thiết kế bởi <strong>{studioBrand}</strong></p>}</footer>
 </main>;
}
