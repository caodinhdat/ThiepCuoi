import {useId} from "react";
import {galleryLayout,galleryLayouts,type GalleryLayout} from "../lib/gallery-layout";
import "./gallery-layout.css";

/** All cards preview the shape only, not actual couple photo content. */
export function GalleryLayoutPicker({value,onChange}:{value?:GalleryLayout;onChange:(layout:GalleryLayout)=>void}){
  const groupId=useId(), selected=galleryLayout(value);
  return <fieldset className="gallery-layout-picker">
    <legend>Bố cục &amp; khung ảnh</legend>
    <p className="help">Chọn kiểu trình bày để album mang dấu ấn riêng của hai bạn. Ảnh luôn được giữ nguyên, chỉ thay cách trình bày trên thiệp.</p>
    <div className="gallery-layout-choices">{galleryLayouts.map(option=><label key={option.id} className={selected===option.id?"gallery-layout-choice selected":"gallery-layout-choice"}>
      <input type="radio" name={groupId} value={option.id} checked={selected===option.id} onChange={()=>onChange(option.id)} aria-label={option.label} aria-describedby={groupId+"-"+option.id}/>
      <span className="gallery-layout-sample" data-gallery-sample={option.id} aria-hidden="true"><i/><i/><i/></span>
      <span className="gallery-layout-copy"><strong>{option.label}</strong><small id={groupId+"-"+option.id}>{option.description}</small></span>
    </label>)}</div>
  </fieldset>
}
