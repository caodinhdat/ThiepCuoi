import {useId} from "react";
import {openingArt,openingArts,type OpeningArt} from "../lib/opening-art";
import "./opening-v32.css";
export function OpeningArtPicker({value,onChange,disabled=false}:{value?:OpeningArt;onChange:(value:OpeningArt)=>void;disabled?:boolean}){
 const group=useId();
 return <fieldset className="opening-art-picker" disabled={disabled}><legend>Thiết kế bìa mở thiệp</legend>
 <p className="editor-hint">Chọn bìa độc lập với phần nội dung. Tên khách sẽ được hiển thị từ link mời cá nhân; không cần nhập lại.</p>
 <div className="opening-art-options">{openingArts.map(art=><label className={"opening-art-option"+(openingArt(value)===art.id?" selected":"")} key={art.id}>
 <input type="radio" name={group} checked={openingArt(value)===art.id} onChange={()=>onChange(art.id)} aria-label={art.name}/>
 <span className="opening-art-sample" data-opening-sample={art.id} aria-hidden="true"><i><b>♡</b><span/><span/><em/></i></span>
 <span className="opening-art-copy"><strong>{art.name}</strong><small>{art.description}</small></span>
 </label>)}</div></fieldset>;
}
