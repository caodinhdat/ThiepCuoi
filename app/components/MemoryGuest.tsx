import {useEffect,useRef,useState} from "react";
import type {Wedding,Template} from "../lib/wedding";
import {formatDate,templates} from "../lib/wedding";
import {memoryPhotoSrc,stripGuestJpegMetadata,type PublicMemory,MEMORY_PHOTOS_PER_INVITE} from "../lib/memory";
import {compressPhoto} from "../lib/image-client";
import {photoSrc} from "../lib/client-api";
import {getTurnstile} from "./RsvpForm";
import {Wishbook} from "./Wishbook";
import type {PublicWish} from "../lib/lifecycle";

function MemoryUpload({slug,local,sitekey}:{slug:string;local:boolean;sitekey?:string}){
 const [open,setOpen]=useState(false),[consent,setConsent]=useState(false),[token,setToken]=useState(""),[file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const box=useRef<HTMLDivElement>(null),widget=useRef<string|undefined>(undefined),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{
  if(!open||local||!sitekey)return;
  let disposed=false;
  getTurnstile().then(api=>{if(!disposed&&box.current)widget.current=api.render(box.current,{sitekey,action:"memory_upload",cData:slug,callback:setToken,"expired-callback":()=>setToken(""),"error-callback":()=>{setToken("");setError("Không xác minh được. Hãy tải lại trang.")}})}).catch(()=>{if(!disposed)setError("Không tải được xác minh. Hãy tải lại trang.")});
  return ()=>{disposed=true;if(widget.current){window.turnstile?.remove(widget.current);widget.current=undefined}};
 },[slug,sitekey,local,open]);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy||!file||!consent||!local&&!token)return;
  setBusy(true);setError("");setNotice("Đang nén và gửi ảnh…");
  try{
   const blob=await compressPhoto(file),bytes=stripGuestJpegMetadata(new Uint8Array(await blob.arrayBuffer()));if(!bytes)throw Error("Không thể chuẩn hóa ảnh. Hãy chọn một ảnh JPEG khác.");
   const response=await fetch("/api/memory/"+slug+"/upload",{method:"POST",headers:{"Content-Type":"image/jpeg","X-Photo-Consent":"1","X-Turnstile-Token":token},credentials:"same-origin",body:new Blob([bytes as Uint8Array<ArrayBuffer>],{type:"image/jpeg"})});
   const result=await response.json().catch(()=>null) as {error?:string}|null;if(!response.ok)throw Error(result?.error||"Không gửi được ảnh.");
   setNotice("Cảm ơn bạn! Ảnh đã được gửi riêng cho cặp đôi, chưa hiển thị công khai.");setFile(null);setConsent(false);if(input.current)input.current.value="";
  }catch(e){setError(e instanceof Error?e.message:"Không gửi được ảnh.");setNotice("")}
  finally{setBusy(false);setToken("");if(widget.current)window.turnstile?.reset(widget.current)}
 }
 return <section className="invite-section memory-upload">
  <p className="invite-overline">GÓC NHÌN CỦA BẠN</p><h2>Gửi một khoảnh khắc</h2><p>Những khoảnh khắc bạn ghi lại sẽ làm ngày vui thêm trọn vẹn.</p>
  {!open?<button type="button" className="primary-button" onClick={()=>setOpen(true)}>Gửi ảnh kỷ niệm</button>:<form className="rsvp-form" onSubmit={submit}>
   <label>Chọn một ảnh<input ref={input} type="file" accept="image/jpeg,image/png,image/webp" required disabled={busy} onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
   <p className="help">Tối đa 8 MB/ảnh bạn chọn; nén xuống JPEG tối đa 300 KB, không lưu bản gốc. Album thử nghiệm có tối đa {MEMORY_PHOTOS_PER_INVITE} ảnh.</p>
   <label className="toggle-setting"><input type="checkbox" required checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> Tôi có quyền chia sẻ ảnh, đã hỏi ý người trong ảnh khi cần và đồng ý cho cặp đôi lưu, duyệt, hiển thị ảnh trên trang kỷ niệm của họ.</label>
   <p className="help">Ảnh chưa duyệt chỉ chủ thiệp xem được. Ai có link thiệp đều có thể xem ảnh đã duyệt; không gửi ảnh riêng tư.</p>
   {!local&&<div ref={box} className="turnstile-box"/>}
   <button type="submit" className="primary-button" disabled={busy||!consent||!file||!local&&!token}>{busy?"Đang gửi…":"Gửi ảnh riêng cho cặp đôi"}</button>
   {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
  </form>}
 </section>
}
export function MemoryGuest({slug,wedding,template,memory,wishes,local,sitekey,studioBrand}:{slug:string;wedding:Wedding;template:Template;memory:PublicMemory;wishes:PublicWish[];local:boolean;sitekey?:string;studioBrand?:string|null}){
 const t=templates.find(x=>x.id===template)!,d=wedding.details,ownerPhotos=d?.showAlbum?d.photos:[],cover=d?.coverPhoto;
 return <article className={"memory-page "+template} style={{"--memory-accent":t.tones[0],"--memory-bg":t.tones[2]} as React.CSSProperties}>
  <header className="memory-hero"><p className="invite-overline">MỘT NGÀY ĐỂ NHỚ</p><span aria-hidden="true" className="memory-monogram">Hỷ</span><h1><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1><p className="memory-date">{formatDate(wedding.date)}</p><p>Cảm ơn bạn đã là một phần trong ngày vui của chúng mình.</p>{cover&&<img src={photoSrc(slug,cover)} alt="Ảnh kỷ niệm của cặp đôi" loading="lazy"/>}</header>
  {(ownerPhotos?.length??0)>0&&<section className="invite-section"><p className="invite-overline">KHOẢNH KHẮC CHÚNG MÌNH</p><h2>Album ngày cưới</h2><div className="memory-gallery">{ownerPhotos!.map((id,i)=><a key={id} href={photoSrc(slug,id)} target="_blank" rel="noreferrer"><img src={photoSrc(slug,id)} loading="lazy" alt={"Ảnh cưới "+(i+1)}/></a>)}</div></section>}
  {memory.photos.length>0&&<section className="invite-section"><p className="invite-overline">QUÝ NHẤT LÀ KHOẢNH KHẮC</p><h2>Ảnh từ người thân & bạn bè</h2><div className="memory-gallery">{memory.photos.map((p,i)=><a key={p.id} href={memoryPhotoSrc(slug,p.id)} target="_blank" rel="noreferrer"><img src={memoryPhotoSrc(slug,p.id)} loading="lazy" width={p.width} height={p.height} alt={"Ảnh kỷ niệm "+(i+1)}/></a>)}</div></section>}
  <Wishbook wishes={wishes}/>
  {memory.allowUpload&&<MemoryUpload slug={slug} local={local} sitekey={sitekey}/>}
  <footer className="invite-footer"><span aria-hidden="true">囍</span><h2>Cùng nhau, mãi về sau.</h2>{studioBrand&&<p style={{overflowWrap:"anywhere"}}>Thiết kế bởi <strong>{studioBrand}</strong></p>}<small>Trang kỷ niệm · Hỷ Studio</small></footer>
 </article>
}
