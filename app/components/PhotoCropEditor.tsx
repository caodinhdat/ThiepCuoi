import {useEffect,useRef,useState} from "react";
import {cropFormats,originalCrop,paintCrop,photoCropRect,type CropFormat,type PhotoCrop} from "../lib/image-crop";
import {decodePhoto} from "../lib/image-client";

export function PhotoCropEditor({file,coverFormat,disabled,onCancel,onUpload}:{file:File;coverFormat:"portrait"|"landscape";disabled:boolean;onCancel:()=>void;onUpload:(image:ImageBitmap,crop:PhotoCrop)=>void}){
 const [crop,setCrop]=useState<PhotoCrop>(originalCrop),[image,setImage]=useState<ImageBitmap|null>(null),[error,setError]=useState(""),[painted,setPainted]=useState(false);
 const canvas=useRef<HTMLCanvasElement>(null),heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  let active=true;let decoded:ImageBitmap|undefined;
  setImage(null);setError("");setCrop(originalCrop);setPainted(false);
  void decodePhoto(file).then(value=>{decoded=value;if(active)setImage(value);else value.close()}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Không đọc được ảnh.")});
  return ()=>{active=false;decoded?.close()};
 },[file]);
 useEffect(()=>{heading.current?.focus({preventScroll:true})},[]);
 useEffect(()=>{
  if(!image||!canvas.current)return;
  try{paintCrop(canvas.current,image,crop,440);setPainted(true);setError("")}
  catch(e){setPainted(false);setError(e instanceof Error?e.message:"Không thể xem ảnh.")}
 },[image,crop]);
 const rect=image?photoCropRect(image.width,image.height,crop):null;
 const updateFormat=(format:CropFormat)=>setCrop({...originalCrop,format});
 const range=(key:"x"|"y"|"zoom",label:string,active:boolean,min=0,max=100)=><label className="crop-range">{label}<span className="crop-value" aria-hidden="true">{crop[key]}%</span><input type="range" min={min} max={max} step={5} value={crop[key]} disabled={disabled||!active} aria-label={label} aria-valuetext={crop[key]+"%"} onChange={e=>setCrop(prev=>({...prev,[key]:Number(e.target.value)}))}/></label>;
 return <section className="photo-crop-editor" aria-labelledby="photo-crop-heading">
  <div className="section-heading"><h3 id="photo-crop-heading" ref={heading} tabIndex={-1}>Xem & căn ảnh trước khi tải</h3><button type="button" className="reset" disabled={disabled} onClick={onCancel}>Hủy ảnh</button></div>
  <p className="help">Chỉ bản JPEG sau khi căn và nén được tải lên; ảnh gốc không được lưu. Với mã QR mừng cưới, chọn giữ nguyên để không cắt mất lề trắng.</p>
  {!image&&!error&&<p role="status">Đang mở ảnh trên thiết bị…</p>}
  {image&&<><div className="crop-stage"><canvas ref={canvas} role="img" aria-label="Xem trước ảnh sau khi căn" hidden={!painted}/></div>
  <p className="help">Mẫu thiệp hiện tại phù hợp ảnh bìa {coverFormat==="landscape"?"ngang 4:3":"dọc 2:3"}.</p><fieldset className="crop-format" disabled={disabled}><legend>Khung ảnh</legend>{cropFormats.map(f=><label key={f.id} className={crop.format===f.id?"crop-option selected":"crop-option"}><input type="radio" name="crop-format" checked={crop.format===f.id} onChange={()=>updateFormat(f.id)}/>{f.label}</label>)}</fieldset>
  {crop.format!=="original"&&<div className="crop-controls">
   {range("zoom","Phóng to",true,100,200)}
   {range("x","Căn trái / phải",!!rect&&image.width-rect.width>0.01)}
   {range("y","Căn trên / dưới",!!rect&&image.height-rect.height>0.01)}
   <button type="button" className="outline-button" disabled={disabled} onClick={()=>setCrop({...originalCrop,format:crop.format})}>Đặt lại vị trí</button>
  </div>}
  <p className="help">{rect&&Math.round(rect.width)} × {rect&&Math.round(rect.height)} pixel trước nén. Khung thiệp thực có thể che một phần ảnh theo mẫu; hãy xem thiệp sau khi lưu.</p></>}
  {error&&<p className="form-error" role="alert">{error}</p>}
  <button type="button" className="primary-button" disabled={disabled||!image||!painted||!!error} onClick={()=>{if(image&&painted&&!error)onUpload(image,crop)}}>{disabled?"Đang lưu…":"Dùng ảnh này & tải lên"}</button>
 </section>
}
