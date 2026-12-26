import {useEffect,useRef,useState} from "react";
import {photoSrc} from "../lib/client-api";
import {albumArt,type AlbumId} from "../lib/wedding";
import {galleryLayout,type GalleryLayout} from "../lib/gallery-layout";
import "./gallery-layout.css";

type Photo={id:string;src:string;name:string};
function PhotoImage({photo,width,height,loading="lazy"}:{photo:Photo;width?:number;height?:number;loading?:"lazy"|"eager"}){
  const [failed,setFailed]=useState(false);
  // Each occurrence is keyed by its source so changing albums can retry rather
  // than carrying a transient failure to another photo.
  if(failed)return <span className="album-image-unavailable" role="img" aria-label={photo.name+" — ảnh không khả dụng"}><span aria-hidden="true">◇</span><small>Ảnh chưa thể hiển thị</small></span>;
  return <img src={photo.src} alt={photo.name} width={width} height={height} loading={loading} decoding="async" onError={()=>setFailed(true)}/>;
}

export function Album({ids,uploaded=[],slug,layout}:{ids:AlbumId[];uploaded?:string[];slug?:string;layout?:GalleryLayout}){
 const [selected,setSelected]=useState<string|null>(null),[cinemaSelected,setCinemaSelected]=useState<string|null>(null),dialog=useRef<HTMLDialogElement>(null),focusBack=useRef<HTMLElement|null>(null),touchStart=useRef<{x:number;y:number}|null>(null);
 const variant=galleryLayout(layout);
 const photos:Photo[]=uploaded.length&&slug?uploaded.map((id,i)=>({id,src:photoSrc(slug,id),name:"Ảnh cưới "+(i+1)})).filter(p=>p.src):ids.map(id=>albumArt.find(a=>a.id===id)!).filter(Boolean);
 const storybook=!uploaded.length&&ids.length>0&&ids.every(id=>id==="couple"||id==="lotus");
 const index=photos.findIndex(p=>p.id===selected),active=index>=0?photos[index]:null;
 const cinemaIndex=Math.max(0,photos.findIndex(p=>p.id===cinemaSelected)), cinemaPhoto=photos[cinemaIndex];
 useEffect(()=>{const d=dialog.current;if(active&&d){if(!d.open){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","")}}else if(d?.open){if(typeof d.close==="function")d.close();else d.removeAttribute("open")}},[active?.id]);
 const close=()=>{const d=dialog.current;if(d?.open){if(typeof d.close==="function")d.close();else d.removeAttribute("open")}setSelected(null);if(focusBack.current?.isConnected)focusBack.current.focus()};
 const move=(by:number)=>{if(photos.length>1&&index>=0)setSelected(photos[(index+by+photos.length)%photos.length].id)};
 const moveCinema=(by:number)=>{if(photos.length>1)setCinemaSelected(photos[(cinemaIndex+by+photos.length)%photos.length].id)};
 const photoButton=(p:Photo,i:number)=> <button type="button" key={p.id} className="album-photo" onClick={e=>{focusBack.current=e.currentTarget;setSelected(p.id)}} aria-label={"Phóng to "+p.name}>
   <span className="album-photo-image"><PhotoImage photo={p} key={p.src} width={storybook?1200:240} height={storybook?800:280}/></span>
   {variant==="polaroid"&&<span className="album-print-caption" aria-hidden="true">Kỷ niệm {String(i+1).padStart(2,"0")} <span>♡</span></span>}
 </button>;
 return <section className="invite-section gallery-section" data-album-layout={variant}><p className="invite-overline">KHOẢNH KHẮC</p><h2>Ngày mình chung đôi</h2>
 {photos.length?variant==="cinema"?<div className="album-cinema" aria-label="Album điện ảnh">
    <div className="gallery-grid" data-gallery-layout="cinema">{photoButton(cinemaPhoto,cinemaIndex)}</div>
    <div className="album-cinema-controls">
      <button type="button" onClick={()=>moveCinema(-1)} disabled={photos.length<2} aria-label="Ảnh album trước"><span aria-hidden="true">‹</span></button>
      <span className="album-cinema-count" aria-live="polite" aria-atomic="true">{String(cinemaIndex+1).padStart(2,"0")} / {String(photos.length).padStart(2,"0")}<small>{cinemaPhoto.name}</small></span>
      <button type="button" onClick={()=>moveCinema(1)} disabled={photos.length<2} aria-label="Ảnh album tiếp"><span aria-hidden="true">›</span></button>
    </div>
    {photos.length>1&&<div className="album-film-choices" aria-label="Chọn ảnh trong album">{photos.map((p,i)=><button key={p.id} type="button" onClick={()=>setCinemaSelected(p.id)} aria-label={`Xem ảnh album ${i+1}: ${p.name}`} aria-current={i===cinemaIndex?"true":undefined}><span>{i+1}</span></button>)}</div>}
  </div>:<div className={"gallery-grid"+(storybook&&variant==="template"?" storybook-gallery":"")} data-gallery-layout={variant}>
    {photos.map(photoButton)}
  </div>:<p>Chưa có ảnh.</p>}
 <dialog className="album-lightbox" ref={dialog} aria-label="Xem ảnh cưới" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target!==e.currentTarget)return;const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}} onKeyDown={e=>{if(e.key==="ArrowLeft"){e.preventDefault();move(-1)}if(e.key==="ArrowRight"){e.preventDefault();move(1)}if(e.key==="Escape"){e.preventDefault();close()}}}>{active&&<><div className="lightbox-top"><span aria-live="polite" aria-atomic="true">{index+1} / {photos.length}</span><button type="button" onClick={close}>Đóng ảnh</button></div><div className="lightbox-swipe" onTouchStart={e=>{const t=e.touches.length===1?e.touches[0]:undefined;touchStart.current=t?{x:t.clientX,y:t.clientY}:null}} onTouchCancel={()=>{touchStart.current=null}} onTouchEnd={e=>{const from=touchStart.current,to=e.changedTouches[0];touchStart.current=null;if(!from||!to||e.touches.length)return;const dx=to.clientX-from.x,dy=to.clientY-from.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.45)move(dx<0?1:-1)}}><PhotoImage photo={active} key={active.src} loading="eager"/></div><div className="lightbox-actions"><button type="button" disabled={photos.length<2} onClick={()=>move(-1)}>Ảnh trước</button><button type="button" disabled={photos.length<2} onClick={()=>move(1)}>Ảnh tiếp</button></div></>}</dialog>
 <p className="gallery-caption">{uploaded.length&&slug?"Album ảnh cưới":"Album minh hoạ"}</p></section>
}
