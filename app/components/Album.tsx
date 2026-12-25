import {useEffect,useRef,useState} from "react";
import {photoSrc} from "../lib/client-api";
import {albumArt,type AlbumId} from "../lib/wedding";
export function Album({ids,uploaded=[],slug}:{ids:AlbumId[];uploaded?:string[];slug?:string}){
 const [selected,setSelected]=useState<string|null>(null),dialog=useRef<HTMLDialogElement>(null),focusBack=useRef<HTMLElement|null>(null);
 const photos=uploaded.length&&slug?uploaded.map((id,i)=>({id,src:photoSrc(slug,id),name:"Ảnh cưới "+(i+1)})).filter(p=>p.src):ids.map(id=>albumArt.find(a=>a.id===id)!).filter(Boolean);
 const storybook=!uploaded.length&&ids.length>0&&ids.every(id=>id==="couple"||id==="lotus");
 const index=photos.findIndex(p=>p.id===selected),active=index>=0?photos[index]:null;
 useEffect(()=>{const d=dialog.current;if(active&&d){if(!d.open){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","")}}else if(d?.open){if(typeof d.close==="function")d.close();else d.removeAttribute("open")}},[active?.id]);
 const close=()=>{const d=dialog.current;if(d?.open){if(typeof d.close==="function")d.close();else d.removeAttribute("open")}setSelected(null);focusBack.current?.focus()};
 const move=(by:number)=>{if(photos.length>1&&index>=0)setSelected(photos[(index+by+photos.length)%photos.length].id)};
 return <section className="invite-section gallery-section"><p className="invite-overline">KHOẢNH KHẮC</p><h2>Ngày mình chung đôi</h2>{photos.length?<div className={"gallery-grid"+(storybook?" storybook-gallery":"")}>{photos.map(p=><button type="button" key={p.id} className="album-photo" onClick={e=>{focusBack.current=e.currentTarget;setSelected(p.id)}} aria-label={"Phóng to "+p.name}><img src={p.src} alt={p.name} width={storybook?1200:240} height={storybook?800:280} loading="lazy"/></button>)}</div>:<p>Chưa có ảnh.</p>}
 <dialog className="album-lightbox" ref={dialog} aria-label="Xem ảnh cưới" onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>{if(e.key==="ArrowLeft")move(-1);if(e.key==="ArrowRight")move(1);if(e.key==="Escape")close()}}>{active&&<><div className="lightbox-top"><span>{index+1} / {photos.length}</span><button type="button" onClick={close}>Đóng ảnh</button></div><img src={active.src} alt={active.name}/><div className="lightbox-actions"><button type="button" disabled={photos.length<2} onClick={()=>move(-1)}>Ảnh trước</button><button type="button" disabled={photos.length<2} onClick={()=>move(1)}>Ảnh tiếp</button></div></>}</dialog>
 <p className="gallery-caption">{uploaded.length?"Album ảnh cưới":"Album minh hoạ"}</p></section>
}
