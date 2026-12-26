import {useEffect,useRef,useState,useId} from "react";
import {post} from "../lib/client-api";
type WidgetApi={render:(node:HTMLElement,options:{sitekey:string;action:string;cData:string;callback:(token:string)=>void;"expired-callback":()=>void;"error-callback":()=>void})=>string;reset:(id:string)=>void;remove:(id:string)=>void};
declare global {interface Window{turnstile?:WidgetApi}}
let loading:Promise<WidgetApi>|undefined;
export function getTurnstile():Promise<WidgetApi>{
 if(window.turnstile)return Promise.resolve(window.turnstile);
 if(!loading)loading=new Promise<WidgetApi>((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;
  script.onload=()=>window.turnstile?resolve(window.turnstile):reject(Error("Không tải được xác minh"));
  script.onerror=()=>{script.remove();reject(Error("Không tải được xác minh"))};document.head.appendChild(script);
 }).catch(e=>{loading=undefined;throw e});
 return loading;
}
export function RsvpForm({slug,sitekey,local=false,demo=false,active=true,guestId,guestName,responded=false}:{slug:string;sitekey?:string;local?:boolean;demo?:boolean;active?:boolean;guestId?:string;guestName?:string;responded?:boolean}){
 const [name,setName]=useState(guestName??""),[attendance,setAttendance]=useState<"yes"|"no"|"">(""),[guests,setGuests]=useState(1),[children,setChildren]=useState<number|null>(null),[wish,setWish]=useState(""),[wishConsent,setWishConsent]=useState(false),[website,setWebsite]=useState("");
 const [token,setToken]=useState(""),[status,setStatus]=useState<"idle"|"busy"|"done">("idle"),[error,setError]=useState("");
 const fieldId=useId(),nameInput=useRef<HTMLInputElement>(null),box=useRef<HTMLDivElement>(null),widget=useRef<string|undefined>(undefined),requestId=useRef<string|undefined>(undefined);
 const done=status==="done";
 useEffect(()=>{
  if(!active||done){setToken("");return}if(local||demo||!sitekey||responded)return;let disposed=false;let api:WidgetApi|undefined;
  getTurnstile().then(t=>{api=t;if(disposed||!box.current)return;widget.current=t.render(box.current,{sitekey,action:"rsvp",cData:slug,callback:setToken,"expired-callback":()=>setToken(""),"error-callback":()=>{setToken("");setError("Không xác minh được. Hãy tải lại trang.")}})}).catch(()=>{if(!disposed)setError("Không tải được xác minh. Hãy tải lại trang.")});
  return ()=>{disposed=true;if(api&&widget.current){api.remove(widget.current);widget.current=undefined}};
 },[sitekey,slug,local,demo,active,responded,done]);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(status!=="idle"||responded||!active||!attendance)return;
  const responseName=(guestName??name).trim();if(!responseName){setError("Vui lòng nhập tên của bạn.");nameInput.current?.focus();return}setError("");setStatus("busy");
  if(!demo)requestId.current??=crypto.randomUUID();
  try{
   if(!demo)await post("/api/rsvp/"+slug,{name:responseName,guestId,attendance,guests:attendance==="yes"?guests:0,children:attendance==="yes"?children:0,wish,wishConsent:wishConsent&&!!wish.trim(),website,requestId:requestId.current,turnstileToken:token});
   setStatus("done")
  }catch(e){setStatus("idle");setError(e instanceof Error?e.message:"Không thể gửi phản hồi.");setToken("");if(widget.current)window.turnstile?.reset(widget.current)}
 }
 return <section className="invite-section rsvp-section" id="rsvp">
  <p className="invite-overline">04 / XÁC NHẬN THAM DỰ</p><h2>Hẹn gặp trong ngày vui</h2>
  {responded?<div className="rsvp-success" role="status"><h3>Đã ghi nhận phản hồi</h3><p>Vui lòng liên hệ cặp đôi nếu cần thay đổi.</p></div>:status==="done"?<div className="rsvp-success" role="status"><span aria-hidden="true">✓</span><h3>Cảm ơn bạn!</h3><p>{demo?"Phản hồi minh họa, chưa được lưu.":"Phản hồi đã được ghi nhận."}</p></div>:<form className="rsvp-form" onSubmit={submit} aria-busy={status==="busy"}>
   <p>Cho chúng mình biết bạn có thể đến chung vui không nhé.</p>
   <label>Tên của bạn<input ref={nameInput} required maxLength={80} disabled={status==="busy"} value={guestName??name} readOnly={!!guestId} aria-invalid={error==="Vui lòng nhập tên của bạn."} aria-describedby={error==="Vui lòng nhập tên của bạn."?fieldId+"-name-error":undefined} onChange={e=>{setName(e.target.value);if(error==="Vui lòng nhập tên của bạn.")setError("")}} autoComplete="name"/></label>{error==="Vui lòng nhập tên của bạn."&&<p id={fieldId+"-name-error"} role="alert" className="form-error">{error}</p>}
   <fieldset><legend>Bạn sẽ tham dự?</legend><div className="rsvp-options"><label><input type="radio" name={fieldId+"-attendance"} disabled={status==="busy"} checked={attendance==="yes"} onChange={()=>setAttendance("yes")}/> Có, tôi sẽ đến</label><label><input type="radio" name={fieldId+"-attendance"} disabled={status==="busy"} checked={attendance==="no"} onChange={()=>setAttendance("no")}/> Rất tiếc, không thể đến</label></div></fieldset>
   {attendance==="yes"&&<><label>Số người (bao gồm bạn)<select disabled={status==="busy"} value={guests} onChange={e=>{const n=Number(e.target.value);setGuests(n);setChildren(c=>c!==null&&c>n?null:c)}}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} người</option>)}</select></label><label>Trong đó, số trẻ em (không bắt buộc)<select disabled={status==="busy"} value={children??""} onChange={e=>setChildren(e.target.value===""?null:Number(e.target.value))}><option value="">Chưa rõ / bỏ qua</option>{Array.from({length:guests+1},(_,n)=><option key={n} value={n}>{n} trẻ em</option>)}</select></label></>}
   <label>Lời chúc (không bắt buộc)<textarea rows={3} maxLength={240} disabled={status==="busy"} aria-describedby={fieldId+"-wish-count"} value={wish} onChange={e=>{setWish(e.target.value);if(!e.target.value.trim())setWishConsent(false)}}/></label><small id={fieldId+"-wish-count"} className="wish-count">{wish.length}/240 ký tự</small>
   <label className="toggle-setting"><input type="checkbox" checked={wishConsent} disabled={status==="busy"||!wish.trim()} onChange={e=>setWishConsent(e.target.checked)}/> Tôi đồng ý công khai tên và lời chúc trên thiệp cưới sau khi chủ thiệp duyệt (không bắt buộc).</label>
   <div className="honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div>
   {!local&&!demo&&<div ref={box} className="turnstile-box"/>}
   {!local&&!demo&&!token&&active&&!error&&<p role="status" className="rsvp-privacy">Đang tải bước xác minh an toàn…</p>}<p className="rsvp-privacy">Trạng thái tham dự, số người và số trẻ em chỉ dành cho người quản lý thiệp. Tên và lời chúc mặc định riêng tư, chỉ được công khai khi bạn đồng ý và chủ thiệp duyệt. {guestId&&"Mỗi link cá nhân chỉ gửi một phản hồi; liên hệ cặp đôi nếu cần thay đổi."} {demo&&"Đây là bản xem thử."}</p>
   {error&&error!=="Vui lòng nhập tên của bạn."&&<p className="form-error" role="alert">{error}</p>}
   <button className="primary-button" disabled={!active||!attendance||status==="busy"||(!local&&!demo&&!token)} type="submit">{status==="busy"?"Đang gửi…":"Gửi phản hồi"}</button>
  </form>}
 </section>
}
