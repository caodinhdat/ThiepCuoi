import {useEffect,useRef} from "react";
import {Invitation} from "./Invitation";
import {RsvpForm} from "./RsvpForm";
import type {InvitationDraft} from "../lib/lifecycle";
export function FullInvitationPreview({draft,slug,guestName,dirty,onClose}:{draft:InvitationDraft;slug?:string;guestName?:string;dirty:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),closeButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const element=dialog.current,previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;if(!element)return;
  if(typeof element.showModal==="function"&&!element.open)element.showModal();else element.setAttribute("open","");
  document.body.style.overflow="hidden";closeButton.current?.focus();
  return()=>{if(element.open&&typeof element.close==="function")element.close();document.body.style.overflow=overflow;previous?.focus?.()};
 },[]);
 return <dialog className="full-invitation-preview" ref={dialog} aria-label="Xem trước thiệp toàn màn hình" onCancel={e=>{e.preventDefault();onClose()}}>
 <header className="full-preview-bar"><div><strong>Bản xem trước</strong><small>{dirty?"Nội dung vừa chỉnh, chưa lưu":"Bản nháp hiện tại"} · không công khai</small></div><button ref={closeButton} className="outline-button" onClick={onClose}>Đóng xem trước</button></header>
 <div className="full-preview-body"><Invitation wedding={draft.wedding} template={draft.template} slug={slug} guestName={guestName} guestForm={draft.rsvpEnabled?<RsvpForm slug="demo" demo/>:undefined}/></div>
 </dialog>
}
